import { ChevronDown, type LucideIcon } from "@/components/ui/icons";

export function Collapsible({
    icon: Icon,
    title,
    children,
    defaultOpen = false,
}: {
    icon: LucideIcon;
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
}) {
    return (
        <details
            open={defaultOpen}
            className="group overflow-hidden rounded-[1.75rem] border border-brand-950/[0.06] bg-white/85 shadow-[0_24px_60px_-38px_rgba(15,50,95,0.45)] backdrop-blur-xl dark:border-white/[0.07] dark:bg-gray-900/80"
        >
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 font-semibold [&::-webkit-details-marker]:hidden">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/12 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                    <Icon className="h-5 w-5" />
                </span>
                {title}
                <ChevronDown className="ml-auto h-5 w-5 text-slate-400 transition group-open:rotate-180" />
            </summary>
            <div className="border-t border-brand-950/[0.06] p-4 dark:border-white/[0.06]">{children}</div>
        </details>
    );
}
