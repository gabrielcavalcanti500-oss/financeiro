type Props = {
    values: number[];
    stroke: string;
    /** Identificador único do degradê (dois gráficos na mesma tela precisam de ids diferentes). */
    id: string;
    fill?: boolean;
    strokeWidth?: number;
    className?: string;
};

function smoothPath(pts: [number, number][]): string {
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] ?? pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] ?? p2;
        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
    }
    return d;
}

/** Mini gráfico de linha em SVG puro (sem biblioteca), esticado para o espaço que tiver. */
export function Sparkline({ values, stroke, id, fill = true, strokeWidth = 2, className }: Props) {
    const W = 100;
    const H = 40;
    const PAD = 4;

    const data = values.length >= 2 ? values : values.length === 1 ? [values[0], values[0]] : [0, 0];
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min;

    const pts = data.map((v, i): [number, number] => [
        (i / (data.length - 1)) * W,
        range === 0 ? H / 2 : H - PAD - ((v - min) / range) * (H - PAD * 2),
    ]);

    const line = smoothPath(pts);
    const area = `${line} L ${W} ${H} L 0 ${H} Z`;

    return (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className={className}>
            <defs>
                <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={stroke} stopOpacity="0.35" />
                    <stop offset="100%" stopColor={stroke} stopOpacity="0" />
                </linearGradient>
            </defs>
            {fill && <path d={area} fill={`url(#${id})`} />}
            <path
                d={line}
                fill="none"
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
}