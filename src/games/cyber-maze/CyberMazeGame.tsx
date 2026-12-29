import { useEffect, useState, useCallback, useRef } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Key, Play, RotateCcw } from 'lucide-react';
import type { PlayableGameProps } from '../../types/game';
import { gameAudio } from '../../utils/audio';

type State = 'MENU' | 'PLAYING' | 'GAME_OVER';
interface Pt {
  x: number;
  y: number;
}

const COLS = 11;
const ROWS = 9;

function buildMaze(level: number): number[][] {
  // 1 = wall, 0 = floor
  const grid: number[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 1),
  );

  function carve(x: number, y: number) {
    grid[y][x] = 0;
    const dirs = [
      [0, -2],
      [2, 0],
      [0, 2],
      [-2, 0],
    ].sort(() => Math.random() - 0.5);
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx > 0 && nx < COLS - 1 && ny > 0 && ny < ROWS - 1 && grid[ny][nx] === 1) {
        grid[y + dy / 2][x + dx / 2] = 0;
        carve(nx, ny);
      }
    }
  }

  carve(1, 1);
  // Open extra shortcuts so stealth feels fair
  const extra = Math.min(8, 3 + level);
  for (let i = 0; i < extra; i++) {
    const rx = 2 + Math.floor(Math.random() * (COLS - 4));
    const ry = 2 + Math.floor(Math.random() * (ROWS - 4));
    grid[ry][rx] = 0;
  }
  grid[1][1] = 0;
  grid[ROWS - 2][COLS - 2] = 0;
  return grid;
}

