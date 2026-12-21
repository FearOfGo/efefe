"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { createClient } from "@/lib/supabase/client";

const USERNAME_RE = /^[a-z0-9_]{3,30}$/;

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const normalizedUsername = username.trim().toLowerCase();
    if (!USERNAME_RE.test(normalizedUsername)) {
      setError(
        "El nombre de usuario debe tener entre 3 y 30 caracteres (a-z, 0-9, _)."
      );
      return;
    }

    setLoading(true);
    const supabase = createClient();

    const { data: existingUser } = await supabase
      .from("users")
      .select("id")
      .eq("username", normalizedUsername)
      .maybeSingle();

    if (existingUser) {
      setError("Ese nombre de usuario ya está en uso.");
      setLoading(false);
      return;
    }

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (signUpError || !signUpData.user) {
      setError(signUpError?.message || "No se pudo crear la cuenta.");
      setLoading(false);
      return;
    }

    const profileRes = await fetch("/api/auth/register-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: signUpData.user.id,
        username: normalizedUsername,
        email: email.trim(),
      }),
    });

    if (!profileRes.ok) {
      const profileJson = await profileRes.json().catch(() => ({}));
      setError(
        profileJson.error || "Cuenta creada, pero falló el registro de perfil."
      );
      setLoading(false);
      return;
    }

    router.push(`/${normalizedUsername}`);
    router.refresh();
  }

  return (
    <AuthShell
      title="Crear cuenta"
      headline="Empieza con una foto."
      footer={
        <>
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="link">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="username" className="label">
            Nombre de usuario
          </label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="field"
            placeholder="mi_usuario"
            aria-describedby="username-hint"
          />
          <p id="username-hint" className="mt-1.5 text-sm text-muted">
            Tu página será /{username.trim().toLowerCase() || "mi_usuario"}
          </p>
        </div>
        <div>
          <label htmlFor="email" className="label">
            Correo electrónico
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
            placeholder="usuario@ejemplo.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="label">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            minLength={6}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
            aria-describedby="password-hint"
          />
          <p id="password-hint" className="mt-1.5 text-sm text-muted">
            Mínimo 6 caracteres.
          </p>
        </div>
        {error && (
          <p role="alert" className="notice notice-error">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="btn btn-ink w-full"
        >
          {loading ? "Creando..." : "Crear cuenta"}
        </button>
      </form>
    </AuthShell>
  );
}
