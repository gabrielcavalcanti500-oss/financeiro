import Image from "next/image";
import logo from "@/assets/logo.png";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { APP_DESCRIPTION } from "@/lib/brand";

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
        <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#f4f8fd] px-4 py-10 dark:bg-[#0a1120]">
            {/* Mesh de fundo nas cores do ícone (azul + verde) */}
            <div
                aria-hidden
                className="pointer-events-none absolute -top-40 left-1/4 h-[28rem] w-[34rem] -translate-x-1/2 rounded-full bg-brand-400/20 blur-3xl dark:bg-brand-500/15"
            />
            <div
                aria-hidden
                className="pointer-events-none absolute -bottom-44 -right-24 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/10"
            />
            <div
                aria-hidden
                className="pointer-events-none absolute -left-28 top-1/3 h-72 w-72 rounded-full bg-navy-800/10 blur-3xl dark:bg-brand-900/25"
            />
            <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-1/2 h-[42rem] w-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-brand-500/10"
            />

            <div className="relative w-full max-w-sm">
                <div className="flex flex-col items-center text-center">
                    <div className="relative">
                        <div
                            aria-hidden
                            className="absolute inset-0 scale-110 rounded-[1.9rem] bg-linear-to-br from-brand-400/45 to-emerald-400/45 blur-xl"
                        />
                        <Image
                            src={logo}
                            alt=""
                            width={176}
                            height={176}
                            unoptimized
                            loading="eager"
                            className="relative h-[5.5rem] w-[5.5rem] object-contain drop-shadow-[0_20px_36px_rgba(12,22,42,0.35)]"
                        />
                    </div>
                    <BrandWordmark className="mt-4 text-[1.9rem]" />
                    <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">{APP_DESCRIPTION}</p>
                </div>

                <div className="animate-fade-up mt-8 rounded-[2rem] border border-white/80 bg-white/85 p-6 shadow-[0_35px_80px_-38px_rgba(15,50,95,0.45)] ring-1 ring-navy-900/[0.04] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04] dark:ring-white/5 sm:p-7">
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-gray-50">{title}</h1>
                    {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">{subtitle}</p>}
                    <div className="mt-6">{children}</div>
                </div>

                {footer && <p className="mt-5 text-center text-sm text-slate-500 dark:text-gray-400">{footer}</p>}
            </div>
        </main>
    );
}
