import * as THREE from 'three';

const SAMPLE_CARDS = [
  {
    title: '平安顺遂',
    blessing: ['愿今年冬夜的微风与星光，', '都化作明朝的好运与温柔。'],
    signature: '— charli',
    bgTop: '#192948',
    bgBottom: '#3c2535',
    accent: '#ffd875',
    motif: 'tree',
  },
  {
    title: '喜乐常伴',
    blessing: ['圣诞的钟声已悄然敲响，', '愿可爱与欢喜常驻你心间。'],
    signature: '— charli',
    bgTop: '#2c1d2e',
    bgBottom: '#572a28',
    accent: '#ffcf70',
    motif: 'cat',
  },
  {
    title: '万事胜意',
    blessing: ['举杯敬这温暖浪漫的冬夜，', '愿你所求皆如愿，所行皆坦途。'],
    signature: '— charli',
    bgTop: '#1b1726',
    bgBottom: '#423018',
    accent: '#ffe28a',
    motif: 'champagne',
  },
  {
    title: '冬日安暖',
    blessing: ['窗外雪花纷飞寂静无声，', '愿你手捧热茶，眼里永远有光。'],
    signature: '— charli',
    bgTop: '#0e1d36',
    bgBottom: '#1c3a57',
    accent: '#d8f0ff',
    motif: 'cabin',
  },
  {
    title: '惊喜连连',
    blessing: ['把这一年的疲惫悄悄打包，', '拆开圣诞礼物全都是新惊喜。'],
    signature: '— charli',
    bgTop: '#2b1318',
    bgBottom: '#4d1b22',
    accent: '#f7d06b',
    motif: 'gift',
  },
  {
    title: '心想事成',
    blessing: ['点亮树梢那颗最亮的星，', '把所有美好的祝愿都送给你。'],
    signature: '— charli',
    bgTop: '#121b2d',
    bgBottom: '#26243d',
    accent: '#ffe082',
    motif: 'star',
  },
  {
    title: '岁岁欢愉',
    blessing: ['雪花落满十二月的夜晚，', '愿每个平凡日子都闪闪发光。'],
    signature: '— charli',
    bgTop: '#13243b',
    bgBottom: '#294866',
    accent: '#e3f4ff',
    motif: 'snowflake',
  },
  {
    title: '温暖相伴',
    blessing: ['愿今晚的星火温暖你的梦，', '岁岁年年，常伴喜乐与安康。'],
    signature: '— charli',
    bgTop: '#221828',
    bgBottom: '#4c2d23',
    accent: '#ffd573',
    motif: 'ornament',
  },
  {
    title: '好运派送',
    blessing: ['驯鹿的铃铛正叮当作响，', '专属你的冬日好运正在派送。'],
    signature: '— charli',
    bgTop: '#1d2738',
    bgBottom: '#46222c',
    accent: '#ffe18c',
    motif: 'bell',
  },
  {
    title: 'Merry Christmas',
    blessing: ['在圣诞树下许个心愿吧，', '所有美好与浪漫都会如约而至。'],
    signature: '— charli',
    bgTop: '#181a2e',
    bgBottom: '#3b2920',
    accent: '#ffd978',
    motif: 'candle',
  },
];

