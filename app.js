const WIFI = {
  ssid: "Guest_WiFi_5G",
  password: "welcome2026!",
  security: "WPA",
};

const STEPS = {
  ios: [
    "설정 앱을 엽니다",
    "Wi-Fi를 선택합니다",
    `네트워크 목록에서 <strong>${WIFI.ssid}</strong>를 탭합니다`,
    `비밀번호 <strong>${WIFI.password}</strong>를 입력합니다`,
    "연결이 완료되면 이 페이지를 새로고침하세요",
  ],
  android: [
    "설정 → 연결 → Wi-Fi로 이동합니다",
    `목록에서 <strong>${WIFI.ssid}</strong>를 선택합니다`,
    `비밀번호 <strong>${WIFI.password}</strong>를 입력합니다`,
    "저장 또는 연결을 탭합니다",
    "연결 후 브라우저를 다시 열어주세요",
  ],
  windows: [
    "작업 표시줄의 Wi-Fi 아이콘을 클릭합니다",
    `네트워크 목록에서 <strong>${WIFI.ssid}</strong>를 선택합니다`,
    "연결을 클릭하고 비밀번호를 입력합니다",
    "네트워크 프로필 저장 여부를 선택합니다",
    "연결 완료 후 인터넷 사용이 가능합니다",
  ],
};

const FAQ = [
  { q: "비밀번호를 입력해도 연결이 안 돼요", a: "대소문자와 특수문자를 정확히 입력했는지 확인해 주세요. 그래도 안 되면 IT 지원팀(내선 1234)으로 연락해 주세요." },
  { q: "인터넷 속도가 느려요", a: "게스트 Wi-Fi는 최대 50Mbps로 제공됩니다. 대용량 다운로드나 영상 스트리밍은 제한될 수 있습니다." },
  { q: "몇 시간 동안 사용할 수 있나요?", a: "연결 후 24시간 동안 사용 가능합니다. 이후 자동으로 연결이 해제되며, 다시 연결하시면 됩니다." },
  { q: "회사 내부망에도 접속되나요?", a: "게스트 Wi-Fi는 인터넷만 제공하며, 사내 시스템 및 프린터에는 접근할 수 없습니다." },
];

let activeTab = "ios";

function wifiQrString() {
  return `WIFI:T:${WIFI.security};S:${WIFI.ssid};P:${WIFI.password};;`;
}

function renderQr() {
  const data = encodeURIComponent(wifiQrString());
  document.getElementById("qr-img").src =
    `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${data}`;
}

function renderTabs() {
  const labels = { ios: "iPhone / iPad", android: "Android", windows: "Windows" };
  document.getElementById("tabs").innerHTML = Object.keys(labels).map((key) =>
    `<button class="tab ${activeTab === key ? "active" : ""}" onclick="setTab('${key}')">${labels[key]}</button>`
  ).join("");
}

function renderSteps() {
  document.getElementById("steps").innerHTML = STEPS[activeTab].map((step, i) =>
    `<div class="step"><span class="step-num">${i + 1}</span><p>${step}</p></div>`
  ).join("");
}

function setTab(key) {
  activeTab = key;
  renderTabs();
  renderSteps();
}

function renderFaq() {
  document.getElementById("faq-list").innerHTML = FAQ.map((item, i) =>
    `<details class="faq-item">
      <summary>${item.q}</summary>
      <p>${item.a}</p>
    </details>`
  ).join("");
}

async function copyText(id) {
  const text = document.getElementById(id).textContent;
  try {
    await navigator.clipboard.writeText(text);
    showToast();
  } catch {
    const input = document.createElement("input");
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    document.body.removeChild(input);
    showToast();
  }
}

function showToast() {
  const toast = document.getElementById("copy-toast");
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2000);
}

function checkOnline() {
  const badge = document.getElementById("status-badge");
  if (navigator.onLine) {
    badge.textContent = "● 연결 가능";
    badge.className = "status online";
  } else {
    badge.textContent = "● 오프라인";
    badge.className = "status offline";
  }
}

renderQr();
renderTabs();
renderSteps();
renderFaq();
checkOnline();
window.addEventListener("online", checkOnline);
window.addEventListener("offline", checkOnline);
