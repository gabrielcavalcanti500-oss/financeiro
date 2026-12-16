"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";

type Props = ComponentProps<"input"> & { label: string; error?: string };

export function AuthField({ label, error, type = "text", ...props }: Props) {
    const [show, setShow] = useState(false);
    const isPassword = type === "password";

    return (
        <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</label>
            <div className="relative">
                <input
                    {...props}
                    type={isPassword && show ? "text" : type}
                    className={`mt-1.5 w-full rounded-xl border bg-gray-50 px-3.5 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:bg-white focus:ring-2 dark:bg-gray-950 dark:focus:bg-gray-950 ${error
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                        : "border-gray-200 focus:border-green-600 focus:ring-green-600/20 dark:border-gray-700"
                        } ${isPassword ? "pr-11" : ""}`}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShow((s) => !s)}
                        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-300"
                    >
                        {show ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                    </button>
                )}
            </div>
            {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
        </div>
    );
}