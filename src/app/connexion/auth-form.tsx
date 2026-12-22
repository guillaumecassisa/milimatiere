"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authEnabled, supabaseBrowser } from "@/lib/auth/client";

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const router = useRouter();
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!authEnabled()) return setMsg({ ok: false, t: "L'authentification sera active dès la mise en service de la base de données." });
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email")), password = String(fd.get("password") ?? "");
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    const origin = window.location.origin;
    // retour vers la page demandée (chemin interne uniquement, pas de redirection externe)
    const suite = new URLSearchParams(window.location.search).get("suite");
    const next = suite && /^\/(?!\/)[A-Za-z0-9\-\/_?=&]*$/.test(suite) ? suite : "/compte";
    const r =
      mode === "login" ? await sb.auth.signInWithPassword({ email, password })
      : mode === "signup" ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}${next}` } })
      : await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/compte?reinitialisation=1` });
    setBusy(false);
    if (r.error) return setMsg({ ok: false, t: r.error.message });
    if (mode === "login") return router.push(next);
    setMsg({ ok: true, t: mode === "signup" ? "Vérifiez votre boîte mail pour confirmer votre adresse." : "Un lien de réinitialisation vous a été envoyé." });
  };
  return (
    <div className="card p-8">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-sand p-1 text-sm font-semibold">
        <button onClick={() => setMode("login")} className={`rounded-lg py-2 ${mode === "login" ? "bg-white shadow" : ""}`}>Connexion</button>
        <button onClick={() => setMode("signup")} className={`rounded-lg py-2 ${mode === "signup" ? "bg-white shadow" : ""}`}>Inscription</button>
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><label className="label">E-mail</label><input name="email" type="email" required className="input" autoComplete="email" /></div>
        {mode !== "reset" && <div><label className="label">Mot de passe</label><input name="password" type="password" required minLength={mode === "signup" ? 10 : 1} className="input" autoComplete={mode === "signup" ? "new-password" : "current-password"} />{mode === "signup" && <p className="mt-1 text-xs text-black/65">10 caractères minimum.</p>}</div>}
        {msg && <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-kaki/10 text-kaki-dark" : "bg-red-50 text-red-700"}`}>{msg.t}</p>}
        <button className="btn btn-orange w-full" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}{mode === "login" ? "Se connecter" : mode === "signup" ? "Créer mon compte" : "Envoyer le lien"}</button>
      </form>
      <button onClick={() => setMode(mode === "reset" ? "login" : "reset")} className="mt-4 text-sm text-black/65 hover:text-orange">{mode === "reset" ? "← Retour à la connexion" : "Mot de passe oublié ?"}</button>
    </div>
  );
}
