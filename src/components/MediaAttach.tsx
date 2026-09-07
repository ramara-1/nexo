"use client";

import { useEffect, useRef, useState } from "react";
import { mediaKindOf, mediaSizeError } from "@/lib/mediaKind";

export function MediaAttach({
  file,
  onChange,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const anyRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    function open() {
      anyRef.current?.click();
    }
    window.addEventListener("nexo:open-media", open);
    return () => window.removeEventListener("nexo:open-media", open);
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const kind = file ? mediaKindOf(file) : null;
  const sizeHint = file ? mediaSizeError(file) : null;

  function pick(next: File | null) {
    onChange(next);
  }

  return (
    <div className="space-y-2">
      {preview && kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="max-h-56 w-full rounded-2xl object-cover" />
      ) : null}
      {preview && kind === "video" ? (
        <video src={preview} controls playsInline className="max-h-56 w-full rounded-2xl bg-black" />
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <label className="cursor-pointer rounded-full border border-line px-3 py-2 text-sm text-mute hover:text-cream">
          Foto
          <input
            ref={photoRef}
            type="file"
            accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.heic"
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0] ?? null)}
          />
        </label>
        <label className="cursor-pointer rounded-full border border-line px-3 py-2 text-sm text-mute hover:text-cream">
          Vídeo
          <input
            ref={videoRef}
            type="file"
            accept="video/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm,.3gp"
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0] ?? null)}
          />
        </label>
        <input
          ref={anyRef}
          type="file"
          accept="video/mp4,video/quicktime,video/*,image/*,.mp4,.mov,.m4v,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
        />
        {file ? (
          <button
            type="button"
            onClick={() => {
              pick(null);
              if (photoRef.current) photoRef.current.value = "";
              if (videoRef.current) videoRef.current.value = "";
              if (anyRef.current) anyRef.current.value = "";
            }}
            className="text-xs text-mute hover:text-cream"
          >
            Tirar
          </button>
        ) : null}
      </div>
      {file ? (
        <p className="text-xs text-mute">
          {file.name} {kind === "video" ? "· vídeo" : kind === "image" ? "· foto" : ""}
        </p>
      ) : null}
      {sizeHint ? <p className="text-sm text-ember">{sizeHint}</p> : null}
    </div>
  );
}
