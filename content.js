let keyHandled = false;

window.addEventListener(
  "keydown",
  async (event) => {
    if (event.key !== "Insert") {
      keyHandled = false;
      return;
    }

    if (keyHandled || event.repeat) {
      return;
    }

    keyHandled = true;

    try {
      await chrome.runtime.sendMessage({ type: "incrementQuestion" });
    } catch (_err) {
      // Ignore errors for restricted pages where extension messaging may fail.
    }
  },
  true
);

window.addEventListener(
  "keyup",
  (event) => {
    if (event.key === "Insert") {
      keyHandled = false;
    }
  },
  true
);
