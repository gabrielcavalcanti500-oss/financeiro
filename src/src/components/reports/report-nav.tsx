import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthLabel, shiftMonth } from "@/lib/finance/dates";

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
  const prev = kind === "mensal" ? shiftMonth(year, month, -1) : { year: year - 1, month };
  const next = kind === "mensal" ? shiftMonth(year, month, 1) : { year: year + 1, month };
  const label = kind === "mensal" ? monthLabel(year, month) : String(year);

  const arrow =
    "flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 active:scale-95 dark:text-gray-300 dark:hover:bg-gray-800";
  const tab = (active: boolean) =>
    `rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition ${active
      ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-50"
      : "text-gray-600 dark:text-gray-400"
    }`;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800">
        <Link href={href("mensal", year, month)} className={tab(kind === "mensal")}>
          Mensal
        </Link>
        <Link href={href("anual", year, month)} className={tab(kind === "anual")}>
          Anual
        </Link>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-gray-200/80 bg-white p-1.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <Link href={href(kind, prev.year, prev.month)} className={arrow} aria-label="Período anterior">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <p className="font-semibold">{label}</p>
        <Link href={href(kind, next.year, next.month)} className={arrow} aria-label="Próximo período">
          <ChevronRight className="h-5 w-5" />
        </Link>
      </div>
    </div>
  );
}