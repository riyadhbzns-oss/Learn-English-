# Development and daily maintenance — «تعلّم الإنجليزية»

Live app: https://riyadhbzns-oss.github.io/Learn-English-/  (GitHub Pages, branch `main`, repo root)

## Source of truth
- `dev/tpl.html` — the whole app (HTML/CSS/JS + phrases, stories, grammar, game sentences). **Edit this, never `index.html` directly.**
- `dev/words_base.txt` / `dev/emoji_base.txt` — the original 1100 words. **Never edit, reorder or delete lines** (users' progress is keyed by line number).
- `dev/words_extra.txt` / `dev/emoji_extra.txt` — words added later. **Append only**, never edit or delete existing lines.
  - Word line: `Word|المعنى بالعربية|Example sentence that contains the word.`
  - Emoji line: `Word:🙂`
- `dev/endpoint.txt` — the live Apps Script Web App URL.
- `Code.gs` + `code.html` — Google Apps Script backend (the owner pastes it manually; avoid changing it in automatic runs).
- Layout: bottom navigation (UI2) is the live layout. `dev/test_ui2.html` tests it; `dev/test.html` is built with `window.__UI1=1` (classic top tabs) because most older tests click the top tabs.
- `sw.js` — bump `CACHE='learn-english-vNN'` on every release so users get the update.

## Build and test
```
python3 dev/build.py          # writes index.html (live) and dev/test.html (mock endpoint)
bash dev/run_tests.sh         # full regression (Playwright + Code.gs harness). Must print ALL PASSED
```
Tests live in `dev/tests/` (run them from that folder). `mock.py` fakes the Google Sheet backend.
Screenshots go to `dev/out/` (git-ignored). `window.__T()` exposes `{W,R,XR,S,FZ,LS}` for tests.

## Rules for content
- Words: single English word, letters only, not already present (case-insensitive) in base or extra; example sentence contains the word (whole word); no `|` or backtick; emoji not already used by another word if possible (combine two emoji to make it unique).
- Game sentences (sentence ordering + dictation pick unseen sentences per user via `fzPickSents`; more sentences = fewer repeats, so keep adding): `const FZS={"easy":[...],"mid":[...],"hard":[...]}` in tpl.html, items `["English sentence.","الترجمة العربية."]`. easy 7–9 words, mid 10–12, hard 13–16. No double quotes inside sentences. No duplicates.
- Stories: `const STO=[...]` objects `{id,lv,ic,ar,en,s:[[en,ar]...8],q:[[سؤال,صحيح,خطأ,خطأ,خطأ]...4]}`; id must be new and unique. Phrases: `const PH=[...]`.
- Keep Arabic correct and natural; English correct (American spelling), age-appropriate, culturally appropriate for Oman (no pork, alcohol, dating).

## Rules for changes
- Never delete user data, change localStorage keys, word numbering, or the meaning of existing settings.
- Small, safe improvements only; every change must pass `dev/run_tests.sh`. If anything fails and cannot be fixed, revert (`git checkout -- .`) and do not push.
- Commit with a clear message, push to `main`, and add a dated entry to `dev/CHANGELOG.md`.
