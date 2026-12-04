export interface SuperCapasImageData {
  teamName: string;
  matchDate: string;
  teamPhotoUrl?: string;
  wins: number;
  draws: number;
  totalGoals: number;
  venueName?: string;
  players: {
    name: string;
    goals: number;
    isSub?: boolean;
    wins: number;
    draws: number;
    yellowCards?: number;
    blueCards?: number;
    redCards?: number;
  }[];
}

/**
 * Desenha um retângulo com cantos arredondados no Canvas.
 */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Carrega imagem de forma segura e assíncrona.
 */
function loadImageSafe(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      resolve(null);
    }, 2500);

    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Desenha uma miniatura estilizada da Camisa de Futebol no Canvas
 */
function drawSoccerJersey(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  isYellow: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 64;
  ctx.scale(s, s);

  const mainColor = isYellow ? '#FACC15' : '#2563EB';
  const collarColor = isYellow ? '#0F172A' : '#FFFFFF';
  const shadowColor = isYellow ? '#CA8A04' : '#1D4ED8';

  // Corpo e mangas da camisa
  ctx.beginPath();
  ctx.moveTo(20, 14);
  ctx.lineTo(8, 23);
  ctx.lineTo(14, 34);
  ctx.lineTo(18, 34);
  ctx.lineTo(22, 30);
  ctx.lineTo(22, 52);
  ctx.quadraticCurveTo(22, 55, 25, 55);
  ctx.lineTo(39, 55);
  ctx.quadraticCurveTo(42, 55, 42, 52);
  ctx.lineTo(42, 30);
  ctx.lineTo(46, 34);
  ctx.lineTo(50, 34);
  ctx.lineTo(56, 27);
  ctx.lineTo(56, 23);
  ctx.lineTo(44, 14);
  ctx.quadraticCurveTo(32, 20, 20, 14);
  ctx.closePath();
  ctx.fillStyle = mainColor;
  ctx.fill();

  // Sombreamento lateral
  ctx.fillStyle = shadowColor;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(22, 30, 4, 23);
  ctx.fillRect(38, 30, 4, 23);
  ctx.globalAlpha = 1.0;

  // Gola
  ctx.beginPath();
  ctx.arc(32, 14, 7, 0, Math.PI);
  ctx.fillStyle = collarColor;
  ctx.fill();

  ctx.restore();
}

/**
 * Desenha o Troféu Dourado 3D com Coroa no Canvas
 */
