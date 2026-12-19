"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { QuotaStatus } from "@/lib/types";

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

  useEffect(() => {
    if (quota.allowed) return;
    const timer = setInterval(() => {
      setCountdown(formatCountdown(quota.reset_at));
    }, 1000);
    return () => clearInterval(timer);
  }, [quota.allowed, quota.reset_at]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const selected = e.target.files?.[0] ?? null;
    if (!selected) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    if (!ALLOWED_TYPES.has(selected.type)) {
      setError("Formato no permitido. Usa JPG, PNG, WebP o GIF.");
      return;
    }

    if (selected.size > MAX_BYTES) {
      setError("La imagen supera el limite de 10 MB.");
      return;
    }

    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border border-neutral-300 bg-neutral-100 px-4 py-3 text-xs">
        <div>
          <span className="font-semibold uppercase tracking-wider">
            Cuota diaria:
          </span>{" "}
          <span className="font-mono">
            {quota.used} / {quota.limit}
          </span>{" "}
          <span className="text-neutral-600">({quota.timezone})</span>
        </div>
        {quota.is_gold && (
          <span className="border border-neutral-900 px-1.5 py-0.5 font-mono text-[10px] uppercase">
            GOLD
          </span>
        )}
      </div>

      {!quota.allowed ? (
        <div className="border border-neutral-900 bg-neutral-100 p-6 text-sm">
          <p className="font-semibold">
            Has alcanzado tu limite diario de publicaciones.
          </p>
          <p className="mt-2 font-mono text-xs text-neutral-700">
            Tiempo restante hasta las 00:00 locales: {countdown}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="photo-file"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider"
            >
              Imagen (max 10 MB, JPG/PNG/WebP/GIF)
            </label>
            <input
              id="photo-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="w-full border border-neutral-400 bg-white p-2 text-xs"
            />
          </div>

          {previewUrl && (
            <div className="border border-neutral-300 bg-black p-2">
              <img
                src={previewUrl}
                alt="Vista previa"
                className="mx-auto max-h-96 w-auto object-contain"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="title"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider"
            >
              Titulo (opcional)
            </label>
            <input
              id="title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              placeholder="Titulo de la foto"
            />
          </div>

          <div>
            <label
              htmlFor="caption"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider"
            >
              Pie de foto
            </label>
            <textarea
              id="caption"
              rows={4}
              maxLength={3000}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full border border-neutral-400 bg-white p-2 text-sm focus:border-neutral-900 focus:outline-none"
              placeholder="Texto de la publicacion..."
            />
          </div>

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={allowComments}
              onChange={(e) => setAllowComments(e.target.checked)}
            />
            Permitir firmas en el libro de visitas
          </label>

          {error && (
            <p className="border border-red-700 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!file || uploading}
            className="cursor-pointer border border-neutral-900 bg-neutral-900 px-5 py-2 text-xs font-semibold uppercase tracking-widest text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {uploading ? "Procesando y subiendo..." : "Publicar foto"}
          </button>
        </form>
      )}
    </div>
  );
}
