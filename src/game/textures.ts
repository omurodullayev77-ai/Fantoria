import * as THREE from 'three';

export interface ProceduralTextures {
  grassBump: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  sparkleSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Subtle stylized grass grain bump texture (grayscale linear)
  const [gbCanvas, gbCtx] = makeCanvas(256);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shade = 95 + Math.floor(Math.random() * 75);
    gbCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    gbCtx.fillRect(x, y, 2, 5 + Math.random() * 5);
  }
  const grassBump = configureTexture(gbCanvas, false, 18, 18, maxAnisotropy);

  // 2. Stylized carved stone pavers (albedo + bump)
  const [stCanvas, stCtx] = makeCanvas(256);
  const [sbCanvas, sbCtx] = makeCanvas(256);
  stCtx.fillStyle = '#7e8896';
  stCtx.fillRect(0, 0, 256, 256);
  sbCtx.fillStyle = '#383838';
  sbCtx.fillRect(0, 0, 256, 256);

  const rows = 4;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = 256 / cols;
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const tint = 152 + Math.floor(Math.sin(r * 12.9 + c * 7.3) * 18);
      stCtx.fillStyle = `rgb(${tint}, ${tint + 6}, ${tint + 12})`;
      stCtx.beginPath();
      stCtx.roundRect(bx + 3, by + 3, colW - 6, rowH - 6, 7);
      stCtx.fill();

      stCtx.strokeStyle = 'rgba(255,255,255,0.22)';
      stCtx.lineWidth = 2;
      stCtx.stroke();

      sbCtx.fillStyle = `rgb(${180 + Math.floor(Math.random() * 35)}, ${180 + Math.floor(Math.random() * 35)}, ${180 + Math.floor(Math.random() * 35)})`;
      sbCtx.beginPath();
      sbCtx.roundRect(bx + 4, by + 4, colW - 8, rowH - 8, 7);
      sbCtx.fill();
    }
  }
  const stoneMap = configureTexture(stCanvas, true, 3, 3, maxAnisotropy);
  const stoneBump = configureTexture(sbCanvas, false, 3, 3, maxAnisotropy);

  // 3. Warm wood planks (albedo + bump)
  const [wdCanvas, wdCtx] = makeCanvas(256);
  const [wbCanvas, wbCtx] = makeCanvas(256);
  wdCtx.fillStyle = '#7c4f35';
  wdCtx.fillRect(0, 0, 256, 256);
  wbCtx.fillStyle = '#404040';
  wbCtx.fillRect(0, 0, 256, 256);
  const planks = 6;
  const plankH = 256 / planks;
  for (let p = 0; p < planks; p++) {
    const py = p * plankH;
    const baseR = 132 + Math.floor((p % 3) * 11);
    const baseG = 86 + Math.floor((p % 3) * 8);
    const baseB = 56 + Math.floor((p % 3) * 5);
    wdCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    wdCtx.fillRect(0, py + 2, 256, plankH - 4);
    wbCtx.fillStyle = '#d4d4d4';
    wbCtx.fillRect(0, py + 2, 256, plankH - 4);

    // Subtle grain streaks
    for (let g = 0; g < 16; g++) {
      const gy = py + 4 + Math.random() * (plankH - 8);
      wdCtx.fillStyle = g % 2 === 0 ? 'rgba(65,36,20,0.2)' : 'rgba(255,220,175,0.1)';
      wdCtx.fillRect(0, gy, 256, 2);
      wbCtx.fillStyle = g % 2 === 0 ? 'rgba(110,110,110,0.4)' : 'rgba(235,235,235,0.3)';
      wbCtx.fillRect(0, gy, 256, 2);
    }
  }
  const woodMap = configureTexture(wdCanvas, true, 1, 2, maxAnisotropy);
  const woodBump = configureTexture(wbCanvas, false, 1, 2, maxAnisotropy);

  // 4. Soft radial contact shadow disc
  const [csCanvas, csCtx] = makeCanvas(128);
  const grad = csCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(16, 27, 52, 0.58)');
  grad.addColorStop(0.55, 'rgba(16, 27, 52, 0.25)');
  grad.addColorStop(1, 'rgba(16, 27, 52, 0)');
  csCtx.fillStyle = grad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // 5. Soft golden/crystal sparkle particle sprite
  const [spCanvas, spCtx] = makeCanvas(64);
  const sGrad = spCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  sGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  sGrad.addColorStop(0.35, 'rgba(255, 245, 200, 0.85)');
  sGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  spCtx.fillStyle = sGrad;
  spCtx.fillRect(0, 0, 64, 64);
  const sparkleSprite = new THREE.CanvasTexture(spCanvas);
  sparkleSprite.colorSpace = THREE.SRGBColorSpace;
  sparkleSprite.needsUpdate = true;

  return {
    grassBump,
    stoneMap,
    stoneBump,
    woodMap,
    woodBump,
    contactShadow,
    sparkleSprite,
    dispose: () => {
      grassBump.dispose();
      stoneMap.dispose();
      stoneBump.dispose();
      woodMap.dispose();
      woodBump.dispose();
      contactShadow.dispose();
      sparkleSprite.dispose();
    },
  };
}
