# Study Question Counter (Chrome Extension)

This project is a **real Chrome extension (Manifest V3)**.
It is **not a normal website/app** — the `popup.html`, `popup.css`, and `popup.js` files are internal extension UI files used by Chrome.

## What it does
- Press **Insert** while practicing questions to add **+1 question completed** for the currently active subject.
- Set **daily targets subject-wise**.
- See your **today total** on the extension icon badge.
- Automatically resets completed counts each new day.

## Install in Google Chrome
1. Open `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder (`studyio`)

## Use
1. Open the extension popup from the toolbar icon.
2. Add/edit subjects and their daily targets.
3. Select the active subject using radio button.
4. Press **Insert** on question-practice pages to count completed questions.

## Important notes
- This extension works on regular websites.
- Chrome blocks content scripts on internal pages like `chrome://...`, so Insert key counting will not run there.
