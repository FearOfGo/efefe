"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { toggleTopFfAction, updateProfileAction } from "@/app/actions/settings";
import { unblockUserAction } from "@/app/actions/social";
import { Avatar } from "./Avatar";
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

const SECTIONS = [
  { id: "foto", label: "Foto de perfil" },
  { id: "perfil", label: "Perfil" },
  { id: "firmas", label: "Firmas" },
  { id: "colores", label: "Colores y banner" },
  { id: "contactos", label: "Top F/F" },
  { id: "bloqueados", label: "Bloqueados" },
  { id: "clave", label: "Contraseña" },
];

const PRIVACY_OPTIONS = [
  { value: "ALL", label: "Cualquier persona con cuenta" },
  { value: "FF_ONLY", label: "Solo mis F/F" },
];

function Section({
  id,
  title,
  hint,
  children,
}: {
  id: string;
  title: React.ReactNode;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className="scroll-mt-24 border-t-2 border-body pt-5"
    >
      <h2 id={`${id}-titulo`} className="display text-xl">
        {title}
      </h2>
      {hint && <p className="mt-1.5 text-muted">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Feedback({ error, ok }: { error: string | null; ok: string | null }) {
  if (error) {
    return (
      <p role="alert" className="notice notice-error">
        {error}
      </p>
    );
  }
  if (ok) {
    return (
      <p role="status" className="notice notice-ok">
        {ok}
      </p>
    );
  }
  return null;
}

function FileButton({
  id,
  label,
  busy,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  busy: boolean;
  disabled?: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const off = busy || disabled;
  return (
    <span className="relative inline-block">
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={off}
        onChange={onChange}
        className="peer sr-only"
      />
      <label
        htmlFor={id}
        className={`btn btn-line peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink ${
          off ? "pointer-events-none opacity-50" : ""
        }`}
      >
        {busy ? "Subiendo..." : label}
      </label>
    </span>
  );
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
      setAvatarError("La imagen supera el límite de 5 MB.");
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
      setBannerError("La imagen supera el límite de 5 MB.");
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
      setPwError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("Las contraseñas no coinciden.");
      return;
    }

    setPwSaving(true);
    const supabase = createClient();
    const { error: updateErr } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setPwSaving(false);

    if (updateErr) {
      setPwError(updateErr.message || "No se pudo actualizar la contraseña.");
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setPwStatus("Contraseña actualizada.");
  }

  const colors = [
    { name: "theme_bg", label: "Fondo", value: themeBg, set: setThemeBg },
    { name: "theme_box", label: "Cajas", value: themeBox, set: setThemeBox },
    { name: "theme_text", label: "Texto", value: themeText, set: setThemeText },
    { name: "theme_link", label: "Enlaces", value: themeLink, set: setThemeLink },
  ];

  return (
    <div className="gap-14 lg:grid lg:grid-cols-[180px_minmax(0,1fr)]">
      <nav
        aria-label="Secciones de ajustes"
        className="hidden self-start lg:sticky lg:top-24 lg:block"
      >
        <ul>
          {SECTIONS.map((sec) => (
            <li key={sec.id}>
              <a
                href={`#${sec.id}`}
                className="block py-2 text-muted transition-[color,transform] duration-200 ease-snap hover:translate-x-1 hover:text-body"
              >
                {sec.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-12">
        <Section id="foto" title="Foto de perfil">
          <div className="flex flex-wrap items-center gap-5">
            <Avatar
              key={avatarUrl}
              src={avatarUrl}
              username={profile.username}
              className="pop h-28 w-28 text-3xl"
            />
            <div className="min-w-0 flex-1 basis-56 space-y-3">
              <FileButton
                id="avatar-file"
                label="Cambiar foto"
                busy={avatarUploading}
                onChange={handleAvatarUpload}
              />
              <p className="text-sm text-muted">
                JPG, PNG o WebP, máximo 5 MB. Se recorta en cuadrado.
              </p>
              <Feedback error={avatarError} ok={avatarStatus} />
            </div>
          </div>
        </Section>

        <form action={handleSubmit} className="space-y-12">
          <Section id="perfil" title="Perfil">
            <div className="space-y-5">
                <div>
                  <label htmlFor="display_title" className="label">
                    Título visible
                  </label>
                  <input
                    id="display_title"
                    name="display_title"
                    type="text"
                    maxLength={100}
                    defaultValue={profile.display_title}
                    className="field"
                  />
                </div>
              <div>
                <label htmlFor="bio" className="label">
                  Acerca de ti
                </label>
                <textarea
                  id="bio"
                  name="bio"
                  rows={5}
                  maxLength={1000}
                  defaultValue={profile.bio}
                  className="field"
                />
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-3">
                <div>
                  <label htmlFor="city" className="label">
                    Ciudad
                  </label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    maxLength={80}
                    defaultValue={profile.city ?? ""}
                    placeholder="Santiago"
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor="region" className="label">
                    Región
                  </label>
                  <input
                    id="region"
                    name="region"
                    type="text"
                    maxLength={80}
                    defaultValue={profile.region ?? ""}
                    placeholder="Metropolitana"
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor="country" className="label">
                    País
                  </label>
                  <input
                    id="country"
                    name="country"
                    type="text"
                    maxLength={80}
                    defaultValue={profile.country ?? ""}
                    placeholder="Chile"
                    className="field"
                  />
                </div>
              </div>
              <TimezoneSelector defaultValue={profile.timezone} />
            </div>
          </Section>

          <Section id="firmas" title="Firmas">
            <fieldset>
              <legend className="label">Quién puede firmar tu libro</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {PRIVACY_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border-2 border-line-strong p-4 font-medium transition-colors duration-200 hover:border-body has-[:checked]:border-body has-[:checked]:bg-panel"
                  >
                    <input
                      type="radio"
                      name="guestbook_privacy"
                      value={opt.value}
                      defaultChecked={
                        (profile.guestbook_privacy ?? "ALL") === opt.value
                      }
                      className="check"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                name="default_allow_comments"
                defaultChecked={profile.default_allow_comments ?? true}
                className="check"
              />
              Recibir firmas en mis fotos nuevas
            </label>
          </Section>

          <Section
            id="colores"
            title={
              <span className="flex items-center gap-3">
                Colores y banner <span className="gold font-sans">Gold</span>
              </span>
            }
            hint={
              profile.is_gold
                ? "Así verán tu perfil quienes te visiten."
                : "Solo las cuentas Gold pueden personalizar su perfil."
            }
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {colors.map((c) => (
                <label key={c.name} className="font-medium">
                  {c.label}
                  <input
                    type="color"
                    name={c.name}
                    disabled={!profile.is_gold}
                    value={c.value}
                    onChange={(e) => c.set(e.target.value)}
                    className="mt-1.5 block h-12 w-full cursor-pointer rounded-lg border-2 border-line-strong bg-page p-1 disabled:cursor-not-allowed disabled:opacity-40"
                  />
                </label>
              ))}
            </div>

            <div
              className="ff-theme mt-5 rounded-lg border-2 border-line-strong p-5"
              style={
                {
                  "--ff-bg": themeBg,
                  "--ff-box": themeBox,
                  "--ff-text": themeText,
                  "--ff-link": themeLink,
                } as React.CSSProperties
              }
            >
              <p className="display break-all text-xl">{profile.username}</p>
              <p className="mt-3 rounded-lg bg-panel p-4">
                Así se lee tu perfil, con un{" "}
                <span className="link">enlace de ejemplo</span>.
              </p>
            </div>

            <div className="mt-6 space-y-3">
              <p className="text-[0.9375rem] font-semibold">Banner</p>
              {bannerUrl && (
                <img
                  key={bannerUrl}
                  src={bannerUrl}
                  alt="Tu banner actual"
                  className="develop block h-24 w-full rounded-lg object-cover"
                />
              )}
              <FileButton
                id="banner-file"
                label={bannerUrl ? "Cambiar banner" : "Subir banner"}
                busy={bannerUploading}
                disabled={!profile.is_gold}
                onChange={handleBannerUpload}
              />
              <p className="text-sm text-muted">
                Se recorta a 1140 x 140 px. Máximo 5 MB.
              </p>
              <Feedback error={bannerError} ok={bannerStatus} />
            </div>
          </Section>

          <div className="space-y-4">
            <Feedback error={error} ok={status} />
            <button
              type="submit"
              disabled={saving}
              className="btn btn-ink min-h-12 w-full sm:w-auto"
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>

        <Section
          id="contactos"
          title="Top F/F"
          hint="Los contactos que destaques aparecen primero en tu perfil."
        >
          {ffList.length === 0 ? (
            <p>
              Aún no agregas a nadie.{" "}
              <Link href="/explorar" className="link">
                Explorar perfiles
              </Link>
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {ffList.map((ff) => (
                <li
                  key={ff.target_id}
                  className="flex min-h-12 items-center justify-between gap-4"
                >
                  <Link
                    href={`/${ff.username}`}
                    className="truncate font-semibold hover:underline"
                  >
                    {ff.username}
                  </Link>
                  <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-3">
                    Destacar
                    <input
                      type="checkbox"
                      checked={ff.is_top_ff}
                      onChange={(e) =>
                        handleToggleTopFf(ff.target_id, e.target.checked)
                      }
                      aria-label={`Destacar a ${ff.username}`}
                      className="check"
                    />
                  </label>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="bloqueados" title="Bloqueados">
          {blockedUsers.length === 0 ? (
            <p className="text-muted">No tienes a nadie bloqueado.</p>
          ) : (
            <ul className="divide-y divide-line">
              {blockedUsers.map((b) => (
                <li
                  key={b.blocked_id}
                  className="flex items-center justify-between gap-4 py-2"
                >
                  <span className="truncate font-semibold">{b.username}</span>
                  <button
                    type="button"
                    onClick={() => handleUnblock(b.blocked_id)}
                    className="btn btn-line"
                  >
                    Desbloquear
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="clave" title="Contraseña">
          <form onSubmit={handlePasswordChange} className="max-w-md space-y-5">
            <div>
              <label htmlFor="new_password" className="label">
                Nueva contraseña
              </label>
              <input
                id="new_password"
                type="password"
                minLength={6}
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="confirm_password" className="label">
                Repite la contraseña
              </label>
              <input
                id="confirm_password"
                type="password"
                minLength={6}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="field"
              />
            </div>
            <Feedback error={pwError} ok={pwStatus} />
            <button type="submit" disabled={pwSaving} className="btn btn-line">
              {pwSaving ? "Cambiando..." : "Cambiar contraseña"}
            </button>
          </form>
        </Section>
      </div>
    </div>
  );
}
