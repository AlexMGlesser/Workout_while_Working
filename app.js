const WORKOUTS = [
  { id: "pushups", name: "Pushups", target: "20 reps" },
  { id: "situps", name: "Situps", target: "30 reps" },
  { id: "squats", name: "Squats", target: "30 reps" },
  { id: "planks", name: "Planks", target: "2 minutes" },
  { id: "dips", name: "Dips", target: "20 reps" },
];

const INTERVAL_SECONDS = 15 * 60;
const HISTORY_STORAGE_KEY = "focus-fit-history-v1";
let audioContext = null;

const timerDisplay = document.getElementById("timerDisplay");
const setPrompt = document.getElementById("setPrompt");
const startBtn = document.getElementById("startBtn");
const completeSetBtn = document.getElementById("completeSetBtn");
const endBtn = document.getElementById("endBtn");
const currentExerciseEl = document.getElementById("currentExercise");
const setsLeftEl = document.getElementById("setsLeft");
const sessionTotalEl = document.getElementById("sessionTotal");
const progressList = document.getElementById("progressList");
const setLog = document.getElementById("setLog");
const historyList = document.getElementById("historyList");
const tabButtons = document.querySelectorAll(".tab");

const state = {
  sessionActive: false,
  awaitingSetCompletion: false,
  remainingSeconds: INTERVAL_SECONDS,
  timerId: null,
  currentWorkoutIndex: 0,
  setsLeftInCurrentRotation: 2,
  sessionStartedAt: null,
  sessionTotals: WORKOUTS.reduce((acc, workout) => {
    acc[workout.id] = 0;
    return acc;
  }, {}),
  setHistory: [],
  storedHistory: loadHistory(),
};

