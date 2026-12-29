import * as THREE from 'three';

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep obsidian deck surface
    ctx.fillStyle = '#0D131E';
    ctx.fillRect(0, 0, width, height);

    // Subtle brushed asphalt/grid micro-variation
    for (let y = 0; y < height; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, y, width, 4);
    }

    // Fine deterministic speckle grain
    for (let i = 0; i < 650; i++) {
      const gx = (i * 73) % width;
      const gy = (i * 197) % height;
      const alpha = (i % 5) * 0.008 + 0.01;
      ctx.fillStyle = `rgba(148, 163, 184, ${alpha})`;
      ctx.fillRect(gx, gy, 2, 3);
    }

    // Cross expansion joints
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    for (let y = 0; y < height; y += 128) {
      ctx.fillRect(0, y, width, 2);
    }

    // Outer shoulder strips (electric blue + neon green accents)
    const leftGrad = ctx.createLinearGradient(0, 0, 26, 0);
    leftGrad.addColorStop(0, '#22C55E');
    leftGrad.addColorStop(0.55, '#0F172A');
    leftGrad.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, 26, height);

    const rightGrad = ctx.createLinearGradient(width - 26, 0, width, 0);
    rightGrad.addColorStop(0, 'rgba(15,23,42,0)');
    rightGrad.addColorStop(0.45, '#0F172A');
    rightGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(width - 26, 0, 26, height);

    // Three-lane dashed dividers
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    const laneX1 = Math.round(width / 3);
    const laneX2 = Math.round((width * 2) / 3);
    for (let y = 24; y < height; y += 128) {
      ctx.fillRect(laneX1 - 3, y, 6, 72);
      ctx.fillRect(laneX2 - 3, y, 6, 72);
    }

    // Subtle directional chevrons down the center lane
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.22)';
    ctx.lineWidth = 4;
    for (let y = 64; y < height; y += 256) {
      ctx.beginPath();
      ctx.moveTo(width / 2 - 28, y + 20);
      ctx.lineTo(width / 2, y);
      ctx.lineTo(width / 2 + 28, y + 20);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 10);
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function createHazardStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#181E2A';
    ctx.fillRect(0, 0, size, 64);

    ctx.fillStyle = '#FACC15';
    for (let x = -64; x < size + 64; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x + 22, 64);
      ctx.lineTo(x + 48, 0);
      ctx.lineTo(x + 26, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(9, 12, 18, 0.35)';
    ctx.fillRect(0, 0, size, 8);
    ctx.fillRect(0, 56, size, 8);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(2, 1);
  texture.anisotropy = Math.min(4, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}
