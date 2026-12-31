"use client";

import { Check, Palette } from "@/components/ui/icons";

export const PALETTE = [
    "#ef4444",
    "#f97316",
    "#eab308",
    "#22c55e",
    "#16a34a",
    "#06b6d4",
    "#3b82f6",
    "#6366f1",
    "#8b5cf6",
    "#ec4899",
    "#64748b",
];

export function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
    const current = value.toLowerCase();

    return (
        <div className="flex flex-wrap items-center gap-2">
            {PALETTE.map((c) => {
                const selected = current === c;
                return (
                    <button
                        key={c}
                        type="button"
                        onClick={() => onChange(c)}
                        aria-label={`Cor ${c}`}
                        aria-pressed={selected}
                        className={`flex h-8 w-8 items-center justify-center rounded-full transition active:scale-90 ${selected ? "ring-2 ring-gray-900 ring-offset-2 dark:ring-gray-100 dark:ring-offset-gray-900" : ""
                            }`}
                        style={{ backgroundColor: c }}
                    >
                        {selected && <Check className="h-4 w-4 text-white" strokeWidth={3} />}
                    </button>
                );
            })}

            {/* Qualquer outra cor (o seletor nativo fica invisível sobre o botão) */}
            <label
                title="Outra cor"
                className="relative flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-gray-400 text-gray-500"
            >
                <Palette className="h-4 w-4" />
                <input
                    type="color"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    aria-label="Escolher outra cor"
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
            </label>
        </div>
    );
}