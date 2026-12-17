/** 역 이름에 "역"을 붙여 화면에 보여 준다. 이미 "역"으로 끝나면 그대로 둔다. */
export function stationLabel(name: string): string {
  return name.endsWith("역") ? name : `${name}역`;
}
