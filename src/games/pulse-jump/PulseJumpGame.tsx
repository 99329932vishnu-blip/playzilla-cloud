import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type { PlayableGameProps } from '../../types/game';
import { gameAudio } from '../../utils/audio';

type State = 'MENU' | 'PLAYING' | 'GAME_OVER';

interface Pad {
  x: number;
  w: number;
  y: number;
}

export default function PulseJumpGame({
  onScoreChange,
  onGameOver,
  bestScore,
  muted,
}: PlayableGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<State>('MENU');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  const stateRef = useRef<State>('MENU');
  const mutedRef = useRef(muted);
  const apiRef = useRef<{
    start: () => void;
    pressDown: () => void;
    pressUp: () => void;
  } | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 680;
    const H = 420;
    canvas.width = W;
    canvas.height = H;

    let pads: Pad[] = [];
    let cubeX = 110;
    let cubeY = 260;
    let vx = 0;
    let vy = 0;
    let airborne = false;
    let charging = false;
    let power = 0;
    let camX = 0;
    let scoreVal = 0;
    let streakVal = 0;

    function addNextPad() {
      const last = pads[pads.length - 1];
      const gap = 85 + Math.random() * 145;
      const w = 68 + Math.random() * 44;
      pads.push({ x: last.x + last.w + gap, w, y: 290 });
    }

    function resetWorld() {
      pads = [{ x: 60, w: 120, y: 290 }];
      for (let i = 0; i < 6; i++) addNextPad();
      cubeX = pads[0].x + pads[0].w / 2;
      cubeY = 290;
      vx = 0;
      vy = 0;
      airborne = false;
      charging = false;
      power = 0;
      camX = 0;
      scoreVal = 0;
      streakVal = 0;
      setScore(0);
      setStreak(0);
    }

    resetWorld();

    function start() {
      gameAudio.unlock();
      resetWorld();
      stateRef.current = 'PLAYING';
      setState('PLAYING');
      gameAudio.click(mutedRef.current);
    }

    function pressDown() {
      if (stateRef.current !== 'PLAYING' || airborne) return;
      charging = true;
      power = 0.08;
    }

    function pressUp() {
      if (stateRef.current !== 'PLAYING' || !charging || airborne) return;
      charging = false;
      airborne = true;
      vx = 175 + power * 420;
      vy = -(250 + power * 330);
      gameAudio.jump(mutedRef.current);
    }

    apiRef.current = { start, pressDown, pressUp };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        if (stateRef.current !== 'PLAYING') start();
        else pressDown();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') pressUp();
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let prev = performance.now();

    function frame(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.04, (now - prev) / 1000);
      prev = now;

      if (stateRef.current === 'PLAYING') {
        if (charging) {
          power = Math.min(1, power + dt * 1.18);
        }
        if (airborne) {
          vy += 980 * dt;
          cubeX += vx * dt;
          cubeY += vy * dt;

          if (vy > 0 && cubeY >= 290 && cubeY <= 326) {
            const hit = pads.find((p) => cubeX >= p.x - 10 && cubeX <= p.x + p.w + 10);
            if (hit) {
              cubeY = 290;
              airborne = false;
              vx = 0;
              vy = 0;
              const center = hit.x + hit.w / 2;
              const isPerfect = Math.abs(cubeX - center) < 16;
              if (hit !== pads[0]) {
                streakVal = isPerfect ? streakVal + 1 : 0;
                scoreVal += isPerfect ? 20 + streakVal * 10 : 10;
                setScore(scoreVal);
                setStreak(streakVal);
                onScoreChange?.(scoreVal);
                gameAudio.pickup(mutedRef.current, isPerfect ? streakVal + 3 : 1);
                // Advance camera and trim behind pads
                if (pads[0].x < cubeX - 180) {
                  pads.shift();
                  addNextPad();
                }
                while (pads.length < 7) addNextPad();
              }
            }
          }

          if (cubeY > H + 40) {
            gameAudio.crash(mutedRef.current);
            stateRef.current = 'GAME_OVER';
            setState('GAME_OVER');
            onGameOver?.(scoreVal);
          }
        }
      }

      const targetCam = Math.max(0, cubeX - 150);
      camX += (targetCam - camX) * Math.min(1, dt * 6);

      ctx.fillStyle = '#090C12';
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(-camX, 0);

      for (const p of pads) {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, 120, 6);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(p.x + p.w / 2 - 14, p.y, 28, 6);
      }

      // Trajectory preview while charging
      if (charging) {
        const pvX = 175 + power * 420;
        const pvY = -(250 + power * 330);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
        for (let t = 0.08; t < 0.72; t += 0.08) {
          const px = cubeX + pvX * t;
          const py = cubeY - 14 + pvY * t + 0.5 * 980 * t * t;
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Cube runner
      const squash = charging ? 1 - power * 0.34 : 1;
      const cw = 28 / Math.sqrt(squash);
      const ch = 28 * squash;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(cubeX - cw / 2, cubeY - ch, cw, ch, 5);
      ctx.fill();

      ctx.restore();

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onGameOver, onScoreChange]);

  return (
    <div
      className="relative flex h-full w-full items-center justify-center bg-[#090C12] p-3 select-none"
      onPointerDown={() => {
        if (state === 'PLAYING') apiRef.current?.pressDown();
      }}
      onPointerUp={() => {
        if (state === 'PLAYING') apiRef.current?.pressUp();
      }}
    >
      <canvas ref={canvasRef} className="h-full max-h-full w-auto max-w-full rounded-lg border border-white/10" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-5 py-3 text-xs text-[#94A3B8]">
        <span>
          Score <strong className="font-mono text-[#F8FAFC] tabular-nums">{score}</strong>
        </span>
        {streak > 0 && (
          <span className="font-semibold text-[#22C55E]">Perfect Streak ×{streak}</span>
        )}
        <span>Hold &amp; Release to Jump</span>
      </div>

      {state === 'MENU' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/72 px-6 text-center">
          <div className="max-w-sm rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Pulse Jump</h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Hold Space or press anywhere to charge your jump, then release to land on the emerald center pad.
            </p>
            <p className="mt-3 text-xs text-[#94A3B8]">
              Best Score: <strong className="font-mono text-[#FACC15] tabular-nums">{bestScore}</strong>
            </p>
            <button
              type="button"
              onClick={() => apiRef.current?.start()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-6 py-2.5 text-sm font-bold text-[#1E1B06] hover:bg-[#FDE047] transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Start Jumping</span>
            </button>
          </div>
        </div>
      )}

      {state === 'GAME_OVER' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/80 px-6 text-center">
          <div className="max-w-sm w-full rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Missed!</h2>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#FACC15]">{score}</p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Best: <span className="font-mono tabular-nums">{Math.max(bestScore, score)}</span>
            </p>
            <button
              type="button"
              onClick={() => apiRef.current?.start()}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FACC15] px-6 py-2.5 text-sm font-bold text-[#1E1B06] hover:bg-[#FDE047] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
