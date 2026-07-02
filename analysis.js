const COLORS = [
  "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#ca8a04",
  "#16a34a", "#0891b2", "#4f46e5", "#c026d3", "#dc2626",
  "#0d9488", "#65a30d", "#9333ea", "#e11d48", "#0284c7", "#57534e", "#0369a1",
];

let summary = null;
let sample = [];
let charts = {};
let map = null;

async function loadData() {
  const [sRes, sampleRes] = await Promise.all([
    fetch("data/summary.json"),
    fetch("data/sample.json"),
  ]);
  summary = await sRes.json();
  sample = await sampleRes.json();
}

function fmt(n) {
  return n.toLocaleString("ko-KR");
}

function renderPage() {
  document.getElementById("app").innerHTML = `
    <section class="hero">
      <h1>공공 와이파이 현황 분석</h1>
      <p>전국 공공 와이파이 AP ${fmt(summary.total)}개소 데이터를 시·도, 시·군·구, 설치 유형, 시설 유형별로 분석했습니다.</p>
    </section>

    <div class="kpi-grid">
      <div class="kpi-card"><div class="label">총 AP 수</div><div class="value">${fmt(summary.total)}</div><div class="sub">전국 공공 와이파이</div></div>
      <div class="kpi-card"><div class="label">시·도</div><div class="value">${summary.provinceCount}</div><div class="sub">광역자치단체</div></div>
      <div class="kpi-card"><div class="label">시·군·구</div><div class="value">${fmt(summary.districtCount)}</div><div class="sub">기초자치단체</div></div>
      <div class="kpi-card"><div class="label">1위 지역</div><div class="value" style="font-size:1.2rem">${summary.byProvince[0].name}</div><div class="sub">${fmt(summary.byProvince[0].count)}개소</div></div>
    </div>

    <div class="chart-grid">
      <div class="chart-card">
        <h2>시·도별 AP 수</h2>
        <p class="desc">지역별 공공 와이파이 설치 현황</p>
        <div class="chart-wrap"><canvas id="chart-province"></canvas></div>
      </div>
      <div class="chart-card">
        <h2>설치 유형</h2>
        <p class="desc">AP 명칭 기준 옥내/옥외 분류</p>
        <div class="chart-wrap"><canvas id="chart-type"></canvas></div>
      </div>
      <div class="chart-card full">
        <h2>시·군·구 Top 15</h2>
        <p class="desc">AP가 가장 많이 설치된 지역</p>
        <div class="chart-wrap tall"><canvas id="chart-district"></canvas></div>
      </div>
      <div class="chart-card">
        <h2>시설 유형 키워드</h2>
        <p class="desc">AP 명칭·주소 키워드 빈도</p>
        <div class="chart-wrap"><canvas id="chart-keyword"></canvas></div>
      </div>
      <div class="chart-card">
        <h2>시·도별 상세</h2>
        <p class="desc">선택한 시·도 내 시·군·구 분포</p>
        <div class="filter-row">
          <select id="province-select" onchange="updateDistrictChart()"></select>
        </div>
        <div class="chart-wrap"><canvas id="chart-province-detail"></canvas></div>
      </div>
      <div class="chart-card full">
        <h2>샘플 AP 위치 지도</h2>
        <p class="desc">데이터 샘플 500건 좌표 표시 (전체 ${fmt(summary.total)}건 중)</p>
        <div id="map" class="chart-wrap map"></div>
      </div>
    </div>

    <div class="table-card">
      <div class="table-header">
        <h2>AP 목록 (샘플 500건)</h2>
        <input class="search-input" id="search" placeholder="지역, 주소, AP명 검색..." oninput="renderTable()" />
      </div>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead>
            <tr><th>시·도</th><th>시·군·구</th><th>AP명</th><th>주소</th><th>위도</th><th>경도</th></tr>
          </thead>
          <tbody id="table-body"></tbody>
        </table>
      </div>
    </div>

    <p class="footer-note">데이터 출처: 공공와이파이.csv (${fmt(summary.total)}건) · 시각화용 요약 데이터 생성</p>
  `;

  initProvinceSelect();
  renderCharts();
  renderTable();
  initMap();
}

function initProvinceSelect() {
  const sel = document.getElementById("province-select");
  sel.innerHTML = summary.byProvince.map((p) =>
    `<option value="${p.name}">${p.name} (${fmt(p.count)})</option>`
  ).join("");
}

