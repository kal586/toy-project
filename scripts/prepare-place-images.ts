/**
 * 대표 이미지(흰 배경 RGB PNG)를 지도 마커용 투명 PNG로 바꿔 public/places/ 에 둔다.
 *
 * 처리: 가장자리에서 이어진 흰 배경만 투명하게 걷어내고(그림 안쪽의 흰 부분은 남긴다),
 * 내용 영역으로 잘라 정사각형 여백을 맞춘 뒤 256px로 줄인다.
 *
 * 사용법
 *   bun scripts/prepare-place-images.ts
 *     docs/specs/seoul-crowd-map/images/ 의 POI###.png 를 모두 public/places/ 로 옮긴다.
 *   bun scripts/prepare-place-images.ts --file <원본.png> --code POI008
 *     원본 한 장을 public/places/POI008.png 로 만든다.
 *   옵션: --src <폴더>  --out <폴더>
 */
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import sharp from "sharp";

export const OUTPUT_SIZE = 256;
/** 정사각형으로 맞출 때 그림 둘레에 두는 여백 비율. */
const PADDING_RATIO = 0.04;
/** 세 채널이 모두 이 값 이상이면 흰 배경 후보로 본다. */
const WHITE_THRESHOLD = 244;

const DEFAULT_SRC = "docs/specs/seoul-crowd-map/images";
const DEFAULT_OUT = "public/places";
const PLACE_FILE = /^POI\d{3}\.png$/;

/** 가장자리에서 이어진 흰 픽셀을 찾아 배경 마스크(1이 배경)를 만든다. */
export function findBackgroundMask(
  rgb: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  const isWhite = (index: number) => {
    const offset = index * 3;
    return (
      rgb[offset] >= WHITE_THRESHOLD &&
      rgb[offset + 1] >= WHITE_THRESHOLD &&
      rgb[offset + 2] >= WHITE_THRESHOLD
    );
  };

  const mask = new Uint8Array(width * height);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    const index = y * width + x;
    if (mask[index] === 0 && isWhite(index)) {
      mask[index] = 1;
      stack.push(index);
    }
  };

  for (let x = 0; x < width; x += 1) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    push(0, y);
    push(width - 1, y);
  }

  while (stack.length > 0) {
    const index = stack.pop() as number;
    const x = index % width;
    const y = (index - x) / width;
    if (x > 0) push(x - 1, y);
    if (x < width - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < height - 1) push(x, y + 1);
  }
  return mask;
}

/** 흰 배경을 걷어내고 256px 정사각형 투명 PNG 버퍼를 돌려준다. */
export async function convertPlaceImage(input: string | Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  const background = findBackgroundMask(data, width, height);

  // 배경을 0, 그림을 255로 하는 알파를 만들고 살짝 번지게 해서 가장자리를 부드럽게 한다.
  const hardAlpha = Buffer.alloc(width * height);
  for (let i = 0; i < hardAlpha.length; i += 1) {
    hardAlpha[i] = background[i] === 1 ? 0 : 255;
  }
  const softAlpha = await sharp(hardAlpha, {
    raw: { width, height, channels: 1 },
  })
    .blur(1.2)
    // blur가 흑백 한 채널을 3채널로 늘리므로 한 채널만 꺼낸다.
    .extractChannel(0)
    .raw()
    .toBuffer();

  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    rgba[i * 4] = data[i * 3];
    rgba[i * 4 + 1] = data[i * 3 + 1];
    rgba[i * 4 + 2] = data[i * 3 + 2];
    rgba[i * 4 + 3] = softAlpha[i];
  }

  const trimmed = await sharp(rgba, { raw: { width, height, channels: 4 } })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 })
    .png()
    .toBuffer({ resolveWithObject: true });

  const side = Math.max(trimmed.info.width, trimmed.info.height);
  const pad = Math.round(side * PADDING_RATIO);
  const canvas = side + pad * 2;
  const left = Math.floor((canvas - trimmed.info.width) / 2);
  const top = Math.floor((canvas - trimmed.info.height) / 2);

  // sharp는 한 번의 처리 안에서 resize를 extend보다 먼저 적용하므로 두 단계로 나눈다.
  const squared = await sharp(trimmed.data)
    .extend({
      top,
      bottom: canvas - trimmed.info.height - top,
      left,
      right: canvas - trimmed.info.width - left,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  return sharp(squared)
    .resize(OUTPUT_SIZE, OUTPUT_SIZE, { kernel: "lanczos3" })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

function readFlag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const out = readFlag(args, "--out") ?? DEFAULT_OUT;
  await mkdir(out, { recursive: true });

  const file = readFlag(args, "--file");
  const code = readFlag(args, "--code");
  if (file || code) {
    if (!file || !code || !/^POI\d{3}$/.test(code)) {
      throw new Error("--file 과 --code(POI###)를 함께 지정해야 합니다.");
    }
    const target = path.join(out, `${code}.png`);
    await sharp(await convertPlaceImage(file)).toFile(target);
    console.log(`${file} -> ${target}`);
    return;
  }

  const src = readFlag(args, "--src") ?? DEFAULT_SRC;
  const names = (await readdir(src)).filter((name) => PLACE_FILE.test(name)).sort();
  if (names.length === 0) {
    throw new Error(`${src} 에 POI###.png 파일이 없습니다.`);
  }
  for (const name of names) {
    const target = path.join(out, name);
    await sharp(await convertPlaceImage(path.join(src, name))).toFile(target);
    console.log(`${name} -> ${target}`);
  }
  console.log(`${names.length}장을 ${out} 에 만들었습니다.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
