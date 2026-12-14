import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { BarChart3, LogOut, Moon, SquarePen, Sun } from "lucide-react";
import useAuth from "@/hooks/useAuth";
import ChatView from "@/components/ia/ChatView";
import IaLoginForm from "@/components/ia/IaLoginForm";
import Logo from "@/assets/logo.png";
import { useTheme } from "@/contexts/ThemeContext";

/** Mode IA : page indépendante, accessible depuis l'accueil (/). */
export default function IaPage() {
    const { user, loading, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    // Changer la clé remonte le chat : nouvelle conversation vide.
    const [chatKey, setChatKey] = useState(0);

    if (!loading && user?.firstLogin) {
        return <Navigate to="/admin/users/change-pwd" replace />;
    }

    async function onLogout() {
        await logout();
        navigate("/", { replace: true });
    }

    const headerButton =
        "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-primary transition hover:bg-secondary dark:text-slate-200 dark:hover:bg-slate-700";

    return (
        <div className="flex h-screen flex-col bg-bg dark:bg-slate-950">
            <header className="flex h-14 shrink-0 items-center justify-between border-b border-primary/10 bg-white px-4 dark:border-slate-700 dark:bg-slate-900">
                <Link to="/" className="flex items-center gap-2">
                    <img src={Logo} alt="Logo" className="h-8 w-8 object-contain" />
                    <span className="font-bold text-primary">Assistant IA</span>
                </Link>

                <nav className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={theme === "dark" ? "Activer le mode clair" : "Activer le mode sombre"}
                        title={theme === "dark" ? "Mode clair" : "Mode sombre"}
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-primary transition hover:bg-secondary dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                    </button>
                    {user && (
                        <>
                        <button type="button" onClick={() => setChatKey((k) => k + 1)} className={headerButton}>
                            <SquarePen size={16} />
                            <span className="hidden sm:inline">Nouvelle conversation</span>
                        </button>
                        <Link to="/admin" className={headerButton}>
                            <BarChart3 size={16} />
                            <span className="hidden sm:inline">Mode Analytique</span>
                        </Link>
                        <button type="button" onClick={() => void onLogout()} className={headerButton}>
                            <LogOut size={16} />
                            <span className="hidden sm:inline">Déconnexion</span>
                        </button>
                        </>
                    )}
                </nav>
            </header>

            <main className="min-h-0 flex-1">
                {loading ? (
                    <div className="flex h-full items-center justify-center text-primary">Chargement...</div>
                ) : user ? (
                    <ChatView key={chatKey} firstname={user.firstname} />
                ) : (
                    <IaLoginForm />
                )}
            </main>
        </div>
    );
}
