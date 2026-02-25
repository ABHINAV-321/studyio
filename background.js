const STORAGE_KEY = "studyCounterState";
const MAX_BADGE_TEXT = 999;

const defaultState = {
  lastDate: "",
  activeSubjectId: "",
  subjects: [
    { id: "math", name: "Math", target: 50 },
    { id: "physics", name: "Physics", target: 40 },
    { id: "chemistry", name: "Chemistry", target: 30 }
  ],
  completedToday: {}
};

function getTodayDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function normalizeState(state) {
  const merged = {
    ...defaultState,
    ...state,
    subjects: Array.isArray(state?.subjects) && state.subjects.length ? state.subjects : defaultState.subjects,
    completedToday: state?.completedToday && typeof state.completedToday === "object" ? state.completedToday : {}
  };

  if (!merged.activeSubjectId || !merged.subjects.some((s) => s.id === merged.activeSubjectId)) {
    merged.activeSubjectId = merged.subjects[0]?.id ?? "";
  }

  const today = getTodayDate();
  if (merged.lastDate !== today) {
    merged.lastDate = today;
    merged.completedToday = {};
  }

  for (const subject of merged.subjects) {
    if (typeof merged.completedToday[subject.id] !== "number" || merged.completedToday[subject.id] < 0) {
      merged.completedToday[subject.id] = 0;
    }
  }

  return merged;
}

async function getState() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  return normalizeState(stored[STORAGE_KEY]);
}

async function saveState(state) {
  const normalized = normalizeState(state);
  await chrome.storage.local.set({ [STORAGE_KEY]: normalized });
  await updateBadge(normalized);
  return normalized;
}

async function updateBadge(stateArg) {
  const state = stateArg ?? (await getState());
  const totalCompleted = Object.values(state.completedToday).reduce((sum, value) => sum + (Number.isFinite(value) ? value : 0), 0);

  let text = "";
  if (totalCompleted > 0) {
    text = totalCompleted > MAX_BADGE_TEXT ? `${MAX_BADGE_TEXT}+` : String(totalCompleted);
  }

  await chrome.action.setBadgeBackgroundColor({ color: "#0A84FF" });
  await chrome.action.setBadgeText({ text });
}

async function incrementActiveSubject() {
  const state = await getState();
  if (!state.activeSubjectId) return state;

  const current = state.completedToday[state.activeSubjectId] ?? 0;
  state.completedToday[state.activeSubjectId] = current + 1;

  return saveState(state);
}

chrome.runtime.onInstalled.addListener(async () => {
  const state = await getState();
  await saveState(state);
});

chrome.runtime.onStartup.addListener(async () => {
  await updateBadge();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    if (!message || typeof message !== "object") {
      sendResponse({ ok: false, error: "Invalid message" });
      return;
    }

    if (message.type === "incrementQuestion") {
      const state = await incrementActiveSubject();
      sendResponse({ ok: true, state });
      return;
    }

    if (message.type === "getState") {
      const state = await getState();
      await updateBadge(state);
      sendResponse({ ok: true, state });
      return;
    }

    if (message.type === "saveState") {
      const state = await saveState(message.state || {});
      sendResponse({ ok: true, state });
      return;
    }

    sendResponse({ ok: false, error: "Unknown action" });
  })().catch((error) => {
    sendResponse({ ok: false, error: error?.message || "Unknown error" });
  });

  return true;
});
