"""공공와이파이.csv → summary.json, sample.json 생성"""
import csv
import json
import os
from collections import Counter, defaultdict

SRC = os.path.join(os.path.dirname(__file__), "..", "..", "..", "Users", "doubl", "Downloads", "공공와이파이.csv")
# 프로젝트 내 CSV가 있으면 우선 사용
LOCAL = os.path.join(os.path.dirname(__file__), "..", "data", "공공와이파이.csv")
OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "data")

def main():
    src = LOCAL if os.path.exists(LOCAL) else r"c:\Users\doubl\Downloads\공공와이파이.csv"
    os.makedirs(OUT_DIR, exist_ok=True)

    province = Counter()
    district = Counter()
    indoor = outdoor = other = 0
    keywords = Counter()
    province_district = defaultdict(Counter)
    places = Counter()
    rows = []

    with open(src, encoding="cp949") as f:
        for i, row in enumerate(csv.reader(f)):
            if len(row) < 6:
                continue
            p, d, addr, name = row[0].strip(), row[1].strip(), row[2].strip(), row[3].strip()
            lat, lng = row[4].strip(), row[5].strip()
            province[p] += 1
            district[f"{p} {d}"] += 1
            province_district[p][d] += 1
            if "옥내" in name:
                indoor += 1
            elif "옥외" in name:
                outdoor += 1
            else:
                other += 1
            for kw in ["도서관", "공원", "시장", "체육관", "보건소", "행정", "지하철", "버스", "학교", "복지", "주민센터", "사무소", "휴양", "박물관", "미술관"]:
                if kw in name or kw in addr:
                    keywords[kw] += 1
            if i < 500:
                rows.append({"province": p, "district": d, "address": addr, "name": name, "lat": float(lat), "lng": float(lng)})

    summary = {
        "total": sum(province.values()),
        "provinceCount": len(province),
        "districtCount": len(district),
        "installType": {"indoor": indoor, "outdoor": outdoor, "other": other},
        "byProvince": [{"name": k, "count": v} for k, v in province.most_common()],
        "topDistricts": [{"name": k, "count": v} for k, v in district.most_common(30)],
        "topKeywords": [{"name": k, "count": v} for k, v in keywords.most_common(15)],
        "districtByProvince": {
            p: [{"name": d, "count": c} for d, c in prov.most_common(15)]
            for p, prov in sorted(province_district.items(), key=lambda x: -sum(x[1].values()))[:17]
        },
    }

    with open(os.path.join(OUT_DIR, "summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    with open(os.path.join(OUT_DIR, "sample.json"), "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False)

    print(f"완료: {summary['total']}건 → {OUT_DIR}")

if __name__ == "__main__":
    main()