function drawStarPath(ctx, cx, cy, outerR, innerR, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawMotif(ctx, motif, accent) {
  const cx = 256;
  const cy = 220;
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (motif === 'tree') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 102);
    ctx.lineTo(cx - 68, cy + 4);
    ctx.lineTo(cx - 30, cy + 4);
    ctx.lineTo(cx - 88, cy + 84);
    ctx.lineTo(cx + 88, cy + 84);
    ctx.lineTo(cx + 30, cy + 4);
    ctx.lineTo(cx + 68, cy + 4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(34, 96, 62, 0.88)';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    drawStarPath(ctx, cx, cy - 114, 15, 6.5, 5);
    ctx.fill();
    const dots = [
      [cx - 20, cy - 34, '#ff5f5f'],
      [cx + 18, cy - 14, '#ffd875'],
      [cx - 36, cy + 44, '#ffd875'],
      [cx + 34, cy + 52, '#ff5f5f'],
      [cx, cy + 26, '#fff2b2'],
    ];
    for (const [x, y, c] of dots) {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    }
  } else if (motif === 'cat') {
    ctx.fillStyle = '#e5a24f';
    ctx.beginPath();
    ctx.arc(cx, cy + 12, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 45, cy - 26);
    ctx.lineTo(cx - 52, cy - 74);
    ctx.lineTo(cx - 12, cy - 42);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 45, cy - 26);
    ctx.lineTo(cx + 52, cy - 74);
    ctx.lineTo(cx + 12, cy - 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c83434';
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy - 40);
    ctx.quadraticCurveTo(cx, cy - 118, cx + 46, cy - 68);
    ctx.lineTo(cx + 26, cy - 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff9ee';
    ctx.beginPath();
    ctx.roundRect(cx - 34, cy - 46, 68, 15, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 48, cy - 68, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#201812';
    ctx.beginPath();
    ctx.arc(cx - 18, cy + 8, 5.5, 0, Math.PI * 2);
    ctx.arc(cx + 18, cy + 8, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9d9d';
    ctx.beginPath();
    ctx.arc(cx, cy + 20, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'champagne') {
    ctx.strokeStyle = accent;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(cx + dir * 26, cy + 10);
      ctx.rotate(dir * -0.18);
      ctx.beginPath();
      ctx.moveTo(-18, -64);
      ctx.lineTo(18, -64);
      ctx.quadraticCurveTo(20, -8, 0, 4);
      ctx.quadraticCurveTo(-20, -8, -18, -64);
      ctx.fillStyle = 'rgba(255, 222, 128, 0.25)';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, 56);
      ctx.moveTo(-20, 56);
      ctx.lineTo(20, 56);
      ctx.stroke();
      ctx.restore();
    }
    drawStarPath(ctx, cx, cy - 86, 13, 5, 4);
    ctx.fill();
  } else if (motif === 'cabin') {
    ctx.fillStyle = '#281d19';
    ctx.fillRect(cx - 68, cy - 10, 136, 82);
    ctx.beginPath();
    ctx.moveTo(cx - 86, cy - 8);
    ctx.lineTo(cx, cy - 80);
    ctx.lineTo(cx + 86, cy - 8);
    ctx.closePath();
    ctx.fillStyle = '#d9ecff';
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(cx - 40, cy + 14, 34, 34);
    ctx.fillRect(cx + 10, cy + 14, 30, 58);
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 82, 122, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'gift') {
    ctx.fillStyle = '#b92b37';
    ctx.beginPath();
    ctx.roundRect(cx - 60, cy - 34, 120, 104, 10);
    ctx.fill();
    ctx.fillStyle = '#f6cf6b';
    ctx.fillRect(cx - 11, cy - 34, 22, 104);
    ctx.fillRect(cx - 60, cy + 8, 120, 20);
    ctx.strokeStyle = '#f6cf6b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(cx - 22, cy - 50, 22, 14, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 22, cy - 50, 22, 14, 0.35, 0, Math.PI * 2);
    ctx.stroke();
  } else if (motif === 'star') {
    drawStarPath(ctx, cx, cy, 76, 32, 5);
    ctx.fillStyle = 'rgba(255, 218, 105, 0.28)';
    ctx.fill();
    ctx.stroke();
    drawStarPath(ctx, cx, cy, 44, 18, 5);
    ctx.fillStyle = accent;
    ctx.fill();
  } else if (motif === 'snowflake') {
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, -78);
      ctx.lineTo(0, 78);
      ctx.moveTo(-16, -52);
      ctx.lineTo(0, -34);
      ctx.lineTo(16, -52);
      ctx.stroke();
      ctx.restore();
    }
  } else if (motif === 'bell') {
    ctx.fillStyle = 'rgba(246, 207, 107, 0.28)';
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy + 48);
    ctx.quadraticCurveTo(cx - 52, cy - 48, cx, cy - 56);
    ctx.quadraticCurveTo(cx + 52, cy - 48, cx + 56, cy + 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 56, 13, 0, Math.PI);
    ctx.fillStyle = accent;
    ctx.fill();
    // Holly bow
    ctx.fillStyle = '#c83434';
    ctx.beginPath();
    ctx.arc(cx, cy - 60, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'candle') {
    // Warm Christmas candle
    ctx.fillStyle = '#f2e5cb';
    ctx.beginPath();
    ctx.roundRect(cx - 24, cy - 12, 48, 88, 6);
    ctx.fill();
    // Halo
    const glow = ctx.createRadialGradient(cx, cy - 44, 4, cx, cy - 44, 65);
    glow.addColorStop(0, 'rgba(255, 224, 120, 0.75)');
    glow.addColorStop(1, 'rgba(255, 224, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy - 44, 65, 0, Math.PI * 2);
    ctx.fill();
    // Flame
    ctx.fillStyle = '#ffd15c';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 72);
    ctx.quadraticCurveTo(cx + 16, cy - 44, cx, cy - 24);
    ctx.quadraticCurveTo(cx - 16, cy - 44, cx, cy - 72);
    ctx.fill();
  } else {
    ctx.strokeRect(cx - 14, cy - 82, 28, 18);
    const g = ctx.createRadialGradient(cx - 22, cy - 22, 8, cx, cy + 4, 70);
    g.addColorStop(0, '#fff3bf');
    g.addColorStop(0.35, '#eab853');
    g.addColorStop(1, '#8c5a14');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 68, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPolaroidFooter(ctx, card) {
  ctx.strokeStyle = 'rgba(230, 190, 106, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, 444, 384);

  ctx.fillStyle = '#3c2b14';
  ctx.font = '600 26px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`✦ ${card.title} ✦`, 256, 470);

  ctx.fillStyle = '#5a4932';
  ctx.font = '400 20px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Georgia, serif';
  if (Array.isArray(card.blessing)) {
    card.blessing.forEach((line, idx) => {
      ctx.fillText(line, 256, 514 + idx * 32);
    });
  }

  ctx.fillStyle = '#8b6930';
  ctx.font = 'italic 600 20px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'right';
  ctx.fillText(card.signature, 466, 610);
}

export function createSamplePhotoTextures() {
  return SAMPLE_CARDS.map((card, index) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');

    // Polaroid warm ivory background
    ctx.fillStyle = '#f6f0e3';
    ctx.fillRect(0, 0, 512, 640);

    // Artwork window
    const grad = ctx.createLinearGradient(0, 26, 0, 426);
    grad.addColorStop(0, card.bgTop);
    grad.addColorStop(1, card.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(26, 26, 460, 400);

    // Twinkling stars inside artwork
    for (let s = 0; s < 38; s++) {
      const sx = 42 + ((s * 97 + index * 43) % 428);
      const sy = 42 + ((s * 131 + index * 29) % 368);
      const r = (s % 3) + 0.9;
      ctx.fillStyle = `rgba(255, 240, 190, ${0.35 + (s % 5) * 0.12})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    drawMotif(ctx, card.motif, card.accent);
    drawPolaroidFooter(ctx, card);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return {
      texture,
      aspect: 512 / 640,
      label: card.title,
    };
  });
}

export function loadImageFileAsTexture(file, index = 0) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const card = SAMPLE_CARDS[index % SAMPLE_CARDS.length];
        const w = 512;
        const h = 640;
        const photoBoxX = 26;
        const photoBoxY = 26;
        const photoBoxW = 460;
        const photoBoxH = 400;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f6f0e3';
        ctx.fillRect(0, 0, w, h);

        // Cover-crop uploaded image cleanly into the Polaroid window
        const targetAspect = photoBoxW / photoBoxH;
        const imgAspect = img.width / img.height;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (imgAspect > targetAspect) {
          sw = img.height * targetAspect;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetAspect;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, photoBoxX, photoBoxY, photoBoxW, photoBoxH);

        drawPolaroidFooter(ctx, card);

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        resolve({
          texture,
          aspect: w / h,
          label: file.name.replace(/\.[^/.]+$/, ''),
        });
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
