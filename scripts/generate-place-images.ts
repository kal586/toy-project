// Generates the per-place diorama images (docs/specs/seoul-crowd-map/images/POI###.png)
// with Cloudflare Workers AI FLUX.2 [klein] 4B, using the three style samples as
// reference images so every place matches their art style.
//
// Free plan: 10,000 neurons/day (reset 00:00 UTC = 09:00 KST). One 1024px image with
// three references costs about 120 neurons, so roughly 80 images fit in a day.
// When the daily allocation runs out the script stops; run it again the next day and
// it continues where it left off (existing files are skipped).
//
// Credentials come from .env.local (Bun loads it automatically):
//   CLOUDFLARE_ACCOUNT_ID=...
//   CLOUDFLARE_API_TOKEN=...   (token with the "Workers AI" read permission)
//
// Usage:
//   bun scripts/generate-place-images.ts                    # every missing place
//   bun scripts/generate-place-images.ts --only POI001,POI014
//   bun scripts/generate-place-images.ts --only POI001 --force   # regenerate
//   bun scripts/generate-place-images.ts --dry-run          # print prompts, no API calls
//   options: --size 1024 (output edge, multiple of 16)

import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import sharp from "sharp";

const SPEC_DIR = path.join(import.meta.dirname, "..", "docs", "specs", "seoul-crowd-map");
const PROMPTS_FILE = path.join(SPEC_DIR, "image-prompts.md");
const OUT_DIR = path.join(SPEC_DIR, "images");
const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";

// The style samples double as the final images for their own places.
const SAMPLES: Record<string, string> = {
  POI008: "b-gyeongbokgung.png",
  POI060: "b-gwangjang.png",
  POI120: "b-seokchon.png",
};

const STYLE =
  "A cute isometric diorama on a small square tile of land, miniature model, 45-degree isometric view, soft pastel palette, clean smooth 3D render, tilt-shift toy look, soft global illumination.";
const COMMON =
  "Square 1:1 image, single isolated object centered, plain pure white background, no ground shadow beyond a soft contact shadow, same 3/4 top-down camera angle, no text, no letters, no logos, no signage, no people faces in detail.";

type Place = { code: string; name: string; subject: string };

function parseArgs(argv: string[]) {
  const value = (flag: string) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const size = Number(value("--size") ?? 1024);
  if (!Number.isInteger(size) || size < 256 || size > 1920 || size % 16 !== 0) {
    throw new Error("--size must be a multiple of 16 between 256 and 1920");
  }
  return {
    only: value("--only")?.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean),
    force: argv.includes("--force"),
    dryRun: argv.includes("--dry-run"),
    size,
  };
}

function readPlaces(): Place[] {
  const rows = fs.readFileSync(PROMPTS_FILE, "utf8").split(/\r?\n/);
  const places: Place[] = [];
  for (const row of rows) {
    const m = row.match(/^\|\s*(POI\d{3})\s*\|\s*([^|]+?)\s*\|\s*Subject:\s*([^|]+?)\s*\|\s*$/);
    if (m) places.push({ code: m[1], name: m[2], subject: m[3] });
  }
  if (places.length === 0) throw new Error(`no Subject rows found in ${PROMPTS_FILE}`);
  return places;
}

function buildPrompt(subject: string) {
  return [
    "Images 0, 1 and 2 are style references only. Create a NEW image of a different place in exactly the same art style, camera angle, tile shape, lighting and colors as those references. Do not copy their buildings.",
    STYLE,
    `Subject: ${subject}`,
    COMMON,
  ].join(" ");
}

// FLUX.2 on Workers AI accepts at most 4 input images, each smaller than 512x512.
async function loadReferences(): Promise<Blob[]> {
  return Promise.all(
    Object.values(SAMPLES).map(async (file) => {
      const buf = await sharp(path.join(SPEC_DIR, "style-samples", file))
        .flatten({ background: "#ffffff" })
        .resize(496, 496, { fit: "contain", background: "#ffffff" })
        .png()
        .toBuffer();
      return new Blob([new Uint8Array(buf)], { type: "image/png" });
    }),
  );
}

