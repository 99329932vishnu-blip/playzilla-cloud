import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Pause, Play, RotateCcw } from 'lucide-react';
import type { PlayableGameProps } from '../../types/game';
import { gameAudio } from '../../utils/audio';

type State = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

interface TrafficCar {
  lane: number;
  y: number;
  speedOffset: number;
  color: string;
  passed: boolean;
}

interface NitroCell {
  lane: number;
  y: number;
  taken: boolean;
}

const LANE_COUNT = 4;

export default function TurboApexGame({
  onScoreChange,
  onGameOver,
  bestScore,
  muted,
}: PlayableGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<State>('MENU');
  const [score, setScore] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(120);
  const [nitro, setNitro] = useState(60);
  const [nearMisses, setNearMisses] = useState(0);

  const stateRef = useRef<State>('MENU');
  const mutedRef = useRef(muted);
  const onScoreChangeRef = useRef(onScoreChange);
  const onGameOverRef = useRef(onGameOver);

  const apiRef = useRef<{
    steer: (d: -1 | 1) => void;
    boost: (on: boolean) => void;
    start: () => void;
    togglePause: () => void;
  } | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    onScoreChangeRef.current = onScoreChange;
  }, [onScoreChange]);

  useEffect(() => {
    onGameOverRef.current = onGameOver;
  }, [onGameOver]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 560;
    const H = 640;
    canvas.width = W;
    canvas.height = H;

    const roadLeft = 90;
    const roadWidth = W - 180;
    const laneW = roadWidth / LANE_COUNT;

    let playerLane = 1;
    let playerX = roadLeft + laneW * 1.5;
    const playerY = H - 115;
    let roadOffset = 0;
    let baseSpeed = 300;
    let scoreVal = 0;
    let nitroVal = 60;
    let boosting = false;
    let boostHeld = false;
    let nearMissCount = 0;
    let spawnTimer = 0.55;
    let cellTimer = 1.4;
    let lastHud = 0;
    let cars: TrafficCar[] = [];
    let cells: NitroCell[] = [];
    let disposed = false;
    let rafId = 0;
    let prev = performance.now();

    const carColors = ['#38BDF8', '#94A3B8', '#F97316', '#E2E8F0'];

    function laneCenter(l: number) {
      return roadLeft + laneW * l + laneW / 2;
    }

    function start() {
      gameAudio.unlock();
      playerLane = 1;
      playerX = laneCenter(1);
      roadOffset = 0;
      baseSpeed = 300;
      scoreVal = 0;
      nitroVal = 60;
      boosting = false;
      boostHeld = false;
      nearMissCount = 0;
      spawnTimer = 0.55;
      cellTimer = 1.3;
      lastHud = 0;
      prev = performance.now();
      cars = [];
      cells = [];
      setScore(0);
      setSpeedKmh(120);
      setNitro(60);
      setNearMisses(0);
      onScoreChangeRef.current?.(0);
      stateRef.current = 'PLAYING';
      setState('PLAYING');
      gameAudio.click(mutedRef.current);
    }

    function togglePause() {
      if (stateRef.current === 'PLAYING') {
        boostHeld = false;
        boosting = false;
        stateRef.current = 'PAUSED';
        setState('PAUSED');
      } else if (stateRef.current === 'PAUSED') {
        prev = performance.now();
        stateRef.current = 'PLAYING';
        setState('PLAYING');
      }
    }

    function steer(dir: -1 | 1) {
      if (stateRef.current !== 'PLAYING') return;
      const next = Math.max(0, Math.min(LANE_COUNT - 1, playerLane + dir));
      if (next !== playerLane) {
        playerLane = next;
        gameAudio.switchLane(mutedRef.current);
      }
    }

    function boost(on: boolean) {
      boostHeld = on;
      boosting = on && nitroVal > 4 && stateRef.current === 'PLAYING';
    }

    apiRef.current = { steer, boost, start, togglePause };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.repeat) return;

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        togglePause();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (stateRef.current === 'GAME_OVER' || stateRef.current === 'PAUSED') {
          start();
        }
        return;
      }
      if (stateRef.current === 'MENU' || stateRef.current === 'GAME_OVER') {
        if (e.key === ' ' || e.key === 'Enter') {
          start();
        }
        return;
      }
      if (stateRef.current !== 'PLAYING') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') steer(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') steer(1);
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') boost(true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') boost(false);
    };

    const onBlur = () => {
      boostHeld = false;
      boosting = false;
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    function drawCar(x: number, y: number, color: string, isPlayer: boolean, tilt: number) {
      if (!ctx) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);

      // Soft shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(-24, -36, 48, 76, 10);
      ctx.fill();

      // Chassis
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(-22, -40, 44, 78, 9);
      ctx.fill();

      // Cockpit
      ctx.fillStyle = '#090C12';
      ctx.beginPath();
      ctx.roundRect(-15, -18, 30, 34, 6);
      ctx.fill();

      // Trim / flames / lights
      if (isPlayer) {
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(-20, -40, 40, 5);
        ctx.fillStyle = boosting ? '#FACC15' : '#38BDF8';
        ctx.fillRect(-12, 37, 8, boosting ? 24 : 10);
        ctx.fillRect(4, 37, 8, boosting ? 24 : 10);
      } else {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-16, 33, 8, 5);
        ctx.fillRect(8, 33, 8, 5);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-16, -38, 8, 4);
        ctx.fillRect(8, -38, 8, 4);
      }

      ctx.restore();
    }

    function frame(now: number) {
      if (disposed || !ctx) return;
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;

      const curState = stateRef.current;
      const isPlaying = curState === 'PLAYING';
      const activeBoost = isPlaying && boostHeld && nitroVal > 0;
      boosting = activeBoost;
      const speed =
        curState === 'PAUSED'
          ? 0
          : isPlaying
            ? activeBoost
              ? baseSpeed * 1.55
              : baseSpeed
            : 120;

      let steerTilt = 0;

      if (isPlaying) {
        baseSpeed = Math.min(560, baseSpeed + dt * 9);
        scoreVal += (activeBoost ? 2.1 : 1) * speed * dt * 0.08;

        if (activeBoost) {
          nitroVal = Math.max(0, nitroVal - dt * 36);
          if (nitroVal <= 0) {
            boosting = false;
          }
        } else {
          nitroVal = Math.min(100, nitroVal + dt * 5.5);
        }

        const targetX = laneCenter(playerLane);
        const prevX = playerX;
        playerX += (targetX - playerX) * Math.min(1, dt * 15);
        steerTilt = Math.max(-0.18, Math.min(0.18, (playerX - prevX) / Math.max(dt, 0.001) * 0.0005));

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const lane = Math.floor(Math.random() * LANE_COUNT);
          // Avoid spawning right on top of another car in the same lane
          const laneClear = !cars.some((c) => c.lane === lane && c.y < 80);
          if (laneClear) {
            cars.push({
              lane,
              y: -90,
              speedOffset: 80 + Math.random() * 90,
              color: carColors[Math.floor(Math.random() * carColors.length)],
              passed: false,
            });
          }
          spawnTimer = Math.max(0.42, 0.9 - (baseSpeed - 300) * 0.0017);
        }

        cellTimer -= dt;
        if (cellTimer <= 0) {
          const lane = Math.floor(Math.random() * LANE_COUNT);
          cells.push({
            lane,
            y: -40,
            taken: false,
          });
          cellTimer = 2.0 + Math.random() * 1.2;
        }

        let crashed = false;
        for (let i = cars.length - 1; i >= 0; i--) {
          const c = cars[i];
          c.y += (speed - c.speedOffset * 0.45) * dt;
          const cx = laneCenter(c.lane);
          const dx = Math.abs(cx - playerX);
          const dy = Math.abs(c.y - playerY);

          if (dx < 36 && dy < 64) {
            crashed = true;
            break;
          } else if (!c.passed && c.y > playerY + 42) {
            c.passed = true;
            if (dx < laneW * 1.15) {
              nearMissCount += 1;
              scoreVal += 30;
              nitroVal = Math.min(100, nitroVal + 10);
            }
          }
          if (c.y > H + 100) cars.splice(i, 1);
        }

        if (crashed) {
          boosting = false;
          boostHeld = false;
          gameAudio.crash(mutedRef.current);
          const finalScore = Math.floor(scoreVal);
          stateRef.current = 'GAME_OVER';
          setState('GAME_OVER');
          setScore(finalScore);
          setNitro(Math.round(nitroVal));
          setNearMisses(nearMissCount);
          setSpeedKmh(0);
          onGameOverRef.current?.(finalScore);
        } else {
          for (let i = cells.length - 1; i >= 0; i--) {
            const cell = cells[i];
            cell.y += speed * 0.85 * dt;
            const cx = laneCenter(cell.lane);
            if (!cell.taken && Math.abs(cx - playerX) < 34 && Math.abs(cell.y - playerY) < 46) {
              cell.taken = true;
              nitroVal = Math.min(100, nitroVal + 28);
              scoreVal += 50;
              gameAudio.pickup(mutedRef.current, 4);
              cells.splice(i, 1);
              continue;
            }
            if (cell.y > H + 60) cells.splice(i, 1);
          }

          if (now - lastHud > 80) {
            lastHud = now;
            const rounded = Math.floor(scoreVal);
            setScore(rounded);
            setSpeedKmh(Math.round(speed * 0.48));
            setNitro(Math.round(nitroVal));
            setNearMisses(nearMissCount);
            onScoreChangeRef.current?.(rounded);
          }
        }
      }

      roadOffset = (roadOffset + speed * dt) % 64;

      // Background
      ctx.fillStyle = '#090C12';
      ctx.fillRect(0, 0, W, H);

      // Asphalt surface
      ctx.fillStyle = '#111827';
      ctx.fillRect(roadLeft, 0, roadWidth, H);

      // Outer edge lines
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(roadLeft, 0, 2, H);
      ctx.fillRect(roadLeft + roadWidth - 2, 0, 2, H);

      // Curbs (alternating yellow/slate)
      for (let y = -64; y < H + 64; y += 64) {
        const yy = y + roadOffset;
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(roadLeft - 12, yy, 12, 32);
        ctx.fillRect(roadLeft + roadWidth, yy, 12, 32);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(roadLeft - 12, yy + 32, 12, 32);
        ctx.fillRect(roadLeft + roadWidth, yy + 32, 12, 32);
      }

      // Lane dashes
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      for (let l = 1; l < LANE_COUNT; l++) {
        const lx = roadLeft + l * laneW - 2;
        for (let y = -64; y < H + 64; y += 64) {
          ctx.fillRect(lx, y + roadOffset, 4, 34);
        }
      }

      // Nitro cells
      for (const cell of cells) {
        const cx = laneCenter(cell.lane);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(cx, cell.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Traffic cars
      for (const c of cars) {
        drawCar(laneCenter(c.lane), c.y, c.color, false, 0);
      }

      // Player car
      drawCar(playerX, playerY, '#22C55E', true, steerTilt);

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#090C12] overflow-hidden select-none">
      <canvas ref={canvasRef} className="h-full max-h-full w-auto max-w-full object-contain touch-none" />

      {/* HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
        <div className="flex items-center gap-3 sm:gap-4 rounded-lg bg-[#090C12]/85 px-3.5 py-2 border border-white/10">
          <div>
            <div className="text-[11px] text-[#94A3B8]">Score</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#F8FAFC]">{score}</div>
          </div>
          <div className="h-6 w-px bg-white/10" aria-hidden="true" />
          <div>
            <div className="text-[11px] text-[#94A3B8]">Speed</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#4ADE80]">
              {speedKmh} <span className="text-[10px] font-normal text-[#94A3B8]">km/h</span>
            </div>
          </div>
          <div className="hidden sm:block h-6 w-px bg-white/10" aria-hidden="true" />
          <div className="hidden sm:block">
            <div className="text-[11px] text-[#94A3B8]">Near Miss</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#38BDF8]">{nearMisses}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-[#090C12]/85 px-3 py-2 border border-white/10 w-28 sm:w-32">
            <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
              <span>Nitro</span>
              <span className="font-mono tabular-nums text-[#FACC15]">{nitro}%</span>
            </div>
            <div className="mt-1 h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FACC15] transition-all duration-100"
                style={{ width: `${nitro}%` }}
              />
            </div>
          </div>

          {(state === 'PLAYING' || state === 'PAUSED') && (
            <button
              type="button"
              onClick={() => apiRef.current?.togglePause()}
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-lg bg-[#090C12]/85 text-[#F1F5F9] border border-white/10 hover:border-[#38BDF8]/50 transition-colors cursor-pointer"
              aria-label={state === 'PAUSED' ? 'Resume race' : 'Pause race'}
            >
              {state === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Touch Controls */}
      {state === 'PLAYING' && (
        <div className="absolute inset-x-0 bottom-3 flex items-center justify-between px-4 md:hidden">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => apiRef.current?.steer(-1)}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#090C12]/85 text-white border border-white/15 cursor-pointer"
              aria-label="Steer left"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.steer(1)}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#090C12]/85 text-white border border-white/15 cursor-pointer"
              aria-label="Steer right"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
          <button
            type="button"
            onPointerDown={() => apiRef.current?.boost(true)}
            onPointerUp={() => apiRef.current?.boost(false)}
            onPointerCancel={() => apiRef.current?.boost(false)}
            onPointerLeave={() => apiRef.current?.boost(false)}
            className="flex h-12 items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 text-xs font-bold text-[#1E1B06] cursor-pointer"
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span>Nitro</span>
          </button>
        </div>
      )}

      {state === 'MENU' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/68 px-6 text-center">
          <div className="max-w-sm rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Turbo Apex</h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Weave across four asphalt lanes, collect yellow nitro orbs, and hold Up or Space to boost.
            </p>
            <p className="mt-3 text-xs text-[#94A3B8]">
              Best Score: <strong className="font-mono text-[#FACC15] tabular-nums">{bestScore}</strong>
            </p>
            <button
              type="button"
              onClick={() => apiRef.current?.start()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-2.5 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Start Race</span>
            </button>
          </div>
        </div>
      )}

      {state === 'PAUSED' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/74 px-6 text-center">
          <div className="max-w-sm rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Race Paused</h2>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => apiRef.current?.togglePause()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-5 py-2.5 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] cursor-pointer"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => apiRef.current?.start()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E293B] px-5 py-2.5 text-sm font-semibold text-[#F1F5F9] hover:bg-[#334155] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restart</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {state === 'GAME_OVER' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/78 px-6 text-center">
          <div className="max-w-sm w-full rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Crash!</h2>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#38BDF8]">{score}</p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Near Misses: <span className="font-mono text-[#4ADE80] tabular-nums">{nearMisses}</span> · Best:{' '}
              <span className="font-mono text-[#FACC15] tabular-nums">{Math.max(bestScore, score)}</span>
            </p>
            <button
              type="button"
              onClick={() => apiRef.current?.start()}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-2.5 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Race Again</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