function formatSeconds(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function ensureAudioContext() {
  if (audioContext) {
    return audioContext;
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }

  audioContext = new AudioCtx();
  return audioContext;
}

function playNotificationSound() {
  const context = ensureAudioContext();
  if (!context) {
    return;
  }

  if (context.state === "suspended") {
    context.resume();
  }

  const pattern = [0, 0.18, 0.36];
  const duration = 0.11;

  pattern.forEach((offset) => {
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    const startAt = context.currentTime + offset;
    const stopAt = startAt + duration;

    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(880, startAt);

    gainNode.gain.setValueAtTime(0.0001, startAt);
    gainNode.gain.exponentialRampToValueAtTime(0.24, startAt + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(stopAt);
  });
}

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getCurrentWorkout() {
  return WORKOUTS[state.currentWorkoutIndex];
}

function getTotalSessionSets() {
  return Object.values(state.sessionTotals).reduce((sum, value) => sum + value, 0);
}

function updateTimerView() {
  timerDisplay.textContent = formatSeconds(state.remainingSeconds);
}

function updatePrompt() {
  if (!state.sessionActive) {
    setPrompt.textContent = "Start your workout to begin.";
    return;
  }

  const workout = getCurrentWorkout();
  if (state.awaitingSetCompletion) {
    const setNumber = 3 - state.setsLeftInCurrentRotation;
    setPrompt.textContent = `Do ${workout.name} (${workout.target}) - set ${setNumber} of 2.`;
  } else {
    setPrompt.textContent = `Rest window running. Next: ${workout.name} (${workout.target}).`;
  }
}

function updateSessionStats() {
  const workout = getCurrentWorkout();
  currentExerciseEl.textContent = state.sessionActive ? `${workout.name} (${workout.target})` : "-";
  setsLeftEl.textContent = state.setsLeftInCurrentRotation;
  sessionTotalEl.textContent = getTotalSessionSets().toString();

  progressList.innerHTML = "";
  WORKOUTS.forEach((workoutItem) => {
    const li = document.createElement("li");
    li.textContent = `${workoutItem.name}: ${state.sessionTotals[workoutItem.id]} sets done`;
    progressList.append(li);
  });

  setLog.innerHTML = "";
  if (!state.setHistory.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No sets completed yet.";
    setLog.append(li);
    return;
  }

  state.setHistory
    .slice()
    .reverse()
    .forEach((entry) => {
      const li = document.createElement("li");
      li.textContent = `${entry.time} - ${entry.name} (${entry.target})`; 
      setLog.append(li);
    });
}

function syncButtons() {
  startBtn.disabled = state.sessionActive;
  endBtn.disabled = !state.sessionActive;
  completeSetBtn.disabled = !(state.sessionActive && state.awaitingSetCompletion);
}

function advanceRotationIfNeeded() {
  if (state.setsLeftInCurrentRotation > 0) {
    return;
  }

  state.currentWorkoutIndex = (state.currentWorkoutIndex + 1) % WORKOUTS.length;
  state.setsLeftInCurrentRotation = 2;
}

function triggerSetPrompt() {
  state.awaitingSetCompletion = true;
  updatePrompt();
  syncButtons();
  playNotificationSound();

  // Visual nudge when it is time for work.
  document.title = "Time For Your Set";
  setTimeout(() => {
    document.title = "Focus Fit Interval Planner";
  }, 1500);
}

function startCountdown() {
  if (!state.sessionActive) {
    return;
  }

  clearInterval(state.timerId);
  state.awaitingSetCompletion = false;
  state.remainingSeconds = INTERVAL_SECONDS;
  updateTimerView();
  updatePrompt();
  syncButtons();

  state.timerId = setInterval(() => {
    state.remainingSeconds -= 1;
    updateTimerView();

    if (state.remainingSeconds <= 0) {
      clearInterval(state.timerId);
      state.timerId = null;
      state.remainingSeconds = 0;
      updateTimerView();
      triggerSetPrompt();
    }
  }, 1000);
}

function startSession() {
  ensureAudioContext();
  state.sessionActive = true;
  state.sessionStartedAt = Date.now();
  state.currentWorkoutIndex = 0;
  state.setsLeftInCurrentRotation = 2;
  state.awaitingSetCompletion = false;
  state.setHistory = [];
  WORKOUTS.forEach((workout) => {
    state.sessionTotals[workout.id] = 0;
  });

  updateSessionStats();
  updatePrompt();
  syncButtons();
  startCountdown();
}

function completeSet() {
  if (!state.awaitingSetCompletion || !state.sessionActive) {
    return;
  }

  const workout = getCurrentWorkout();
  state.sessionTotals[workout.id] += 1;
  state.setsLeftInCurrentRotation -= 1;
  state.setHistory.push({
    time: nowLabel(),
    name: workout.name,
    target: workout.target,
  });

  advanceRotationIfNeeded();
  updateSessionStats();
  startCountdown();
}

function resetToIdle() {
  clearInterval(state.timerId);
  state.timerId = null;
  state.sessionActive = false;
  state.awaitingSetCompletion = false;
  state.remainingSeconds = INTERVAL_SECONDS;
  state.currentWorkoutIndex = 0;
  state.setsLeftInCurrentRotation = 2;
  state.sessionStartedAt = null;
  updateTimerView();
  updatePrompt();
  updateSessionStats();
  syncButtons();
}

function endSession() {
  if (!state.sessionActive) {
    return;
  }

  const endedAt = Date.now();
  const snapshot = {
    endedAt,
    startedAt: state.sessionStartedAt,
    durationMinutes: Math.max(1, Math.round((endedAt - state.sessionStartedAt) / 60000)),
    totalSets: getTotalSessionSets(),
    totals: { ...state.sessionTotals },
  };

  state.storedHistory.unshift(snapshot);
  saveHistory(state.storedHistory);
  renderHistory();
  resetToIdle();
}

function saveHistory(history) {
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function formatHistoryTotals(totals) {
  return WORKOUTS.map((workout) => `${workout.name}: ${totals[workout.id] || 0} sets`).join(" | ");
}

function renderHistory() {
  historyList.innerHTML = "";

  if (!state.storedHistory.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "No completed sessions yet. End a workout to save it here.";
    historyList.append(p);
    return;
  }

  state.storedHistory.forEach((entry) => {
    const item = document.createElement("article");
    item.className = "history-item";

    const heading = document.createElement("h4");
    heading.textContent = new Date(entry.endedAt).toLocaleString();

    const summary = document.createElement("p");
    summary.textContent = `Duration: ${entry.durationMinutes} min | Total sets: ${entry.totalSets}`;

    const totals = document.createElement("p");
    totals.textContent = formatHistoryTotals(entry.totals);

    item.append(heading, summary, totals);
    historyList.append(item);
  });
}

function activateTab(tabName) {
  tabButtons.forEach((button) => {
    const isActive = button.dataset.tab === tabName;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-selected", isActive.toString());
  });

  document.querySelectorAll(".tab-content").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `${tabName}Tab`);
  });
}

startBtn.addEventListener("click", startSession);
completeSetBtn.addEventListener("click", completeSet);
endBtn.addEventListener("click", endSession);

tabButtons.forEach((button) => {
  button.addEventListener("click", () => activateTab(button.dataset.tab));
});

updateTimerView();
updatePrompt();
updateSessionStats();
syncButtons();
renderHistory();
