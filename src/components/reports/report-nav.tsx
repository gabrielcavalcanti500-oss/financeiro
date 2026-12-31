import Link from "next/link";
import {
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "@/components/ui/icons";
import { currentYearMonth, monthLabel, shiftMonth } from "@/lib/finance/dates";

export type ReportKind = "mensal" | "anual";

function href(kind: ReportKind, year: number, month: number) {
  return kind === "mensal"
    ? `/relatorios?tipo=mensal&ano=${year}&mes=${month}`
    : `/relatorios?tipo=anual&ano=${year}`;
}

export function ReportNav({
  kind,
  year,
  month,
}: {
  kind: ReportKind;
  year: number;
  month: number;
}) {
  const now = currentYearMonth();
  const isCurrent =
    kind === "mensal" ? year === now.year && month === now.month : year === now.year;

  const prev = kind === "mensal" ? shiftMonth(year, month, -1) : { year: year - 1, month };
  const next = kind === "mensal" ? shiftMonth(year, month, 1) : { year: year + 1, month };
  const label = kind === "mensal" ? monthLabel(year, month) : String(year);

  const arrow =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 active:scale-95 dark:text-gray-300 dark:hover:bg-gray-800";
  const tab = (active: boolean) =>
    `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${active
      ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-50"
      : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
    }`;

  return (
    <div className="animate-fade-up flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800 lg:w-64">
        <Link
          href={href("mensal", year, month)}
          aria-current={kind === "mensal" ? "page" : undefined}
          className={tab(kind === "mensal")}
        >
          <CalendarDays className="h-4 w-4" />
          Mensal
        </Link>
        <Link
          href={href("anual", year, month)}
          aria-current={kind === "anual" ? "page" : undefined}
          className={tab(kind === "anual")}
        >
          <CalendarRange className="h-4 w-4" />
          Anual
        </Link>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-2xl border border-gray-200/80 bg-white p-1.5 shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:justify-start">
        <Link href={href(kind, prev.year, prev.month)} className={arrow} aria-label="Período anterior">
          <ChevronLeft className="h-5 w-5" />
        </Link>

        <p className="min-w-0 flex-1 truncate px-2 text-center font-semibold lg:min-w-36 lg:flex-none">
          {label}
        </p>

        <Link href={href(kind, next.year, next.month)} className={arrow} aria-label="Próximo período">
          <ChevronRight className="h-5 w-5" />
        </Link>

        {!isCurrent && (
          <Link
            href={kind === "mensal" ? href("mensal", now.year, now.month) : href("anual", now.year, now.month)}
            className="ml-1 inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-600/10 px-3 py-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-600/15 active:scale-95 dark:bg-brand-500/15 dark:text-brand-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {kind === "mensal" ? "Mês atual" : "Ano atual"}
          </Link>
        )}
      </div>
    </div>
  );
}
