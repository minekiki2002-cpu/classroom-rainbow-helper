const missions = [
  {
    title: "水桶救援",
    story: "探險隊只剩 3/4 桶水。每位隊員過沙地需要 1/8 桶水。這些水可以讓幾位隊員安全通過？",
    dividend: [3, 4],
    divisor: [1, 8],
    answer: 6,
    prediction: "larger",
    hint: "把 3/4 想成 6 個 1/8，所以可以裝成 6 組。",
    misconception: "如果你覺得除法一定會變小，這關會反過來提醒你：除以很小的一份，是在數有幾份，所以組數可能變大。"
  },
  {
    title: "繩索橋",
    story: "峽谷邊有 2 公尺繩索，每個橋節需要 2/5 公尺。最多可以做出幾個完整橋節？",
    dividend: [2, 1],
    divisor: [2, 5],
    answer: 5,
    prediction: "larger",
    hint: "2 公尺裡有 5 個 2/5 公尺，因為 2 = 10/5。",
    misconception: "這不是把 2 平分成 2/5 份，而是在問：2 公尺裡面可以放進幾段 2/5 公尺。"
  },
  {
    title: "能量晶片",
    story: "傳送器有 5/6 格能量，每次啟動要用 1/3 格。最多能完整啟動幾次？還剩多少？",
    dividend: [5, 6],
    divisor: [1, 3],
    answer: 2.5,
    prediction: "larger",
    hint: "5/6 裡有 2 個完整的 1/3，還剩 1/6，也就是再半個 1/3。",
    misconception: "有剩下時，商可以是分數或小數；剩下的量要跟「每組大小」比較，不能只把餘數丟掉。"
  },
  {
    title: "倒數陷阱房",
    story: "最後一道門寫著：3/5 ÷ 2/3。門上有三個把手，只有理解「幾個 2/3 裝進 3/5」的人能打開。",
    dividend: [3, 5],
    divisor: [2, 3],
    answer: 0.9,
    accepted: ["9/10", "0.9"],
    prediction: "smaller",
    hint: "3/5 ÷ 2/3 = 3/5 × 3/2 = 9/10。這裡顛倒的是除數 2/3。",
    misconception: "常見錯誤是顛倒被除數，或兩個都顛倒。真正的理由是：要把除以 2/3 改寫成乘以它的倒數 3/2。"
  }
];

const state = {
  current: 0,
  solved: new Set(),
  selectedPrediction: null
};

const els = {
  startBtn: document.querySelector("#startBtn"),
  resetBtn: document.querySelector("#resetBtn"),
  missionList: document.querySelector("#missionList"),
  missionTag: document.querySelector("#missionTag"),
  missionTitle: document.querySelector("#missionTitle"),
  missionStory: document.querySelector("#missionStory"),
  scoreBadge: document.querySelector("#scoreBadge"),
  dividendBar: document.querySelector("#dividendBar"),
  divisorBar: document.querySelector("#divisorBar"),
  predictionChoices: document.querySelector("#predictionChoices"),
  answerInput: document.querySelector("#answerInput"),
  answerHint: document.querySelector("#answerHint"),
  feedback: document.querySelector("#feedback"),
  checkBtn: document.querySelector("#checkBtn"),
  showModelBtn: document.querySelector("#showModelBtn"),
  nextBtn: document.querySelector("#nextBtn")
};

const predictionLabels = {
  larger: "答案變大",
  smaller: "答案變小",
  same: "答案差不多"
};

