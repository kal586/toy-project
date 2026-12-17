import { getMarkerImageKey, type MarkerModel } from "./marker-model";
import { loadPlaceImageCodes } from "./place-image-index";
import { PERSON_PATH, PERSON_PATH_SIZE } from "./person-glyph";

/**
 * 마커 한 개를 캔버스로 합성한다: 동그란 흰 배경 + 대표 이미지 + 혼잡도 색 테두리 +
 * 아래 사람 아이콘 + 지역 이름.
 *
 * 카카오 MarkerClusterer는 Marker만 묶을 수 있고, Marker는 이미지 한 장만 받는다.
 * 그래서 HTML 대신 한 장의 이미지로 만들어 data URL로 넘긴다.
 */

const CIRCLE = 60;
const RING = 5;
const RING_SELECTED = 8;
const PAD = 8;
const PERSON_H = 11;
const PERSON_W = (PERSON_H * PERSON_PATH_SIZE.width) / PERSON_PATH_SIZE.height;
const PERSON_GAP = 3;
const PILL_PAD_X = 7;
const PILL_H = 17;
const LABEL_FONT_SIZE = 11;
const LABEL_H = 15;
/** 화면 픽셀 비율. 고해상도 화면에서도 선명하도록 2배로 그린다. */
const SCALE = 2;

export type RenderedMarker = {
  dataUrl: string;
  /** 화면에서 차지하는 크기(CSS px). */
  width: number;
  height: number;
  /** 지역 위치에 맞출 기준점. 원의 중심이다. */
  anchorX: number;
  anchorY: number;
};

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
const renderCache = new Map<string, Promise<RenderedMarker>>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

/**
 * 대표 이미지를 불러오고, 없으면 대체 이미지를 쓴다. 둘 다 없으면 null.
 * 이미지 목록(index.json)에 없는 지역은 요청하지 않고 바로 대체 이미지를 쓴다.
 */
async function loadPlaceImage(model: MarkerModel) {
  const available = await loadPlaceImageCodes();
  if (!available || available.has(model.code)) {
    const image = await loadImage(model.imageSrc);
    if (image) return image;
  }
  return loadImage(model.fallbackSrc);
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function draw(
  model: MarkerModel,
  selected: boolean,
): Promise<RenderedMarker> {
  const image = await loadPlaceImage(model);
  const fontFamily =
    typeof document !== "undefined"
      ? getComputedStyle(document.body).fontFamily
      : "sans-serif";
  const labelFont = `600 ${LABEL_FONT_SIZE}px ${fontFamily}`;

  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("캔버스를 사용할 수 없습니다.");
  measure.font = labelFont;
  const labelWidth = Math.ceil(measure.measureText(model.name).width) + 6;

  const pillWidth =
    PILL_PAD_X * 2 + model.people * PERSON_W + (model.people - 1) * PERSON_GAP;
  const width = Math.max(CIRCLE + PAD * 2, labelWidth + PAD * 2);
  const centerX = width / 2;
  const centerY = PAD + CIRCLE / 2;
  const pillTop = PAD + CIRCLE - 7;
  const labelTop = pillTop + PILL_H + 2;
  const height = labelTop + LABEL_H + 2;

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * SCALE);
  canvas.height = Math.ceil(height * SCALE);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("캔버스를 사용할 수 없습니다.");
  ctx.scale(SCALE, SCALE);

  const ring = selected ? RING_SELECTED : RING;
  const radius = CIRCLE / 2;

  // 선택된 마커는 바깥에 옅은 후광을 둔다. 색이 아니라 두께와 후광으로도 눈에 띈다.
  if (selected) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(31, 42, 36, 0.22)";
    ctx.fill();
  }

  // 흰 바탕 + 그림자
  ctx.save();
  ctx.shadowColor = "rgba(31, 42, 36, 0.28)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  // 대표 이미지(원 안쪽에 맞춘다)
  if (image) {
    const inner = radius - ring;
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, inner, 0, Math.PI * 2);
    ctx.clip();
    const box = inner * 2 - 4;
    const scale = Math.min(box / image.width, box / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.drawImage(image, centerX - w / 2, centerY - h / 2 + 1, w, h);
    ctx.restore();
  }

  // 혼잡도 색 테두리
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius - ring / 2, 0, Math.PI * 2);
  ctx.lineWidth = ring;
  ctx.strokeStyle = model.color;
  ctx.stroke();

  // 사람 아이콘 알약
  const pillLeft = centerX - pillWidth / 2;
  ctx.save();
  ctx.shadowColor = "rgba(31, 42, 36, 0.22)";
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;
  roundedRect(ctx, pillLeft, pillTop, pillWidth, PILL_H, PILL_H / 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, pillLeft, pillTop, pillWidth, PILL_H, PILL_H / 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = model.color;
  ctx.stroke();

  const person = new Path2D(PERSON_PATH);
  const personScale = PERSON_H / PERSON_PATH_SIZE.height;
  for (let i = 0; i < model.people; i += 1) {
    ctx.save();
    ctx.translate(
      pillLeft + PILL_PAD_X + i * (PERSON_W + PERSON_GAP),
      pillTop + (PILL_H - PERSON_H) / 2,
    );
    ctx.scale(personScale, personScale);
    ctx.fillStyle = "#2b3631";
    ctx.fill(person);
    ctx.restore();
  }

  // 지역 이름: 흰 외곽선으로 지도 위에서도 읽히게 한다.
  ctx.font = labelFont;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
  ctx.strokeText(model.name, centerX, labelTop + LABEL_H / 2);
  ctx.fillStyle = "#1f2a24";
  ctx.fillText(model.name, centerX, labelTop + LABEL_H / 2);

  return {
    dataUrl: canvas.toDataURL("image/png"),
    width,
    height,
    anchorX: centerX,
    anchorY: centerY,
  };
}

/** 같은 지역, 단계, 선택 상태는 한 번만 그린다. */
export function renderMarkerImage(
  model: MarkerModel,
  selected: boolean,
): Promise<RenderedMarker> {
  const key = getMarkerImageKey(model, selected);
  const cached = renderCache.get(key);
  if (cached) return cached;
  const promise = draw(model, selected).catch((error: unknown) => {
    renderCache.delete(key);
    throw error;
  });
  renderCache.set(key, promise);
  return promise;
}
