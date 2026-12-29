import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Undo2, ArrowRight } from 'lucide-react';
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

  // Ensure puzzle is not already solved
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

  const handleFlip = (r: number, c: number) => {
    if (solved) return;
    gameAudio.unlock();
    setHistory((h) => [...h, board]);
    const nextBoard = applyToggle(board, r, c);
    const nextMoves = moves + 1;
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
    setBoard(prev);
    setMoves((m) => Math.max(0, m - 1));
    gameAudio.click(muted);
  }, [history, muted, solved]);

  const handleReset = useCallback(() => {
    setBoard(initial.board);
    setHistory([]);
    setMoves(0);
    setSolved(false);
    gameAudio.click(muted);
  }, [initial.board, muted]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'z' || e.key === 'Z') handleUndo();
      else if (e.key === 'r' || e.key === 'R') handleReset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleReset]);

  const size = board.length;
  const litCount = board.flat().filter(Boolean).length;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#090C12] p-6 select-none">
      <div className="mb-5 flex w-full max-w-[420px] items-center justify-between text-xs text-[#94A3B8]">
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
              className={`aspect-square rounded-lg border transition-all duration-150 cursor-pointer active:scale-95 ${
                isOn
                  ? 'bg-[#22C55E] border-[#4ADE80] shadow-[0_0_16px_rgba(34,197,94,0.28)]'
                  : 'bg-[#172033] border-white/10 hover:border-[#38BDF8]/50'
              }`}
              aria-label={`Tile ${r + 1},${c + 1} ${isOn ? 'lit' : 'dim'}`}
            />
          )),
        )}
      </div>

      <div className="mt-5 flex w-full max-w-[380px] items-center justify-between">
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
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141C2B] px-3 py-2 text-xs font-medium text-[#E2E8F0] hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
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
            <button
              type="button"
              onClick={() => loadStage(stage + 1)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors cursor-pointer"
            >
              <span>Next Stage</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
