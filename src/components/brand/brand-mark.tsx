import Image from "next/image";
import logo from "@/assets/logo.png";
import { APP_NAME } from "@/lib/brand";

export function BrandMark({ className = "", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <Image
        src={logo}
        alt=""
        width={88}
        height={88}
        unoptimized
        loading="eager"
        className="h-11 w-11 shrink-0 object-contain drop-shadow-[0_8px_16px_rgba(4,50,41,0.3)]"
      />
      <span className={`text-lg font-bold tracking-tight ${onDark ? "text-white" : "text-slate-900 dark:text-gray-50"}`}>
        {APP_NAME}
      </span>
    </div>
  );
}
