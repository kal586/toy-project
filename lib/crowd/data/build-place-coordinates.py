"""place-coordinates.ts 생성 스크립트 (한 번 돌리는 용도, 런타임에서 쓰지 않는다).

사용법: python -I build-place-coordinates.py "<서울시 주요 121장소 영역.shp 경로>" > place-coordinates.ts.body
shp는 WGS84(GCS_WGS_1984) 폴리곤이다. 외부 라이브러리 없이 shp/dbf를 직접 읽는다.
각 지역의 대표점은 가장 큰 바깥 고리(ring)의 면적 무게중심이다.
"""
import struct, sys, json

def read_dbf(path):
    d = open(path, "rb").read()
    n, hl, rl = struct.unpack("<xxxxIHH", d[:12])
    fs, o = [], 32
    while d[o] != 0x0D:
        fs.append((d[o:o + 11].split(b"\0")[0].decode(), d[o + 16])); o += 32
    rows = []
    for i in range(n):
        r = d[hl + i * rl: hl + (i + 1) * rl]; p = 1; row = {}
        for nm, l in fs:
            row[nm] = r[p:p + l].decode("utf-8").strip(); p += l
        rows.append(row)
    return rows

def read_shp(path):
    d = open(path, "rb").read(); o = 100; out = []
    while o < len(d):
        clen = struct.unpack(">ii", d[o:o + 8])[1] * 2
        rec = d[o + 8: o + 8 + clen]; o += 8 + clen
        t = struct.unpack("<i", rec[:4])[0]
        if t == 0: out.append([]); continue
        np_, npt = struct.unpack("<ii", rec[36:44])
        parts = list(struct.unpack(f"<{np_}i", rec[44:44 + 4 * np_]))
        pts = struct.unpack(f"<{2 * npt}d", rec[44 + 4 * np_: 44 + 4 * np_ + 16 * npt])
        pts = [(pts[2 * i], pts[2 * i + 1]) for i in range(npt)]
        parts.append(npt)
        out.append([pts[parts[i]:parts[i + 1]] for i in range(np_)])
    return out

def ring_centroid(r):
    a = cx = cy = 0.0
    for (x0, y0), (x1, y1) in zip(r, r[1:] + r[:1]):
        c = x0 * y1 - x1 * y0; a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c
    a /= 2
    return (cx / (6 * a), cy / (6 * a), a) if a else None

base = sys.argv[1][:-4]
meta, geo = read_dbf(base + ".dbf"), read_shp(base + ".shp")
res = {}
for m, rings in zip(meta, geo):
    cs = [c for c in map(ring_centroid, rings) if c]
    lng, lat, _ = max(cs, key=lambda c: abs(c[2]))
    res[m["AREA_CD"]] = (m["AREA_NM"], round(lat, 6), round(lng, 6))
print(json.dumps(res, ensure_ascii=False))
