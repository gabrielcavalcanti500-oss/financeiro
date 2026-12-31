import { APP_NAME } from "@/lib/brand";

// Estrela de 4 pontas da marca (substitui o ponto do último "i").
const STAR_PATH = "M12 0c.86 7.3 4.7 11.14 12 12-7.3.86-11.14 4.7-12 12-.86-7.3-4.7-11.14-12-12C7.3 11.14 11.14 7.3 12 0Z";

export function BrandWordmark({
    className = "",
    onDark = false,
}: {
    className?: string;
    onDark?: boolean;
}) {
    return (
        <span
            role="img"
            aria-label={APP_NAME}
            className={`inline-flex items-baseline font-extrabold leading-none tracking-[-0.035em] ${
                onDark ? "text-white" : "text-[#13294b] dark:text-white"
            } ${className}`}
        >
            <span
                aria-hidden
                className={`bg-clip-text text-transparent ${
                    onDark
                        ? "bg-[linear-gradient(118deg,#ffffff_0_52%,#27cd8a_52%_100%)]"
                        : "bg-[linear-gradient(118deg,#13294b_0_52%,#10c47c_52%_100%)] dark:bg-[linear-gradient(118deg,#ffffff_0_52%,#27cd8a_52%_100%)]"
                }`}
            >
                K
            </span>
            <span aria-hidden>onfipe</span>
            <span aria-hidden className="relative inline-block">
                ı
                <svg
                    viewBox="0 0 24 24"
                    aria-hidden
                    fill="currentColor"
                    className={`absolute left-1/2 top-[-0.2em] h-[0.52em] w-[0.52em] -translate-x-1/2 ${
                        onDark ? "text-[#27cd8a]" : "text-[#10c47c]"
                    }`}
                >
                    <path d={STAR_PATH} />
                </svg>
            </span>
        </span>
    );
}
