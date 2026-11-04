# Math Gates · Part 2 sensory upgrade

The existing scene is a dependency-free custom WebGL renderer with a Canvas2D fallback, rather than Three.js. The upgrade extends that renderer, preserving crest, outfit, course and other asset paths.

- Frame-rate-independent lane damping, bounded 2.5° camera roll and a damped 60°→63°→66°→68° field of view at streaks of 3, 5 and 10 correct answers. Score multipliers retain Part 1's rules. Peripheral speed lines never cover the equation.
- Jointed running swing, rhythmic bob/body lean, correct-answer double hops (a spin every fifth correct answer) and a 1.2-second wrong-answer wobble. Vine-snag recovery and its correction card are unchanged.
- A selected-gate pop scales to 1.35 over 450ms and fades. Each success emits 30 gold stars, orange embers and green pine needles with velocity and gravity. All sprites share one reusable GPU vertex buffer and a fixed 90-object pool. Gold score text follows the runner and fades over 900ms.
- Every ten correct answers cycles Morning Meadow → Sunset Ridge → Starlight Glade, with interpolated sky/fog and directional light/shadow colors. Night brings local warm emissive lanterns and 18 fireflies. The total persists per runner across short 18-gate sessions; leaving a run restores the selected course's normal basecamp appearance.
- One native AudioContext synthesizes lane whooshes, major-triad arpeggios (one semitone per consecutive success, capped at one octave), a four-note synth fanfare every five successes, and gentle descending bonks. Sound is optional, saved per runner, and controlled in both the header and active-run toolbar. A captured pointer/keyboard gesture resumes audio on iOS; hidden tabs stop voices and suspend audio. There are no downloaded sound assets or dependencies.
- Reduced motion disables camera roll/FOV changes, hops/spins, confetti, speed lines and score-text travel. Pause freezes active-run animation state. Completing a run lets the final celebration finish.

## Performance and verification

The WebGL course is partitioned into static sections; only nearby sections are submitted. Pixel density remains capped at 1.5 (with the existing lower-quality option). Confetti uses one upload/draw, audio is capped at 24 concurrent voices, and DOM feedback reuses fixed elements. Canvas fallback uses simpler lantern geometry.

Run from this directory:

```sh
node test-sensory.cjs
node test-renderer.cjs
node test-gates.cjs
node test-engine.cjs
node test-trails.cjs
node test-action.cjs
node test-adversity.cjs
node test-customization.cjs
```

Checks cover resource bounds/lifecycle, palette transitions, motion limits, reduced motion, audio scheduling and caps, GPU submission/buffer bounds, existing gameplay and delayed retries. The GPU test uses a mock GL context; it does not validate actual shader compilation or real device frame rate. Browser QA covered actual gate play, correction recovery, sound controls, biome transitions and a narrow canvas. The cloud browser only provided Canvas2D: GPU/iOS audio output and sustained 60fps on physical iPads remain unverified. The software fallback deliberately renders at a lower cadence. Device acceptance testing should include repeated full trails through night, quick lane swipes, sound after tab/background recovery, mute toggling, and reduced motion.
