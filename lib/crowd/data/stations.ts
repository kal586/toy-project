import { STATIONS_DATA } from "./stations-data";

export const STATIONS = STATIONS_DATA;

const names = new Set(STATIONS.map((s) => s.name));

/** 도착 API에 넘겨도 되는 역 이름인지(우리가 아는 역인지). */
export const isKnownStation = (name: string): boolean => names.has(name);