function drawTrophy3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.save();
  ctx.translate(x, y);
  const s = width / 100;
  ctx.scale(s, s);

  const goldGrad = ctx.createLinearGradient(0, 0, 100, 100);
  goldGrad.addColorStop(0, '#FEF08A');
  goldGrad.addColorStop(0.35, '#FACC15');
  goldGrad.addColorStop(0.7, '#EAB308');
  goldGrad.addColorStop(1, '#B45309');

  // Coroa no topo
  ctx.beginPath();
  ctx.moveTo(38, 16);
  ctx.lineTo(44, 24);
  ctx.lineTo(50, 14);
  ctx.lineTo(56, 24);
  ctx.lineTo(62, 16);
  ctx.lineTo(60, 28);
  ctx.lineTo(40, 28);
  ctx.closePath();
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Alças do Cálice
  ctx.beginPath();
  ctx.arc(32, 46, 12, Math.PI * 0.5, Math.PI * 1.5, false);
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(68, 46, 12, Math.PI * 1.5, Math.PI * 0.5, false);
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Corpo do Cálice
  ctx.beginPath();
  ctx.moveTo(34, 30);
  ctx.lineTo(66, 30);
  ctx.lineTo(66, 44);
  ctx.quadraticCurveTo(66, 62, 50, 62);
  ctx.quadraticCurveTo(34, 62, 34, 44);
  ctx.closePath();
  ctx.fillStyle = goldGrad;
  ctx.fill();

  // Borda superior
  ctx.fillStyle = '#FEF08A';
  roundRect(ctx, 32, 28, 36, 5, 2);
  ctx.fill();

  // Haste
  ctx.fillStyle = goldGrad;
  ctx.fillRect(47, 62, 6, 12);

  // Base
  ctx.beginPath();
  ctx.moveTo(40, 74);
  ctx.lineTo(60, 74);
  ctx.lineTo(66, 84);
  ctx.lineTo(34, 84);
  ctx.closePath();
  ctx.fillStyle = goldGrad;
  ctx.fill();

  ctx.fillStyle = '#78350F';
  roundRect(ctx, 32, 84, 36, 6, 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Gera a imagem dos Super Capas da Semana idêntica à referência visual enviada:
 * - Moldura neon azul
 * - Troféu 3D + "SUPER CAPAS DA SEMANA"
 * - Pills com Equipe Campeã e Semana
 * - Foto 16:9 com borda dourada, selo de campeão e faixa de dados
 * - 3 métricas neon (Vitórias, Empates, Gols Marcados)
 * - Elenco dos atletas vencedores com medalhas 3D, camisas SVG, gols e badge de artilheiro
 * - Rodapé oficial da liga
 */
export async function generateSuperCapasImage(data: SuperCapasImageData): Promise<{
  dataUrl: string;
  blob: Blob;
  file: File;
}> {
  const WIDTH = 1080;
  const totalAthletes = data.players.length;
  const playerCardH = 86;
  const playerGap = 12;
  const listHeaderH = 74;
  const listBottomPad = 24;
  const rowsHeight =
    totalAthletes > 0
      ? totalAthletes * playerCardH + (totalAthletes - 1) * playerGap
      : 96;
  const listContainerH = listHeaderH + rowsHeight + listBottomPad;

  const photoY = 335;
  const photoH = 535; // 16:9 perfeito
  const metricsY = photoY + photoH + 24;
  const metricsH = 100;
  const listStartY = metricsY + metricsH + 24;
  const footerAreaH = 124;
  const HEIGHT = listStartY + listContainerH + footerAreaH;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível obter o contexto 2D do Canvas.');

  // 1. FUNDO COM A IMAGEM DO ESTÁDIO COM REFLETORES (COM COVER PROPORCIONAL PARA QUALQUER ALTURA) + GRADIENTE OVERLAY
  const bgImg = await loadImageSafe('/images/stadium-super-capas.jpg');
  if (bgImg) {
    const bgRatio = bgImg.width / bgImg.height;
    const canvasRatio = WIDTH / HEIGHT;
    let drawW = WIDTH;
    let drawH = HEIGHT;
    let drawX = 0;
    let drawY = 0;
    if (bgRatio > canvasRatio) {
      drawW = HEIGHT * bgRatio;
      drawX = (WIDTH - drawW) / 2;
    } else {
      drawH = WIDTH / bgRatio;
      drawY = 0;
    }
    ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
    // Overlay noturno com gradiente translúcido para preservar legibilidade idêntico ao modelo
    const overlayGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    overlayGrad.addColorStop(0, 'rgba(10, 20, 53, 0.68)');
    overlayGrad.addColorStop(0.3, 'rgba(7, 17, 44, 0.78)');
    overlayGrad.addColorStop(0.7, 'rgba(5, 12, 32, 0.86)');
    overlayGrad.addColorStop(1, 'rgba(3, 6, 18, 0.94)');
    ctx.fillStyle = overlayGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bgGrad.addColorStop(0, '#0a1435');
    bgGrad.addColorStop(0.3, '#07112c');
    bgGrad.addColorStop(0.7, '#050c20');
    bgGrad.addColorStop(1, '#030612');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  // Efeitos de Luz / Glow nos Cantos
  ctx.save();
  const topGlow = ctx.createRadialGradient(WIDTH / 2, 100, 10, WIDTH / 2, 100, 480);
  topGlow.addColorStop(0, 'rgba(37, 99, 235, 0.35)');
  topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, WIDTH, 600);
  ctx.restore();

  // 2. MOLDURA EXTERNA ELEGANTE EM AZUL NEON
  const frameMargin = 36;
  const frameW = WIDTH - frameMargin * 2;
  const frameH = HEIGHT - frameMargin * 2;
  const frameRadius = 40;

  ctx.save();
  roundRect(ctx, frameMargin, frameMargin, frameW, frameH, frameRadius);
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.85)';
  ctx.lineWidth = 4;
  ctx.shadowColor = 'rgba(37, 99, 235, 0.7)';
  ctx.shadowBlur = 24;
  ctx.stroke();
  ctx.restore();



/**
 * Desenha um ramo de louro dourado curvado no Canvas (lado esquerdo ou espelhado à direita)
 */
function drawLaurelBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  mirrored: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  if (mirrored) ctx.scale(-scale, scale);
  else ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(0, 0, 76, 128);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.45, '#FACC15');
  grad.addColorStop(1, '#CA8A04');

  ctx.shadowColor = 'rgba(250, 204, 21, 0.5)';
  ctx.shadowBlur = 10;

  // Haste principal curvada
  ctx.beginPath();
  ctx.moveTo(62, 118);
  ctx.bezierCurveTo(28, 104, 14, 76, 18, 42);
  ctx.bezierCurveTo(20, 26, 28, 14, 40, 6);
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.stroke();

  const drawLeaf = (cx: number, cy: number, rx: number, ry: number, angle: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry, rx, 0);
    ctx.quadraticCurveTo(0, ry, -rx, 0);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  };

  // Folha da ponta
  drawLeaf(48, 4, 9, 4, -0.25);

  // Pares de folhas externas e internas
  const nodes: Array<[number, number, number]> = [
    [32, 16, -0.85],
    [24, 30, -1.15],
    [19, 46, -1.4],
    [18, 64, -1.65],
    [22, 80, -1.95],
    [32, 96, -2.25],
    [45, 109, -2.55],
  ];

  nodes.forEach(([nx, ny, tangent]) => {
    // Folha externa (esquerda)
    drawLeaf(nx - 9, ny - 6, 11, 4.4, tangent - 0.55);
    // Folha interna (direita)
    drawLeaf(nx + 12, ny + 2, 11, 4.4, tangent + 1.35);
  });

  ctx.restore();
}

