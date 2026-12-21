import sharp from "sharp";
import { mkdir } from "node:fs/promises";

// A arte original (1024x1024, fundo transparente) fica em src/assets/logo-master.png.
// Este script gera a logo usada na interface e deriva os ícones do app/PWA.
const MASTER = "src/assets/logo-master.png";

// A arte original tem uma margem transparente e ruído de baixa opacidade nas bordas.
// Limpamos o ruído e recortamos a área do tile para os ícones.
const TILE = { left: 60, top: 60, width: 904, height: 904 };
// Recorte interno (sem cantos transparentes) para ícones "maskable" e iOS,
// que precisam de fundo cheio.
const FULL_BLEED = { left: 130, top: 130, width: 764, height: 764 };

function cleanMaster(input) {
  for (let i = 0; i < input.length; i += 4) {
    if (input[i + 3] < 16) {
      input[i] = 0;
      input[i + 1] = 0;
      input[i + 2] = 0;
      input[i + 3] = 0;
    }
  }
  return input;
}

const { data, info } = await sharp(MASTER).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const master = await sharp(cleanMaster(data), {
  raw: { width: info.width, height: info.height, channels: 4 },
})
  .png()
  .toBuffer();

const targets = [
  { path: "public/icons/icon-192.png", size: 192, crop: TILE },
  { path: "public/icons/icon-512.png", size: 512, crop: TILE },
  { path: "public/icons/icon-maskable-512.png", size: 512, crop: FULL_BLEED },
  { path: "src/app/icon.png", size: 256, crop: TILE },
  { path: "src/app/apple-icon.png", size: 180, crop: FULL_BLEED },
];

await mkdir("public/icons", { recursive: true });

for (const t of targets) {
  await sharp(master)
    .extract(t.crop)
    .resize(t.size, t.size, { fit: "cover" })
    .png({ compressionLevel: 9 })
    .toFile(t.path);
  console.log("gerado:", t.path);
}

// Versão em alta resolução para a interface (exibida em PNG direto, sem passar
// pelo otimizador com compressão lossy, para manter as bordas nítidas).
await sharp(master)
  .resize(256, 256, { fit: "contain", kernel: "lanczos3" })
  .png({ compressionLevel: 9 })
  .toFile("src/assets/logo.png");
console.log("gerado: src/assets/logo.png");
