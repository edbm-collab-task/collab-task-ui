import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/useAuth";
import Logo from "@/assets/logo.png";
import { useTheme } from "@/contexts/ThemeContext";

/** Connexion intégrée au mode IA : après succès, l'utilisateur reste sur /ia. */
export default function IaLoginForm() {
    const { login } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function onSubmit(e: FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await login({ email, password });
            // Compte au mot de passe temporaire : même règle que le login classique.
            if (res.firstLogin) navigate("/admin/users/change-pwd", { replace: true });
        } catch {
            toast.error("Veuillez vérifier vos identifiants.");
        } finally {
            setSubmitting(false);
        }
    }

    const field =
        "w-full rounded-xl border border-primary/20 bg-white px-4 py-3 text-gray-900 outline-none placeholder:text-gray-400 focus:border-accent dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400";

    return (
        <div className="relative flex h-full items-center justify-center p-6">
            <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Activer le mode clair" : "Activer le mode sombre"}
                title={theme === "dark" ? "Mode clair" : "Mode sombre"}
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl border border-primary/10 bg-white text-primary shadow-sm transition hover:bg-secondary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
            >
                {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <form onSubmit={onSubmit} className="w-full max-w-sm rounded-3xl border border-transparent bg-white p-8 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                <img src={Logo} alt="Logo" className="mx-auto mb-4 h-20 w-20 object-contain" />
                <h2 className="text-center text-2xl font-bold text-primary dark:text-slate-100">Connexion</h2>
                <p className="mb-6 mt-1 text-center text-sm text-gray-500 dark:text-slate-300">
                    Connectez-vous pour utiliser l'assistant IA
                </p>
                <div className="space-y-3">
                    <input
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={field}
                    />
                    <input
                        type="password"
                        required
                        autoComplete="current-password"
                        placeholder="Mot de passe"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={field}
                    />
                </div>
                <button
                    type="submit"
                    disabled={submitting}
                    className="mt-5 w-full rounded-xl bg-primary py-3 font-semibold text-white transition hover:bg-accent disabled:opacity-60"
                >
                    {submitting ? "Connexion..." : "Se connecter"}
                </button>
                <div className="mt-4 text-right">
                    <Link to="/reccuperation-comptes" className="text-sm font-medium text-accent hover:underline">
                        Mot de passe oublié ?
                    </Link>
                </div>
            </form>
        </div>
    );
}
