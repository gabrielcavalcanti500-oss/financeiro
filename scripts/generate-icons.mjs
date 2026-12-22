import sharp from "sharp";
import { mkdir } from "node:fs/promises";

// A arte original (1024x1024, fundo transparente) fica em src/assets/logo-master.png.
// Este script gera a logo usada na interface e deriva os ícones do app/PWA.
const MASTER = "src/assets/logo-master.png";

// A arte original tem uma margem transparente e ruído de baixa opacidade nas bordas.
// Limpamos o ruído e recortamos a área do tile para os ícones.
const TILE = { left: 60, top: 60, width: 904, height: 904 };
// Recorte interno (sem cantos transparentes), usado para reconstruir o fundo
// cheio dos ícones "maskable" e do iOS.
const FULL_BLEED = { left: 130, top: 130, width: 764, height: 764 };

// Os ícones "any" ficam com uma pequena margem transparente para não parecerem
// maiores que os ícones dos outros apps.
const ANY_SCALE = 0.9;
// A marca (carteira + gráfico) ocupa só a área segura da máscara do Android
// (círculo de 80% do ícone) e uma margem confortável no iOS.
const MASKABLE_MARK = 0.54;
const APPLE_MARK = 0.62;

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

/** Marca branca isolada (o verde do tile vira transparente), já recortada. */
async function extractMark() {
  const { data: px, info: meta } = await sharp(master)
    .extract(FULL_BLEED)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.alloc(px.length);
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i];
    // A marca é branca (R alto); o fundo verde tem R quase zero.
    const alpha = Math.max(0, Math.min(255, Math.round(((r - 32) / (255 - 32)) * 255)));
    out[i] = 255;
    out[i + 1] = 255;
    out[i + 2] = 255;
    out[i + 3] = alpha;
  }

  const buffer = await sharp(out, { raw: { width: meta.width, height: meta.height, channels: 4 } })
    .png()
    .toBuffer();
  return sharp(buffer).trim({ threshold: 8 }).toBuffer({ resolveWithObject: true });
}

const mark = await extractMark();

async function markAtWidth(width) {
  return sharp(mark.data)
    .resize({ width: Math.round(width), fit: "inside", kernel: "lanczos3" })
    .png()
    .toBuffer();
}

function solve3(matrix, vector) {
  const a = matrix.map((row, i) => [...row, vector[i]]);
  for (let col = 0; col < 3; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < 3; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const divisor = a[col][col] || 1;
    for (let c = col; c < 4; c += 1) a[col][c] /= divisor;
    for (let row = 0; row < 3; row += 1) {
      if (row === col) continue;
      const factor = a[row][col];
      for (let c = col; c < 4; c += 1) a[row][c] -= factor * a[col][c];
    }
  }
  return [a[0][3], a[1][3], a[2][3]];
}

/**
 * Fundo cheio (sem cantos transparentes) com o gradiente reconstruído sem a
 * marca, para podermos desenhar a marca menor por cima sem deixar rastro.
 */
async function fullBleedBackground(size) {
  const { data: px, info: meta } = await sharp(master)
    .extract(FULL_BLEED)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const sums = { n: 0, x: 0, y: 0, xx: 0, xy: 0, yy: 0 };
  const channels = [0, 1, 2].map(() => ({ c: 0, xc: 0, yc: 0 }));

  for (let y = 0; y < meta.height; y += 1) {
    for (let x = 0; x < meta.width; x += 1) {
      const i = (y * meta.width + x) * 4;
      const values = [px[i], px[i + 1], px[i + 2]];
      if (values[0] > 32) continue; // marca branca e antialiasing
      sums.n += 1;
      sums.x += x;
      sums.y += y;
      sums.xx += x * x;
      sums.xy += x * y;
      sums.yy += y * y;
      for (let c = 0; c < 3; c += 1) {
        channels[c].c += values[c];
        channels[c].xc += values[c] * x;
        channels[c].yc += values[c] * y;
      }
    }
  }

  const matrix = [
    [sums.n, sums.x, sums.y],
    [sums.x, sums.xx, sums.xy],
    [sums.y, sums.xy, sums.yy],
  ];
  const fits = channels.map((channel) => solve3(matrix, [channel.c, channel.xc, channel.yc]));

  const out = Buffer.alloc(px.length);
  for (let y = 0; y < meta.height; y += 1) {
    for (let x = 0; x < meta.width; x += 1) {
      const i = (y * meta.width + x) * 4;
      const original = [px[i], px[i + 1], px[i + 2]];
      const values =
        original[0] > 32
          ? fits.map(([a, b, c]) => a + b * x + c * y) // preenche onde estava a marca
          : original;
      out[i] = Math.max(0, Math.min(255, Math.round(values[0])));
      out[i + 1] = Math.max(0, Math.min(255, Math.round(values[1])));
      out[i + 2] = Math.max(0, Math.min(255, Math.round(values[2])));
      out[i + 3] = 255;
    }
  }

  return sharp(out, { raw: { width: meta.width, height: meta.height, channels: 4 } })
    .resize(size, size, { fit: "cover", kernel: "lanczos3" })
    .png()
    .toBuffer();
}

async function writeFullBleedIcon(path, size, markRatio) {
  const background = await fullBleedBackground(size);
  const white = await markAtWidth(size * markRatio);
  await sharp(background)
    .composite([{ input: white, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toFile(path);
  console.log("gerado:", path);
}

async function writeAnyIcon(path, size) {
  const inner = Math.round(size * ANY_SCALE);
  const tile = await sharp(master)
    .extract(TILE)
    .resize(inner, inner, { fit: "cover" })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: tile, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toFile(path);
  console.log("gerado:", path);
}

await mkdir("public/icons", { recursive: true });

await writeAnyIcon("public/icons/icon-192.png", 192);
await writeAnyIcon("public/icons/icon-512.png", 512);
await writeFullBleedIcon("public/icons/icon-maskable-512.png", 512, MASKABLE_MARK);
await writeFullBleedIcon("src/app/apple-icon.png", 180, APPLE_MARK);

// Favicon do navegador: mantém o tile arredondado ocupando o quadro.
await sharp(master)
  .extract(TILE)
  .resize(256, 256, { fit: "cover" })
  .png({ compressionLevel: 9 })
  .toFile("src/app/icon.png");
console.log("gerado: src/app/icon.png");

// Versão em alta resolução para a interface (exibida em PNG direto, sem passar
// pelo otimizador com compressão lossy, para manter as bordas nítidas).
await sharp(master)
  .resize(256, 256, { fit: "contain", kernel: "lanczos3" })
  .png({ compressionLevel: 9 })
  .toFile("src/assets/logo.png");
console.log("gerado: src/assets/logo.png");
