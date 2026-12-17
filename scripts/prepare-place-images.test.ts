// @vitest-environment node
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, test } from "vitest";

import {
  OUTPUT_SIZE,
  convertPlaceImage,
  findBackgroundMask,
  writeImageIndex,
} from "./prepare-place-images";

/** 흰 배경 한가운데에 색 사각형이 있고, 사각형 안에 흰 점이 있는 이미지. */
async function whiteBackgroundImage() {
  const width = 200;
  const height = 120;
  const rgb = Buffer.alloc(width * height * 3, 255);
  for (let y = 30; y < 90; y += 1) {
    for (let x = 60; x < 140; x += 1) {
      const offset = (y * width + x) * 3;
      rgb[offset] = 200;
      rgb[offset + 1] = 90;
      rgb[offset + 2] = 60;
    }
  }
  // 그림 안쪽의 흰 점(가장자리와 이어지지 않는다)
  for (let y = 55; y < 65; y += 1) {
    for (let x = 95; x < 105; x += 1) {
      const offset = (y * width + x) * 3;
      rgb[offset] = rgb[offset + 1] = rgb[offset + 2] = 255;
    }
  }
  return { rgb, width, height };
}

describe("findBackgroundMask", () => {
  test("가장자리와 이어진 흰색만 배경이고, 그림 안쪽 흰색은 남긴다", async () => {
    const { rgb, width, height } = await whiteBackgroundImage();
    const mask = findBackgroundMask(rgb, width, height);

    expect(mask[0]).toBe(1);
    expect(mask[10 * width + 10]).toBe(1);
    expect(mask[40 * width + 70]).toBe(0); // 색 사각형
    expect(mask[60 * width + 100]).toBe(0); // 안쪽 흰 점
  });
});

describe("convertPlaceImage", () => {
  test("256px 정사각형 PNG로 줄이고 배경을 투명하게 만든다", async () => {
    const { rgb, width, height } = await whiteBackgroundImage();
    const input = await sharp(rgb, { raw: { width, height, channels: 3 } })
      .png()
      .toBuffer();

    const output = await convertPlaceImage(input);
    const meta = await sharp(output).metadata();
    expect(meta.format).toBe("png");
    expect(meta.width).toBe(OUTPUT_SIZE);
    expect(meta.height).toBe(OUTPUT_SIZE);
    expect(meta.hasAlpha).toBe(true);

    const { data } = await sharp(output).raw().toBuffer({ resolveWithObject: true });
    const alphaAt = (x: number, y: number) => data[(y * OUTPUT_SIZE + x) * 4 + 3];
    expect(alphaAt(2, 2)).toBe(0); // 모서리: 배경
    expect(alphaAt(OUTPUT_SIZE / 2, OUTPUT_SIZE / 2)).toBe(255); // 가운데: 그림
  });
});

describe("writeImageIndex", () => {
  test("POI###.png 파일만 정렬해서 index.json에 적는다", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "places-"));
    try {
      for (const name of ["POI060.png", "POI008.png", "fallback.png", "notes.txt"]) {
        await writeFile(path.join(dir, name), "x");
      }
      const codes = await writeImageIndex(dir);
      expect(codes).toEqual(["POI008", "POI060"]);
      expect(JSON.parse(await readFile(path.join(dir, "index.json"), "utf8"))).toEqual({
        codes: ["POI008", "POI060"],
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
