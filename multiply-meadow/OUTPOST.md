# Multiply Meadow / Rivendell Trailblazers · v2.2.0 · Part 3

The Outpost adds a persistent collection loop to the existing three-lane Math Gates game. The existing custom WebGL/Canvas renderer is retained. No Three.js dependency, asset paths, or external audio libraries are introduced.

## Save contract and migration

`wildwood_multiply_save_v2` stores `totalGold`, `goldBalance`, `highStreak`, `unlockedItems`, `equippedGear: {hat, trailEffect, companion}`, `badges`, and `factMastery`. `totalGold` is lifetime earnings; `goldBalance` is spendable. Buying never lowers lifetime earnings or revokes badges.

The object also has `players` (three independent explorer slots), `activeProfile`, and `version`. Required top-level fields mirror the active player for easy inspection; the slot records preserve the other two explorers. Additional fields track normal correct gates, next campfire threshold, night arrival and an unfinished campfire. V2 becomes authoritative for the wallet after migration. Existing learning schedules, wardrobe, courses, names and daily history remain compatible with the original save. Migration seeds lifetime earnings from the known current balance; earlier spending cannot be reconstructed reliably.

Runner backup export/import includes Outpost state. The existing typed-confirmation reset clears only the selected runner’s Outpost and learning progress. Saving is browser/device local; there is no automatic cross-device sync.

## Shop and badges

All eleven requested items are available at their specified prices. Pinecone Dust is free and equipped by default. Purchases validate balance and ownership; duplicate purchases never charge twice. Owned gear can be equipped for free, and hats/companions can be removed. The same wallet funds existing Locker purchases.

Gear is rendered on/around the actual runner: four hats, four footstep effects and three low-poly animal companions. The headlamp uses a cone-attenuated surface light in the GPU shader, with matching illumination in Canvas fallback and a translucent visible beam. It turns on with night lighting. Rendering resources are bounded and reduced motion disables moving footsteps and pet bob/flapping.

SVG merit badges unlock once: five consecutive correct normal gates, fifteen consecutive correct normal gates (the “15x streak” milestone), 1,000 lifetime gold, 25 correct facts involving factors 6/7/8/9, and arrival in Starlight Glade. Correct-count practice totals are not a certification of long-term mastery; scheduled learning stages remain governed by the existing math engine.

## Campfire lifecycle

Every ten correct normal gates across short runs queues a campfire. Normal gate movement stops. A separate bonus deck leaves the original N+3 missed-fact retry queue unchanged. Each round starts with two word problems. The twelve-second clock pauses while a story is on screen, then the rest of the event lasts twelve active-play seconds or five correct logs. Each correct log awards exactly 50 gold, once, and grows the fire. Wrong taps show the answer and replace the prompt after a short reading delay. They award no gold. A cooldown prevents rapid double-tap rewards.

The remaining time, prompt and credited log count persist. Reloading or leaving cannot replay already rewarded answers. An unfinished event resumes at the beginning of the next trail. Pause, hidden tabs and the open Outpost stop its game clock; closing the shop preserves a pre-existing manual pause.

After an ember finale, the next biome fades in and a four-second shield grants a modest speed boost without exceeding the 13-unit gate-speed ceiling. New gates get the current reading window: 3.4 seconds initially, with 5–8 seconds of assistance in v2.2.1. See FLOW_QA.md. The next vine snag during the shield shows the correction and resets the streak but does not slow forward movement. Campfire answers add to practice counts, not normal gate streaks or scheduled mastery stages. Finishing a full trail also retains daily and weekly gold rewards.

## QA

Run all `test-*.cjs` files with Node. Added tests cover migration, independent slots, spending versus lifetime earnings, ownership/equipment validation, all five badge conditions, bonus double-tap rejection, five-log cap, timeout, reload recovery and untouched retry spacing. New models are checked for finite transforms. The GPU harness checks headlamp uniforms as well as buffer bounds and transparency restoration. All pre-existing math, action, customization and sensory tests remain applicable.

Browser QA used the actual application in Chrome at 768×1024, 1024×768, 390×844 and 1280×800 frame sizes. Checked shop/badge layout, no horizontal overflow, modal scrolling, purchase persistence, manual pause restoration, a tenth-gate event, +50-per-log credit, timer expiry, saved bonus recovery, the five-log finale, Night Owl, slot switching, and reset. Preview fixture pages are excluded from publication. Actual vertex and fragment shaders compiled and linked in an OpenGL ES 2 Mesa context.

Physical iPad Safari touch behavior, iOS audio output and device frame rates remain unverified. The cloud browser provides Canvas fallback; frame-size checks do not replace testing on an iPad. Existing pixel-density caps, course culling, fixed particle pools, short-lived audio voices and cached campfire HUD updates limit overhead.

