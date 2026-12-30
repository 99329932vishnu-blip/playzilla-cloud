# PLAYZILLA Game Ownership & Asset Provenance (Internal Record)

- **Last Updated:** 2026-12-29
- **Founder & Creator:** Vaghela Vishnu
- **Contact:** vaghelavishnu0124@gmail.com

> **Important Legal Notice:** This file is an internal engineering and asset-tracking record based on a repository code audit. It is **not** independent legal advice, formal copyright registration, or a guarantee that every component is free of third-party rights or patent/trademark claims.

---

## 1. Built-In Game Implementations

Based on internal inspection of the source files below, all six games appear to be custom-written for PLAYZILLA (`sourceType: 'builtin'`, lazy-loaded via `src/games/registry.ts`). No copied third-party copyright headers, external iframe embeds, external audio files, or external 3D model files were found inside these modules.

| Game | Source Location | Rendering & Audio | Audit Notes |
| :--- | :--- | :--- | :--- |
| **Neon Drift 3D** | `src/games/neon-drift-3d/` (`NeonDriftGame.tsx`, `models.ts`, `textures.ts`) | Three.js WebGL primitives, procedural `CanvasTexture`s, Web Audio API (`src/utils/audio.ts`) | Uses MIT-licensed `three` including `RoomEnvironment.js` (header references Google's `model-viewer` `EnvironmentScene.ts`). |
| **Turbo Apex** | `src/games/turbo-apex/TurboApexGame.tsx` | Three.js WebGL primitives, procedural `CanvasTexture`s, Web Audio API | Uses MIT-licensed `three` including `RoomEnvironment.js` (header references Google's `model-viewer` `EnvironmentScene.ts`). |
| **Cyber Maze** | `src/games/cyber-maze/CyberMazeGame.tsx` | CSS/DOM grid, Web Audio API | Randomized recursive backtracker maze generation with key/portal gameplay. |
| **Hexa Flip** | `src/games/hexa-flip/HexaFlipGame.tsx` | CSS/DOM button grid, Web Audio API | Implements orthogonal toggle puzzle mechanics similar to the classic *Lights Out* concept; do not use third-party trademarks in marketing. |
| **Star Breaker** | `src/games/star-breaker/StarBreakerGame.tsx` | HTML5 2D Canvas shapes, Web Audio API | Implements classic brick-breaker paddle/ball arcade mechanics; do not use third-party trademarks in marketing. |
| **Pulse Jump** | `src/games/pulse-jump/PulseJumpGame.tsx` | HTML5 2D Canvas shapes, Web Audio API | Implements one-button charge-jump platform mechanics. |

*Note:* AI-assisted code generation does not independently establish copyright ownership or guarantee absence of similarity to existing works. Confirm applicable platform terms before relying on commercial exclusivity claims.

---

## 2. Game Thumbnail & Hero Images (`src/assets/images/`)

Earlier timestamped JPEG artwork lacked verifiable license/provenance files inside this repository. On **2026-12-29**, all six image files were replaced **in place** with original gameplay screenshots captured directly from the running PLAYZILLA games using headless Chromium (`playwright-core`) and ImageMagick (`convert`), keeping the existing paths and dimensions:

| File | Dimensions | Source | Status |
| :--- | :--- | :--- | :--- |
| `src/assets/images/hero_neon_drift_1798544195146.jpg` | 1376 × 768 | Live capture of `Neon Drift 3D` (`#/game/neon-drift-3d`) | Replaced with original in-game screenshot (2026-12-29) |
| `src/assets/images/card_turbo_apex_1798544195758.jpg` | 1200 × 896 | Live capture of `Turbo Apex` (`#/game/turbo-apex`) | Replaced with original in-game screenshot (2026-12-29) |
| `src/assets/images/card_cyber_maze_1798544196945.jpg` | 1200 × 896 | Live capture of `Cyber Maze` (`#/game/cyber-maze`) | Replaced with original in-game screenshot (2026-12-29) |
| `src/assets/images/card_hexa_flip_1798544195925.jpg` | 1200 × 896 | Live capture of `Hexa Flip` (`#/game/hexa-flip`) | Replaced with original in-game screenshot (2026-12-29) |
| `src/assets/images/card_star_breaker_1798544195975.jpg` | 1200 × 896 | Live capture of `Star Breaker` (`#/game/star-breaker`) | Replaced with original in-game screenshot (2026-12-29) |
| `src/assets/images/card_pulse_jump_1798544198028.jpg` | 1200 × 896 | Live capture of `Pulse Jump` (`#/game/pulse-jump`) | Replaced with original in-game screenshot (2026-12-29) |

*Note:* Filenames retain their original numeric suffix solely to preserve existing references in `src/data/defaultGames.ts` and `index.html` (`og:image` / `twitter:image`).

---

## 3. Sound Effects & Fonts

- **Sound effects:** Generated procedurally at runtime via the Web Audio API (`src/utils/audio.ts`). No external `.mp3`, `.wav`, or `.ogg` audio assets are bundled.
- **Fonts:** Loaded externally from Google Fonts (`Chakra Petch`, `Plus Jakarta Sans`, `JetBrains Mono`). License texts are **not bundled locally**; see `THIRD_PARTY_NOTICES.md`.

---

## 4. Open Items for Ongoing Review

- Verify and archive the authoritative license terms for the three Google Fonts families if bundling locally or documenting full compliance.
- Retain `THIRD_PARTY_NOTICES.md` with distributions to satisfy MIT/ISC notice requirements for React, React DOM, Three.js, and Lucide React.
- If third-party or community-submitted HTML5 games are added later via Game Studio, verify written permission/licensing and credit the original creator.
- Periodically review game titles and marketing descriptions to avoid third-party trademarks.
