import { z } from "zod";
import {
  AssistantConfigurationError,
  AssistantProviderError,
  generateAssistantAnswer,
  synthesizeAssistantAnswer,
  transcribeAudio,
  type AssistantLanguage,
  type AssistantMessage,
} from "@/lib/server/assistant";
import { ensureSchema, getSql } from "@/lib/server/db";
import { jsonResponse, requireUser } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_AUDIO_BYTES + 32 * 1024;
const HOURLY_REQUEST_LIMIT = 20;

const languageSchema = z.enum(["en", "ha", "ig", "yo"]);
const historySchema = z
  .array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().trim().min(1).max(2000),
    }),
  )
  .max(8);

async function reserveUsage(userId: string): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();

  await sql`
    DELETE FROM assistant_usage
    WHERE window_started_at < NOW() - INTERVAL '24 hours'
  `;
  const rows = (await sql`
    INSERT INTO assistant_usage (user_id, window_started_at, request_count)
    VALUES (${userId}, date_trunc('hour', NOW()), 1)
    ON CONFLICT (user_id, window_started_at)
    DO UPDATE SET request_count = assistant_usage.request_count + 1
      WHERE assistant_usage.request_count < ${HOURLY_REQUEST_LIMIT}
    RETURNING request_count
  `) as { request_count: number }[];

  return rows.length > 0;
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return jsonResponse({ message: "That recording is too large. Please keep it under 10 MB." }, 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonResponse({ message: "The assistant request could not be read." }, 400);
  }

  const languageResult = languageSchema.safeParse(form.get("language"));
  if (!languageResult.success) {
    return jsonResponse({ message: "Choose English, Hausa, Igbo, or Yoruba." }, 422);
  }
  const language: AssistantLanguage = languageResult.data;

  let historyValue: unknown;
  try {
    historyValue = JSON.parse(String(form.get("history") ?? "[]"));
  } catch {
    return jsonResponse({ message: "The conversation could not be read." }, 422);
  }
  const historyResult = historySchema.safeParse(historyValue);
  if (!historyResult.success) {
    return jsonResponse({ message: "The conversation is too long. Start a new chat and try again." }, 422);
  }
  const history: AssistantMessage[] = historyResult.data;

  const audio = form.get("audio");
  if (audio !== null && !(audio instanceof File)) {
    return jsonResponse({ message: "The voice recording is invalid." }, 422);
  }
  if (audio instanceof File && (!audio.size || audio.size > MAX_AUDIO_BYTES)) {
    return jsonResponse({ message: "Please record a question under 10 MB." }, 413);
  }

  const questionValue = form.get("question");
  let question = typeof questionValue === "string" ? questionValue.trim() : "";
  if (question.length > 2000) {
    return jsonResponse({ message: "Please keep your question under 2,000 characters." }, 422);
  }

  if (!process.env.GOOGLE_GEMINI_API_KEY || !process.env.GOOGLE_CLOUD_SERVICE_ACCOUNT_JSON) {
    return jsonResponse({ message: "The voice assistant is not configured yet." }, 503);
  }

  try {
    if (!(await reserveUsage(user.id))) {
      return jsonResponse({ message: "You've reached the assistant limit of 20 questions this hour. Please try again later." }, 429);
    }
  } catch (error) {
    console.error("[assistant] Usage limit could not be checked", error instanceof Error ? error.name : "UnknownError");
    return jsonResponse({ message: "The assistant is temporarily unavailable. Please try again later." }, 503);
  }

  if (audio instanceof File) {
    try {
      question = await transcribeAudio(audio, language);
    } catch (error) {
      if (error instanceof AssistantConfigurationError) {
        return jsonResponse({ message: "The voice assistant is not configured yet." }, 503);
      }
      if (error instanceof AssistantProviderError && error.status === 415) {
        return jsonResponse({ message: error.message }, 415);
      }
      console.error("[assistant] Speech recognition failed", error instanceof AssistantProviderError ? error.status : "UnknownError");
      return jsonResponse({ message: "We couldn't transcribe that recording. Please try again or type your question." }, 502);
    }
  }
  if (question.length > 2000) {
    return jsonResponse({ message: "That question was too long. Please try a shorter recording." }, 422);
  }
  if (!question) {
    return jsonResponse({ message: "We couldn't hear a question. Please try speaking again." }, 422);
  }

  let answer: string;
  try {
    answer = await generateAssistantAnswer(question, language, history);
  } catch (error) {
    if (error instanceof AssistantConfigurationError) {
      return jsonResponse({ message: "The voice assistant is not configured yet." }, 503);
    }
    console.error("[assistant] Gemini response failed", error instanceof AssistantProviderError ? error.status : "UnknownError");
    return jsonResponse({ message: "WALE couldn't generate an answer just now. Please try again." }, 502);
  }

  try {
    const speech = await synthesizeAssistantAnswer(answer, language);
    return jsonResponse({ question, answer, audioContent: speech.audioContent, usedEnglishVoice: speech.usedEnglishVoice });
  } catch (error) {
    console.error("[assistant] Speech synthesis failed", error instanceof AssistantProviderError ? error.status : "UnknownError");
    return jsonResponse({
      question,
      answer,
      audioContent: null,
      usedEnglishVoice: false,
      speechMessage: "Voice playback is temporarily unavailable. You can still read WALE's answer.",
    });
  }
}