function gcd(a, b) {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

function parseAnswer(value) {
  const text = value.trim();
  if (!text) return Number.NaN;
  if (text.includes("/")) {
    const [top, bottom] = text.split("/").map(Number);
    if (!Number.isFinite(top) || !Number.isFinite(bottom) || bottom === 0) return Number.NaN;
    return top / bottom;
  }
  return Number(text);
}

function renderMissionList() {
  els.missionList.innerHTML = missions.map((mission, index) => {
    const className = state.solved.has(index) ? "done" : index === state.current ? "current" : "";
    return `<li class="${className}"><span>${index + 1}</span>${mission.title}</li>`;
  }).join("");
}

function fractionValue([num, den]) {
  return num / den;
}

function renderBar(element, fraction, compareDenominator, grouped = false) {
  const [num, den] = fraction;
  const units = compareDenominator;
  const filledUnits = Math.round(fractionValue(fraction) * units);
  element.style.gridTemplateColumns = `repeat(${units}, minmax(0, 1fr))`;
  element.innerHTML = "";

  for (let i = 0; i < units; i += 1) {
    const cell = document.createElement("div");
    cell.className = "bar-cell";
    if (i < filledUnits) cell.classList.add("filled");
    if (grouped && i < filledUnits) cell.classList.add("grouped");
    element.appendChild(cell);
  }

  element.setAttribute("aria-label", `${num}/${den}`);
}

function renderMission() {
  const mission = missions[state.current];
  const commonDenominator = lcm(mission.dividend[1], mission.divisor[1]);
  const displayUnits = Math.max(commonDenominator * mission.dividend[0] / mission.dividend[1], commonDenominator);
  const barUnits = Math.max(commonDenominator, Math.ceil(displayUnits));

  state.selectedPrediction = null;
  els.missionTag.textContent = `任務 ${state.current + 1}`;
  els.missionTitle.textContent = mission.title;
  els.missionStory.textContent = mission.story;
  els.scoreBadge.textContent = `能量 ${state.solved.size} / ${missions.length}`;
  els.answerInput.value = "";
  els.answerHint.textContent = mission.hint;
  els.feedback.className = "feedback neutral";
  els.feedback.textContent = "讀完情境，先看圖，再想「可以裝成幾組」。";
  els.nextBtn.disabled = !state.solved.has(state.current);

  renderBar(els.dividendBar, mission.dividend, barUnits, false);
  renderBar(els.divisorBar, mission.divisor, barUnits, false);
  renderPredictionChoices();
  renderMissionList();
  updateStations();
}

function renderPredictionChoices() {
  els.predictionChoices.innerHTML = "";
  Object.entries(predictionLabels).forEach(([value, label]) => {
    const button = document.createElement("button");
    button.className = "choice-btn";
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", () => {
      state.selectedPrediction = value;
      document.querySelectorAll(".choice-btn").forEach((btn) => btn.classList.remove("selected"));
      button.classList.add("selected");
    });
    els.predictionChoices.appendChild(button);
  });
}

function updateStations() {
  document.querySelectorAll(".station").forEach((station, index) => {
    station.classList.toggle("active", index <= state.current);
  });
}

function isCorrect(mission, rawValue) {
  const normalized = rawValue.trim();
  if (mission.accepted && mission.accepted.includes(normalized)) return true;
  const numeric = parseAnswer(normalized);
  return Number.isFinite(numeric) && Math.abs(numeric - mission.answer) < 0.001;
}

function checkAnswer() {
  const mission = missions[state.current];
  const rawValue = els.answerInput.value;

  if (!state.selectedPrediction) {
    els.feedback.className = "feedback warn";
    els.feedback.textContent = "先做預測。預測不是考你猜對，而是幫你抓住「除以分數後會怎樣」的直覺。";
    return;
  }

  if (state.selectedPrediction !== mission.prediction) {
    els.feedback.className = "feedback warn";
    els.feedback.textContent = mission.misconception;
    return;
  }

  if (isCorrect(mission, rawValue)) {
    state.solved.add(state.current);
    els.feedback.className = "feedback good";
    els.feedback.textContent = state.current === missions.length - 1
      ? `傳送門修好了！${mission.hint} 你已經用「包含除」理解分數除法，也知道為什麼除以分數有時會讓答案變大。`
      : `成功！${mission.hint}`;
    els.nextBtn.disabled = state.current >= missions.length - 1;
    els.scoreBadge.textContent = `能量 ${state.solved.size} / ${missions.length}`;
    renderMissionList();
    return;
  }

  els.feedback.className = "feedback bad";
  els.feedback.textContent = `${mission.misconception} 再用圖數一數：被除數裡面能放進幾個除數大小的單位？`;
}

function showModel() {
  const mission = missions[state.current];
  const commonDenominator = lcm(mission.dividend[1], mission.divisor[1]);
  const barUnits = Math.max(commonDenominator, Math.ceil(fractionValue(mission.dividend) * commonDenominator));
  renderBar(els.dividendBar, mission.dividend, barUnits, true);
  els.feedback.className = "feedback neutral";
  els.feedback.textContent = "紅框代表正在把被除數切成同一個小單位。接著看每一組除數需要幾個小格，就能數出組數。";
}

function nextMission() {
  if (state.current < missions.length - 1) {
    state.current += 1;
    renderMission();
    return;
  }
  els.feedback.className = "feedback good";
  els.feedback.textContent = "傳送門修好了！你已經用「包含除」理解分數除法，也知道為什麼除以分數有時會讓答案變大。";
}

function resetGame() {
  state.current = 0;
  state.solved.clear();
  renderMission();
}

els.startBtn.addEventListener("click", () => {
  document.querySelector(".mission-area").scrollIntoView({ behavior: "smooth", block: "start" });
});
els.resetBtn.addEventListener("click", resetGame);
els.checkBtn.addEventListener("click", checkAnswer);
els.showModelBtn.addEventListener("click", showModel);
els.nextBtn.addEventListener("click", nextMission);
els.answerInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") checkAnswer();
});

renderMission();
