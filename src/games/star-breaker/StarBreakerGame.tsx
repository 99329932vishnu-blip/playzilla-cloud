import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type { PlayableGameProps } from '../../types/game';
import { gameAudio } from '../../utils/audio';

type State = 'MENU' | 'PLAYING' | 'GAME_OVER';

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  color: string;
}

export default function StarBreakerGame({
  onScoreChange,
  onGameOver,
  bestScore,
  muted,
}: PlayableGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<State>('MENU');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [stage, setStage] = useState(1);

  const stateRef = useRef<State>('MENU');
  const mutedRef = useRef(muted);
  const startRef = useRef<(() => void) | null>(null);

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

    const W = 640;
    const H = 500;
    canvas.width = W;
    canvas.height = H;

    let paddleW = 108;
    const paddleH = 14;
    let paddleX = W / 2 - paddleW / 2;
    const paddleY = H - 36;

    let ballX = W / 2;
    let ballY = paddleY - 12;
    let ballVx = 240;
    let ballVy = -310;
    const ballR = 8;

    let scoreVal = 0;
    let livesVal = 3;
    let stageVal = 1;
    let keys = { left: false, right: false };
    let bricks: Brick[] = [];

    function buildBricks(lvl: number) {
      const list: Brick[] = [];
      const rows = Math.min(6, 4 + Math.floor(lvl / 2));
      const cols = 9;
      const gap = 8;
      const bw = (W - 64 - gap * (cols - 1)) / cols;
      const bh = 22;
      const palette = ['#FACC15', '#22C55E', '#38BDF8', '#38BDF8', '#22C55E', '#FACC15'];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          list.push({
            x: 32 + c * (bw + gap),
            y: 56 + r * (bh + gap),
            w: bw,
            h: bh,
            hp: r === 0 ? 2 : 1,
            color: palette[r % palette.length],
          });
        }
      }
      return list;
    }

    bricks = buildBricks(1);

    function resetBall() {
      ballX = paddleX + paddleW / 2;
      ballY = paddleY - 14;
      const spd = 295 + stageVal * 22;
      ballVx = (Math.random() > 0.5 ? 1 : -1) * spd * 0.65;
      ballVy = -spd;
    }

    function start() {
      gameAudio.unlock();
      scoreVal = 0;
      livesVal = 3;
      stageVal = 1;
      paddleW = 108;
      paddleX = W / 2 - paddleW / 2;
      bricks = buildBricks(1);
      resetBall();
      setScore(0);
      setLives(3);
      setStage(1);
      stateRef.current = 'PLAYING';
      setState('PLAYING');
      gameAudio.click(mutedRef.current);
    }
    startRef.current = start;

    const onPointerMove = (e: PointerEvent) => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * W;
      paddleX = Math.max(8, Math.min(W - paddleW - 8, relX - paddleW / 2));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    };

    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let prev = performance.now();

    function frame(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.04, (now - prev) / 1000);
      prev = now;

      if (stateRef.current === 'PLAYING') {
        if (keys.left) paddleX = Math.max(8, paddleX - 460 * dt);
        if (keys.right) paddleX = Math.min(W - paddleW - 8, paddleX + 460 * dt);

        ballX += ballVx * dt;
        ballY += ballVy * dt;

        // Walls
        if (ballX - ballR < 0) {
          ballX = ballR;
          ballVx = Math.abs(ballVx);
        } else if (ballX + ballR > W) {
          ballX = W - ballR;
          ballVx = -Math.abs(ballVx);
        }
        if (ballY - ballR < 0) {
          ballY = ballR;
          ballVy = Math.abs(ballVy);
        }

        // Paddle collision
        if (
          ballVy > 0 &&
          ballY + ballR >= paddleY &&
          ballY - ballR <= paddleY + paddleH &&
          ballX >= paddleX - 6 &&
          ballX <= paddleX + paddleW + 6
        ) {
          const hitNorm = (ballX - (paddleX + paddleW / 2)) / (paddleW / 2);
          const speed = Math.hypot(ballVx, ballVy);
          ballVx = hitNorm * speed * 0.85;
          ballVy = -Math.max(190, Math.sqrt(Math.max(10000, speed * speed - ballVx * ballVx)));
          ballY = paddleY - ballR;
          gameAudio.switchLane(mutedRef.current);
        }

        // Brick collisions
        for (let i = bricks.length - 1; i >= 0; i--) {
          const b = bricks[i];
          if (
            ballX + ballR > b.x &&
            ballX - ballR < b.x + b.w &&
            ballY + ballR > b.y &&
            ballY - ballR < b.y + b.h
          ) {
            ballVy = -ballVy;
            b.hp -= 1;
            if (b.hp <= 0) {
              bricks.splice(i, 1);
              scoreVal += 40;
              gameAudio.pickup(mutedRef.current, 3);
            } else {
              b.color = '#94A3B8';
              scoreVal += 15;
              gameAudio.switchLane(mutedRef.current);
            }
            setScore(scoreVal);
            onScoreChange?.(scoreVal);
            break;
          }
        }

        if (bricks.length === 0) {
          stageVal += 1;
          setStage(stageVal);
          scoreVal += 150;
          setScore(scoreVal);
          bricks = buildBricks(stageVal);
          resetBall();
          gameAudio.win(mutedRef.current);
        }

        if (ballY > H + 20) {
          livesVal -= 1;
          setLives(livesVal);
          if (livesVal <= 0) {
            gameAudio.crash(mutedRef.current);
            stateRef.current = 'GAME_OVER';
            setState('GAME_OVER');
            onGameOver?.(scoreVal);
          } else {
            resetBall();
          }
        }
      }

      // Render
      ctx.fillStyle = '#090C12';
      ctx.fillRect(0, 0, W, H);

      for (const b of bricks) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 4);
        ctx.fill();
      }

      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(paddleX, paddleY, paddleW, paddleH, 7);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(paddleX + 12, paddleY + 4, paddleW - 24, 4);

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onGameOver, onScoreChange]);

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#090C12] p-3 select-none">
      <canvas ref={canvasRef} className="h-full max-h-full w-auto max-w-full rounded-lg border border-white/10" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-5 py-3 text-xs text-[#94A3B8]">
        <div className="flex gap-4">
          <span>
            Score <strong className="font-mono text-[#F8FAFC] tabular-nums">{score}</strong>
          </span>
          <span>
            Stage <strong className="font-mono text-[#38BDF8] tabular-nums">{stage}</strong>
          </span>
        </div>
        <span>
          Lives <strong className="font-mono text-[#22C55E] tabular-nums">{lives}</strong>
        </span>
      </div>

      {state === 'MENU' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/72 px-6 text-center">
          <div className="max-w-sm rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Star Breaker</h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Slide your mouse, touch, or use arrow keys to deflect the ball and shatter every layer.
            </p>
            <p className="mt-3 text-xs text-[#94A3B8]">
              Best Score: <strong className="font-mono text-[#FACC15] tabular-nums">{bestScore}</strong>
            </p>
            <button
              type="button"
              onClick={() => startRef.current?.()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-2.5 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Play Game</span>
            </button>
          </div>
        </div>
      )}

      {state === 'GAME_OVER' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/80 px-6 text-center">
          <div className="max-w-sm w-full rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Game Over</h2>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#38BDF8]">{score}</p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Best: <span className="font-mono text-[#FACC15] tabular-nums">{Math.max(bestScore, score)}</span>
            </p>
            <button
              type="button"
              onClick={() => startRef.current?.()}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-2.5 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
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
