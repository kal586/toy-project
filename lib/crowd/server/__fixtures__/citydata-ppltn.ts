/** 2026-12-17 서울시 citydata_ppltn 실제 응답 모양(숫자는 문자열, 일부 필드만 남김). */
export const ppltnSuccess = {
  "SeoulRtd.citydata_ppltn": [
    {
      AREA_NM: "홍대 관광특구",
      AREA_CD: "POI007",
      AREA_CONGEST_LVL: "약간 붐빔",
      AREA_CONGEST_MSG: "사람이 몰려있을 수 있어요.",
      AREA_PPLTN_MIN: "42000",
      AREA_PPLTN_MAX: "44000",
      PPLTN_TIME: "2026-12-17 13:10",
      FCST_YN: "Y",
      FCST_PPLTN: [
        {
          FCST_TIME: "2026-12-17 14:00",
          FCST_CONGEST_LVL: "붐빔",
          FCST_PPLTN_MIN: "45000",
          FCST_PPLTN_MAX: "47000",
        },
        {
          FCST_TIME: "2026-12-17 15:00",
          FCST_CONGEST_LVL: "보통",
          FCST_PPLTN_MIN: "30000",
          FCST_PPLTN_MAX: "32000",
        },
      ],
    },
  ],
  RESULT: { "RESULT.CODE": "INFO-000", "RESULT.MESSAGE": "정상 처리되었습니다." },
};

export const ppltnNoForecast = {
  "SeoulRtd.citydata_ppltn": [
    { ...ppltnSuccess["SeoulRtd.citydata_ppltn"][0], FCST_YN: "N", FCST_PPLTN: [] },
  ],
  RESULT: { "RESULT.CODE": "INFO-000", "RESULT.MESSAGE": "정상 처리되었습니다." },
};

export const ppltnError = {
  RESULT: { "RESULT.CODE": "ERROR-500", "RESULT.MESSAGE": "서버 오류입니다." },
};
