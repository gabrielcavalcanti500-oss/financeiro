import type { ReactNode } from "react";

/** Cartão de destaque dos relatórios, no mesmo visual escuro do hero do Início. */
export function ReportHero({
  label,
  value,
  positive,
  badge,
  footer,
}: {
  label: string;
  value: string;
  positive: boolean;
  badge?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section
      className={`animate-fade-up relative overflow-hidden rounded-3xl p-5 text-white shadow-xl shadow-black/10 ring-1 ring-white/10 sm:p-6 ${positive
        ? "bg-linear-to-br from-teal-600 via-teal-700 to-cyan-950"
        : "bg-linear-to-br from-rose-600 via-rose-700 to-red-950"
        }`}
    >
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-10 h-56 w-56 rounded-full bg-black/10 blur-2xl" />

      <div className="relative">
        <p className="text-sm font-medium text-white/75">{label}</p>
        <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{value}</p>

        {badge && <div className="mt-3 flex flex-wrap items-center gap-2">{badge}</div>}

        {footer && <div className="mt-5 border-t border-white/15 pt-4">{footer}</div>}
      </div>
    </section>
  );
}
