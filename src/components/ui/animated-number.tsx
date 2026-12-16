"use client";

import { useEffect, useRef, useState } from "react";
import { formatBRL } from "@/lib/finance/money";

/** Valor em R$ que "conta" até o número final ao aparecer e quando muda. */
export function AnimatedNumber({
    value,
    duration = 900,
    className,
}: {
    value: number;
    duration?: number;
    className?: string;
}) {
    const [shown, setShown] = useState(value);
    const current = useRef(value);
    const first = useRef(true);

    useEffect(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const from = first.current ? 0 : current.current;
        first.current = false;
        const t0 = performance.now();
        let raf = 0;

        const tick = (t: number) => {
            const p = reduce ? 1 : Math.min(1, (t - t0) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            const v = p === 1 ? value : from + (value - from) * eased;
            current.current = v;
            setShown(v);
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [value, duration]);

    return <span className={className}>{formatBRL(shown)}</span>;
}
