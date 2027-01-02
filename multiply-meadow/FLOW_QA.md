# v2.4.0 — Bonfire word problems

Running Math Gates stay as plain facts, including Division and Mixed trails.
Each Build the Bonfire bonus round starts with exactly two word problems. The
12-second bonus clock pauses while a story is on screen so the child can read
it, then the remaining log questions use the original timed round. Word-problem
answers still report to family sync with the same subject and item text as the
matching fact, such as `Division` / `24 ÷ 6`.

# v2.3.0 — Division Math Gates

The child chooses Multiplication, Division, or Mixed on the training panel, then
a trail. Division uses the same 18-gate run, adaptive reading window, retry
queue, gold and Outpost rewards. A missed division fact shows its multiplication
partner only after the attempt. Old `gate-mode` choices and multiplication retry
queues still load. Division and Mixed queues are stored separately so a saved
multiplication retry cannot appear as a division gate.

# v2.2.1 — navigation and learning-pace QA

Changes made for the November 5, 2026 navigation review:

- A completed trail opens a focused finish dialog with a large **Back to Main Menu** button, a direct Outpost button and a short summary. Returning costs no extra confirmation. Escape also returns to the menu.
- In-run **Main Menu** and **Pause** open a clear menu with **Keep Running** and **Back to Main Menu**. Leaving an unfinished trail keeps gold, learning, gear and unfinished campfires. It does not award a completed-trail record.
- The main menu exposes **Reset Progress…**, beside **How to Play**. The existing selected-runner-only dialog still explains what is erased and requires typing `RESET`. Cancel and an empty confirmation leave all progress intact.
- Main actions use plain names: Start Trail, Shop Gear & Pets, Change My Outfit, Main Menu and Runner Closet. The Trail Mode selector is now in the training panel, with each mode's tables visible in its option. The introduction has its own Back to Main Menu action, and the header can leave the introduction safely.
- Large lane buttons now show their answer numbers. They work with taps and normal keyboard button activation, in addition to the existing arrow/A-D/1-2-3 and swipe controls.
- The Progress page includes Math Gate high scores and directly opens the merit-badge board. Earlier ride collections remain available for runners who earned them.

## Adaptive pace

The initial gate window remains 3.4 seconds. Two consecutive misses, or three misses among five answers, increase the assistance level. Continued misses increase it up to the limit:

| Assistance level | Actual gate reading window | Correction review |
| --- | --- | --- |
| 0 | 3.4 seconds | 2 seconds |
| 1 | 5 seconds | 3 seconds |
| 2 | 6.5 seconds | 3.5 seconds |
| 3 | 8 seconds | 4 seconds |

Four consecutive correct answers reduce assistance by one level. The pace is saved per runner, exported with that runner, and cleared by the existing reset. Streak score/gold/mastery rules are unchanged. Campfire bonus rules remain separate.

Runner speed is scaled by `3.4 / readingWindow`, including any capped shield boost. Gate spawn distance therefore stays at the normal readable distance while actual time to reach the gate increases. The running gait follows the slower movement. A friendly HUD label displays the current thinking time.

## Missed facts and fixes found during QA

Misses already queued the reversed multiplication fact for the third following normal gate. Bonus questions do not advance this queue. Tests confirm that multiple pending misses, saved queues and ordinary answered retries keep their spacing.

Previously a due retry was removed when its gate spawned, so leaving/reloading before answering could lose it. It now stays in the saved queue until answered. An interrupted active retry is offered again on return.

A tiny positive floating-point remainder at the end of a correction could cause a second spawn and skip a question. Recovery now clears to exactly zero before the next spawn. Runtime tests exercise recovery, new gate timing and gradual pace restoration.

## Verification

All existing Node test suites pass. `test-flow.cjs` adds checks for real controller travel time, saved assistance, bounds, gradual recovery, pause/return behavior, focused completion actions, once-only completion rewards and interrupted-retry persistence. The tests run the actual gate controller with a minimal DOM; graphics remain covered by the existing renderer tests.

Chrome browser QA covered protected reset cancellation, Help → Main Menu, a full 18-gate completion, finish → Outpost → finish → Main Menu, in-run pause/leave menus, a two-miss five-second window, answer-button labels, and correct high-score display. Preview-only controls advanced the actual game clock for long-session visual checks; they are excluded from publication. Checked 390px phone, 768px portrait and 1024px landscape frames without horizontal overflow. No application errors were observed in those browser checks.

Physical iPad Safari, touch hardware and sustained GPU frame rates remain unverified. Existing progress and asset references are preserved.
