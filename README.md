# PRISM RELAY v4 — Daily Fair Challenge
**Category 3 — Event Mini Game** | Cloud9 × JetBrains: Sky's The Limit Hackathon 2026

An original, offline-first, 24-signal arcade challenge designed for a busy esports event booth. The player identifies an exact shape-and-color pair against convincing distractors under time pressure. Three progressively harder phases culminate in a memory challenge. Instant feedback, a responsive glass arena, animated Pixo drone, dynamic time windows, results, and local scoreboards create a complete replayable loop.

## Play now
No package installation, API key, external assets, data connection, or account required. From this directory:
```sh
python3 -m http.server 8000 --bind 127.0.0.1
```
On Windows replace `python3` with `py -3` (or `python`). Open http://127.0.0.1:8000/ in a current browser. To display the leaderboard on a second monitor, open http://127.0.0.1:8000/display.html in a second window of the **same browser profile**. The scoreboard uses browser localStorage and the storage event, not a remote server. If localStorage is blocked, gameplay still works; scores cannot be saved.

Controls: mouse/touch or numbers 1–9 and letters A–G. Keyboard users can also tab to a target and press Enter/Space. Practice mode gives more time, labels each pad with its color and symbol, and keeps all signals visible. Reduced motion honors the system preference; the Motion button also switches animations off. Each ranked session has 24 rounds across three phases and takes at most about 87 seconds, excluding initial lobby or ending screen; practice takes at most about 135 seconds. Replay and quit cancel pending timers and reset session state.

## The three phases
- **Lock in (8 rounds)**: 9 choices with 3 near-match distractors, 3.8 s response windows.
- **Filter (8 rounds)**: 12 choices with 7 near-match distractors, 3.0 s response windows.
- **Memory (8 rounds)**: 16 choices with 10 near-match distractors, 2.7 s response windows. The target disappears after 500 ms in ranked mode, challenging short-term visual working memory.
- **Practice mode**: 5.4 / 5.0 / 4.6 s response windows; target remains visible while scoring to a separate board.
 
Correct answers receive 100 base points plus up to 70 speed points and up to 60 streak points. A missed or incorrect answer awards no points and resets the streak. Result medals are descriptive achievement ranks based on number correct, not a claim about real-world esports skill. Reaction time is mean time to a correct answer, as measured in the browser; it is not calibrated psychometric or neuroscience testing.

## Development and tests
No runtime build step. All browser code is original HTML/CSS/JavaScript. Shape icons are SVG paths, prism and robot are CSS-driven vector artwork. No third-party artwork, music, game branding, or external data. System fonts are selected by the browser. Python Playwright/Chromium and Node.js are optional external development tools, not redistributed.
```sh
node --test engine.test.cjs
```
Optional browser QA requires Python, Playwright, and Chromium headless:
```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 browser_test.py
```
The browser QA launches its own local server, exercises gameplay and local scoreboard across a full session, records screenshots and outputs QA/browser-report.json. Use `CHROMIUM_EXECUTABLE` to specify an existing supported browser binary if needed.


## Daily Fair Challenge
A third optional mode applies the exact ranked 24-round rules to a deterministic UTC-date-derived challenge. Everyone receives the same target/options for the same UTC date; tomorrow's seed changes. Replay keeps the date frozen even after midnight; starting anew selects today's date. Separate local daily leaderboards are bounded and dated. The monitor has a Daily tab, using today's UTC challenge. This is not an online leaderboard or anti-cheat system. Repeated attempts may be memorized.

## Competition / release status

[Play the published v4 game](https://prism-relay-daily-v4.grey-lime-5791.chatgpt.site) · [Local scoreboard display](https://prism-relay-daily-v4.grey-lime-5791.chatgpt.site/display.html) · [24-second game walkthrough](https://www.youtube.com/watch?v=XzaO0J1bDO8)
PRISM RELAY was created as an isolated new contest project with AI assistance. The entrant gave original creative design direction: after reviewing the demo, he requested a much faster disappearing signal and more choices. The assistant implemented v3's 500 ms concealment and up to 16 choices. Genuine JetBrains Junie CLI development subsequently added Daily Fair Challenge and its date-validation regression tests; see JETBRAINS_WORKFLOW.md and JUNIE_IMPLEMENTATION.patch. This records actual tool use, not manual coding by the entrant.

The public v3 demo is https://prism-relay-arcade-v3.grey-lime-5791.chatgpt.site. The separate v4 public browser demo is https://prism-relay-daily-v4.grey-lime-5791.chatgpt.site. Deployment was verified and five deployed runtime files match this source byte-for-byte. A 24-second silent actual game walkthrough is included. This is not a submitted entry. The source is available under the MIT License; see LICENSE. The published walkthrough is linked above. Devpost completion remains separate. No payment or paid JetBrains subscription was used.
 
Run the new browser test with `python3 daily_browser_test.py`. Both browser suites accept CHROMIUM_EXECUTABLE. Test screenshots represent automatic browser test runs using virtual time, not human performance.

Official rules: https://cloud9.devpost.com/rules
Submission specifics: https://cloud9.devpost.com/details/submission-specifics
