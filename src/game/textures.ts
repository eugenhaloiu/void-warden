import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Seeded PRNG for deterministic procedural stone/cracks
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates weathered torchlit dungeon flagstone diffuse + bump textures
 * with mortar crevices, chipped sandstone variation, soot, and cracks.
 */
export function createDungeonFloorTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [diffCanvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bctx] = makeCanvas(size, size);
  const rand = mulberry32(42071);

  // Dark mortar base
  ctx.fillStyle = '#1b1614';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#101010';
  bctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const tileH = size / rows;
  const tileW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tileW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * tileW + offset;
      const y = r * tileH;
      const pad = 4;

      // Warm dark slate-sandstone hue (matches rich torchlit crypt floor)
      const baseLum = 44 + Math.floor(rand() * 20);
      const warmR = baseLum + 18 + Math.floor(rand() * 10);
      const warmG = baseLum + 8 + Math.floor(rand() * 7);
      const warmB = baseLum - 2 + Math.floor(rand() * 6);

      const grad = ctx.createLinearGradient(x, y, x + tileW, y + tileH);
      grad.addColorStop(0, `rgb(${warmR + 10}, ${warmG + 8}, ${warmB + 5})`);
      grad.addColorStop(0.6, `rgb(${warmR}, ${warmG}, ${warmB})`);
      grad.addColorStop(1, `rgb(${warmR - 12}, ${warmG - 10}, ${warmB - 9})`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x + pad, y + pad, tileW - pad * 2, tileH - pad * 2, 7);
      ctx.fill();

      // Highlight bevel on top-left stone edge
      ctx.strokeStyle = `rgba(210, 178, 138, ${0.14 + rand() * 0.1})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Bump height for tile face
      const bVal = 175 + Math.floor(rand() * 45);
      bctx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bctx.beginPath();
      bctx.roundRect(x + pad, y + pad, tileW - pad * 2, tileH - pad * 2, 7);
      bctx.fill();

      // Weathering speckles & soot patches
      for (let s = 0; s < 26; s++) {
        const sx = x + pad + rand() * (tileW - pad * 2);
        const sy = y + pad + rand() * (tileH - pad * 2);
        const sr = 2 + rand() * 8;
        ctx.fillStyle =
          rand() > 0.45
            ? `rgba(18, 13, 10, ${0.08 + rand() * 0.14})`
            : `rgba(165, 138, 105, ${0.05 + rand() * 0.08})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();

        bctx.fillStyle = rand() > 0.5 ? 'rgba(90,90,90,0.22)' : 'rgba(235,235,235,0.18)';
        bctx.beginPath();
        bctx.arc(sx, sy, sr * 0.7, 0, Math.PI * 2);
        bctx.fill();
      }

      // Occasional stone cracks
      if (rand() > 0.42) {
        let cx = x + pad + 14 + rand() * (tileW - 28);
        let cy = y + pad + 14 + rand() * (tileH - 28);
        ctx.strokeStyle = 'rgba(15, 10, 8, 0.58)';
        ctx.lineWidth = 1.6;
        bctx.strokeStyle = 'rgba(20, 20, 20, 0.85)';
        bctx.lineWidth = 2.2;
        ctx.beginPath();
        bctx.beginPath();
        ctx.moveTo(cx, cy);
        bctx.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) {
          cx += (rand() - 0.5) * 38;
          cy += (rand() - 0.5) * 38;
          ctx.lineTo(cx, cy);
          bctx.lineTo(cx, cy);
        }
        ctx.stroke();
        bctx.stroke();
      }
    }
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 7);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(7, 7);

  return { map, bumpMap };
}

/**
 * Soft additive glow sprite for magic spells, torches, sparks, and auras.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sharp crimson boss telegraph circle decal (matches high-contrast ARPG danger rings).
 */
export function createTelegraphCircleTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const c = size / 2;

  const g = ctx.createRadialGradient(c, c, 8, c, c, c - 4);
  g.addColorStop(0, 'rgba(220, 20, 20, 0.34)');
  g.addColorStop(0.75, 'rgba(235, 25, 25, 0.56)');
  g.addColorStop(0.92, 'rgba(255, 65, 50, 0.92)');
  g.addColorStop(1, 'rgba(255, 40, 20, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c - 2, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outer danger ring
  ctx.strokeStyle = 'rgba(255, 95, 70, 0.98)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, c - 10, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dashed arcane ring
  ctx.strokeStyle = 'rgba(255, 160, 120, 0.7)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(c, c, c - 28, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Glowing crimson rectangular lane telegraph for dragon breath / charge attacks.
 */
export function createTelegraphBeamTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, 'rgba(255, 40, 30, 0)');
  g.addColorStop(0.08, 'rgba(255, 65, 50, 0.92)');
  g.addColorStop(0.22, 'rgba(210, 15, 20, 0.52)');
  g.addColorStop(0.5, 'rgba(235, 28, 28, 0.62)');
  g.addColorStop(0.78, 'rgba(210, 15, 20, 0.52)');
  g.addColorStop(0.92, 'rgba(255, 65, 50, 0.92)');
  g.addColorStop(1, 'rgba(255, 40, 30, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Direction chevrons
  ctx.strokeStyle = 'rgba(255, 175, 145, 0.55)';
  ctx.lineWidth = 5;
  for (let y = 36; y < 240; y += 64) {
    ctx.beginPath();
    ctx.moveTo(42, y + 20);
    ctx.lineTo(128, y - 8);
    ctx.lineTo(214, y + 20);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Arcane runic ground aura ring beneath the hero or loot chests.
 */
export function createRuneRingTexture(colorHex: string): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const c = size / 2;

  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, c - 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(c, c, c - 28, 0, Math.PI * 2);
  ctx.stroke();

  // Rune ticks
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.9;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * (c - 28), c + Math.sin(a) * (c - 28));
    ctx.lineTo(c + Math.cos(a) * (c - 14), c + Math.sin(a) * (c - 14));
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
