import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { PLACE_IMAGE_FALLBACK, type PlaceCrowd } from "@/lib/crowd/types";
import { PlaceDetail, formatForecastHour } from "./place-detail";

const place: PlaceCrowd = {
  code: "POI008",
  name: "경복궁",
  lat: 37.5796,
  lng: 126.977,
  level: "약간 붐빔",
  message: "사람이 몰려 있어요. 이동이 다소 느릴 수 있어요.",
  populationMin: 12000,
  populationMax: 14000,
  updatedAt: "2026-12-17 10:35",
  forecasts: [
    { time: "2026-12-17 11:00", level: "보통", populationMin: 9000, populationMax: 10000 },
    { time: "2026-12-17 12:00", level: "붐빔", populationMin: 15000, populationMax: 17000 },
  ],
};

test("대표 이미지, 이름 정보, 혼잡도 단계, 안내 문구, 추정 인구를 보여 준다", () => {
  render(<PlaceDetail place={place} />);

  const image = screen.getByRole("img", { name: "경복궁 대표 이미지" });
  expect(image.getAttribute("src")).toContain("/places/POI008.png");
  expect(screen.getByText("약간 붐빔")).toBeInTheDocument();
  expect(screen.getByText(place.message)).toBeInTheDocument();
  expect(screen.getByText("12,000～14,000명")).toBeInTheDocument();
});

test("혼잡도는 단계 이름과 함께 사람 아이콘을 단계 수만큼 그린다", () => {
  render(<PlaceDetail place={place} />);
  const current = screen.getByRole("region", { name: "현재 혼잡도" });
  expect(within(current).getByTestId("crowd-people").children).toHaveLength(3);
});

test("시간대별 예측을 시간마다 단계로 보여 준다", () => {
  render(<PlaceDetail place={place} />);
  const forecast = screen.getByRole("list");
  const items = within(forecast).getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(items[0]).toHaveTextContent("11시");
  expect(items[0]).toHaveTextContent("보통");
  expect(items[1]).toHaveTextContent("12시");
  expect(items[1]).toHaveTextContent("붐빔");
});

test("예측이 없으면 예측이 없다는 문구를 보여 준다", () => {
  render(<PlaceDetail place={{ ...place, forecasts: [] }} />);
  expect(screen.getByText("이 지역은 시간대별 예측이 없습니다.")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

test("대표 이미지를 불러오지 못하면 대체 이미지로 바꾼다", async () => {
  render(<PlaceDetail place={place} />);
  const image = screen.getByRole("img", { name: "경복궁 대표 이미지" });
  image.dispatchEvent(new Event("error"));
  expect(
    (await screen.findByRole("img", { name: "경복궁 대표 이미지" })).getAttribute("src"),
  ).toContain(PLACE_IMAGE_FALLBACK);
});

test("예측 시각에서 시만 꺼내고 형식이 다르면 원문을 둔다", () => {
  expect(formatForecastHour("2026-12-17 09:00")).toBe("9시");
  expect(formatForecastHour("내일")).toBe("내일");
});
