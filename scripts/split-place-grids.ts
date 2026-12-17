// Splits the ChatGPT grid images (one image holds up to cols x rows places) into
// per-place images docs/specs/seoul-crowd-map/images/POI###.png.
//
// Input: images/grids/request-01.png ... request-04.png (rename ChatGPT's files after
// matching each picture to its request), and images/grids.json, which lists the POI
// codes of each request in row-major order. Cuts are placed in the widest white gaps
// between dioramas, so dioramas that are not perfectly evenly spaced still split cleanly;
// when not enough gaps are found it falls back to an even split and warns.
//
// Usage:
//   bun scripts/split-place-grids.ts                 # every request image present
//   bun scripts/split-place-grids.ts --request 2 --force
//   bun scripts/split-place-grids.ts --sheet <dir>   # also write labeled contact sheets for review

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const IMAGES_DIR = path.join(import.meta.dirname, "..", "docs", "specs", "seoul-crowd-map", "images");
const GRIDS_DIR = path.join(IMAGES_DIR, "grids");
const WHITE_THRESHOLD = 24; // channel value below 255 - this counts as drawn content
const SAMPLES: Record<string, string> = {
  POI008: "b-gyeongbokgung.png",
  POI060: "b-gwangjang.png",
  POI120: "b-seokchon.png",
};

type Manifest = { cols: number; rows: number; requests: { request: number; codes: string[] }[] };
type Span = [start: number, end: number];

function argValue(flag: string) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

// Returns `parts` spans along one axis, cutting at the middle of the widest interior
// runs of empty lines. `filled[i]` says whether line i contains drawn content.
function splitAxis(filled: boolean[], parts: number, label: string): Span[] {
  const n = filled.length;
  if (parts <= 1) return [[0, n]];
  const first = filled.indexOf(true);
  const last = filled.lastIndexOf(true);
  const gaps: { start: number; end: number }[] = [];
  for (let i = first; i <= last; ) {
    if (filled[i]) {
      i++;
      continue;
    }
    const start = i;
    while (i <= last && !filled[i]) i++;
    gaps.push({ start, end: i });
  }
  const minGap = Math.max(4, Math.round(n * 0.01));
  const usable = gaps.filter((g) => g.end - g.start >= minGap);
  if (usable.length < parts - 1 || first < 0) {
    console.warn(`  ${label}: found ${usable.length} gaps for ${parts} parts, using an even split`);
    const step = n / parts;
    return Array.from({ length: parts }, (_, k) => [Math.round(k * step), Math.round((k + 1) * step)]);
  }
  if (usable.length > parts - 1) {
    console.warn(`  ${label}: found ${usable.length} gaps for ${parts} parts, using the ${parts - 1} widest`);
  }
  const cuts = usable
    .sort((a, b) => b.end - b.start - (a.end - a.start))
    .slice(0, parts - 1)
    .map((g) => Math.round((g.start + g.end) / 2))
    .sort((a, b) => a - b);
  const edges = [0, ...cuts, n];
  return edges.slice(0, -1).map((e, k) => [e, edges[k + 1]]);
}

