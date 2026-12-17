import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { FIXTURE_PLACES } from "./fixtures";
import { PlaceList } from "./place-list";

const places = FIXTURE_PLACES.slice(0, 3);

test("지역마다 이름과 혼잡도 단계를 글자로 가진 버튼을 둔다", () => {
  render(<PlaceList places={places} selectedCode={null} />);
  const nav = screen.getByRole("navigation", { name: "지역 목록" });
  expect(nav).toBeInTheDocument();
  expect(screen.getAllByRole("button")).toHaveLength(3);
  expect(
    screen.getByRole("button", { name: `${places[0].name}, 혼잡도 ${places[0].level}` }),
  ).toBeInTheDocument();
});

test("버튼을 누르면 그 지역 코드로 선택을 알린다", () => {
  const onSelectPlace = vi.fn();
  render(<PlaceList places={places} selectedCode={null} onSelectPlace={onSelectPlace} />);
  fireEvent.click(screen.getAllByRole("button")[1]);
  expect(onSelectPlace).toHaveBeenCalledWith(places[1].code);
});

test("선택된 지역은 눌린 상태로 알린다", () => {
  render(<PlaceList places={places} selectedCode={places[2].code} />);
  expect(screen.getAllByRole("button")[2]).toHaveAttribute("aria-pressed", "true");
  expect(screen.getAllByRole("button")[0]).toHaveAttribute("aria-pressed", "false");
});

test("지역이 없으면 아무것도 그리지 않는다", () => {
  const { container } = render(<PlaceList places={[]} selectedCode={null} />);
  expect(container).toBeEmptyDOMElement();
});
