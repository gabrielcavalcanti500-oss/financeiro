import { DatabaseBackup, Download, FileJson, FileSpreadsheet, ShieldCheck } from "@/components/ui/icons";
import { panelClass } from "@/lib/ui/form-styles";

const EXTRA_CSV = [
    { dataset: "accounts", label: "Contas" },
    { dataset: "categories", label: "Categorias" },
    { dataset: "recurring", label: "Contas fixas" },
    { dataset: "cards", label: "Cartões" },
];

export function ExportData() {
    return (
        <section>
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                Dados e backup
            </h2>
            <div className={`${panelClass} mt-2 space-y-4`}>
                <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 via-emerald-500 to-teal-600 text-white shadow-[0_12px_25px_-12px_rgba(5,150,105,0.75)]">
                        <DatabaseBackup className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                            Seus dados, sempre seus
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-gray-400 sm:text-sm">
                            Baixe uma cópia de tudo que está no app. O backup JSON pode ser guardado
                            como segurança; os CSVs abrem no Excel ou no Google Sheets.
                        </p>
                    </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                    <a
                        href="/api/export?format=json"
                        download
                        className="group flex min-h-14 items-center gap-3 rounded-2xl border border-emerald-600 bg-emerald-600 px-4 py-3 text-left text-white shadow-[0_12px_25px_-14px_rgba(5,150,105,0.9)] transition hover:bg-emerald-700 active:scale-[0.98]"
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                            <FileJson className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold">Backup completo</span>
                            <span className="block text-[11px] text-emerald-50/90">
                                Lançamentos, contas, cartões, metas e mais · JSON
                            </span>
                        </span>
                        <Download className="h-4 w-4 shrink-0 opacity-80 transition group-hover:translate-y-0.5" />
                    </a>

                    <a
                        href="/api/export?format=csv&dataset=transactions"
                        download
                        className="group flex min-h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-slate-700 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50/40 active:scale-[0.98] dark:border-gray-700 dark:bg-gray-950/40 dark:text-gray-200 dark:hover:border-emerald-900 dark:hover:bg-emerald-950/20"
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                            <FileSpreadsheet className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold">Lançamentos</span>
                            <span className="block text-[11px] text-slate-500 dark:text-gray-400">
                                Data, valor, conta, categoria e cartão · CSV
                            </span>
                        </span>
                        <Download className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-y-0.5" />
                    </a>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-medium text-slate-500 dark:text-gray-400">
                        Também em CSV:
                    </span>
                    {EXTRA_CSV.map((item) => (
                        <a
                            key={item.dataset}
                            href={`/api/export?format=csv&dataset=${item.dataset}`}
                            download
                            className="inline-flex min-h-9 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50/50 hover:text-emerald-700 active:scale-95 dark:border-gray-700 dark:bg-gray-950/40 dark:text-gray-300 dark:hover:border-emerald-900 dark:hover:bg-emerald-950/20 dark:hover:text-emerald-400"
                        >
                            {item.label}
                            <Download className="h-3 w-3 opacity-60" />
                        </a>
                    ))}
                </div>

                <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-gray-400">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    A exportação inclui só os seus dados, é gerada na hora e não fica guardada em
                    nenhum servidor.
                </p>
            </div>
        </section>
    );
}
