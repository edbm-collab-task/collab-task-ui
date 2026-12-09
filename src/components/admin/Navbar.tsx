import { Menu, Moon, Sun } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import UserDropdown from "../user/UserDropdown";
import NotificationBell from "../notification/NotificationBell";

interface Props {
    toggleSidebar: () => void;
}

export default function Navbar({ toggleSidebar }: Props) {
    const { theme, toggleTheme } = useTheme();

    return (
        <header className="flex h-20 w-full items-center justify-between border-none bg-primary px-6 shadow-sm">
            <div className="flex items-center">
                <button
                    onClick={toggleSidebar}
                    className="rounded-lg p-2 text-secondary transition hover:bg-secondary hover:text-primary lg:hidden"
                >
                    <Menu size={25} />
                </button>
            </div>

            <div className="ml-auto flex items-center gap-2 text-secondary">
                <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={
                        theme === "dark"
                            ? "Activer le mode clair"
                            : "Activer le mode sombre"
                    }
                    className="rounded-lg p-2 text-secondary transition hover:bg-secondary hover:text-primary"
                >
                    {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
                </button>
                <NotificationBell />
                <UserDropdown />
            </div>
        </header>
    );
}