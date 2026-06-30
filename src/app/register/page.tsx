"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthShell, Field } from "../login/page";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Registrazione fallita.");
      setLoading(false);
      return;
    }
    // Login automatico dopo la registrazione
    await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    router.push("/");
    router.refresh();
  }

  return (
    <AuthShell title="Crea il tuo universo">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Nome" type="text" value={name} onChange={setName} />
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
        />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
        />
        {error && <p className="text-sm text-rose-400">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-cyan-500/90 py-2.5 font-medium text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
        >
          {loading ? "Creazione…" : "Registrati"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        Hai già un account?{" "}
        <Link href="/login" className="text-cyan-400 hover:underline">
          Accedi
        </Link>
      </p>
    </AuthShell>
  );
}
