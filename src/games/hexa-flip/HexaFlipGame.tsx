import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, RefreshCw, RotateCcw, Undo2 } from 'lucide-react';
import type { PlayableGameProps } from '../../types/game';
import { gameAudio } from '../../utils/audio';

function applyToggle(board: boolean[][], r: number, c: number): boolean[][] {
  const size = board.length;
  const next = board.map((row) => [...row]);
  const coords = [
    [r, c],
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ];
  for (const [nr, nc] of coords) {
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
      next[nr][nc] = !next[nr][nc];
    }
  }
  return next;
}

function generatePuzzle(stage: number): { board: boolean[][]; par: number } {
  const size = stage < 3 ? 4 : 5;
  let board: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => true),
  );
  const scrambleMoves = Math.min(9, 2 + stage);
  const used = new Set<string>();
  let applied = 0;

  while (applied < scrambleMoves) {
    const r = Math.floor(Math.random() * size);
    const c = Math.floor(Math.random() * size);
    const key = `${r}-${c}`;
    if (!used.has(key)) {
      used.add(key);
      board = applyToggle(board, r, c);
      applied++;
    }
  }

  // Ensure puzzle is never already solved
  if (board.every((row) => row.every(Boolean))) {
    board = applyToggle(board, 1, 1);
  }

  return { board, par: Math.max(2, applied) };
}

export default function HexaFlipGame({
  onScoreChange,
  onGameOver,
  bestScore,
  muted,
}: PlayableGameProps) {
  const [stage, setStage] = useState(1);
  const [initial, setInitial] = useState(() => generatePuzzle(1));
  const [board, setBoard] = useState<boolean[][]>(initial.board);
  const [history, setHistory] = useState<boolean[][][]>([]);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(false);

  const loadStage = useCallback((lvl: number) => {
    const next = generatePuzzle(lvl);
    setInitial(next);
    setBoard(next.board);
    setHistory([]);
    setMoves(0);
    setSolved(false);
    setStage(lvl);
  }, []);

  const handleRestartAll = useCallback(() => {
    gameAudio.unlock();
    setScore(0);
    onScoreChange?.(0);
    loadStage(1);
    gameAudio.click(muted);
  }, [loadStage, muted, onScoreChange]);

  const handleFlip = (r: number, c: number) => {
    if (solved) return;
    gameAudio.unlock();
    const snapshot = board.map((row) => [...row]);
    const nextBoard = applyToggle(board, r, c);
    const nextMoves = moves + 1;
    setHistory((h) => [...h, snapshot]);
    setBoard(nextBoard);
    setMoves(nextMoves);
    gameAudio.switchLane(muted);

    if (nextBoard.every((row) => row.every(Boolean))) {
      setSolved(true);
      const earned = Math.max(50, 200 - Math.max(0, nextMoves - initial.par) * 20);
      const total = score + earned;
      setScore(total);
      onScoreChange?.(total);
      onGameOver?.(total);
      gameAudio.win(muted);
    }
  };

  const handleUndo = useCallback(() => {
    if (solved || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev.map((row) => [...row]));
    setMoves((m) => Math.max(0, m - 1));
    gameAudio.click(muted);
  }, [history, muted, solved]);

  const handleResetStage = useCallback(() => {
    setBoard(initial.board.map((row) => [...row]));
    setHistory([]);
    setMoves(0);
    setSolved(false);
    gameAudio.click(muted);
  }, [initial.board, muted]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'z' || e.key === 'Z') handleUndo();
      else if (e.key === 'r' || e.key === 'R') handleResetStage();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleResetStage]);

  const size = board.length;
  const litCount = board.flat().filter(Boolean).length;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#090C12] p-4 sm:p-6 select-none">
      <div className="mb-4 flex w-full max-w-[420px] items-center justify-between text-xs text-[#94A3B8]">
        <div className="flex items-center gap-4">
          <span>
            Stage <strong className="font-mono text-[#F8FAFC] tabular-nums">{stage}</strong>
          </span>
          <span>
            Moves <strong className="font-mono text-[#38BDF8] tabular-nums">{moves}</strong>
            <span className="text-[#64748B]"> / par {initial.par}</span>
          </span>
        </div>
        <span>
          Score <strong className="font-mono text-[#FACC15] tabular-nums">{score}</strong>
        </span>
      </div>

      <div
        className="grid w-full max-w-[380px] gap-2.5 rounded-xl bg-[#0D131F] p-4 border border-white/10"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {board.map((row, r) =>
          row.map((isOn, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => handleFlip(r, c)}
              className={`min-h-[44px] aspect-square rounded-lg border transition-all duration-150 flex items-center justify-center cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] ${
                isOn
                  ? 'bg-[#22C55E] border-[#4ADE80] shadow-[0_0_16px_rgba(34,197,94,0.28)]'
                  : 'bg-[#172033] border-white/10 hover:border-[#38BDF8]/60'
              }`}
              aria-label={`Tile ${r + 1},${c + 1} ${isOn ? 'lit' : 'dim'}`}
              aria-pressed={isOn}
            >
              <span
                className={`h-2 w-2 rounded-full ${isOn ? 'bg-[#052E16]/50' : 'bg-white/15'}`}
                aria-hidden="true"
              />
            </button>
          )),
        )}
      </div>

      <div className="mt-5 flex w-full max-w-[420px] flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[#94A3B8] tabular-nums">
          {litCount} / {size * size} lit · Best {Math.max(bestScore, score)}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0 || solved}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141C2B] px-3 py-2 text-xs font-medium text-[#E2E8F0] hover:bg-[#1E293B] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleResetStage}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141C2B] px-3 py-2 text-xs font-medium text-[#E2E8F0] hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleRestartAll}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141C2B] px-3 py-2 text-xs font-medium text-[#38BDF8] hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {solved && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/78 px-6 text-center">
          <div className="max-w-xs w-full rounded-xl bg-[#0D131F] px-7 py-6 border border-[#22C55E]/40">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Stage {stage} Cleared</h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Completed in <strong className="font-mono text-[#22C55E] tabular-nums">{moves}</strong> moves (par {initial.par}).
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => loadStage(stage + 1)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors cursor-pointer"
              >
                <span>Next Stage</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleRestartAll}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1E293B] px-5 py-2 text-xs font-semibold text-[#E2E8F0] hover:bg-[#334155] transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restart from Stage 1</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
