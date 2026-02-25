function makeIdFromName(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || `subject-${Date.now()}`;
}

function getTodayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

async function getState() {
  const response = await chrome.runtime.sendMessage({ type: "getState" });
  if (!response?.ok) {
    throw new Error(response?.error || "Could not load state");
  }
  return response.state;
}

async function saveState(state) {
  const response = await chrome.runtime.sendMessage({ type: "saveState", state });
  if (!response?.ok) {
    throw new Error(response?.error || "Could not save state");
  }
  return response.state;
}

function computeTotals(state) {
  const totalCompleted = state.subjects.reduce(
    (sum, subject) => sum + (state.completedToday[subject.id] || 0),
    0
  );
  const totalTarget = state.subjects.reduce((sum, subject) => sum + Math.max(0, Number(subject.target) || 0), 0);
  return { totalCompleted, totalTarget };
}

function createSubjectCard(subject, state, onChange) {
  const completed = state.completedToday[subject.id] || 0;
  const target = Math.max(0, Number(subject.target) || 0);
  const percent = target === 0 ? 0 : Math.min(100, Math.round((completed / target) * 100));

  const card = document.createElement("article");
  card.className = "subject";

  const header = document.createElement("div");
  header.className = "subject-header";

  const titleWrap = document.createElement("div");
  titleWrap.className = "subject-title-wrap";

  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "activeSubject";
  radio.checked = subject.id === state.activeSubjectId;
  radio.addEventListener("change", () => onChange({ type: "setActive", id: subject.id }));

  const nameInput = document.createElement("input");
  nameInput.className = "subject-name";
  nameInput.type = "text";
  nameInput.value = subject.name;
  nameInput.maxLength = 30;
  nameInput.placeholder = "Subject";
  nameInput.addEventListener("change", () => {
    onChange({ type: "rename", id: subject.id, name: nameInput.value.trim() || "Untitled" });
  });

  titleWrap.append(radio, nameInput);

  const rightWrap = document.createElement("div");
  rightWrap.className = "target-wrap";

  const targetLabel = document.createElement("span");
  targetLabel.textContent = "Target";

  const targetInput = document.createElement("input");
  targetInput.className = "target-input";
  targetInput.type = "number";
  targetInput.min = "0";
  targetInput.value = String(target);
  targetInput.addEventListener("change", () => {
    onChange({ type: "target", id: subject.id, target: Number(targetInput.value) || 0 });
  });

  rightWrap.append(targetLabel, targetInput);
  header.append(titleWrap, rightWrap);

  const progressRow = document.createElement("div");
  progressRow.className = "progress-row";
  progressRow.innerHTML = `<span>${completed} completed</span><span>${target} target</span>`;

  const progress = document.createElement("div");
  progress.className = "progress";
  const fill = document.createElement("div");
  fill.style.width = `${percent}%`;
  progress.append(fill);

  const removeBtn = document.createElement("button");
  removeBtn.className = "remove-btn";
  removeBtn.type = "button";
  removeBtn.textContent = "Remove";
  removeBtn.addEventListener("click", () => onChange({ type: "remove", id: subject.id }));

  card.append(header, progressRow, progress, removeBtn);
  return card;
}

async function init() {
  const totalCountEl = document.getElementById("totalCount");
  const totalTargetEl = document.getElementById("totalTarget");
  const subjectsListEl = document.getElementById("subjectsList");
  const addSubjectButton = document.getElementById("addSubjectButton");
  const todayDateEl = document.getElementById("todayDate");

  todayDateEl.textContent = getTodayLabel();

  let state = await getState();

  const render = async () => {
    const totals = computeTotals(state);
    totalCountEl.textContent = String(totals.totalCompleted);
    totalTargetEl.textContent = String(totals.totalTarget);

    subjectsListEl.innerHTML = "";

    state.subjects.forEach((subject) => {
      const card = createSubjectCard(subject, state, async (action) => {
        if (action.type === "setActive") {
          state.activeSubjectId = action.id;
        } else if (action.type === "rename") {
          state.subjects = state.subjects.map((s) => (s.id === action.id ? { ...s, name: action.name } : s));
        } else if (action.type === "target") {
          state.subjects = state.subjects.map((s) =>
            s.id === action.id ? { ...s, target: Math.max(0, Math.floor(action.target)) } : s
          );
        } else if (action.type === "remove") {
          if (state.subjects.length === 1) {
            return;
          }
          state.subjects = state.subjects.filter((s) => s.id !== action.id);
          delete state.completedToday[action.id];
          if (state.activeSubjectId === action.id) {
            state.activeSubjectId = state.subjects[0]?.id || "";
          }
        }

        state = await saveState(state);
        await render();
      });
      subjectsListEl.append(card);
    });
  };

  addSubjectButton.addEventListener("click", async () => {
    const newName = `Subject ${state.subjects.length + 1}`;
    let id = makeIdFromName(newName);
    const usedIds = new Set(state.subjects.map((s) => s.id));
    while (usedIds.has(id)) {
      id = `${id}-${Math.floor(Math.random() * 1000)}`;
    }

    state.subjects.push({ id, name: newName, target: 20 });
    state.completedToday[id] = state.completedToday[id] || 0;
    if (!state.activeSubjectId) {
      state.activeSubjectId = id;
    }

    state = await saveState(state);
    await render();
  });

  await render();
}

init().catch((error) => {
  console.error(error);
  document.body.innerHTML = `<p style="padding:12px;font-family:sans-serif;color:#ff2d55">${error.message}</p>`;
});