async function splitRequest(src: string, codes: string[], cols: number, rows: number, force: boolean) {
  const flat = await sharp(src).flatten({ background: "#ffffff" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = flat.info;
  const px = flat.data;
  const content = (x: number, y: number) => {
    const o = (y * w + x) * 3;
    const lim = 255 - WHITE_THRESHOLD;
    return px[o] < lim || px[o + 1] < lim || px[o + 2] < lim;
  };
  const lineFilled = (count: number, total: number) => count > Math.max(2, total * 0.002);

  const rowCount = Math.ceil(codes.length / cols);
  const rowFilled = Array.from({ length: h }, (_, y) => {
    let c = 0;
    for (let x = 0; x < w; x++) if (content(x, y)) c++;
    return lineFilled(c, w);
  });
  const rowSpans = splitAxis(rowFilled, rowCount, "rows");
  if (rowCount !== rows) console.warn(`  manifest expects ${rows} rows, this request has ${rowCount}`);

  const results: { code: string; file: string; touchesEdge: boolean }[] = [];
  for (let r = 0; r < rowCount; r++) {
    const rowCodes = codes.slice(r * cols, (r + 1) * cols);
    const [top, bottom] = rowSpans[r];
    const colFilled = Array.from({ length: w }, (_, x) => {
      let c = 0;
      for (let y = top; y < bottom; y++) if (content(x, y)) c++;
      return lineFilled(c, bottom - top);
    });
    const colSpans = splitAxis(colFilled, rowCodes.length, `row ${r + 1} columns`);
    for (let c = 0; c < rowCodes.length; c++) {
      const code = rowCodes[c];
      const out = path.join(IMAGES_DIR, `${code}.png`);
      const [left, right] = colSpans[c];
      const cell = await sharp(src)
        .flatten({ background: "#ffffff" })
        .extract({ left, top, width: right - left, height: bottom - top })
        .png()
        .toBuffer();
      const piece = await sharp(cell).trim({ background: "#ffffff", threshold: WHITE_THRESHOLD }).toBuffer({ resolveWithObject: true });
      const touchesEdge = piece.info.width >= right - left - 2 || piece.info.height >= bottom - top - 2;
      results.push({ code, file: out, touchesEdge });
      if (fs.existsSync(out) && !force) continue;
      const side = Math.round(Math.max(piece.info.width, piece.info.height) * 1.08);
      await sharp({ create: { width: side, height: side, channels: 3, background: "#ffffff" } })
        .composite([{ input: piece.data, gravity: "center" }])
        .png()
        .toFile(out);
    }
  }
  return results;
}

async function contactSheet(request: number, items: { code: string; file: string }[], cols: number, outDir: string) {
  const cell = 220;
  const label = 28;
  const rowsN = Math.ceil(items.length / cols);
  const tiles = await Promise.all(
    items.map(async ({ code, file }, k) => {
      const img = await sharp(file).resize(cell, cell, { fit: "contain", background: "#ffffff" }).png().toBuffer();
      const text = Buffer.from(
        `<svg width="${cell}" height="${label}"><text x="6" y="20" font-size="18" font-family="sans-serif">${k + 1}. ${code}</text></svg>`,
      );
      const x = (k % cols) * cell;
      const y = Math.floor(k / cols) * (cell + label);
      return [
        { input: text, left: x, top: y },
        { input: img, left: x, top: y + label },
      ];
    }),
  );
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, `request-${String(request).padStart(2, "0")}-sheet.png`);
  await sharp({ create: { width: cols * cell, height: rowsN * (cell + label), channels: 3, background: "#ffffff" } })
    .composite(tiles.flat())
    .png()
    .toFile(out);
  return out;
}

async function main() {
  const manifest: Manifest = JSON.parse(fs.readFileSync(path.join(IMAGES_DIR, "grids.json"), "utf8"));
  const force = process.argv.includes("--force");
  const only = argValue("--request");
  const sheetDir = argValue("--sheet");

  for (const [code, file] of Object.entries(SAMPLES)) {
    const out = path.join(IMAGES_DIR, `${code}.png`);
    if (!fs.existsSync(out)) fs.copyFileSync(path.join(IMAGES_DIR, "..", "style-samples", file), out);
  }

  const missing: number[] = [];
  for (const { request, codes } of manifest.requests) {
    if (only && Number(only) !== request) continue;
    const src = path.join(GRIDS_DIR, `request-${String(request).padStart(2, "0")}.png`);
    if (!fs.existsSync(src)) {
      missing.push(request);
      continue;
    }
    console.log(`request ${request}: ${path.basename(src)}`);
    const results = await splitRequest(src, codes, manifest.cols, manifest.rows, force);
    const edge = results.filter((r) => r.touchesEdge).map((r) => r.code);
    if (edge.length) console.warn(`  touching their cell edge (check for clipping or overlap): ${edge.join(", ")}`);
    if (sheetDir) console.log(`  sheet: ${await contactSheet(request, results, manifest.cols, sheetDir)}`);
  }

  const all = manifest.requests.flatMap((r) => r.codes).concat(Object.keys(SAMPLES));
  const present = all.filter((c) => fs.existsSync(path.join(IMAGES_DIR, `${c}.png`))).length;
  console.log(`${present}/${all.length} place images present; missing request images: ${missing.join(", ") || "none"}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
