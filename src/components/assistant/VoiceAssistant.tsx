"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Headphones, LoaderCircle, MessageCircle, Mic, MicOff, Send, Sparkles, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useSession } from "@/lib/auth/client-session";
import { cn } from "@/lib/utils/cn";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  audioUrl?: string;
  usedEnglishVoice?: boolean;
};

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ha", label: "Hausa" },
  { value: "ig", label: "Igbo" },
  { value: "yo", label: "Yoruba" },
] as const;

export function VoiceAssistant() {
  const session = useSession();
  return (
    <AssistantWidget
      key={session.data?.id ?? "signed-out"}
      checkingSession={session.isPending}
      signedIn={Boolean(session.data)}
    />
  );
}

function AssistantWidget({
  checkingSession,
  signedIn,
}: {
  checkingSession: boolean;
  signedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]["value"]>("en");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioUrlsRef = useRef<string[]>([]);
  const requestAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    const audioUrls = audioUrlsRef.current;
    return () => {
      const request = requestAbortRef.current;
      requestAbortRef.current = null;
      request?.abort();
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (recorderRef.current) recorderRef.current.onstop = null;
      recorderRef.current?.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      audioUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  async function ask(question: string, audio?: Blob) {
    if (pending) return;
    setError("");
    setPending(true);
    const controller = new AbortController();
    requestAbortRef.current = controller;
    const history = messages.slice(-8).map(({ role, content }) => ({ role, content }));
    const form = new FormData();
    form.set("language", language);
    form.set("history", JSON.stringify(history));
    if (audio) {
      form.set("audio", audio, "question.webm");
    } else {
      form.set("question", question);
    }

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      const result = (await response.json()) as {
        message?: string;
        question?: string;
        answer?: string;
        audioContent?: string | null;
        usedEnglishVoice?: boolean;
        speechMessage?: string;
      };
      if (!response.ok) throw new Error(result.message || "WALE couldn't answer right now.");
      if (!result.question || !result.answer) throw new Error("WALE returned an incomplete answer.");

      const audioUrl = result.audioContent
        ? URL.createObjectURL(
            new Blob(
              [Uint8Array.from(atob(result.audioContent), (character) => character.charCodeAt(0))],
              { type: "audio/mpeg" },
            ),
          )
        : undefined;
      if (audioUrl) audioUrlsRef.current.push(audioUrl);
      setMessages((current) => [
        ...current,
        { role: "user", content: result.question! },
        {
          role: "assistant",
          content: result.answer!,
          audioUrl,
          usedEnglishVoice: result.usedEnglishVoice,
        },
      ]);
      if (result.speechMessage) setError(result.speechMessage);
      setInput("");
    } catch (requestError) {
      if (controller.signal.aborted) return;
      setError(requestError instanceof Error ? requestError.message : "Something went wrong. Please try again.");
    } finally {
      if (requestAbortRef.current === controller) {
        requestAbortRef.current = null;
        setPending(false);
      }
    }
  }

  async function startRecording() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording isn't supported by this browser. You can type your question instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus"].find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        if (!/^(audio\/webm|audio\/ogg|audio\/wav|audio\/x-wav)/i.test(blob.type)) {
          setError("This browser's voice format isn't supported. Please type your question or use Chrome or Firefox.");
          return;
        }
        void ask("", blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      timeoutRef.current = setTimeout(() => recorder.stop(), 30_000);
    } catch {
      setError("Microphone access was denied or unavailable. Check your browser permissions and try again.");
    }
  }

  function stopRecording() {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (question && !pending) await ask(question);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      {open && (
        <section
          role="dialog"
          aria-label="Talk to WALE"
          className="mb-3 flex max-h-[min(36rem,calc(100dvh-7rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-lifted sm:w-[23rem]"
        >
          <header className="flex items-center gap-3 bg-brand-900 px-4 py-3.5 text-white">
            <div className="flex size-10 items-center justify-center rounded-full bg-white/15">
              <Sparkles aria-hidden="true" className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">Talk to WALE</h2>
              <p className="text-xs text-white/75">Ask by voice or text</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </header>

          <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-4 py-3">
            <label htmlFor="assistant-language" className="text-sm font-medium text-ink-700">
              Speak and reply in
            </label>
            <select
              id="assistant-language"
              value={language}
              disabled={pending || recording}
              onChange={(event) => setLanguage(event.target.value as typeof language)}
              className="rounded-field border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900"
            >
              {LANGUAGES.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="min-h-36 flex-1 space-y-3 overflow-y-auto bg-ink-50/70 px-4 py-4">
            {messages.length === 0 && (
              <div className="rounded-2xl bg-white p-4 text-sm leading-6 text-ink-600 shadow-sm">
                <p className="font-semibold text-ink-900">What can I help with?</p>
                <p>Choose your reply language, then ask WALE anything by voice or text.</p>
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={`${index}-${message.role}`}
                className={cn(
                  "max-w-[90%] rounded-2xl px-3.5 py-3 text-sm leading-6",
                  message.role === "user"
                    ? "ml-auto rounded-br-md bg-brand-800 text-white"
                    : "rounded-bl-md bg-white text-ink-800 shadow-sm",
                )}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
                {message.role === "assistant" && message.audioUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const playback = new Audio(message.audioUrl);
                      void playback.play().catch(() => setError("Couldn't play the audio on this device."));
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                  >
                    <Volume2 aria-hidden="true" className="size-3.5" />
                    Listen{message.usedEnglishVoice ? " (English voice)" : ""}
                  </button>
                )}
              </div>
            ))}
            {pending && (
              <div className="flex items-center gap-2 text-sm text-ink-500" role="status">
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                {recording ? "Listening…" : "WALE is thinking…"}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {error && <p role="alert" className="px-4 pt-3 text-xs leading-5 text-danger">{error}</p>}

          {checkingSession ? (
            <p role="status" className="border-t border-ink-100 px-4 py-4 text-sm text-ink-500">
              Checking your sign-in…
            </p>
          ) : !signedIn ? (
            <div className="border-t border-ink-100 px-4 py-4 text-sm text-ink-600">
              <p>Sign in to ask WALE a question.</p>
              <Link href="/login?next=%2F" className="mt-2 inline-block font-semibold text-brand-800 hover:underline">
                Sign in to continue
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="border-t border-ink-100 p-3">
              <label htmlFor="assistant-question" className="sr-only">Your question</label>
              <textarea
                id="assistant-question"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask WALE anything…"
                rows={2}
                maxLength={2000}
                disabled={pending || recording}
                className="w-full resize-none rounded-2xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="max-w-40 text-[11px] leading-4 text-ink-400">
                  Google processes your voice and questions.
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={recording ? stopRecording : startRecording}
                    disabled={pending && !recording}
                    aria-label={recording ? "Stop recording" : "Record a question"}
                    className={cn(
                      "inline-flex size-10 items-center justify-center rounded-full transition-colors disabled:opacity-50",
                      recording ? "animate-pulse bg-danger text-white" : "bg-brand-50 text-brand-800 hover:bg-brand-100",
                    )}
                  >
                    {recording ? <MicOff aria-hidden="true" className="size-4" /> : <Mic aria-hidden="true" className="size-4" />}
                  </button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!input.trim() || pending || recording}
                    aria-label="Send question"
                    className="size-10 px-0"
                  >
                    <Send aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              </div>
            </form>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={open ? "Close WALE assistant" : "Open WALE assistant"}
        className="ml-auto flex h-14 items-center gap-2 rounded-full bg-brand-900 px-5 text-sm font-semibold text-white shadow-lifted transition-transform hover:scale-[1.03] hover:bg-brand-800"
      >
        {open ? <X aria-hidden="true" className="size-5" /> : <MessageCircle aria-hidden="true" className="size-5" />}
        <span>{open ? "Close" : "Ask WALE"}</span>
        {!open && <Headphones aria-hidden="true" className="size-4 text-white/80" />}
      </button>
    </div>
  );
}
