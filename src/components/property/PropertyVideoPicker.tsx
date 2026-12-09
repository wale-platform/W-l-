"use client";

import { useId, useRef, useState } from "react";
import { Video, X } from "lucide-react";
import { PROPERTY_MEDIA_LIMITS } from "@/lib/api/schemas";

interface PropertyVideoPickerProps {
  video: File | null;
  onChange: (video: File | null) => void;
  disabled?: boolean;
}

const ACCEPTED: readonly string[] = PROPERTY_MEDIA_LIMITS.videoTypes;

export function PropertyVideoPicker({ video, onChange, disabled }: PropertyVideoPickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const selectVideo = (file: File | undefined) => {
    setError("");
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError("Choose an MP4 or WebM video.");
      return;
    }
    if (file.size > PROPERTY_MEDIA_LIMITS.videoMaxBytes) {
      setError("The video must be 50 MB or smaller.");
      return;
    }
    onChange(file);
  };

  return (
    <div className="flex flex-col gap-2">
      {video ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-ink-200 p-3">
          <span className="flex min-w-0 items-center gap-2 text-sm text-ink-700">
            <Video aria-hidden="true" className="size-4 shrink-0 text-brand-700" />
            <span className="truncate">{video.name}</span>
            <span className="shrink-0 text-xs text-ink-500">{(video.size / (1024 * 1024)).toFixed(1)} MB</span>
          </span>
          <button
            type="button"
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            disabled={disabled}
            aria-label="Remove video"
            className="rounded-full p-1 text-ink-500 hover:bg-ink-100 hover:text-danger disabled:opacity-50"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : (
        <label htmlFor={inputId} className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-ink-300 p-4 hover:border-brand-400">
          <Video aria-hidden="true" className="size-5 text-brand-700" />
          <span className="text-sm text-ink-700">Add one MP4 or WebM video (up to 50 MB)</span>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={ACCEPTED.join(",")}
            disabled={disabled}
            onChange={(event) => selectVideo(event.target.files?.[0])}
            className="sr-only"
          />
        </label>
      )}
      {error && <p role="alert" className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
