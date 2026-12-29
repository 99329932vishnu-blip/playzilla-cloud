import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { BuiltInGameKey, PlayableGameProps } from '../types/game';

/**
 * Scalable lazy-loaded game registry.
 * To add a new built-in game:
 * 1. Create the game module under src/games/<slug>/
 * 2. Add its key to BuiltInGameKey in src/types/game.ts
 * 3. Register a dynamic import here so it only loads when opened.
 */
export const GAME_REGISTRY: Record<
  BuiltInGameKey,
  LazyExoticComponent<ComponentType<PlayableGameProps>>
> = {
  'neon-drift-3d': lazy(() => import('./neon-drift-3d/NeonDriftGame')),
  'turbo-apex': lazy(() => import('./turbo-apex/TurboApexGame')),
  'cyber-maze': lazy(() => import('./cyber-maze/CyberMazeGame')),
  'hexa-flip': lazy(() => import('./hexa-flip/HexaFlipGame')),
  'star-breaker': lazy(() => import('./star-breaker/StarBreakerGame')),
  'pulse-jump': lazy(() => import('./pulse-jump/PulseJumpGame')),
};
