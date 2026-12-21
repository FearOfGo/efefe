"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { stampDate } from "@/lib/format";
import type { QuotaStatus } from "@/lib/types";
import { Icon } from "./Icon";

interface UploadFormProps {
  username: string;
  initialQuota: QuotaStatus;
}

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_BYTES = 10 * 1024 * 1024;

function formatCountdown(resetAtIso: string): string {
  const diffMs = Math.max(0, new Date(resetAtIso).getTime() - Date.now());
  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}:${String(seconds).padStart(2, "0")}`;
}

export function UploadForm({ username, initialQuota }: UploadFormProps) {
  const router = useRouter();
  const [quota, setQuota] = useState<QuotaStatus>(initialQuota);
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(initialQuota.reset_at)
  );
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [allowComments, setAllowComments] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [today, setToday] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setToday(stampDate(new Date().toISOString(), initialQuota.timezone));
  }, [initialQuota.timezone]);

  // Libera la vista previa anterior al cambiar de foto o salir
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    if (quota.allowed) return;
    const timer = setInterval(() => {
      setCountdown(formatCountdown(quota.reset_at));
    }, 1000);
    return () => clearInterval(timer);
  }, [quota.allowed, quota.reset_at]);

  function pickFile(selected: File | null) {
    setError(null);
    if (!selected) return;

    if (!ALLOWED_TYPES.has(selected.type)) {
      setError("Formato no permitido. Usa JPG, PNG, WebP o GIF.");
      return;
    }

    if (selected.size > MAX_BYTES) {
      setError("La imagen supera el límite de 10 MB.");
      return;
    }

    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (!uploading) pickFile(e.dataTransfer.files?.[0] ?? null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !quota.allowed) return;

    setError(null);
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title);
    formData.append("caption", caption);
    formData.append("allow_comments", String(allowComments));

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    setUploading(false);

    if (!res.ok) {
      if (res.status === 429 && data.quota) {
        setQuota(data.quota);
      }
      setError(data.error ?? "No se pudo subir la imagen.");
      return;
    }

    router.push(`/${username}/post/${data.post.id}`);
    router.refresh();
  }

  if (!quota.allowed) {
    return (
      <div className="dark-zone rise rounded-2xl px-6 py-14 text-center sm:py-20">
        <p className="display text-2xl sm:text-3xl">Ya publicaste por hoy</p>
        <p className="mt-3 text-muted">Tu próximo cupo se abre en</p>
        <p
          suppressHydrationWarning
          role="timer"
          className="stamp mt-5 text-7xl sm:text-9xl"
        >
          {countdown}
        </p>
        <p className="mt-5 text-sm text-muted">
          A medianoche, hora de{" "}
          {quota.timezone.split("/").pop()?.replace(/_/g, " ")}
        </p>
        <Link href={`/${username}`} className="btn btn-ink mt-8">
          Ver mi perfil
        </Link>
      </div>
    );
  }

  const corner = "absolute h-8 w-8 border-white";

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:gap-10"
    >
      <div>
        <input
          ref={inputRef}
          id="photo-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => {
            pickFile(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
          disabled={uploading}
          className="peer sr-only"
          aria-label="Elegir la foto de hoy"
        />
        <label
          htmlFor="photo-file"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`group relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-ink text-white transition-transform duration-300 ease-snap peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink ${
            dragging ? "scale-[1.02]" : ""
          }`}
        >
          {previewUrl ? (
            <span
              key={previewUrl}
              className="flash absolute inset-0 flex items-center justify-center"
            >
              <img
                src={previewUrl}
                alt="Vista previa de tu foto"
                className="develop max-h-full max-w-full object-contain"
              />
              <span className="stamp absolute bottom-4 right-5 text-4xl">
                {today}
              </span>
            </span>
          ) : (
            <>
              <span className="flex flex-col items-center gap-3 px-10 text-center">
                <Icon
                  name="camera"
                  className="h-12 w-12 transition-transform duration-300 ease-snap group-hover:scale-110"
                />
                <span className="text-xl font-bold">
                  {dragging ? "Suéltala aquí" : "Elige tu foto"}
                </span>
                <span className="text-sm text-[#c4c4c4]">
                  O arrástrala hasta aquí. JPG, PNG, WebP o GIF, máximo 10 MB.
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-5 transition-transform duration-300 ease-snap group-hover:scale-[0.96] ${
                  dragging ? "scale-90" : ""
                }`}
              >
                <span className={`${corner} left-0 top-0 border-l-[3px] border-t-[3px]`} />
                <span className={`${corner} right-0 top-0 border-r-[3px] border-t-[3px]`} />
                <span className={`${corner} bottom-0 left-0 border-b-[3px] border-l-[3px]`} />
                <span className={`${corner} bottom-0 right-0 border-b-[3px] border-r-[3px]`} />
              </span>
            </>
          )}
        </label>
        <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-3 text-muted">
            {quota.used} de {quota.limit}{" "}
            {quota.limit === 1 ? "foto publicada hoy" : "fotos publicadas hoy"}
            {quota.is_gold && <span className="gold">Gold</span>}
          </p>
          {previewUrl && !uploading && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="link cursor-pointer"
            >
              Cambiar foto
            </button>
          )}
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <label htmlFor="title" className="label">
            Título
          </label>
          <input
            id="title"
            type="text"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="field"
            placeholder="Opcional"
          />
        </div>

        <div>
          <label htmlFor="caption" className="label">
            Texto
          </label>
          <textarea
            id="caption"
            rows={6}
            maxLength={3000}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="field"
            placeholder="Cuenta algo de tu día..."
          />
          {caption.length > 2500 && (
            <p className="mt-1.5 text-sm text-muted">{caption.length} de 3000</p>
          )}
        </div>

        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={allowComments}
            onChange={(e) => setAllowComments(e.target.checked)}
            className="check"
          />
          Recibir firmas en esta foto
        </label>

        {error && (
          <p role="alert" className="notice notice-error">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!file || uploading}
          className="btn btn-ink min-h-12 w-full"
        >
          {uploading ? "Publicando..." : "Publicar foto"}
        </button>
      </div>
    </form>
  );
}
