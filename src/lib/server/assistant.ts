import { GoogleAuth, type JWTInput } from "google-auth-library";

export const ASSISTANT_LANGUAGES = {
  en: { label: "English", speechCode: "en-US" },
  ha: { label: "Hausa", speechCode: "ha-NG" },
  ig: { label: "Igbo", speechCode: "ig-NG" },
  yo: { label: "Yoruba", speechCode: "yo-NG" },
} as const;

export type AssistantLanguage = keyof typeof ASSISTANT_LANGUAGES;
export type AssistantMessage = { role: "user" | "assistant"; content: string };

export class AssistantConfigurationError extends Error {
  constructor() {
    super("The WALE assistant is not configured.");
    this.name = "AssistantConfigurationError";
  }
}

export class AssistantProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AssistantProviderError";
  }
}

let googleAuth: GoogleAuth | null = null;

function getGoogleAuth(): GoogleAuth {
  if (googleAuth) return googleAuth;

  const serviceAccountJson = process.env.GOOGLE_CLOUD_SERVICE_ACCOUNT_JSON;
  if (!serviceAccountJson) throw new AssistantConfigurationError();

  let parsed: unknown;
  try {
    parsed = JSON.parse(serviceAccountJson);
  } catch {
    throw new AssistantConfigurationError();
  }
  if (typeof parsed !== "object" || parsed === null) {
    throw new AssistantConfigurationError();
  }

  const data = parsed as Record<string, unknown>;
  if (
    data.type !== "service_account" ||
    typeof data.client_email !== "string" ||
    typeof data.private_key !== "string"
  ) {
    throw new AssistantConfigurationError();
  }

  const credentials: JWTInput = {
    type: "service_account",
    client_email: data.client_email,
    private_key: data.private_key,
    ...(typeof data.project_id === "string" ? { project_id: data.project_id } : {}),
  };
  googleAuth = new GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
  });
  return googleAuth;
}

async function googleRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const token = await getGoogleAuth().getAccessToken();
  if (!token) throw new AssistantConfigurationError();

  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!response.ok) {
    throw new AssistantProviderError("Google Cloud request failed.", response.status);
  }
  return (await response.json()) as T;
}

async function audioConfig(file: File): Promise<{ encoding: string; sampleRateHertz: number }> {
  const mimeType = file.type.toLowerCase().split(";")[0];
  if (mimeType === "audio/webm") return { encoding: "WEBM_OPUS", sampleRateHertz: 48000 };
  if (mimeType === "audio/ogg") return { encoding: "OGG_OPUS", sampleRateHertz: 48000 };
  if (mimeType === "audio/wav" || mimeType === "audio/x-wav") {
    return { encoding: "LINEAR16", sampleRateHertz: await getWavSampleRate(file) };
  }
  throw new AssistantProviderError("This browser's recording format is not supported.", 415);
}

async function getWavSampleRate(file: File): Promise<number> {
  const bytes = await file.slice(0, 28).arrayBuffer();
  const view = new DataView(bytes);
  if (
    bytes.byteLength < 28 ||
    view.getUint32(0, false) !== 0x52494646 ||
    view.getUint32(8, false) !== 0x57415645
  ) {
    throw new AssistantProviderError("The WAV recording is invalid.", 415);
  }
  return view.getUint32(24, true);
}

export async function transcribeAudio(
  file: File,
  language: AssistantLanguage,
): Promise<string> {
  const config = await audioConfig(file);
  const audio = Buffer.from(await file.arrayBuffer()).toString("base64");
  const result = await googleRequest<{
    results?: { alternatives?: { transcript?: string }[] }[];
  }>("https://speech.googleapis.com/v1/speech:recognize", {
    method: "POST",
    body: JSON.stringify({
      config: {
        ...config,
        languageCode: ASSISTANT_LANGUAGES[language].speechCode,
        enableAutomaticPunctuation: true,
      },
      audio: { content: audio },
    }),
  });

  return (result.results ?? [])
    .map((item) => item.alternatives?.[0]?.transcript ?? "")
    .filter(Boolean)
    .join(" ")
    .trim();
}

export async function generateAssistantAnswer(
  question: string,
  language: AssistantLanguage,
  history: AssistantMessage[],
): Promise<string> {
  const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
  if (!apiKey) throw new AssistantConfigurationError();

  const languageName = ASSISTANT_LANGUAGES[language].label;
  const contents = [
    ...history.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    })),
    { role: "user", parts: [{ text: question }] },
  ];

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: `You are WALE, a helpful assistant for Nigerian housing and general questions. Answer the user's question in ${languageName}. Use clear, natural language. Do not claim to have checked live listings or performed actions you cannot do.`,
            },
          ],
        },
        contents,
        generationConfig: { temperature: 0.5, maxOutputTokens: 700 },
      }),
    },
  );
  if (!response.ok) {
    throw new AssistantProviderError("Gemini request failed.", response.status);
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const answer = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();
  if (!answer) throw new AssistantProviderError("Gemini returned no answer.", 502);
  return answer;
}

interface GoogleVoice {
  name: string;
  languageCodes: string[];
}

async function findVoice(languageCode: string): Promise<GoogleVoice | null> {
  const response = await googleRequest<{ voices?: GoogleVoice[] }>(
    `https://texttospeech.googleapis.com/v1/voices?languageCode=${encodeURIComponent(languageCode)}`,
  );
  const voice = response.voices?.find((item) => item.languageCodes.includes(languageCode));
  return voice ?? null;
}

export async function synthesizeAssistantAnswer(
  text: string,
  language: AssistantLanguage,
): Promise<{ audioContent: string; usedEnglishVoice: boolean }> {
  const requestedCode = ASSISTANT_LANGUAGES[language].speechCode;
  const requestedVoice = await findVoice(requestedCode);
  const usedEnglishVoice = !requestedVoice;
  const voice = requestedVoice ?? { name: "en-US-Standard-C", languageCodes: ["en-US"] };
  const languageCode = usedEnglishVoice ? "en-US" : requestedCode;

  const result = await googleRequest<{ audioContent?: string }>(
    "https://texttospeech.googleapis.com/v1/text:synthesize",
    {
      method: "POST",
      body: JSON.stringify({
        input: { text },
        voice: { languageCode, name: voice.name },
        audioConfig: { audioEncoding: "MP3" },
      }),
    },
  );
  if (!result.audioContent) {
    throw new AssistantProviderError("Google Cloud returned no speech audio.", 502);
  }
  return { audioContent: result.audioContent, usedEnglishVoice };
}
