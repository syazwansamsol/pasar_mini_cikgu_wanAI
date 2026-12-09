import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createCheckeredFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const colors = ['#E6D7C6', '#A7CEBE'];
  const half = 128;
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      ctx.fillStyle = colors[(x + y) % 2];
      ctx.fillRect(x * half, y * half, half, half);
      // Subtle ceramic bevel highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 4;
      ctx.strokeRect(x * half + 2, y * half + 2, half - 4, half - 4);
    }
  }
  // Soft grout lines
  ctx.strokeStyle = 'rgba(138, 122, 108, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, 256);
  ctx.moveTo(0, half);
  ctx.lineTo(256, half);
  ctx.stroke();

  return finalizeColorTexture(canvas, 6, 5, maxAnisotropy);
}

export function createCobblestoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#B8AEA4';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 200 + (((r * 7 + c * 13) % 5) - 2) * 7;
      ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 15})`;
      const x = c * cw + offset + 3;
      const y = r * rh + 3;
      ctx.beginPath();
      ctx.roundRect(x, y, cw - 6, rh - 6, 6);
      ctx.fill();
    }
  }

  return finalizeColorTexture(canvas, 9, 3, maxAnisotropy);
}

export function createWainscotingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#B7D7C2';
  ctx.fillRect(0, 0, 256, 256);

  const slats = 8;
  const w = 256 / slats;
  for (let i = 0; i < slats; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#BDDCC7' : '#B2D2BD';
    ctx.fillRect(i * w, 0, w, 256);
    ctx.fillStyle = 'rgba(72, 114, 96, 0.22)';
    ctx.fillRect(i * w, 0, 3, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(i * w + 3, 0, 2, 256);
  }
  return finalizeColorTexture(canvas, 5, 1, maxAnisotropy);
}

export function createClapboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F2DA9D';
  ctx.fillRect(0, 0, 256, 256);

  const planks = 8;
  const h = 256 / planks;
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#F3DC9F' : '#ECCF8C';
    ctx.fillRect(0, i * h, 256, h);
    ctx.fillStyle = 'rgba(148, 108, 56, 0.24)';
    ctx.fillRect(0, (i + 1) * h - 3, 256, 3);
    ctx.fillStyle = 'rgba(255, 250, 232, 0.32)';
    ctx.fillRect(0, i * h, 256, 2);
  }
  return finalizeColorTexture(canvas, 3, 2, maxAnisotropy);
}

export function createShopSignTexture(
  shopName: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // Teal outer border frame
  ctx.fillStyle = '#3E807D';
  ctx.fillRect(0, 0, 1024, 320);

  // Cream signboard face
  ctx.fillStyle = '#F5EBDC';
  ctx.beginPath();
  ctx.roundRect(22, 22, 980, 276, 18);
  ctx.fill();

  // Coral accent underline
  ctx.fillStyle = '#EC6859';
  ctx.beginPath();
  ctx.roundRect(80, 238, 864, 18, 9);
  ctx.fill();

  // Shop Title (two balanced lines for crisp readability)
  ctx.fillStyle = '#3A8284';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 64px "Fredoka", "Nunito", sans-serif';

  if (shopName.length > 22) {
    const words = shopName.split(' ');
    const mid = Math.ceil(words.length / 2);
    const line1 = words.slice(0, mid).join(' ');
    const line2 = words.slice(mid).join(' ');
    ctx.fillText(line1, 512, 104);
    ctx.font = '700 54px "Fredoka", "Nunito", sans-serif';
    ctx.fillStyle = '#E26252';
    ctx.fillText(line2, 512, 178);
  } else {
    ctx.fillText(shopName, 512, 140);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createDoorSignTexture(
  isOpen: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isOpen ? '#4CB884' : '#EE7463';
  ctx.beginPath();
  ctx.roundRect(0, 0, 384, 192, 20);
  ctx.fill();

  ctx.fillStyle = '#FFF7EB';
  ctx.beginPath();
  ctx.roundRect(14, 14, 356, 164, 12);
  ctx.fill();

  ctx.fillStyle = isOpen ? '#2E7D58' : '#3E6575';
  ctx.font = '800 72px "Fredoka", "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isOpen ? 'BUKA' : 'TUTUP', 192, 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createChalkboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2B2B2E';
  ctx.fillRect(0, 0, 256, 320);

  ctx.fillStyle = '#FFF4DC';
  ctx.textAlign = 'center';
  ctx.font = '700 34px "Fredoka", sans-serif';
  ctx.fillText('SEGAR', 128, 72);
  ctx.fillText('HARI INI!', 128, 114);

  ctx.fillStyle = '#F7C97E';
  ctx.font = '600 22px "Nunito", sans-serif';
  ctx.fillText('• Beras & Pasta', 128, 178);
  ctx.fillText('• Roti & Susu', 128, 218);
  ctx.fillText('• Harga Mesra', 128, 258);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(65, 48, 38, 0.42)');
  grad.addColorStop(0.55, 'rgba(65, 48, 38, 0.18)');
  grad.addColorStop(1, 'rgba(65, 48, 38, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createStaffDoorSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#A84E43';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#FFF4E8';
  ctx.font = '700 44px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAF', 128, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
