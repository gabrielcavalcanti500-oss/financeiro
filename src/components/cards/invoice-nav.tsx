import Link from "next/link";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";
import { monthLabel, shiftMonth } from "@/lib/finance/dates";

export function InvoiceNav({ cardId, year, month }: { cardId: string; year: number; month: number }) {
  const prev = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);

  const arrow =
    "flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 active:scale-95 dark:text-gray-300 dark:hover:bg-gray-800";

  return (
    <div className="flex items-center justify-between rounded-2xl border border-gray-200/80 bg-white p-1.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <Link href={`/cartoes/${cardId}?ano=${prev.year}&mes=${prev.month}`} className={arrow} aria-label="Fatura anterior">
        <ChevronLeft className="h-5 w-5" />
      </Link>
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Fatura</p>
        <p className="font-semibold">{monthLabel(year, month)}</p>
      </div>
      <Link href={`/cartoes/${cardId}?ano=${next.year}&mes=${next.month}`} className={arrow} aria-label="Próxima fatura">
        <ChevronRight className="h-5 w-5" />
      </Link>
    </div>
  );
}