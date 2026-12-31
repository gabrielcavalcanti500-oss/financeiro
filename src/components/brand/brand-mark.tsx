import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";
import { APP_NAME } from "@/lib/brand";
import { BrandWordmark } from "./brand-wordmark";

export function BrandMark({ className = "", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Link
      href="/dashboard"
      aria-label={`${APP_NAME} — ir para o início`}
      className={`flex items-center gap-2.5 rounded-2xl transition active:scale-[0.98] ${className}`}
    >
      <Image
        src={logo}
        alt=""
        width={88}
        height={88}
        unoptimized
        loading="eager"
        className="h-11 w-11 shrink-0 object-contain drop-shadow-[0_8px_16px_rgba(12,22,42,0.3)]"
      />
      <BrandWordmark onDark={onDark} className="text-[19px]" />
    </Link>
  );
}
