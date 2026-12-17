import React, { useEffect, useRef } from 'react';

const FUNKY_COLORS = [
  '#ff5a5f',
  '#00a896',
  '#f59e0b',
  '#7c3aed',
  '#ec4899',
  '#214b39',
  '#0284c7',
  '#ea580c',
  '#16a34a',
  '#d97706',
  '#9333ea',
  '#0d9488',
];

function drawGarmentPath(ctx, shapeType) {
  ctx.beginPath();
  switch (shapeType) {
    case 0: // T-Shirt
      ctx.moveTo(14, 6);
      ctx.lineTo(20, 6);
      ctx.quadraticCurveTo(24, 11, 28, 6);
      ctx.lineTo(34, 6);
      ctx.lineTo(44, 14);
      ctx.lineTo(38, 22);
      ctx.lineTo(33, 19);
      ctx.lineTo(33, 42);
      ctx.lineTo(15, 42);
      ctx.lineTo(15, 19);
      ctx.lineTo(10, 22);
      ctx.lineTo(4, 14);
      ctx.closePath();
      break;
    case 1: // Collared Shirt
      ctx.moveTo(15, 6);
      ctx.lineTo(24, 11);
      ctx.lineTo(33, 6);
      ctx.lineTo(43, 13);
      ctx.lineTo(39, 22);
      ctx.lineTo(34, 19);
      ctx.lineTo(34, 43);
      ctx.lineTo(14, 43);
      ctx.lineTo(14, 19);
      ctx.lineTo(9, 22);
      ctx.lineTo(5, 13);
      ctx.closePath();
      ctx.moveTo(24, 11);
      ctx.lineTo(24, 43);
      break;
    case 2: // Denim Jeans
      ctx.moveTo(13, 6);
      ctx.lineTo(35, 6);
      ctx.lineTo(37, 46);
      ctx.lineTo(27, 46);
      ctx.lineTo(24, 22);
      ctx.lineTo(21, 46);
      ctx.lineTo(11, 46);
      ctx.closePath();
      ctx.moveTo(13, 11);
      ctx.lineTo(35, 11);
      break;
    case 3: // Hoodie
      ctx.moveTo(16, 8);
      ctx.bezierCurveTo(16, 3, 32, 3, 32, 8);
      ctx.lineTo(43, 16);
      ctx.lineTo(38, 25);
      ctx.lineTo(33, 21);
      ctx.lineTo(33, 43);
      ctx.lineTo(15, 43);
      ctx.lineTo(15, 21);
      ctx.lineTo(10, 25);
      ctx.lineTo(5, 16);
      ctx.closePath();
      ctx.moveTo(18, 10);
      ctx.quadraticCurveTo(24, 16, 30, 10);
      break;
    case 4: // Shorts
      ctx.moveTo(12, 8);
      ctx.lineTo(36, 8);
      ctx.lineTo(39, 30);
      ctx.lineTo(26, 30);
      ctx.lineTo(24, 20);
      ctx.lineTo(22, 30);
      ctx.lineTo(9, 30);
      ctx.closePath();
      ctx.moveTo(12, 13);
      ctx.lineTo(36, 13);
      break;
    case 5: // Ethnic Kurta
      ctx.moveTo(16, 6);
      ctx.lineTo(24, 10);
      ctx.lineTo(32, 6);
      ctx.lineTo(42, 15);
      ctx.lineTo(37, 23);
      ctx.lineTo(32, 19);
      ctx.lineTo(32, 47);
      ctx.lineTo(16, 47);
      ctx.lineTo(16, 19);
      ctx.lineTo(11, 23);
      ctx.lineTo(6, 15);
      ctx.closePath();
      ctx.moveTo(24, 10);
      ctx.lineTo(24, 24);
      break;
    default: // Hanger
      ctx.moveTo(24, 10);
      ctx.bezierCurveTo(24, 7, 28, 7, 28, 10);
      ctx.bezierCurveTo(28, 12, 24, 13, 24, 15);
      ctx.lineTo(39, 24);
      ctx.quadraticCurveTo(41, 25, 38, 26);
      ctx.lineTo(10, 26);
      ctx.quadraticCurveTo(7, 25, 9, 24);
      ctx.closePath();
      break;
  }
  ctx.stroke();
}