/**
 * Desenha uma estrela dourada de 5 pontas no Canvas
 */
function drawGoldStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number
) {
  const innerR = outerR * 0.45;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#FACC15';
  ctx.shadowColor = 'rgba(250, 204, 21, 0.75)';
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.restore();
}

/**
 * Desenha um mini ícone de calendário com topo vermelho e dia numérico no Canvas
 */
function drawCalendarDayBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  dayText: string
) {
  ctx.save();
  roundRect(ctx, x, y, size, size, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.save();
  roundRect(ctx, x, y, size, size, 5);
  ctx.clip();
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(x, y, size, size * 0.34);
  ctx.restore();

  // Pontinhos brancos do espiral
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x + size * 0.3, y + size * 0.17, 1.8, 0, Math.PI * 2);
  ctx.arc(x + size * 0.7, y + size * 0.17, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Dia numérico
  ctx.fillStyle = '#0F172A';
  ctx.font = `900 ${Math.round(size * 0.46)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(dayText, x + size / 2, y + size * 0.68);
  ctx.restore();
}

  // 4. CABEÇALHO CENTRALIZADO: TROFÉU NO TOPO + FEIXE CIANO + LOUROS + "SUPER CAPAS DA SEMANA"
  const centerX = WIDTH / 2;
  const trophyW = 86;
  const trophyH = 86;
  const trophyY = 52;

  // Feixe horizontal azul-ciano atrás da base do troféu
  ctx.save();
  const beamY = trophyY + trophyH - 12;
  const beamGrad = ctx.createLinearGradient(centerX - 240, beamY, centerX + 240, beamY);
  beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  beamGrad.addColorStop(0.5, 'rgba(103, 232, 249, 0.95)');
  beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = beamGrad;
  ctx.shadowColor = 'rgba(56, 189, 248, 0.9)';
  ctx.shadowBlur = 16;
  ctx.fillRect(centerX - 240, beamY - 2, 480, 4);
  ctx.restore();

  drawTrophy3D(ctx, centerX - trophyW / 2, trophyY, trophyW, trophyH);

  // Ramos de louro dourados flanqueando o título
  drawLaurelBranch(ctx, centerX - 365, 118, 1.05, false);
  drawLaurelBranch(ctx, centerX + 365, 118, 1.05, true);

  ctx.save();
  ctx.textAlign = 'center';

  // "SUPER CAPAS"
  ctx.font = '900 italic 62px system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillText('SUPER CAPAS', centerX, 192);

  // "DA SEMANA"
  const goldTextGrad = ctx.createLinearGradient(centerX, 200, centerX, 256);
  goldTextGrad.addColorStop(0, '#FEF08A');
  goldTextGrad.addColorStop(0.5, '#FACC15');
  goldTextGrad.addColorStop(1, '#EAB308');
  ctx.fillStyle = goldTextGrad;
  ctx.shadowColor = 'rgba(245, 158, 11, 0.55)';
  ctx.shadowBlur = 16;
  ctx.fillText('DA SEMANA', centerX, 248);
  ctx.restore();

  // 5. SUB-BADGES: PILLS NEON CIANO LADO A LADO
  const photoX = 64;
  const photoW = WIDTH - photoX * 2; // 952px
  const badgesY = 272;
  const badgeH = 50;
  const pillsGap = 16;
  const pillW = (photoW - pillsGap) / 2;
  const pill1X = photoX;
  const pill2X = photoX + pillW + pillsGap;

  const matchDay = (() => {
    const raw = (data.matchDate || '').trim();
    const brMatch = raw.match(/^(\d{1,2})\//);
    if (brMatch) return brMatch[1].padStart(2, '0');
    const isoMatch = raw.match(/^\d{4}-\d{2}-(\d{1,2})/);
    if (isoMatch) return isoMatch[1].padStart(2, '0');
    return String(new Date().getDate()).padStart(2, '0');
  })();

  // Pill 1: Equipe Campeã (Estrela + EQUIPE CAMPEÃ: em branco + nome em dourado)
  ctx.save();
  roundRect(ctx, pill1X, badgesY, pillW, badgeH, 25);
  ctx.fillStyle = 'rgba(6, 17, 43, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
  ctx.shadowBlur = 14;
  ctx.stroke();
  ctx.shadowBlur = 0;

  const labelPart = 'EQUIPE CAMPEÃ: ';
  const teamPart = data.teamName.toUpperCase();
  ctx.font = '700 italic 19px system-ui, sans-serif';
  const labelW = ctx.measureText(labelPart).width;
  ctx.font = '900 italic 19px system-ui, sans-serif';
  const teamW = ctx.measureText(teamPart).width;
  const starGap = 28;
  const totalP1W = starGap + labelW + teamW;
  const p1StartX = pill1X + (pillW - totalP1W) / 2;

  drawGoldStar(ctx, p1StartX + 10, badgesY + badgeH / 2, 11);
  ctx.textAlign = 'left';
  ctx.font = '700 italic 19px system-ui, sans-serif';
  ctx.fillStyle = '#F1F5F9';
  ctx.fillText(labelPart, p1StartX + starGap, badgesY + 32);
  ctx.font = '900 italic 19px system-ui, sans-serif';
  ctx.fillStyle = '#FACC15';
  ctx.fillText(teamPart, p1StartX + starGap + labelW, badgesY + 32);

  // Pill 2: Data da Semana (Mini calendário vermelho/branco + SEMANA DE DD/MM/AAAA)
  roundRect(ctx, pill2X, badgesY, pillW, badgeH, 25);
  ctx.fillStyle = 'rgba(6, 17, 43, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
  ctx.shadowBlur = 14;
  ctx.stroke();
  ctx.shadowBlur = 0;

  const weekText = `SEMANA DE ${data.matchDate}`;
  ctx.font = '900 italic 19px system-ui, sans-serif';
  const weekW = ctx.measureText(weekText).width;
  const calSize = 26;
  const calGap = 12;
  const totalP2W = calSize + calGap + weekW;
  const p2StartX = pill2X + (pillW - totalP2W) / 2;

  drawCalendarDayBadge(ctx, p2StartX, badgesY + (badgeH - calSize) / 2, calSize, matchDay);
  ctx.textAlign = 'left';
  ctx.font = '900 italic 19px system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(weekText, p2StartX + calSize + calGap, badgesY + 32);
  ctx.restore();

  // 6. FOTO EM MODO PAISAGEM COM MOLDURA DOURADA VIBRANTE (SOMENTE A FOTO, SEM SELOS/BOTÕES POR CIMA)
  const photoRadius = 24;

  const teamImg = await loadImageSafe(data.teamPhotoUrl);

  ctx.save();
  roundRect(ctx, photoX, photoY, photoW, photoH, photoRadius);
  ctx.clip();

  if (teamImg) {
    const imgRatio = teamImg.width / teamImg.height;
    const targetRatio = photoW / photoH;
    let sW = teamImg.width;
    let sH = teamImg.height;
    let sX = 0;
    let sY = 0;

    if (imgRatio > targetRatio) {
      sW = teamImg.height * targetRatio;
      sX = (teamImg.width - sW) / 2;
    } else {
      sH = teamImg.width / targetRatio;
      sY = (teamImg.height - sH) / 2;
    }

    ctx.drawImage(teamImg, sX, sY, sW, sH, photoX, photoY, photoW, photoH);
  } else {
    const fallbackGrad = ctx.createLinearGradient(photoX, photoY, photoX, photoY + photoH);
    fallbackGrad.addColorStop(0, '#1e3a8a');
    fallbackGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(photoX, photoY, photoW, photoH);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText(`👑 ${data.teamName.toUpperCase()}`, photoX + photoW / 2, photoY + photoH / 2);
  }

  ctx.restore();

  // Borda ao redor da foto (Dourada e com Glow)
  ctx.save();
  roundRect(ctx, photoX, photoY, photoW, photoH, photoRadius);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.shadowColor = 'rgba(250, 204, 21, 0.6)';
  ctx.shadowBlur = 18;
  ctx.stroke();
  ctx.restore();

  // 7. PAINEL DE MÉTRICAS EM 3 CARDS NEON AZUIS
  const metricsGap = 16;
  const colW = (photoW - metricsGap * 2) / 3;

  const metricsData = [
    { label: 'VITÓRIAS', value: `${data.wins}V`, color: '#4ADE80', icon: '🏆' },
    { label: 'EMPATES', value: `${data.draws}E`, color: '#FACC15', icon: '🤝' },
    { label: 'GOLS', value: `${data.totalGoals}`, color: '#FFFFFF', icon: '⚽' },
  ];

  metricsData.forEach((col, idx) => {
    const colX = photoX + idx * (colW + metricsGap);
    ctx.save();
    roundRect(ctx, colX, metricsY, colW, metricsH, 20);
    ctx.fillStyle = 'rgba(15, 28, 68, 0.75)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.85)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(37, 99, 235, 0.4)';
    ctx.shadowBlur = 12;
    ctx.stroke();

    // Ícone à esquerda
    ctx.font = '36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(col.icon, colX + 46, metricsY + 62);

    // Texto alinhado à esquerda dentro do card
    ctx.textAlign = 'left';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillStyle = '#BFDBFE';
    ctx.fillText(col.label, colX + 85, metricsY + 42);

    ctx.font = '900 italic 38px system-ui, sans-serif';
    ctx.fillStyle = col.color;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 8;
    ctx.fillText(col.value, colX + 85, metricsY + 82);
    ctx.shadowBlur = 0;
    ctx.restore();
  });

  // 8. CONTAINER DO ELENCO DOS ATLETAS VENCEDORES (ALTURA DINÂMICA PARA TODOS OS ATLETAS)
  ctx.save();
  roundRect(ctx, photoX, listStartY, photoW, listContainerH, 24);
  ctx.fillStyle = 'rgba(10, 20, 53, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(37, 99, 235, 0.35)';
  ctx.shadowBlur = 16;
  ctx.stroke();

  // Cabeçalho do Elenco
  ctx.textAlign = 'left';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('👑 ELENCO DOS ATLETAS VENCEDORES ', photoX + 24, listStartY + 42);

  const titleW = ctx.measureText('👑 ELENCO DOS ATLETAS VENCEDORES ').width;
  ctx.fillStyle = '#FACC15';
  ctx.fillText('(SUPER CAPAS)', photoX + 24 + titleW, listStartY + 42);

  ctx.textAlign = 'right';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#93C5FD';
  ctx.fillText(`${data.players.length} Atletas Campeões`, photoX + photoW - 24, listStartY + 42);

  // Linha divisória fina
  ctx.beginPath();
  ctx.moveTo(photoX + 20, listStartY + 58);
  ctx.lineTo(photoX + photoW - 20, listStartY + 58);
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // 9. LINHAS DOS ATLETAS COM MEDALHA, CAMISA SVG, GOLS E ARTILHEIRO (TODOS OS ATLETAS DA LISTA)
  const cardListY = listStartY + listHeaderH;

  for (let i = 0; i < totalAthletes; i++) {
    const player = data.players[i];
    const itemY = cardListY + i * (playerCardH + playerGap);
    const itemW = photoW - 40;
    const itemX = photoX + 20;
    const isTopScorer = i === 0 && player.goals > 0;

    ctx.save();
    roundRect(ctx, itemX, itemY, itemW, playerCardH, 16);

    if (isTopScorer) {
      const artGrad = ctx.createLinearGradient(itemX, itemY, itemX + itemW, itemY);
      artGrad.addColorStop(0, 'rgba(234, 179, 8, 0.25)');
      artGrad.addColorStop(0.5, 'rgba(234, 179, 8, 0.12)');
      artGrad.addColorStop(1, 'rgba(15, 23, 42, 0.3)');
      ctx.fillStyle = artGrad;
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 1. Medalha Circular
    const circleRadius = 24;
    const circleX = itemX + 38;
    const circleY = itemY + playerCardH / 2;

    ctx.beginPath();
    ctx.arc(circleX, circleY, circleRadius, 0, Math.PI * 2);

    if (i === 0) {
      const goldGrad = ctx.createLinearGradient(circleX - 24, circleY - 24, circleX + 24, circleY + 24);
      goldGrad.addColorStop(0, '#FEF08A');
      goldGrad.addColorStop(0.5, '#FACC15');
      goldGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = goldGrad;
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = '900 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('1', circleX, circleY + 8);
    } else if (i === 1) {
      const silverGrad = ctx.createLinearGradient(circleX - 24, circleY - 24, circleX + 24, circleY + 24);
      silverGrad.addColorStop(0, '#F1F5F9');
      silverGrad.addColorStop(0.5, '#CBD5E1');
      silverGrad.addColorStop(1, '#64748B');
      ctx.fillStyle = silverGrad;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.font = '900 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('2', circleX, circleY + 8);
    } else if (i === 2) {
      const bronzeGrad = ctx.createLinearGradient(circleX - 24, circleY - 24, circleX + 24, circleY + 24);
      bronzeGrad.addColorStop(0, '#D97706');
      bronzeGrad.addColorStop(0.5, '#B45309');
      bronzeGrad.addColorStop(1, '#78350F');
      ctx.fillStyle = bronzeGrad;
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('3', circleX, circleY + 8);
    } else {
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '900 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), circleX, circleY + 8);
    }

    // 2. Camisa de Futebol
    const jerseyX = itemX + 78;
    const jerseyY = itemY + 16;
    drawSoccerJersey(ctx, jerseyX, jerseyY, 52, isTopScorer);

    // 3. Nome do Atleta
    const textStartX = itemX + 148;
    ctx.textAlign = 'left';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(player.name.toUpperCase(), textStartX, itemY + 38);

    // 4. Badge "ARTILHEIRO"
    if (isTopScorer) {
      const nameW = ctx.measureText(player.name.toUpperCase()).width;
      const artBadgeX = textStartX + nameW + 14;
      const artBadgeW = 120;
      const artBadgeH = 26;
      roundRect(ctx, artBadgeX, itemY + 18, artBadgeW, artBadgeH, 13);
      ctx.fillStyle = '#FACC15';
      ctx.fill();

      ctx.font = '900 13px system-ui, sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'center';
      ctx.fillText('ARTILHEIRO', artBadgeX + artBadgeW / 2, itemY + 36);
    }

    // 5. Subtítulo: Cartões recebidos na Súmula
    const yellowCount = player.yellowCards || 0;
    const blueCount = player.blueCards || 0;
    const redCount = player.redCards || 0;
    const hasCards = yellowCount > 0 || blueCount > 0 || redCount > 0;

    ctx.textAlign = 'left';
    if (hasCards) {
      const cardsList = [];
      if (yellowCount > 0) cardsList.push(`🟨 ${yellowCount} ${yellowCount === 1 ? 'Amarelo' : 'Amarelos'}`);
      if (blueCount > 0) cardsList.push(`🟦 ${blueCount} ${blueCount === 1 ? 'Azul' : 'Azuis'}`);
      if (redCount > 0) cardsList.push(`🟥 ${redCount} ${redCount === 1 ? 'Vermelho' : 'Vermelhos'}`);

      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillStyle = '#FDE047';
      ctx.fillText(cardsList.join('   '), textStartX, itemY + 68);
    } else {
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillStyle = '#86EFAC';
      ctx.fillText('✓ Nenhum cartão', textStartX, itemY + 68);
    }

    // 6. Gols no Cantinho Direito: SOMENTE a quantidade de gols com tipografia de destaque sem cortar
    ctx.textAlign = 'right';
    const goalsY = itemY + playerCardH / 2 + 12;
    const rightMargin = 28;

    // Rótulo "GOL" ou "GOLS"
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
    const labelText = player.goals === 1 ? ' GOL' : ' GOLS';
    ctx.fillText(labelText, itemX + itemW - rightMargin, goalsY - 2);

    const labelW = ctx.measureText(labelText).width;

    // Número de gols grande, itálico e com degradê dourado de impacto
    ctx.font = '900 italic 42px system-ui, sans-serif';
    const numGrad = ctx.createLinearGradient(
      itemX + itemW - rightMargin - labelW - 50,
      goalsY - 35,
      itemX + itemW - rightMargin - labelW,
      goalsY
    );
    numGrad.addColorStop(0, '#FEF08A');
    numGrad.addColorStop(0.5, '#FACC15');
    numGrad.addColorStop(1, '#EAB308');
    ctx.fillStyle = numGrad;
    ctx.shadowColor = 'rgba(245, 158, 11, 0.65)';
    ctx.shadowBlur = 14;
    ctx.fillText(String(player.goals), itemX + itemW - rightMargin - labelW - 4, goalsY);
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  // 10. RODAPÉ DE CERTIFICAÇÃO DA LIGA
  const footerY = HEIGHT - 68;
  ctx.save();
  ctx.textAlign = 'center';

  // Linhas com Troféu Central
  const lineW = 90;
  ctx.beginPath();
  ctx.moveTo(WIDTH / 2 - lineW - 25, footerY - 14);
  ctx.lineTo(WIDTH / 2 - 25, footerY - 14);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('🏆', WIDTH / 2, footerY - 8);

  ctx.beginPath();
  ctx.moveTo(WIDTH / 2 + 25, footerY - 14);
  ctx.lineTo(WIDTH / 2 + lineW + 25, footerY - 14);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '900 14px system-ui, sans-serif';
  ctx.fillStyle = '#CBD5E1';
  ctx.letterSpacing = '2px';
  ctx.fillText('COMPARTILHADO VIA FUTPLAY LITE', WIDTH / 2, footerY + 8);

  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = '#60A5FA';
  ctx.letterSpacing = '1px';
  ctx.fillText('IDENTIDADE OFICIAL DA LIGA', WIDTH / 2, footerY + 24);
  ctx.restore();

  // 11. EXPORTAÇÃO
  const dataUrl = canvas.toDataURL('image/png', 0.95);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Erro ao converter Canvas para Blob'));
      },
      'image/png',
      0.95
    );
  });

  const sanitizedTeam = data.teamName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '-');

  const file = new File([blob], `super-capas-${sanitizedTeam}-futplay.png`, {
    type: 'image/png',
  });

  return { dataUrl, blob, file };
}
