import sharp from "sharp";
import { mkdir } from "node:fs/promises";

// Arte mestre do Konfipei (ícone em alta resolução, com fundo transparente).
// Todos os ícones do app são derivados dela para manter a marca idêntica em cada lugar.
const MASTER = "src/assets/logo-master.png";

const master = sharp(MASTER).ensureAlpha();
const { data, info } = await master.raw().toBuffer({ resolveWithObject: true });

// Recorta apenas o quadrado arredondado da marca (remove a margem transparente).
let minX = info.width;
let minY = info.height;
let maxX = -1;
let maxY = -1;
for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
        const alpha = data[(y * info.width + x) * 4 + 3];
        if (alpha > 16) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }
    }
}
if (maxX < 0) throw new Error("logo-master.png sem pixels visíveis");

const side = Math.min(maxX - minX + 1, maxY - minY + 1);
const offsetX = Math.round((minX + maxX + 1 - side) / 2);
const offsetY = Math.round((minY + maxY + 1 - side) / 2);
const tile = await sharp(MASTER)
    .extract({ left: offsetX, top: offsetY, width: side, height: side })
    .png()
    .toBuffer();

// Fundo cheio (maskable / iOS): recorte central de 80% fica todo dentro do tile,
// portanto 100% opaco, sem cantos arredondados transparentes.
const inner = Math.floor(side * 0.8);
const innerOffset = Math.floor((side - inner) / 2);
const fullBleed = await sharp(MASTER)
    .extract({ left: offsetX + innerOffset, top: offsetY + innerOffset, width: inner, height: inner })
    .png()
    .toBuffer();

async function renderIcon(size, out, { padding = 0.04 } = {}) {
    const innerSize = Math.round(size * (1 - padding * 2));
    const icon = await sharp(tile).resize(innerSize, innerSize, { kernel: "lanczos3" }).png().toBuffer();
    const pad = Math.round((size - innerSize) / 2);
    await sharp({
        create: {
            width: size,
            height: size,
            channels: 4,
            background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
    })
        .composite([{ input: icon, left: pad, top: pad }])
        .png({ compressionLevel: 9 })
        .toFile(out);
    console.log("gerado:", out);
}

async function renderFullBleed(size, out) {
    await sharp(fullBleed)
        .resize(size, size, { kernel: "lanczos3" })
        .flatten({ background: "#132a52" })
        .png({ compressionLevel: 9 })
        .toFile(out);
    console.log("gerado:", out);
}

await mkdir("public/icons", { recursive: true });

// Ícones "any" (quadro com pequena margem transparente).
await renderIcon(192, "public/icons/icon-192.png");
await renderIcon(512, "public/icons/icon-512.png");

// Android (maskable) e iOS: fundo cheio e marca na área segura.
await renderFullBleed(512, "public/icons/icon-maskable-512.png");
await renderFullBleed(180, "src/app/apple-icon.png");

// Favicon e logo da interface.
await renderIcon(256, "src/app/icon.png", { padding: 0.05 });
await renderIcon(512, "src/assets/logo.png", { padding: 0.03 });
