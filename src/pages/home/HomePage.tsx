import { Link } from "react-router-dom";
import { BarChart3, Moon, Sparkles, Sun } from "lucide-react";
import useAuth from "@/hooks/useAuth";
import { useTheme } from "@/contexts/ThemeContext";
import Logo from "@/assets/logo.png";

const APP_NAME: string = import.meta.env.VITE_APP_NAME ?? "CollaB Tasks";

/** Accueil : choix entre le mode IA et le mode Analytique (application existante). */
export default function HomePage() {
    const { user } = useAuth();
    const { theme, toggleTheme } = useTheme();

    const card =
        "group flex flex-col items-center rounded-3xl border border-transparent bg-white p-10 text-center shadow-lg transition hover:-translate-y-1 hover:shadow-2xl dark:border-slate-700 dark:bg-slate-800";

    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center bg-bg p-6 dark:bg-slate-950">
            <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Activer le mode clair" : "Activer le mode sombre"}
                title={theme === "dark" ? "Mode clair" : "Mode sombre"}
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl border border-primary/10 bg-white text-primary shadow-sm transition hover:bg-secondary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
            >
                {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <img src={Logo} alt="Logo" className="mb-4 h-24 w-24 object-contain" />
            <h1 className="text-3xl font-bold text-primary dark:text-slate-100">{APP_NAME}</h1>
            <p className="mb-10 mt-2 text-gray-500 dark:text-slate-400">Choisissez votre mode de travail</p>

            <div className="grid w-full max-w-3xl gap-6 md:grid-cols-2">
                <Link to="/ia" className={card}>
                    <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white transition group-hover:bg-accent">
                        <Sparkles size={30} />
                    </span>
                    <h2 className="text-xl font-bold text-primary dark:text-slate-100">Mode IA</h2>
                    <p className="mt-2 text-sm leading-relaxed text-gray-500 dark:text-slate-300">
                        Discutez avec l'assistant : interrogez vos projets et lancez des actions en langage naturel.
                    </p>
                </Link>

                {/* Non connecté : écran de connexion existant. Déjà connecté : directement l'application. */}
                <Link to={user ? "/admin" : "/login"} className={card}>
                    <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white transition group-hover:bg-accent">
                        <BarChart3 size={30} />
                    </span>
                    <h2 className="text-xl font-bold text-primary dark:text-slate-100">Mode Analytique</h2>
                    <p className="mt-2 text-sm leading-relaxed text-gray-500 dark:text-slate-300">
                        Accédez au tableau de bord, aux projets, aux tâches et aux rapports.
                    </p>
                </Link>
            </div>
        </div>
    );
}
