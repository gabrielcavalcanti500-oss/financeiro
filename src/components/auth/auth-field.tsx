"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "@/components/ui/icons";

type Props = ComponentProps<"input"> & { label: string; error?: string };

export function AuthField({ label, error, type = "text", ...props }: Props) {
    const [show, setShow] = useState(false);
    const isPassword = type === "password";

    return (
        <div>
            <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-gray-400">
                {label}
            </label>
            <div className="relative">
                <input
                    {...props}
                    type={isPassword && show ? "text" : type}
                    className={`mt-1.5 w-full rounded-2xl border bg-white/80 px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-4 dark:bg-white/[0.04] dark:text-gray-50 dark:focus:bg-white/[0.06] ${error
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
                        : "border-slate-200/80 focus:border-brand-500 focus:ring-brand-500/15 dark:border-white/10 dark:focus:border-brand-400"
                        } ${isPassword ? "pr-11" : ""}`}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShow((s) => !s)}
                        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/5 dark:hover:text-gray-300"
                    >
                        {show ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                    </button>
                )}
            </div>
            {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
        </div>
    );
}
