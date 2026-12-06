#!/usr/bin/env node
/**
 * ファビコン一式を 1 つの図形定義から生成する。
 *
 *   node scripts/generate-favicon.mjs
 *     -> app/icon.svg        （ベクタ。モダンブラウザはこれを使う）
 *     -> app/favicon.ico     （16/32/48px。古いブラウザとブックマーク用）
 *     -> app/apple-icon.png  （180px。iOS のホーム画面用）
 *
 * 図案: 紺の角丸正方形に、左の小さな3つの箱と右の大きな箱。
 * 左の3つは KSampler に集まる MODEL・CONDITIONING・LATENT（データ型の色）、
 * 右の青い箱は KSampler を表す。サイトの中心の主張「3つの入力が1つに集まる」の図案。
 * 16px で箱が分離して見えるよう、位置と大きさは 32 グリッド上で偶数に揃えてある。
 *
 * 依存なし（Node 標準の zlib のみ）。PNG と ICO は手書きで組み立てる。
 */

import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ---------------------------------------------------------------- 図形定義

/** 基準グリッド。SVG の viewBox と、ラスタ化時の座標系の両方がこれ。 */
const GRID = 32;

const COLORS = {
  bg: '#13243b', // --c-header-bg（サイトヘッダーと同じ紺）
  model: '#b39ddb', // MODEL
  conditioning: '#ffa931', // CONDITIONING
  latent: '#ff9cf9', // LATENT
  sampler: '#5fb0ec', // KSampler（基本ワークフローの青を紺地で沈まないよう明るくした値）
};

/** 角丸矩形の並び。先に書いたものが下、後が上。 */
const SHAPES = [
  { x: 0, y: 0, w: 32, h: 32, r: 7, fill: COLORS.bg, role: 'bg' },
  { x: 4, y: 6, w: 10, h: 6, r: 2, fill: COLORS.model },
  { x: 4, y: 14, w: 10, h: 6, r: 2, fill: COLORS.conditioning },
  { x: 4, y: 22, w: 10, h: 6, r: 2, fill: COLORS.latent },
  { x: 18, y: 6, w: 10, h: 22, r: 3, fill: COLORS.sampler },
];

const TITLE = 'ComfyUI 仕組みガイド';

// ---------------------------------------------------------------- SVG 出力

function buildSvg() {
  const body = SHAPES.map(
    (s) =>
      `  <rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}" fill="${s.fill}"/>`,
  ).join('\n');
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GRID} ${GRID}" width="${GRID}" height="${GRID}" role="img" aria-label="${TITLE}">`,
    `  <title>${TITLE}</title>`,
    body,
    '</svg>',
    '',
  ].join('\n');
}

// ---------------------------------------------------------------- ラスタ化

/** 点 (px, py) が角丸矩形の内側にあるか。 */
function insideRoundedRect(px, py, { x, y, w, h, r }) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const rr = Math.min(r, w / 2, h / 2);
  if (rr <= 0) return true;
  // 角の円の中心に寄せてから距離を見る。辺の直線部分は常に内側。
  const cx = Math.min(Math.max(px, x + rr), x + w - rr);
  const cy = Math.min(Math.max(py, y + rr), y + h - rr);
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= rr * rr;
}

function parseHex(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * size×size の RGBA を返す。4×4 のスーパーサンプリングで輪郭をならす。
 * squareBg=true のとき背景の角丸を無効化する（iOS は自前で角を丸めるため）。
 */
function rasterize(size, { squareBg = false } = {}) {
  const SS = 4;
  const scale = GRID / size;
  const shapes = SHAPES.map((s) =>
    squareBg && s.role === 'bg' ? { ...s, r: 0 } : s,
  ).map((s) => ({ ...s, rgb: parseHex(s.fill) }));

  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let hits = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const ux = (x + (sx + 0.5) / SS) * scale;
          const uy = (y + (sy + 0.5) / SS) * scale;
          // 上に重なっているものから順に探し、最初に当たった色を採る。
          for (let i = shapes.length - 1; i >= 0; i--) {
            if (insideRoundedRect(ux, uy, shapes[i])) {
              r += shapes[i].rgb[0];
              g += shapes[i].rgb[1];
              b += shapes[i].rgb[2];
              hits++;
              break;
            }
          }
        }
      }
      const o = (y * size + x) * 4;
      const total = SS * SS;
      if (hits === 0) {
        px[o] = px[o + 1] = px[o + 2] = px[o + 3] = 0;
      } else {
        // 被覆率をアルファに、色は当たったサンプルの平均にする
        // （こうしないと縁が暗く濁る）。
        px[o] = Math.round(r / hits);
        px[o + 1] = Math.round(g / hits);
        px[o + 2] = Math.round(b / hits);
        px[o + 3] = Math.round((hits / total) * 255);
      }
    }
  }
  return px;
}

// ---------------------------------------------------------------- PNG 出力

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  // 10..12 = 圧縮方式 / フィルタ方式 / インターレース、すべて 0

  // 各行の先頭にフィルタ種別 0（フィルタなし）を置く。
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- ICO 出力

/** PNG を各エントリに埋め込む形式（Vista 以降のブラウザはすべて読める）。 */
function encodeIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = icon
  header.writeUInt16LE(images.length, 4);

  const dir = Buffer.alloc(16 * images.length);
  let offset = header.length + dir.length;
  images.forEach((img, i) => {
    const o = i * 16;
    dir[o] = img.size >= 256 ? 0 : img.size; // 256 は 0 で表す
    dir[o + 1] = img.size >= 256 ? 0 : img.size;
    dir[o + 2] = 0; // パレット色数（truecolor なので 0）
    dir[o + 3] = 0; // reserved
    dir.writeUInt16LE(1, o + 4); // color planes
    dir.writeUInt16LE(32, o + 6); // bits per pixel
    dir.writeUInt32LE(img.png.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += img.png.length;
  });

  return Buffer.concat([header, dir, ...images.map((i) => i.png)]);
}

// ---------------------------------------------------------------- 実行

function write(relPath, data) {
  const full = resolve(ROOT, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, data);
  const kb = (data.length / 1024).toFixed(1);
  console.log(`  ${relPath}  (${kb} kB)`);
}

console.log('ファビコンを生成します');
write('app/icon.svg', buildSvg());

const icoSizes = [16, 32, 48];
write(
  'app/favicon.ico',
  encodeIco(icoSizes.map((size) => ({ size, png: encodePng(size, rasterize(size)) }))),
);

write('app/apple-icon.png', encodePng(180, rasterize(180, { squareBg: true })));
console.log('完了');
