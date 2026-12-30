import { useState, type FormEvent } from 'react';
import { Download, Eye, LogOut, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  GAME_CATEGORIES,
  type AppRoute,
  type GameCategory,
  type GameDefinition,
} from '../types/game';
import { DEFAULT_GAMES } from '../data/defaultGames';
import { slugifyTitle } from '../utils/storage';

interface AdminPageProps {
  games: GameDefinition[];
  customGames: GameDefinition[];
  hiddenIds: string[];
  onAddCustomGame: (game: GameDefinition) => void;
  onDeleteCustomGame: (id: string) => void;
  onToggleHideGame: (id: string) => void;
  onResetCatalog: () => void;
  onNavigate: (next: AppRoute) => void;
  onSignOut?: () => void;
}

export default function AdminPage({
  games,
  customGames,
  hiddenIds,
  onAddCustomGame,
  onDeleteCustomGame,
  onToggleHideGame,
  onResetCatalog,
  onNavigate,
  onSignOut,
}: AdminPageProps) {
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GameCategory>('Arcade');
  const [embedUrl, setEmbedUrl] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [instructionsText, setInstructionsText] = useState('');
  const [accent, setAccent] = useState<'green' | 'blue' | 'yellow'>('green');
  const [isNew, setIsNew] = useState(true);
  const [isPopular, setIsPopular] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanUrl = embedUrl.trim();

    if (!cleanTitle) {
      setFeedback({ type: 'err', text: 'Please enter a game title.' });
      return;
    }

    const cleanThumb = thumbnail.trim();
    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      setFeedback({
        type: 'err',
        text: 'Game URL must begin with https:// or http://',
      });
      return;
    }

    if (cleanThumb && !/^(\/|https?:\/\/)/i.test(cleanThumb)) {
      setFeedback({
        type: 'err',
        text: 'Thumbnail URL must begin with https://, http://, or /',
      });
      return;
    }

    const baseSlug = slugifyTitle(cleanTitle);
    const id = `${baseSlug}-${Date.now().toString(36)}`;
    const parsedInstructions = instructionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const newGame: GameDefinition = {
      id,
      slug: baseSlug,
      title: cleanTitle,
      tagline: tagline.trim() || `Instant ${category.toLowerCase()} game hosted inside PLAYZILLA.`,
      description:
        description.trim() ||
        `Play ${cleanTitle} right inside your browser with fullscreen support and lightweight loading.`,
      category,
      tags: ['HTML5', category, 'Custom'],
      thumbnail: thumbnail.trim(),
      accent,
      sourceType: 'embed',
      embedUrl: cleanUrl || undefined,
      instructions:
        parsedInstructions.length > 0
          ? parsedInstructions
          : ['Wait for the embedded HTML5 game to load, then click Play inside the frame.'],
      controls: [{ keys: 'Mouse / Keyboard', action: 'Follow in-game controls' }],
      isPopular,
      isNew,
      releaseDate: new Date().toISOString().slice(0, 10),
      deviceSupport: 'Desktop & Mobile',
      engineLabel: 'HTML5 Embed',
      isCustom: true,
    };

    onAddCustomGame(newGame);
    setTitle('');
    setTagline('');
    setDescription('');
    setEmbedUrl('');
    setThumbnail('');
    setInstructionsText('');
    setFeedback({ type: 'ok', text: `Added "${newGame.title}" to your local portal catalog.` });
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(customGames, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'playzilla-custom-games.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', text: 'Exported custom games JSON file.' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F8FAFC] sm:text-4xl">
            Game Studio
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#94A3B8]">
            Add custom HTML5 game links, toggle visibility, or export your catalog as JSON. Access is gated by server-side authentication.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#10151F] px-3.5 text-xs font-semibold text-[#E2E8F0] hover:border-[#38BDF8]/50 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onResetCatalog();
              setFeedback({ type: 'ok', text: 'Restored default catalog visibility.' });
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#10151F] px-3.5 text-xs font-semibold text-[#E2E8F0] hover:border-white/25 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Restore Defaults</span>
          </button>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#10151F] px-3.5 text-xs font-semibold text-[#FDBA74] hover:border-[#F97316]/50 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      <div
        role="note"
        className="mt-6 rounded-xl border border-[#38BDF8]/25 bg-[#10151F] px-4 py-3 text-sm leading-relaxed text-[#CBD5E1]"
      >
        <strong className="text-[#F8FAFC]">Browser-only storage:</strong> Changes made in Game Studio
        are saved solely to <code className="font-mono text-xs text-[#38BDF8]">localStorage</code>{' '}
        in this browser. They <strong className="text-[#F8FAFC]">do not update the public game catalog</strong>{' '}
        for other visitors. To publish a new game site-wide, export JSON and add it to{' '}
        <code className="font-mono text-xs text-[#38BDF8]">src/data/defaultGames.ts</code> before
        redeploying.
      </div>

      {feedback && (
        <div
          className={`mt-6 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#86EFAC]'
              : 'border-[#F97316]/40 bg-[#F97316]/10 text-[#FDBA74]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Add New Game Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-xl border border-white/10 bg-[#10151F] p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">Add New HTML5 Game</h2>

          <div>
            <label htmlFor="g-title" className="block text-xs font-medium text-[#CBD5E1]">
              Game Title *
            </label>
            <input
              id="g-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Solar Pinball"
              required
              className="mt-1.5 h-10 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="g-cat" className="block text-xs font-medium text-[#CBD5E1]">
                Category
              </label>
              <select
                id="g-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as GameCategory)}
                className="mt-1.5 h-10 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] focus:border-[#22C55E] focus:outline-none"
              >
                {GAME_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="g-accent" className="block text-xs font-medium text-[#CBD5E1]">
                Accent Color
              </label>
              <select
                id="g-accent"
                value={accent}
                onChange={(e) => setAccent(e.target.value as 'green' | 'blue' | 'yellow')}
                className="mt-1.5 h-10 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] focus:border-[#22C55E] focus:outline-none"
              >
                <option value="green">Neon Green</option>
                <option value="blue">Electric Blue</option>
                <option value="yellow">Arcade Yellow</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="g-tagline" className="block text-xs font-medium text-[#CBD5E1]">
              Short Tagline
            </label>
            <input
              id="g-tagline"
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="One-line summary for cards"
              className="mt-1.5 h-10 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="g-url" className="block text-xs font-medium text-[#CBD5E1]">
              HTML5 Embed URL (https://...)
            </label>
            <input
              id="g-url"
              type="url"
              value={embedUrl}
              onChange={(e) => setEmbedUrl(e.target.value)}
              placeholder="https://example.com/game/index.html"
              className="mt-1.5 h-10 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="g-thumb" className="block text-xs font-medium text-[#CBD5E1]">
              Thumbnail Image URL (optional)
            </label>
            <input
              id="g-thumb"
              type="text"
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
              placeholder="Leave blank for styled gradient fallback"
              className="mt-1.5 h-10 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="g-desc" className="block text-xs font-medium text-[#CBD5E1]">
              Description
            </label>
            <textarea
              id="g-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe gameplay and objective..."
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090C12] p-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="g-inst" className="block text-xs font-medium text-[#CBD5E1]">
              Instructions (one per line)
            </label>
            <textarea
              id="g-inst"
              rows={2}
              value={instructionsText}
              onChange={(e) => setInstructionsText(e.target.value)}
              placeholder="Use arrow keys to move.&#10;Collect coins for extra points."
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090C12] p-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-6 pt-1 text-xs text-[#CBD5E1]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isNew}
                onChange={(e) => setIsNew(e.target.checked)}
                className="accent-[#22C55E]"
              />
              <span>Show in New Games</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="accent-[#38BDF8]"
              />
              <span>Show in Popular</span>
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Publish to Catalog</span>
          </button>
        </form>

        {/* Catalog List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
              Catalog Entries ({games.length} visible)
            </h2>
            <span className="text-xs text-[#94A3B8] tabular-nums">
              {customGames.length} custom · {DEFAULT_GAMES.length} built-in
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10151F]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs text-[#94A3B8]">
                <tr>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {[...customGames, ...DEFAULT_GAMES].map((g) => {
                  const isHidden = hiddenIds.includes(g.id);
                  return (
                    <tr key={g.id} className={isHidden ? 'opacity-50' : ''}>
                      <td className="px-4 py-3 font-medium text-[#F8FAFC]">
                        {g.title}
                        {isHidden && (
                          <span className="ml-2 text-xs text-[#FACC15]">(Hidden)</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#94A3B8]">{g.category}</td>
                      <td className="px-4 py-3 text-xs text-[#94A3B8]">
                        {g.isCustom ? 'Custom' : 'Built-in'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {!isHidden && (
                            <button
                              type="button"
                              onClick={() => onNavigate({ page: 'game', slug: g.slug })}
                              className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#38BDF8] hover:bg-white/5 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Open</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleHideGame(g.id)}
                            className="inline-flex h-8 items-center rounded-md px-2.5 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
                          >
                            {isHidden ? 'Show' : 'Hide'}
                          </button>
                          {g.isCustom && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomGame(g.id)}
                              className="inline-flex h-8 items-center rounded-md px-2 text-xs text-[#F97316] hover:bg-white/5 cursor-pointer"
                              aria-label={`Delete ${g.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