class StopError extends Error {}

async function generate(prompt: string, refs: Blob[], size: number, account: string, token: string) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`;
  for (let attempt = 1; ; attempt++) {
    const form = new FormData();
    form.append("prompt", prompt);
    form.append("width", String(size));
    form.append("height", String(size));
    refs.forEach((blob, i) => form.append(`input_image_${i}`, blob, `ref${i}.png`));

    const res = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
    const text = await res.text();
    let body: { success?: boolean; result?: { image?: string }; errors?: { code?: number; message?: string }[] } = {};
    try {
      body = JSON.parse(text);
    } catch {
      // keep raw text for the error message
    }
    const image = body.result?.image;
    if (res.ok && image) return Buffer.from(image, "base64");

    const detail = body.errors?.map((e) => `${e.code ?? ""} ${e.message ?? ""}`.trim()).join("; ") || text.slice(0, 300);
    const lower = detail.toLowerCase();
    if (res.status === 401 || res.status === 403) {
      throw new StopError(`authentication failed (${res.status}): ${detail}\nCheck CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN in .env.local.`);
    }
    if (lower.includes("neuron") || lower.includes("allocation") || lower.includes("quota") || lower.includes("4006")) {
      throw new StopError(`daily free allocation used up: ${detail}\nRun the same command again after 09:00 KST (00:00 UTC).`);
    }
    if (res.status === 429 || res.status >= 500) {
      if (attempt >= 4) throw new Error(`${res.status} after ${attempt} attempts: ${detail}`);
      const wait = 5000 * attempt;
      console.warn(`  ${res.status}, retrying in ${wait / 1000}s: ${detail}`);
      await sleep(wait);
      continue;
    }
    throw new Error(`${res.status}: ${detail}`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let places = readPlaces().filter((p) => !(p.code in SAMPLES));
  if (args.only) {
    const unknown = args.only.filter((c) => !places.some((p) => p.code === c));
    if (unknown.length) throw new Error(`unknown or sample POI codes: ${unknown.join(", ")}`);
    places = places.filter((p) => args.only!.includes(p.code));
  }
  const todo = places.filter((p) => args.force || !fs.existsSync(path.join(OUT_DIR, `${p.code}.png`)));
  console.log(`${places.length} places selected, ${todo.length} to generate, ${places.length - todo.length} already exist.`);

  if (args.dryRun) {
    for (const p of todo) console.log(`\n${p.code} ${p.name}\n${buildPrompt(p.subject)}`);
    return;
  }

  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!account || !token) {
    throw new Error("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env.local (see docs/specs/seoul-crowd-map/image-generation.md).");
  }

  for (const [code, file] of Object.entries(SAMPLES)) {
    const out = path.join(OUT_DIR, `${code}.png`);
    if (!fs.existsSync(out)) fs.copyFileSync(path.join(SPEC_DIR, "style-samples", file), out);
  }

  const refs = await loadReferences();
  const failed: string[] = [];
  let made = 0;
  for (const [i, p] of todo.entries()) {
    process.stdout.write(`[${i + 1}/${todo.length}] ${p.code} ${p.name} ... `);
    try {
      const raw = await generate(buildPrompt(p.subject), refs, args.size, account, token);
      await sharp(raw).png().toFile(path.join(OUT_DIR, `${p.code}.png`));
      made++;
      console.log("ok");
    } catch (err) {
      console.log("failed");
      if (err instanceof StopError) {
        console.error(err.message);
        break;
      }
      console.error(`  ${(err as Error).message}`);
      failed.push(p.code);
    }
  }

  const total = readPlaces().filter((p) => fs.existsSync(path.join(OUT_DIR, `${p.code}.png`))).length;
  console.log(`\nmade ${made} this run, ${total}/121 images present in ${OUT_DIR}`);
  if (failed.length) console.log(`failed (run again to retry): ${failed.join(", ")}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