function buildSpriteCache() {
  const sprites = [];
  const spriteSize = 36;
  for (let shape = 0; shape < 7; shape += 1) {
    for (let c = 0; c < FUNKY_COLORS.length; c += 1) {
      const off = document.createElement('canvas');
      off.width = spriteSize;
      off.height = spriteSize;
      const octx = off.getContext('2d');
      octx.scale(spriteSize / 48, spriteSize / 48);
      octx.strokeStyle = FUNKY_COLORS[c];
      octx.lineWidth = 2.5;
      octx.lineCap = 'round';
      octx.lineJoin = 'round';
      drawGarmentPath(octx, shape);
      sprites.push(off);
    }
  }
  return sprites;
}

export default function AuthBackground({ paused = false }) {
  const canvasRef = useRef(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const sprites = buildSpriteCache();
    const count = Math.min(210, Math.max(100, Math.floor((width * height) / 5600)));
    const particles = [];

    for (let i = 0; i < count; i += 1) {
      const size = 18 + Math.random() * 8;
      const radius = size * 0.46;
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.28 + Math.random() * 0.42;

      particles.push({
        x: radius + Math.random() * (width - radius * 2),
        y: 80 + radius + Math.random() * Math.max(100, height - 100 - radius * 2),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius,
        size,
        half: size * 0.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.012,
        sprite: sprites[i % sprites.length],
      });
    }

    let animId;
    const cellSize = 32;

    const render = () => {
      animId = requestAnimationFrame(render);
      if (pausedRef.current) return;

      ctx.clearRect(0, 0, width, height);
      const grid = new Map();

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;

        if (p.x - p.radius < 0) {
          p.x = p.radius;
          if (p.vx < 0) p.vx = -p.vx;
        } else if (p.x + p.radius > width) {
          p.x = width - p.radius;
          if (p.vx > 0) p.vx = -p.vx;
        }

        const topBound = 64 + p.radius;
        if (p.y < topBound) {
          p.y = topBound;
          if (p.vy < 0) p.vy = -p.vy;
        } else if (p.y > height - p.radius) {
          p.y = height - p.radius;
          if (p.vy > 0) p.vy = -p.vy;
        }

        const cx = Math.floor(p.x / cellSize);
        const cy = Math.floor(p.y / cellSize);
        const key = `${cx},${cy}`;
        let bucket = grid.get(key);
        if (!bucket) {
          bucket = [];
          grid.set(key, bucket);
        }
        bucket.push(i);
      }

      for (let i = 0; i < particles.length; i += 1) {
        const p1 = particles[i];
        const cx = Math.floor(p1.x / cellSize);
        const cy = Math.floor(p1.y / cellSize);

        for (let ox = -1; ox <= 1; ox += 1) {
          for (let oy = -1; oy <= 1; oy += 1) {
            const bucket = grid.get(`${cx + ox},${cy + oy}`);
            if (!bucket) continue;

            for (let b = 0; b < bucket.length; b += 1) {
              const j = bucket[b];
              if (j <= i) continue;
              const p2 = particles[j];
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const minDist = p1.radius + p2.radius;
              const distSq = dx * dx + dy * dy;

              if (distSq > 0 && distSq < minDist * minDist) {
                const dist = Math.sqrt(distSq);
                const nx = dx / dist;
                const ny = dy / dist;
                const overlap = (minDist - dist) * 0.5;
                p1.x -= nx * overlap;
                p1.y -= ny * overlap;
                p2.x += nx * overlap;
                p2.y += ny * overlap;

                const dvx = p1.vx - p2.vx;
                const dvy = p1.vy - p2.vy;
                const impact = dvx * nx + dvy * ny;
                if (impact > 0) {
                  p1.vx -= impact * nx;
                  p1.vy -= impact * ny;
                  p2.vx += impact * nx;
                  p2.vy += impact * ny;
                  p1.vRot = -p1.vRot;
                  p2.vRot = -p2.vRot;
                }
              }
            }
          }
        }
      }

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.drawImage(p.sprite, -p.half, -p.half, p.size, p.size);
        ctx.restore();
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="auth-traffic-canvas" aria-hidden="true">
      <canvas ref={canvasRef} className="auth-traffic-svg" />
    </div>
  );
}