"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
      setError("Ese nombre de usuario ya esta en uso.");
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
        profileJson.error || "Cuenta creada, pero fallo el registro de perfil."
      );
      setLoading(false);
      return;
    }

    router.push(`/${normalizedUsername}`);
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0A0A0A] px-4 text-white">
      <div className="w-full max-w-sm border border-neutral-800 bg-black p-6">
        <div className="mb-6 flex items-center gap-3 border-b border-neutral-800 pb-4">
          <Link
            href="/"
            className="flex h-8 w-8 items-center justify-center border border-white font-mono text-xs font-bold"
          >
            FF
          </Link>
          <h1 className="text-sm font-semibold uppercase tracking-widest">
            Crear cuenta
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="username"
              className="mb-1 block text-xs uppercase tracking-wider text-neutral-400"
            >
              Usuario (URL)
            </label>
            <input
              id="username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full border border-neutral-700 bg-neutral-950 px-3 py-2 font-mono text-sm text-white focus:border-white focus:outline-none"
              placeholder="mi_usuario"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-xs uppercase tracking-wider text-neutral-400"
            >
              Correo electronico
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-white focus:outline-none"
              placeholder="usuario@ejemplo.com"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-xs uppercase tracking-wider text-neutral-400"
            >
              Contrasena (min. 6 caracteres)
            </label>
            <input
              id="password"
              type="password"
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-white focus:outline-none"
              placeholder="********"
            />
          </div>

          {error && (
            <p className="border border-red-700 bg-red-950/40 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer border border-white bg-white py-2 text-xs font-semibold uppercase tracking-widest text-black hover:bg-neutral-200 disabled:opacity-50"
          >
            {loading ? "Creando..." : "Registrar"}
          </button>
        </form>

        <p className="mt-5 border-t border-neutral-800 pt-4 text-xs text-neutral-400">
          Ya tienes cuenta?{" "}
          <Link href="/login" className="text-white underline">
            Iniciar sesion
          </Link>
        </p>
      </div>
    </main>
  );
}
