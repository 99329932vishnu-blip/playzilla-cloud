import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type { PlayableGameProps } from '../../types/game';
import { gameAudio } from '../../utils/audio';

type State = 'MENU' | 'PLAYING' | 'GAME_OVER';

interface Pad {
  id: number;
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
  const [chargePct, setChargePct] = useState(0);

  const stateRef = useRef<State>('MENU');
  const mutedRef = useRef(muted);
  const onScoreChangeRef = useRef(onScoreChange);
  const onGameOverRef = useRef(onGameOver);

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

    const W = 680;
    const H = 420;
    const PAD_TOP = 290;
    canvas.width = W;
    canvas.height = H;

    let nextPadId = 1;
    let pads: Pad[] = [];
    let currentPadId = 0;
    let cubeX = 120;
    let cubeY = PAD_TOP;
    let prevCubeY = PAD_TOP;
    let vx = 0;
    let vy = 0;
    let airborne = false;
    let charging = false;
    let power = 0;
    let camX = 0;
    let scoreVal = 0;
    let streakVal = 0;
    let lastHud = 0;
    let disposed = false;

    function addNextPad() {
      const last = pads[pads.length - 1];
      const gap = 76 + Math.random() * 120;
      const w = 68 + Math.random() * 44;
      pads.push({ id: nextPadId++, x: last.x + last.w + gap, w, y: PAD_TOP });
    }

    function resetWorld() {
      nextPadId = 1;
      pads = [{ id: nextPadId++, x: 60, w: 120, y: PAD_TOP }];
      currentPadId = pads[0].id;
      for (let i = 0; i < 6; i++) addNextPad();
      cubeX = pads[0].x + pads[0].w / 2;
      cubeY = PAD_TOP;
      prevCubeY = PAD_TOP;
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
      setChargePct(0);
    }

    resetWorld();

    function start() {
      gameAudio.unlock();
      resetWorld();
      onScoreChangeRef.current?.(0);
      stateRef.current = 'PLAYING';
      setState('PLAYING');
      gameAudio.click(mutedRef.current);
    }

    function pressDown() {
      if (stateRef.current !== 'PLAYING' || airborne || charging) return;
      gameAudio.unlock();
      charging = true;
      power = 0.08;
      setChargePct(8);
    }

    function pressUp() {
      if (stateRef.current !== 'PLAYING' || !charging || airborne) return;
      charging = false;
      airborne = true;
      vx = 180 + power * 390;
      vy = -(265 + power * 310);
      prevCubeY = cubeY;
      setChargePct(0);
      gameAudio.jump(mutedRef.current);
    }

    apiRef.current = { start, pressDown, pressUp };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        if (stateRef.current !== 'PLAYING') start();
        else pressDown();
      } else if ((e.key === 'r' || e.key === 'R') && !e.repeat && stateRef.current === 'GAME_OVER') {
        start();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') pressUp();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (stateRef.current === 'PLAYING') {
        pressDown();
      }
    };

    const onWindowPointerUp = () => {
      if (charging) {
        pressUp();
      }
    };

    const onBlur = () => {
      charging = false;
      power = 0;
      setChargePct(0);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let prev = performance.now();

    function frame(now: number) {
      if (disposed || !ctx) return;
      const dt = Math.min(0.04, Math.max(0, (now - prev) / 1000));
      prev = now;

      if (stateRef.current === 'PLAYING') {
        if (charging) {
          power = Math.min(1, power + dt * 1.15);
          if (now - lastHud > 45) {
            lastHud = now;
            setChargePct(Math.round(power * 100));
          }
        }
        if (airborne) {
          prevCubeY = cubeY;
          vy += 980 * dt;
          cubeX += vx * dt;
          cubeY += vy * dt;

          // Swept vertical crossing check so fast falls never tunnel through platforms
          if (vy > 0 && prevCubeY <= PAD_TOP + 8 && cubeY >= PAD_TOP) {
            const hit = pads.find((p) => cubeX >= p.x - 10 && cubeX <= p.x + p.w + 10);
            if (hit) {
              cubeY = PAD_TOP;
              prevCubeY = PAD_TOP;
              airborne = false;
              vx = 0;
              vy = 0;

              if (hit.id !== currentPadId) {
                currentPadId = hit.id;
                const center = hit.x + hit.w / 2;
                const isPerfect = Math.abs(cubeX - center) < 16;
                streakVal = isPerfect ? streakVal + 1 : 0;
                scoreVal += isPerfect ? 20 + streakVal * 10 : 10;
                setScore(scoreVal);
                setStreak(streakVal);
                onScoreChangeRef.current?.(scoreVal);
                gameAudio.pickup(mutedRef.current, isPerfect ? streakVal + 3 : 1);

                // Trim far-behind platforms and generate ahead
                while (pads.length > 0 && pads[0].x + pads[0].w < cubeX - 240) {
                  pads.shift();
                }
                while (pads.length < 7) addNextPad();
              }
            }
          }

          if (cubeY > H + 40) {
            gameAudio.crash(mutedRef.current);
            stateRef.current = 'GAME_OVER';
            setState('GAME_OVER');
            setChargePct(0);
            onGameOverRef.current?.(scoreVal);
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
        ctx.roundRect(p.x, p.y, p.w, 130, 6);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(p.x + p.w / 2 - 14, p.y, 28, 6);
      }

      // Trajectory preview while charging
      if (charging) {
        const pvX = 180 + power * 390;
        const pvY = -(265 + power * 310);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.65)';
        for (let t = 0.08; t < 0.72; t += 0.08) {
          const px = cubeX + pvX * t;
          const py = cubeY - 14 + pvY * t + 0.5 * 980 * t * t;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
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
      // Subtle visor detail
      ctx.fillStyle = '#090C12';
      ctx.fillRect(cubeX + 2, cubeY - ch + 7, Math.max(4, cw * 0.25), 5);

      ctx.restore();

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#090C12] p-3 select-none">
      <canvas
        ref={canvasRef}
        className="h-full max-h-full w-auto max-w-full rounded-lg border border-white/10 touch-none cursor-pointer"
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-5 py-3 text-xs text-[#94A3B8]">
        <div className="flex items-center gap-4">
          <span>
            Score <strong className="font-mono text-[#F8FAFC] tabular-nums">{score}</strong>
          </span>
          {streak > 0 && (
            <span className="font-semibold text-[#22C55E]">Perfect Streak ×{streak}</span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {chargePct > 0 && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-[#FACC15] tabular-nums">{chargePct}%</span>
              <div className="h-2 w-20 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FACC15]"
                  style={{ width: `${chargePct}%` }}
                />
              </div>
            </div>
          )}
          <span className="hidden sm:inline">Hold &amp; Release to Jump</span>
        </div>
      </div>

      {state === 'MENU' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/72 px-6 text-center">
          <div className="max-w-sm rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Pulse Jump</h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Hold Space or press anywhere on the track to charge your jump, then release to land on the emerald center pad.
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