function chartDefaults() {
  Chart.defaults.font.family = "Pretendard, system-ui, sans-serif";
  Chart.defaults.color = "#64748b";
}

function renderCharts() {
  chartDefaults();
  destroyCharts();

  charts.province = new Chart(document.getElementById("chart-province"), {
    type: "bar",
    data: {
      labels: summary.byProvince.map((p) => p.name),
      datasets: [{
        data: summary.byProvince.map((p) => p.count),
        backgroundColor: COLORS,
        borderRadius: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { callback: (v) => fmt(v) } },
        x: { ticks: { maxRotation: 45, font: { size: 11 } } },
      },
    },
  });

  const t = summary.installType;
  charts.type = new Chart(document.getElementById("chart-type"), {
    type: "doughnut",
    data: {
      labels: ["옥내", "옥외", "기타/미분류"],
      datasets: [{
        data: [t.indoor, t.outdoor, t.other],
        backgroundColor: ["#2563eb", "#16a34a", "#94a3b8"],
        borderWidth: 0,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.label}: ${fmt(ctx.raw)} (${(ctx.raw / summary.total * 100).toFixed(1)}%)`,
          },
        },
      },
    },
  });

  const top = summary.topDistricts.slice(0, 15);
  charts.district = new Chart(document.getElementById("chart-district"), {
    type: "bar",
    data: {
      labels: top.map((d) => d.name),
      datasets: [{
        data: top.map((d) => d.count),
        backgroundColor: "#2563eb",
        borderRadius: 6,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: { ticks: { callback: (v) => fmt(v) } } },
    },
  });

  charts.keyword = new Chart(document.getElementById("chart-keyword"), {
    type: "bar",
    data: {
      labels: summary.topKeywords.map((k) => k.name),
      datasets: [{
        data: summary.topKeywords.map((k) => k.count),
        backgroundColor: "#7c3aed",
        borderRadius: 6,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: { ticks: { callback: (v) => fmt(v) } } },
    },
  });

  updateDistrictChart();
}

function updateDistrictChart() {
  const province = document.getElementById("province-select").value;
  const data = summary.districtByProvince[province] || [];

  if (charts.provinceDetail) charts.provinceDetail.destroy();

  charts.provinceDetail = new Chart(document.getElementById("chart-province-detail"), {
    type: "bar",
    data: {
      labels: data.map((d) => d.name),
      datasets: [{
        data: data.map((d) => d.count),
        backgroundColor: "#0891b2",
        borderRadius: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { callback: (v) => fmt(v) } },
        x: { ticks: { maxRotation: 45, font: { size: 11 } } },
      },
    },
  });
}

function initMap() {
  map = L.map("map").setView([36.5, 127.8], 7);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap",
  }).addTo(map);

  sample.forEach((row) => {
    L.circleMarker([row.lat, row.lng], {
      radius: 4,
      color: "#2563eb",
      fillColor: "#2563eb",
      fillOpacity: 0.5,
      weight: 1,
    }).bindPopup(`<strong>${row.name}</strong><br>${row.address}`).addTo(map);
  });
}

function renderTable() {
  const q = (document.getElementById("search")?.value || "").toLowerCase();
  const filtered = sample.filter((r) =>
    !q || [r.province, r.district, r.name, r.address].join(" ").toLowerCase().includes(q)
  ).slice(0, 100);

  document.getElementById("table-body").innerHTML = filtered.map((r) =>
    `<tr>
      <td>${r.province}</td>
      <td>${r.district}</td>
      <td class="name" title="${r.name}">${r.name}</td>
      <td class="name" title="${r.address}">${r.address}</td>
      <td>${r.lat.toFixed(5)}</td>
      <td>${r.lng.toFixed(5)}</td>
    </tr>`
  ).join("") || `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:32px">검색 결과가 없습니다</td></tr>`;
}

function destroyCharts() {
  Object.values(charts).forEach((c) => c?.destroy());
  charts = {};
}

loadData().then(renderPage).catch((err) => {
  document.getElementById("app").innerHTML =
    `<div class="loading">데이터 로드 실패: ${err.message}<br><small>python -m http.server 로 실행해 주세요.</small></div>`;
});
