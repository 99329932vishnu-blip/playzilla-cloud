export type GameCategory = '3D' | 'Racing' | 'Adventure' | 'Puzzle' | 'Arcade';

export const GAME_CATEGORIES: GameCategory[] = [
  '3D',
  'Racing',
  'Adventure',
  'Puzzle',
  'Arcade',
];

export type BuiltInGameKey =
  | 'neon-drift-3d'
  | 'turbo-apex'
  | 'cyber-maze'
  | 'hexa-flip'
  | 'star-breaker'
  | 'pulse-jump';

export type GameSourceType = 'builtin' | 'embed';

export interface GameControlItem {
  keys: string;
  action: string;
}

export interface GameDefinition {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: GameCategory;
  tags: string[];
  thumbnail: string;
  heroImage?: string;
  accent: 'green' | 'blue' | 'yellow';
  sourceType: GameSourceType;
  componentKey?: BuiltInGameKey;
  embedUrl?: string;
  instructions: string[];
  controls: GameControlItem[];
  isPopular: boolean;
  isNew: boolean;
  isFeatured?: boolean;
  releaseDate: string;
  playsLabel: string;
  deviceSupport: string;
  engineLabel: string;
  isCustom?: boolean;
}

export interface PlayableGameProps {
  onScoreChange?: (score: number) => void;
  onGameOver?: (score: number) => void;
  bestScore: number;
  muted: boolean;
  onRequestFullscreen?: () => void;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'games'; category?: GameCategory | 'All'; query?: string }
  | { page: 'game'; slug: string }
  | { page: 'admin' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'privacy' }
  | { page: 'terms' }
  | { page: 'copyright' }
  | { page: 'disclaimer' }
  | { page: 'dmca' }
  | { page: 'third-party' };
