import { ChevronDown, type LucideIcon } from "lucide-react";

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
            className="group overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
        >
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 font-semibold [&::-webkit-details-marker]:hidden">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
                    <Icon className="h-5 w-5" />
                </span>
                {title}
                <ChevronDown className="ml-auto h-5 w-5 text-gray-400 transition group-open:rotate-180" />
            </summary>
            <div className="border-t border-gray-100 p-4 dark:border-gray-800 sm:p-5">{children}</div>
        </details>
    );
}