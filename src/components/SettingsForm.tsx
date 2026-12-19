"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { toggleTopFfAction, updateProfileAction } from "@/app/actions/settings";
import { unblockUserAction } from "@/app/actions/social";
import { TimezoneSelector } from "./TimezoneSelector";
import type { UserProfile } from "@/lib/types";

interface BlockedUser {
  blocked_id: string;
  username: string;
}

interface FollowedUser {
  target_id: string;
  username: string;
  is_top_ff: boolean;
}

interface SettingsFormProps {
  profile: UserProfile;
  blockedUsers: BlockedUser[];
  followedUsers: FollowedUser[];
}

export function SettingsForm({
  profile,
  blockedUsers,
  followedUsers,
}: SettingsFormProps) {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [avatarStatus, setAvatarStatus] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const [bannerUrl, setBannerUrl] = useState<string | null>(
    profile.header_banner_url ?? null
  );
  const [bannerStatus, setBannerStatus] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerUploading, setBannerUploading] = useState(false);

  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [themeBg, setThemeBg] = useState(profile.theme_config.bg);
  const [themeBox, setThemeBox] = useState(profile.theme_config.box);
  const [themeText, setThemeText] = useState(profile.theme_config.text);
  const [themeLink, setThemeLink] = useState(profile.theme_config.link);

  const [ffList, setFfList] = useState<FollowedUser[]>(followedUsers);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwStatus, setPwStatus] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarError(null);
    setAvatarStatus(null);

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError("Formato no permitido. Usa JPG, PNG o WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError("La imagen supera el limite de 5 MB.");
      return;
    }

    setAvatarUploading(true);
    const fd = new FormData();
    fd.append("file", file);

    const res = await fetch("/api/settings/avatar", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    setAvatarUploading(false);

    if (!res.ok) {
      setAvatarError(data.error ?? "No se pudo subir el avatar.");
      return;
    }

    setAvatarUrl(data.avatar_url);
    setAvatarStatus("Avatar actualizado.");
  }

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setBannerError(null);
    setBannerStatus(null);

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setBannerError("Formato no permitido. Usa JPG, PNG o WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setBannerError("La imagen supera el limite de 5 MB.");
      return;
    }

    setBannerUploading(true);
    const fd = new FormData();
    fd.append("file", file);

    const res = await fetch("/api/settings/banner", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    setBannerUploading(false);

    if (!res.ok) {
      setBannerError(data.error ?? "No se pudo subir el banner.");
      return;
    }

    setBannerUrl(data.header_banner_url);
    setBannerStatus("Banner de cabecera actualizado.");
  }

  async function handleSubmit(formData: FormData) {
    setStatus(null);
    setError(null);
    setSaving(true);
    const res = await updateProfileAction(formData);
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? "No se pudo guardar.");
      return;
    }
    setStatus("Perfil actualizado.");
  }

  async function handleToggleTopFf(targetId: string, nextValue: boolean) {
    setFfList((prev) =>
      prev.map((item) =>
        item.target_id === targetId ? { ...item, is_top_ff: nextValue } : item
      )
    );
    await toggleTopFfAction(targetId, nextValue);
  }

  async function handleUnblock(blockedId: string) {
    await unblockUserAction(blockedId);
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPwError(null);
    setPwStatus(null);

    if (newPassword.length < 6) {
      setPwError("La contrasena debe tener al menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("Las contrasenas no coinciden.");
      return;
    }

    setPwSaving(true);
    const supabase = createClient();
    const { error: updateErr } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setPwSaving(false);

    if (updateErr) {
      setPwError(updateErr.message || "No se pudo actualizar la contrasena.");
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setPwStatus("Contrasena actualizada.");
  }

  return (
    <div className="space-y-8">
      {/* 1. Foto de Perfil (Avatar) */}
      <section className="border border-neutral-300 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest">
          Foto de Perfil (Avatar)
        </h2>
        <div className="flex flex-wrap items-start gap-4">
          <div className="h-[100px] w-[100px] shrink-0 border border-neutral-900 bg-neutral-100">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={profile.username}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-mono text-sm font-bold text-neutral-500">
                FF
              </div>
            )}
          </div>
          <div className="flex-1 space-y-2">
            <label
              htmlFor="avatar-file"
              className="block text-xs text-neutral-700"
            >
              JPG, PNG o WebP (max. 5 MB). Se recorta a 200x200px WebP sin
              metadatos EXIF.
            </label>
            <input
              id="avatar-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={avatarUploading}
              onChange={handleAvatarUpload}
              className="w-full border border-neutral-400 bg-white p-1.5 text-xs"
            />
            {avatarUploading && (
              <p className="text-xs text-neutral-600">Procesando avatar...</p>
            )}
            {avatarError && (
              <p className="text-xs text-red-700">{avatarError}</p>
            )}
            {avatarStatus && (
              <p className="text-xs text-neutral-800">{avatarStatus}</p>
            )}
          </div>
        </div>
      </section>

      {/* 2 & 3 & 5a. Perfil, Zona Horaria, Privacidad y Tema Gold */}
      <form action={handleSubmit} className="space-y-6">
        <div className="space-y-4">
          <div>
            <label
              htmlFor="display_title"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider"
            >
              Titulo visible
            </label>
            <input
              id="display_title"
              name="display_title"
              type="text"
              maxLength={100}
              defaultValue={profile.display_title}
              className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="bio"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider"
            >
              Biografia
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={4}
              maxLength={1000}
              defaultValue={profile.bio}
              className="w-full border border-neutral-400 bg-white p-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="city"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider"
              >
                Ciudad
              </label>
              <input
                id="city"
                name="city"
                type="text"
                maxLength={80}
                defaultValue={profile.city ?? ""}
                placeholder="Santiago"
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="region"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider"
              >
                Region
              </label>
              <input
                id="region"
                name="region"
                type="text"
                maxLength={80}
                defaultValue={profile.region ?? ""}
                placeholder="RM"
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="country"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider"
              >
                Pais
              </label>
              <input
                id="country"
                name="country"
                type="text"
                maxLength={80}
                defaultValue={profile.country ?? ""}
                placeholder="Chile"
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>

          <TimezoneSelector defaultValue={profile.timezone} />
        </div>

        {/* Privacidad y Libro de Visitas */}
        <fieldset className="space-y-3 border border-neutral-300 p-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wider">
            Privacidad y Libro de Visitas
          </legend>

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              name="default_allow_comments"
              defaultChecked={profile.default_allow_comments ?? true}
            />
            Permitir comentarios por defecto en nuevas publicaciones
          </label>

          <div className="space-y-1.5 pt-1 text-xs">
            <span className="block font-semibold uppercase tracking-wider">
              Quien puede firmar el libro de visitas
            </span>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="guestbook_privacy"
                value="ALL"
                defaultChecked={(profile.guestbook_privacy ?? "ALL") === "ALL"}
              />
              Cualquier usuario registrado
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="guestbook_privacy"
                value="FF_ONLY"
                defaultChecked={profile.guestbook_privacy === "FF_ONLY"}
              />
              Solo mis F/F
            </label>
          </div>
        </fieldset>

        {/* Personalizacion Gold + Vista previa */}
        <fieldset className="space-y-4 border border-neutral-300 p-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wider">
            Tema del perfil {profile.is_gold ? "(GOLD)" : "(Solo cuentas GOLD)"}
          </legend>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <label className="text-xs">
              Fondo
              <input
                type="color"
                name="theme_bg"
                disabled={!profile.is_gold}
                value={themeBg}
                onChange={(e) => setThemeBg(e.target.value)}
                className="mt-1 block h-8 w-full cursor-pointer border border-neutral-400 disabled:opacity-40"
              />
            </label>
            <label className="text-xs">
              Cajas
              <input
                type="color"
                name="theme_box"
                disabled={!profile.is_gold}
                value={themeBox}
                onChange={(e) => setThemeBox(e.target.value)}
                className="mt-1 block h-8 w-full cursor-pointer border border-neutral-400 disabled:opacity-40"
              />
            </label>
            <label className="text-xs">
              Texto
              <input
                type="color"
                name="theme_text"
                disabled={!profile.is_gold}
                value={themeText}
                onChange={(e) => setThemeText(e.target.value)}
                className="mt-1 block h-8 w-full cursor-pointer border border-neutral-400 disabled:opacity-40"
              />
            </label>
            <label className="text-xs">
              Enlaces
              <input
                type="color"
                name="theme_link"
                disabled={!profile.is_gold}
                value={themeLink}
                onChange={(e) => setThemeLink(e.target.value)}
                className="mt-1 block h-8 w-full cursor-pointer border border-neutral-400 disabled:opacity-40"
              />
            </label>
          </div>

          <div
            className="border border-neutral-300 p-3"
            style={{ backgroundColor: themeBg, color: themeText }}
          >
            <p className="mb-2 font-mono text-[11px] uppercase">
              Vista previa de caja de perfil
            </p>
            <div
              className="border border-neutral-400 p-3 text-xs"
              style={{ backgroundColor: themeBox, color: themeText }}
            >
              <p className="font-semibold">/{profile.username}</p>
              <p className="mt-1">
                Texto de ejemplo en biografia y{" "}
                <span className="underline" style={{ color: themeLink }}>
                  enlace de contacto F/F
                </span>
                .
              </p>
            </div>
          </div>

          <div className="border-t border-neutral-300 pt-3">
            <label
              htmlFor="banner-file"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider"
            >
              Banner de cabecera {profile.is_gold ? "(1140x140px WebP)" : "(Solo cuentas GOLD)"}
            </label>
            {bannerUrl && (
              <div className="mb-2 border border-neutral-400 bg-black">
                <img
                  src={bannerUrl}
                  alt="Banner actual"
                  className="block h-[80px] w-full object-cover"
                />
              </div>
            )}
            <input
              id="banner-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={!profile.is_gold || bannerUploading}
              onChange={handleBannerUpload}
              className="w-full border border-neutral-400 bg-white p-1.5 text-xs disabled:opacity-40"
            />
            {bannerUploading && (
              <p className="mt-1 text-xs text-neutral-600">
                Procesando banner...
              </p>
            )}
            {bannerError && (
              <p className="mt-1 text-xs text-red-700">{bannerError}</p>
            )}
            {bannerStatus && (
              <p className="mt-1 text-xs text-neutral-800">{bannerStatus}</p>
            )}
          </div>
        </fieldset>

        {error && <p className="text-xs text-red-700">{error}</p>}
        {status && <p className="text-xs text-neutral-800">{status}</p>}

        <button
          type="submit"
          disabled={saving}
          className="cursor-pointer border border-neutral-900 bg-neutral-900 px-5 py-2 text-xs font-semibold uppercase tracking-widest text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Guardar cambios"}
        </button>
      </form>

      {/* 4. Gestion de Top F/F */}
      <section className="border-t border-neutral-300 pt-6">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest">
          Contactos F/F Destacados ({ffList.length})
        </h2>
        {ffList.length === 0 ? (
          <p className="text-xs text-neutral-500">
            Aun no sigues a ningun usuario en F/F.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-300 border border-neutral-300">
            {ffList.map((ff) => (
              <li
                key={ff.target_id}
                className="flex items-center justify-between px-3 py-2 text-xs"
              >
                <Link
                  href={`/${ff.username}`}
                  className="font-mono hover:underline"
                >
                  /{ff.username}
                </Link>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ff.is_top_ff}
                    onChange={(e) =>
                      handleToggleTopFf(ff.target_id, e.target.checked)
                    }
                  />
                  Top F/F
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Usuarios bloqueados */}
      <section className="border-t border-neutral-300 pt-6">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest">
          Usuarios bloqueados ({blockedUsers.length})
        </h2>
        {blockedUsers.length === 0 ? (
          <p className="text-xs text-neutral-500">
            No tienes usuarios bloqueados.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-300 border border-neutral-300">
            {blockedUsers.map((b) => (
              <li
                key={b.blocked_id}
                className="flex items-center justify-between px-3 py-2 text-xs"
              >
                <span className="font-mono">/{b.username}</span>
                <button
                  type="button"
                  onClick={() => handleUnblock(b.blocked_id)}
                  className="cursor-pointer border border-neutral-900 px-2 py-1 text-[11px] uppercase hover:bg-neutral-900 hover:text-white"
                >
                  Desbloquear
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 5b. Seguridad: Cambio de Contrasena */}
      <section className="border-t border-neutral-300 pt-6">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest">
          Seguridad - Cambiar contrasena
        </h2>
        <form onSubmit={handlePasswordChange} className="space-y-3">
          <div>
            <label
              htmlFor="new_password"
              className="mb-1 block text-xs uppercase tracking-wider"
            >
              Nueva contrasena
            </label>
            <input
              id="new_password"
              type="password"
              minLength={6}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="confirm_password"
              className="mb-1 block text-xs uppercase tracking-wider"
            >
              Confirmar contrasena
            </label>
            <input
              id="confirm_password"
              type="password"
              minLength={6}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          {pwError && <p className="text-xs text-red-700">{pwError}</p>}
          {pwStatus && <p className="text-xs text-neutral-800">{pwStatus}</p>}

          <button
            type="submit"
            disabled={pwSaving}
            className="cursor-pointer border border-neutral-900 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-widest text-neutral-900 hover:bg-neutral-900 hover:text-white disabled:opacity-50"
          >
            {pwSaving ? "Actualizando..." : "Actualizar contrasena"}
          </button>
        </form>
      </section>
    </div>
  );
}