export default function CyberMazeGame({
  onScoreChange,
  onGameOver,
  bestScore,
  muted,
}: PlayableGameProps) {
  const [state, setState] = useState<State>('MENU');
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [maze, setMaze] = useState<number[][]>(() => buildMaze(1));
  const [player, setPlayer] = useState<Pt>({ x: 1, y: 1 });
  const [keyPos, setKeyPos] = useState<Pt>({ x: 1, y: ROWS - 2 });
  const [hasKey, setHasKey] = useState(false);
  const [drone, setDrone] = useState<Pt>({ x: COLS - 2, y: 1 });
  const [shards, setShards] = useState<Pt[]>([]);
  const exit: Pt = { x: COLS - 2, y: ROWS - 2 };

  const mutedRef = useRef(muted);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const setupLevel = useCallback((lvl: number) => {
    const m = buildMaze(lvl);
    const floors: Pt[] = [];
    for (let y = 1; y < ROWS - 1; y++) {
      for (let x = 1; x < COLS - 1; x++) {
        if (m[y][x] === 0 && !(x === 1 && y === 1) && !(x === COLS - 2 && y === ROWS - 2)) {
          floors.push({ x, y });
        }
      }
    }
    const chosenKey =
      floors.sort((a, b) => b.x + (ROWS - b.y) - (a.x + (ROWS - a.y)))[
        Math.min(floors.length - 1, Math.floor(floors.length * 0.25))
      ] || { x: 1, y: ROWS - 2 };

    const droneSpot =
      floors.find((f) => Math.abs(f.x - 1) + Math.abs(f.y - 1) > 6) || { x: COLS - 2, y: 1 };

    const pickedShards = floors
      .filter((f) => !(f.x === chosenKey.x && f.y === chosenKey.y))
      .sort(() => Math.random() - 0.5)
      .slice(0, 4);

    setMaze(m);
    setPlayer({ x: 1, y: 1 });
    setKeyPos(chosenKey);
    setHasKey(false);
    setDrone(droneSpot);
    setShards(pickedShards);
  }, []);

  const startGame = () => {
    gameAudio.unlock();
    setLevel(1);
    setScore(0);
    setupLevel(1);
    setState('PLAYING');
    gameAudio.click(mutedRef.current);
  };

  const movePlayer = useCallback(
    (dx: number, dy: number) => {
      if (state !== 'PLAYING') return;
      const nx = player.x + dx;
      const ny = player.y + dy;
      if (ny < 0 || ny >= ROWS || nx < 0 || nx >= COLS || maze[ny][nx] === 1) return;
      gameAudio.switchLane(mutedRef.current);
      setPlayer({ x: nx, y: ny });
    },
    [maze, state, player.x, player.y],
  );

  // Check pickups / exit / drone collisions
  useEffect(() => {
    if (state !== 'PLAYING') return;

    if (player.x === drone.x && player.y === drone.y) {
      gameAudio.crash(mutedRef.current);
      setState('GAME_OVER');
      onGameOver?.(score);
      return;
    }

    let nextScore = score;
    let scoreChanged = false;

    if (!hasKey && player.x === keyPos.x && player.y === keyPos.y) {
      setHasKey(true);
      nextScore += 100;
      scoreChanged = true;
      gameAudio.shield(mutedRef.current);
    }

    const hitShard = shards.findIndex((sh) => sh.x === player.x && sh.y === player.y);
    if (hitShard >= 0) {
      setShards((prev) => prev.filter((_, idx) => idx !== hitShard));
      nextScore += 40;
      scoreChanged = true;
      gameAudio.pickup(mutedRef.current, 2);
    }

    if (hasKey && player.x === exit.x && player.y === exit.y) {
      const nextLvl = level + 1;
      setLevel(nextLvl);
      nextScore += 150;
      scoreChanged = true;
      gameAudio.win(mutedRef.current);
      setupLevel(nextLvl);
    }

    if (scoreChanged) {
      setScore(nextScore);
      onScoreChange?.(nextScore);
    }
  }, [player, hasKey, keyPos, shards, exit.x, exit.y, level, drone, state, score, onGameOver, onScoreChange, setupLevel]);

  // Drone patrol loop
  useEffect(() => {
    if (state !== 'PLAYING') return;
    const interval = window.setInterval(() => {
      setDrone((curr) => {
        const options = [
          { x: curr.x + 1, y: curr.y },
          { x: curr.x - 1, y: curr.y },
          { x: curr.x, y: curr.y + 1 },
          { x: curr.x, y: curr.y - 1 },
        ].filter((p) => p.y >= 0 && p.y < ROWS && p.x >= 0 && p.x < COLS && maze[p.y][p.x] === 0);
        if (options.length === 0) return curr;
        // 45% bias toward player
        if (Math.random() < 0.45) {
          options.sort(
            (a, b) =>
              Math.abs(a.x - player.x) +
              Math.abs(a.y - player.y) -
              (Math.abs(b.x - player.x) + Math.abs(b.y - player.y)),
          );
          return options[0];
        }
        return options[Math.floor(Math.random() * options.length)];
      });
    }, Math.max(360, 620 - level * 28));
    return () => clearInterval(interval);
  }, [maze, state, level, player.x, player.y]);

  // Keyboard bindings
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') movePlayer(0, -1);
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') movePlayer(0, 1);
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') movePlayer(-1, 0);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') movePlayer(1, 0);
      else if ((e.key === 'r' || e.key === 'R') && state === 'PLAYING') setupLevel(level);
    };
    window.addEventListener('keydown', onKey, { passive: false });
    return () => window.removeEventListener('keydown', onKey);
  }, [movePlayer, state, setupLevel, level]);

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#090C12] p-4 select-none">
      {/* HUD */}
      <div className="mb-3 flex w-full max-w-[540px] items-center justify-between text-xs text-[#94A3B8]">
        <div className="flex items-center gap-4">
          <span>
            Sector <strong className="font-mono text-[#F8FAFC] tabular-nums">{level}</strong>
          </span>
          <span>
            Score <strong className="font-mono text-[#FACC15] tabular-nums">{score}</strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-medium">
          <Key className={`h-3.5 w-3.5 ${hasKey ? 'text-[#22C55E]' : 'text-[#FACC15]'}`} />
          <span className={hasKey ? 'text-[#22C55E]' : 'text-[#94A3B8]'}>
            {hasKey ? 'Gate Unlocked' : 'Find Golden Key'}
          </span>
        </div>
      </div>

      {/* Maze Grid */}
      <div
        className="grid w-full max-w-[540px] gap-1 rounded-xl bg-[#0D131F] p-2.5 border border-white/10"
        style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
      >
        {maze.map((row, y) =>
          row.map((cell, x) => {
            const isPlayer = player.x === x && player.y === y;
            const isKey = !hasKey && keyPos.x === x && keyPos.y === y;
            const isExit = exit.x === x && exit.y === y;
            const isDrone = drone.x === x && drone.y === y;
            const isShard = shards.some((s) => s.x === x && s.y === y);

            return (
              <div
                key={`${x}-${y}`}
                className={`aspect-square rounded-[4px] flex items-center justify-center transition-colors ${
                  cell === 1
                    ? 'bg-[#1B2538]'
                    : isExit
                      ? hasKey
                        ? 'bg-[#22C55E]/35 border border-[#22C55E]'
                        : 'bg-[#101827] border border-[#22C55E]/30'
                      : 'bg-[#0B101A]'
                }`}
              >
                {isPlayer && (
                  <div className="h-[68%] w-[68%] rounded-full bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]" />
                )}
                {!isPlayer && isDrone && (
                  <div className="h-[62%] w-[62%] rotate-45 rounded-[3px] bg-[#F97316]" />
                )}
                {!isPlayer && !isDrone && isKey && (
                  <div className="h-[54%] w-[54%] rounded-sm bg-[#FACC15] rotate-45" />
                )}
                {!isPlayer && !isDrone && !isKey && isShard && (
                  <div className="h-[32%] w-[32%] rounded-full bg-[#38BDF8]/80" />
                )}
              </div>
            );
          }),
        )}
      </div>

      {/* On-screen D-pad for touch / quick play */}
      <div className="mt-4 grid grid-cols-3 gap-1.5 md:hidden">
        <div />
        <button
          type="button"
          onClick={() => movePlayer(0, -1)}
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#141C2B] text-[#F1F5F9] cursor-pointer"
          aria-label="Move up"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
        <div />
        <button
          type="button"
          onClick={() => movePlayer(-1, 0)}
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#141C2B] text-[#F1F5F9] cursor-pointer"
          aria-label="Move left"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => movePlayer(0, 1)}
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#141C2B] text-[#F1F5F9] cursor-pointer"
          aria-label="Move down"
        >
          <ArrowDown className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => movePlayer(1, 0)}
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#141C2B] text-[#F1F5F9] cursor-pointer"
          aria-label="Move right"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      {state === 'MENU' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/78 px-6 text-center">
          <div className="max-w-sm rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Cyber Maze</h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Grab the golden key, dodge the orange sentinel drone, and escape through the emerald portal.
            </p>
            <p className="mt-3 text-xs text-[#94A3B8]">
              Best Score: <strong className="font-mono text-[#FACC15] tabular-nums">{bestScore}</strong>
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-6 py-2.5 text-sm font-bold text-[#1E1B06] hover:bg-[#FDE047] transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Enter Maze</span>
            </button>
          </div>
        </div>
      )}

      {state === 'GAME_OVER' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/80 px-6 text-center">
          <div className="max-w-sm w-full rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Caught!</h2>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#FACC15]">{score}</p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Reached Sector {level} · Best: <span className="font-mono tabular-nums">{Math.max(bestScore, score)}</span>
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FACC15] px-6 py-2.5 text-sm font-bold text-[#1E1B06] hover:bg-[#FDE047] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
