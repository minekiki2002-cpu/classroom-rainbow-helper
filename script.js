import { initializeApp } from "https://www.gstatic.com/firebasejs/11.8.0/firebase-app.js";
import {
  addDoc,
  collection,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.8.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const els = {
  cloudStatus: document.querySelector("#cloudStatus"),
  timerDisplay: document.querySelector("#timerDisplay"),
  minutesInput: document.querySelector("#minutesInput"),
  secondsInput: document.querySelector("#secondsInput"),
  startTimerBtn: document.querySelector("#startTimerBtn"),
  pauseTimerBtn: document.querySelector("#pauseTimerBtn"),
  resetTimerBtn: document.querySelector("#resetTimerBtn"),
  timerMessage: document.querySelector("#timerMessage"),
  textColorInput: document.querySelector("#textColorInput"),
  fontSizeInput: document.querySelector("#fontSizeInput"),
  fontSizeOutput: document.querySelector("#fontSizeOutput"),
  notebookInput: document.querySelector("#notebookInput"),
  notebookPreview: document.querySelector("#notebookPreview"),
  numberWheel: document.querySelector("#numberWheel"),
  studentCountInput: document.querySelector("#studentCountInput"),
  excludeInput: document.querySelector("#excludeInput"),
  spinBtn: document.querySelector("#spinBtn"),
  wheelResult: document.querySelector("#wheelResult"),
  wordForm: document.querySelector("#wordForm"),
  studentNameInput: document.querySelector("#studentNameInput"),
  wordInput: document.querySelector("#wordInput"),
  wordCloud: document.querySelector("#wordCloud"),
  wordStats: document.querySelector("#wordStats")
};

const timerState = {
  totalSeconds: 300,
  remainingSeconds: 300,
  intervalId: null
};

const wheelState = {
  rotation: 0,
  numbers: []
};

const firebaseState = {
  db: null,
  enabled: false
};

const wheelColors = ["#ffcf5a", "#ff8f70", "#7ad6c5", "#8bb7ff", "#c69cff", "#9bd66d"];
const wordColors = ["#255c99", "#db5461", "#1b998b", "#f29e4c", "#6c63b7", "#2f6f3e"];

function hasFirebaseConfig(config) {
  return Object.values(config).every((value) => {
    return typeof value === "string" && value.trim() && !value.includes("請填入");
  });
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const restSeconds = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${restSeconds}`;
}

function syncTimerInputs() {
  const minutes = Math.floor(timerState.remainingSeconds / 60);
  const seconds = timerState.remainingSeconds % 60;
  els.minutesInput.value = minutes;
  els.secondsInput.value = seconds;
}

function renderTimer() {
  els.timerDisplay.textContent = formatTime(timerState.remainingSeconds);
  els.timerDisplay.classList.toggle("ending", timerState.remainingSeconds > 0 && timerState.remainingSeconds <= 10);
}

function readTimerInputs() {
  const minutes = Math.max(0, Math.min(99, Number(els.minutesInput.value) || 0));
  const seconds = Math.max(0, Math.min(59, Number(els.secondsInput.value) || 0));
  return Math.max(1, minutes * 60 + seconds);
}

function setTimer(seconds) {
  timerState.totalSeconds = seconds;
  timerState.remainingSeconds = seconds;
  syncTimerInputs();
  renderTimer();
}

function startTimer() {
  if (timerState.intervalId) return;
  timerState.totalSeconds = readTimerInputs();
  if (timerState.remainingSeconds <= 0) timerState.remainingSeconds = timerState.totalSeconds;
  els.timerMessage.textContent = "倒數中，請把注意力交給現在的任務。";
  timerState.intervalId = window.setInterval(() => {
    timerState.remainingSeconds -= 1;
    renderTimer();
    if (timerState.remainingSeconds <= 0) {
      pauseTimer();
      els.timerMessage.textContent = "時間到！可以收束討論或請學生回到座位。";
    }
  }, 1000);
}

function pauseTimer() {
  window.clearInterval(timerState.intervalId);
  timerState.intervalId = null;
}

function resetTimer() {
  pauseTimer();
  setTimer(readTimerInputs());
  els.timerMessage.textContent = "適合討論、整理書包、安靜閱讀和小組任務。";
}

function updateNotebookPreview() {
  const fontSize = `${els.fontSizeInput.value}px`;
  els.fontSizeOutput.textContent = fontSize;
  els.notebookPreview.textContent = els.notebookInput.value || "在上方輸入聯絡簿內容。";
  els.notebookPreview.style.color = els.textColorInput.value;
  els.notebookPreview.style.fontSize = fontSize;
}

function parseExcludedNumbers() {
  return new Set(
    els.excludeInput.value
      .split(/[,，\s]+/)
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isInteger(value) && value > 0)
  );
}

function getWheelNumbers() {
  const count = Math.max(1, Math.min(60, Number(els.studentCountInput.value) || 1));
  const excluded = parseExcludedNumbers();
  return Array.from({ length: count }, (_, index) => index + 1).filter((number) => !excluded.has(number));
}

function drawWheel() {
  const canvas = els.numberWheel;
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  const radius = size / 2 - 12;
  const center = size / 2;
  const numbers = getWheelNumbers();
  wheelState.numbers = numbers;
  ctx.clearRect(0, 0, size, size);

  if (!numbers.length) {
    ctx.fillStyle = "#fff5d6";
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#28456f";
    ctx.font = "700 22px Arial";
    ctx.textAlign = "center";
    ctx.fillText("沒有可抽號碼", center, center);
    return;
  }

  const slice = (Math.PI * 2) / numbers.length;
  ctx.save();
  ctx.translate(center, center);
  ctx.rotate((wheelState.rotation * Math.PI) / 180);

  numbers.forEach((number, index) => {
    const start = index * slice;
    const end = start + slice;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, start, end);
    ctx.closePath();
    ctx.fillStyle = wheelColors[index % wheelColors.length];
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.rotate(start + slice / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#26344f";
    ctx.font = numbers.length > 36 ? "700 12px Arial" : "800 16px Arial";
    ctx.fillText(number.toString(), radius - 18, 5);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#26344f";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#26344f";
  ctx.font = "900 18px Arial";
  ctx.textAlign = "center";
  ctx.fillText("抽", 0, 7);
  ctx.restore();
}

function spinWheel() {
  const numbers = getWheelNumbers();
  if (!numbers.length) {
    els.wheelResult.textContent = "所有號碼都被略過了，請調整設定。";
    drawWheel();
    return;
  }

  els.spinBtn.disabled = true;
  const winnerIndex = Math.floor(Math.random() * numbers.length);
  const sliceDegrees = 360 / numbers.length;
  const centerOfWinner = winnerIndex * sliceDegrees + sliceDegrees / 2;
  const targetRotation = 270 - centerOfWinner;
  const extraSpins = 360 * (5 + Math.floor(Math.random() * 3));
  const startRotation = wheelState.rotation;
  const finalRotation = startRotation + extraSpins + targetRotation - (startRotation % 360);
  const start = performance.now();
  const duration = 3200;

  function animate(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    wheelState.rotation = startRotation + (finalRotation - startRotation) * eased;
    drawWheel();
    if (progress < 1) {
      requestAnimationFrame(animate);
      return;
    }
    wheelState.rotation = finalRotation % 360;
    drawWheel();
    els.wheelResult.textContent = `抽到 ${numbers[winnerIndex]} 號`;
    els.spinBtn.disabled = false;
  }

  requestAnimationFrame(animate);
}

function normalizeWord(text) {
  return text.trim().replace(/\s+/g, " ").slice(0, 24);
}

function renderWords(words) {
  if (!words.length) {
    els.wordCloud.innerHTML = "<span class=\"empty-word\">等待第一個回應</span>";
    els.wordStats.textContent = "學生送出後會即時出現在這裡。";
    return;
  }

  const counts = new Map();
  words.forEach((item) => {
    const word = normalizeWord(item.word);
    if (!word) return;
    counts.set(word, (counts.get(word) || 0) + 1);
  });

  const maxCount = Math.max(...counts.values());
  els.wordCloud.innerHTML = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hant"))
    .map(([word, count], index) => {
      const scale = maxCount === 1 ? 1 : count / maxCount;
      const size = Math.round(20 + scale * 34);
      const color = wordColors[index % wordColors.length];
      return `<span style="font-size:${size}px;color:${color}" title="${count} 次">${word}</span>`;
    })
    .join("");
  els.wordStats.textContent = `最近 ${words.length} 筆回應，整理成 ${counts.size} 個關鍵字。`;
}

function startFirebase() {
  if (!hasFirebaseConfig(firebaseConfig)) {
    els.cloudStatus.textContent = "尚未填入 Firebase 設定，文字雲目前只在本機示範。";
    renderWords([]);
    return;
  }

  try {
    const app = initializeApp(firebaseConfig);
    firebaseState.db = getFirestore(app);
    firebaseState.enabled = true;
    els.cloudStatus.textContent = "Firebase 已連線，文字雲會即時同步。";
    listenToWords();
  } catch (error) {
    els.cloudStatus.textContent = `Firebase 初始化失敗：${error.message}`;
    renderWords([]);
  }
}

function listenToWords() {
  const wordsQuery = query(
    collection(firebaseState.db, "wordcloud_words"),
    orderBy("createdAt", "desc"),
    limit(120)
  );

  onSnapshot(wordsQuery, (snapshot) => {
    const words = [];
    snapshot.forEach((doc) => words.push(doc.data()));
    renderWords(words);
    els.cloudStatus.textContent = "Firebase 已連線，文字雲會即時同步。";
  }, (error) => {
    els.cloudStatus.textContent = `讀取文字雲失敗：${error.message}`;
  });
}

async function submitWord(event) {
  event.preventDefault();
  const word = normalizeWord(els.wordInput.value);
  const student = normalizeWord(els.studentNameInput.value) || "匿名";
  if (!word) return;

  if (!firebaseState.enabled || !firebaseState.db) {
    renderWords([{ word, student }]);
    els.wordInput.value = "";
    els.cloudStatus.textContent = "目前是本機示範，填入 Firebase 後才會同步給全班。";
    return;
  }

  els.wordForm.querySelector("button").disabled = true;
  try {
    await addDoc(collection(firebaseState.db, "wordcloud_words"), {
      word,
      student,
      createdAt: serverTimestamp()
    });
    els.wordInput.value = "";
  } catch (error) {
    els.cloudStatus.textContent = `送出失敗：${error.message}`;
  } finally {
    els.wordForm.querySelector("button").disabled = false;
  }
}

document.querySelectorAll("[data-minutes]").forEach((button) => {
  button.addEventListener("click", () => {
    pauseTimer();
    setTimer(Number(button.dataset.minutes) * 60);
  });
});

els.startTimerBtn.addEventListener("click", startTimer);
els.pauseTimerBtn.addEventListener("click", pauseTimer);
els.resetTimerBtn.addEventListener("click", resetTimer);
els.minutesInput.addEventListener("input", resetTimer);
els.secondsInput.addEventListener("input", resetTimer);
els.textColorInput.addEventListener("input", updateNotebookPreview);
els.fontSizeInput.addEventListener("input", updateNotebookPreview);
els.notebookInput.addEventListener("input", updateNotebookPreview);
els.studentCountInput.addEventListener("input", drawWheel);
els.excludeInput.addEventListener("input", drawWheel);
els.spinBtn.addEventListener("click", spinWheel);
els.wordForm.addEventListener("submit", submitWord);

renderTimer();
updateNotebookPreview();
drawWheel();
startFirebase();
