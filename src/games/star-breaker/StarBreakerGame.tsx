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
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [stage, setStage] = useState(1);
  const [waitingLaunch, setWaitingLaunch] = useState(false);

  const stateRef = useRef<State>('MENU');
  const mutedRef = useRef(muted);
  const onScoreChangeRef = useRef(onScoreChange);
  const onGameOverRef = useRef(onGameOver);
  const apiRef = useRef<{
    start: () => void;
    launch: () => void;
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

    const W = 640;
    const H = 500;
    canvas.width = W;
    canvas.height = H;

    let paddleW = 112;
    const paddleH = 14;
    let paddleX = W / 2 - paddleW / 2;
    const paddleY = H - 36;

    let ballX = W / 2;
    let ballY = paddleY - 10;
    let ballVx = 240;
    let ballVy = -310;
    const ballR = 8;
    let ballAttached = false;

    let scoreVal = 0;
    let comboVal = 0;
    let livesVal = 3;
    let stageVal = 1;
    const keys = { left: false, right: false };
    let bricks: Brick[] = [];
    let disposed = false;

    function buildBricks(lvl: number) {
      const list: Brick[] = [];
      const rows = Math.min(6, 4 + Math.floor((lvl - 1) / 2));
      const cols = 9;
      const gap = 8;
      const bw = (W - 64 - gap * (cols - 1)) / cols;
      const bh = 22;
      const palette = ['#FACC15', '#22C55E', '#38BDF8', '#38BDF8', '#22C55E', '#FACC15'];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          list.push({
            x: 32 + c * (bw + gap),
            y: 58 + r * (bh + gap),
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

    function parkBall(attach: boolean) {
      ballAttached = attach;
      ballX = paddleX + paddleW / 2;
      ballY = paddleY - ballR - 2;
      const spd = Math.min(460, 310 + (stageVal - 1) * 26);
      const angle = (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.25);
      ballVx = Math.sin(angle) * spd;
      ballVy = -Math.cos(angle) * spd;
      setWaitingLaunch(attach);
    }

    function launchBall() {
      if (stateRef.current !== 'PLAYING' || !ballAttached) return;
      ballAttached = false;
      setWaitingLaunch(false);
      gameAudio.jump(mutedRef.current);
    }

    function start() {
      gameAudio.unlock();
      scoreVal = 0;
      comboVal = 0;
      livesVal = 3;
      stageVal = 1;
      paddleW = 112;
      paddleX = W / 2 - paddleW / 2;
      keys.left = false;
      keys.right = false;
      bricks = buildBricks(1);
      parkBall(false);
      prev = performance.now();
      setScore(0);
      setCombo(0);
      setLives(3);
      setStage(1);
      onScoreChangeRef.current?.(0);
      stateRef.current = 'PLAYING';
      setState('PLAYING');
      gameAudio.click(mutedRef.current);
    }

    apiRef.current = { start, launch: launchBall };

    const updatePaddleFromClientX = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0) return;
      const relX = ((clientX - rect.left) / rect.width) * W;
      paddleX = Math.max(8, Math.min(W - paddleW - 8, relX - paddleW / 2));
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePaddleFromClientX(e.clientX);
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePaddleFromClientX(e.clientX);
      if (stateRef.current === 'PLAYING' && ballAttached) {
        launchBall();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
      if (e.key === ' ' && !e.repeat) {
        if (stateRef.current === 'MENU' || stateRef.current === 'GAME_OVER') {
          start();
        } else if (stateRef.current === 'PLAYING' && ballAttached) {
          launchBall();
        }
      }
      if ((e.key === 'r' || e.key === 'R') && !e.repeat && stateRef.current === 'GAME_OVER') {
        start();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    };

    const onBlur = () => {
      keys.left = false;
      keys.right = false;
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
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
        if (keys.left) paddleX = Math.max(8, paddleX - 490 * dt);
        if (keys.right) paddleX = Math.min(W - paddleW - 8, paddleX + 490 * dt);

        if (ballAttached) {
          ballX = paddleX + paddleW / 2;
          ballY = paddleY - ballR - 2;
        } else {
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
            ballX + ballR >= paddleX &&
            ballX - ballR <= paddleX + paddleW
          ) {
            const hitNorm = Math.max(-1, Math.min(1, (ballX - (paddleX + paddleW / 2)) / (paddleW / 2)));
            const speed = Math.hypot(ballVx, ballVy);
            ballVx = hitNorm * speed * 0.82;
            const remainingVy = Math.sqrt(Math.max(12000, speed * speed - ballVx * ballVx));
            ballVy = -Math.max(210, remainingVy);
            ballY = paddleY - ballR - 1;
            comboVal = 0;
            setCombo(0);
            gameAudio.switchLane(mutedRef.current);
          }

          // Brick collisions with side vs top/bottom overlap resolution
          for (let i = bricks.length - 1; i >= 0; i--) {
            const b = bricks[i];
            if (
              ballX + ballR > b.x &&
              ballX - ballR < b.x + b.w &&
              ballY + ballR > b.y &&
              ballY - ballR < b.y + b.h
            ) {
              const overlapLeft = ballX + ballR - b.x;
              const overlapRight = b.x + b.w - (ballX - ballR);
              const overlapTop = ballY + ballR - b.y;
              const overlapBottom = b.y + b.h - (ballY - ballR);
              const minOverlapX = Math.min(overlapLeft, overlapRight);
              const minOverlapY = Math.min(overlapTop, overlapBottom);

              if (minOverlapX < minOverlapY) {
                if (overlapLeft < overlapRight) {
                  ballX = b.x - ballR - 0.5;
                  ballVx = -Math.abs(ballVx);
                } else {
                  ballX = b.x + b.w + ballR + 0.5;
                  ballVx = Math.abs(ballVx);
                }
              } else {
                if (overlapTop < overlapBottom) {
                  ballY = b.y - ballR - 0.5;
                  ballVy = -Math.abs(ballVy);
                } else {
                  ballY = b.y + b.h + ballR + 0.5;
                  ballVy = Math.abs(ballVy);
                }
              }

              comboVal += 1;
              setCombo(comboVal);
              const mult = Math.min(4, 1 + Math.floor((comboVal - 1) / 3));

              b.hp -= 1;
              if (b.hp <= 0) {
                bricks.splice(i, 1);
                scoreVal += 40 * mult;
                gameAudio.pickup(mutedRef.current, Math.min(10, comboVal));
              } else {
                b.color = '#94A3B8';
                scoreVal += 15 * mult;
                gameAudio.switchLane(mutedRef.current);
              }
              setScore(scoreVal);
              onScoreChangeRef.current?.(scoreVal);
              break;
            }
          }

          if (bricks.length === 0) {
            stageVal += 1;
            setStage(stageVal);
            scoreVal += 150;
            comboVal = 0;
            setCombo(0);
            setScore(scoreVal);
            onScoreChangeRef.current?.(scoreVal);
            bricks = buildBricks(stageVal);
            parkBall(true);
            gameAudio.win(mutedRef.current);
          }

          if (ballY - ballR > H + 10) {
            livesVal -= 1;
            comboVal = 0;
            setCombo(0);
            setLives(livesVal);
            if (livesVal <= 0) {
              gameAudio.crash(mutedRef.current);
              stateRef.current = 'GAME_OVER';
              setState('GAME_OVER');
              setWaitingLaunch(false);
              onGameOverRef.current?.(scoreVal);
            } else {
              parkBall(true);
            }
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
        if (b.hp > 1) {
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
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
      disposed = true;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#090C12] p-3 select-none">
      <canvas
        ref={canvasRef}
        className="h-full max-h-full w-auto max-w-full rounded-lg border border-white/10 touch-none"
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-5 py-3 text-xs text-[#94A3B8]">
        <div className="flex gap-4">
          <span>
            Score <strong className="font-mono text-[#F8FAFC] tabular-nums">{score}</strong>
          </span>
          <span>
            Stage <strong className="font-mono text-[#38BDF8] tabular-nums">{stage}</strong>
          </span>
          {combo > 1 && (
            <span className="font-semibold text-[#FACC15]">Combo ×{combo}</span>
          )}
        </div>
        <span>
          Lives <strong className="font-mono text-[#22C55E] tabular-nums">{lives}</strong>
        </span>
      </div>

      {state === 'PLAYING' && waitingLaunch && (
        <div className="pointer-events-none absolute bottom-16 rounded-lg bg-[#090C12]/85 px-4 py-1.5 text-xs font-medium text-[#38BDF8] border border-[#38BDF8]/30">
          Click or press Space to launch ball
        </div>
      )}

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
              onClick={() => apiRef.current?.start()}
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
              Stage {stage} · Best:{' '}
              <span className="font-mono text-[#FACC15] tabular-nums">{Math.max(bestScore, score)}</span>
            </p>
            <button
              type="button"
              onClick={() => apiRef.current?.start()}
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
