import type { Station } from "@/lib/crowd/types";

// 임시: sample 키 5건. build-stations.ts로 교체한다.
export const STATIONS_DATA: Station[] = [
  { name: "서울", lines: ["1호선"], lat: 37.556228, lng: 126.972135 },
  { name: "시청", lines: ["1호선"], lat: 37.565715, lng: 126.977088 },
  { name: "종각", lines: ["1호선"], lat: 37.570161, lng: 126.982923 },
];
