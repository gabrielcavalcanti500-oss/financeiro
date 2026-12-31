"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "@/components/ui/icons";

type Theme = "system" | "light" | "dark";

const OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
    { value: "system", label: "Sistema", icon: Monitor },
    { value: "light", label: "Claro", icon: Sun },
    { value: "dark", label: "Escuro", icon: Moon },
];

function apply(theme: Theme) {
    const dark =
        theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    // As barras do celular acompanham o tema escolhido.
    const color = dark ? "#0a1120" : "#f4f8fd";
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", color));
}

export function ThemeToggle() {
    const [theme, setTheme] = useState<Theme>("system");

    useEffect(() => {
        try {
            const saved = localStorage.getItem("theme");
            if (saved === "light" || saved === "dark") {
                apply(saved);
                // eslint-disable-next-line react-hooks/set-state-in-effect
                setTheme(saved);
            }
        } catch {
            // sem acesso ao armazenamento: segue o sistema
        }
    }, []);

    // No modo "Sistema", acompanha a troca de tema do aparelho em tempo real.
    useEffect(() => {
        if (theme !== "system") return;
        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const onChange = () => apply("system");
        media.addEventListener("change", onChange);
        return () => media.removeEventListener("change", onChange);
    }, [theme]);

    function choose(next: Theme) {
        setTheme(next);
        try {
            if (next === "system") localStorage.removeItem("theme");
            else localStorage.setItem("theme", next);
        } catch {
            // ignora: a escolha vale só até recarregar
        }
        apply(next);
    }

    return (
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800">
            {OPTIONS.map(({ value, label, icon: Icon }) => (
                <button
                    key={value}
                    type="button"
                    onClick={() => choose(value)}
                    aria-pressed={theme === value}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-sm font-semibold transition ${theme === value
                        ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-50"
                        : "text-gray-600 dark:text-gray-400"
                        }`}
                >
                    <Icon className="h-4 w-4" />
                    {label}
                </button>
            ))}
        </div>
    );
}