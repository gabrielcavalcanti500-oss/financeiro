import Image from "next/image";
import logo from "@/assets/logo.png";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";

export function AuthShell({
    title,
    subtitle,
    footer,
    children,
}: {
    title: string;
    subtitle?: string;
    footer?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-gray-50 px-4 py-10 dark:bg-gray-950">
            <div
                aria-hidden
                className="pointer-events-none absolute -top-32 left-1/2 h-80 w-xl -translate-x-1/2 rounded-full bg-green-500/20 blur-3xl dark:bg-green-600/15"
            />
            <div
                aria-hidden
                className="pointer-events-none absolute -bottom-40 -right-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-600/10"
            />

            <div className="relative w-full max-w-sm">
                <div className="flex flex-col items-center text-center">
                    <Image
                        src={logo}
                        alt=""
                        width={160}
                        height={160}
                        unoptimized
                        loading="eager"
                        className="h-16 w-16 rounded-2xl object-contain drop-shadow-[0_12px_22px_rgba(6,78,59,0.28)]"
                    />
                    <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50">{APP_NAME}</p>
                    <p className="mt-1 text-sm text-gray-500">{APP_DESCRIPTION}</p>
                </div>

                <div className="animate-fade-up mt-8 rounded-3xl border border-gray-200/80 bg-white p-6 shadow-xl shadow-green-900/5 dark:border-gray-800 dark:bg-gray-900">
                    <h1 className="text-xl font-bold text-gray-900 dark:text-gray-50">{title}</h1>
                    {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
                    <div className="mt-6">{children}</div>
                </div>

                {footer && <p className="mt-5 text-center text-sm text-gray-500">{footer}</p>}
            </div>
        </main>
    );
}