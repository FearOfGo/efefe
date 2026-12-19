"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError("Credenciales invalidas.");
      setLoading(false);
      return;
    }

    router.push("/recientes");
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
            Iniciar sesion
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
              Contrasena
            </label>
            <input
              id="password"
              type="password"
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
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="mt-5 border-t border-neutral-800 pt-4 text-xs text-neutral-400">
          Sin cuenta?{" "}
          <Link href="/register" className="text-white underline">
            Crear cuenta
          </Link>
        </p>
      </div>
    </main>
  );
}
