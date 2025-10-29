let hourPercentage = 0;
let minutePercentage = 0;
let secondPercentage = 0;

let hour = 0;
let minute = 0;
let second = 0;
let millisecond = 0;

let totalMillisecondsWithinHour = 0;

let hourChanged = false;
let minuteChanged = false;
let secondChanged = false;

let kablammoFont;
let zainFont;

let hourFont;
let minuteFont;
let secondsFont;

const textPointCache = new Map();

function getFontPointCache(font) {
  if (!textPointCache.has(font)) {
    textPointCache.set(font, new Map());
  }
  return textPointCache.get(font);
}

const WIDTH = 1080;
const HEIGHT = 1920;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;

const secondsPerHour = 60 * 60;
const HOUR_SIMULATION_MINUTES = 60;
const STARTUP_COUNTDOWN_SECONDS = 10;

let bubbleSpawnX = 0;
let bubbleSpawnY = 0;

let bubbles = [];
let total = 1;
let lastSpawnedSecondIndex = -1; // bleibt
let particles = [];

function preload() {
  kablammoFont = loadFont('fonts/Kablammo-Regular.ttf');
  zainFont = loadFont('fonts/Zain-Regular.ttf');
  //hourFont = loadFont('fonts/PlusJakartaSans-VariableFont_wght.ttf'); <-- weridly alligned so we will not use that one...
  hourFont = loadFont('fonts/Zain-Regular.ttf');
  minuteFont = loadFont('fonts/PoetsenOne-Regular.ttf');
  secondsFont = loadFont('fonts/Inter-VariableFont_opsz,wght.ttf');
}


// --- Farben & Stil ---
const ORANGE = '#FF3A01';
const MAGENTA = '#FF007B';  // cyberpunkiges Magenta
const BUBBLE_FILL = '#FFC700';
const BLOB_CENTER_X = WIDTH * 0.1;
const BLOB_CENTER_Y = HEIGHT * 1.1;
const BUBBLE_SPAWN_NOISE_SPEED = 0.00035;
const BUBBLE_OUTWARD_BASE = 80;
const BUBBLE_OUTWARD_VARIATION = 70;
const BUBBLE_PERP_SPREAD = 220;
const HOUR_DIGIT_SWAY_RADIUS = 32;
const HOUR_DIGIT_SWAY_SPEED = 0.015;

function setup() {
  createCanvas(1080, 1920);
  textAlign(CENTER, CENTER);
  noStroke();
  frameRate(120);
  textFont(hourFont);
}

function drawSunsetGradient() {
  push();
  resetMatrix();
  const ctx = drawingContext;
  ctx.save();

  const baseGradient = ctx.createLinearGradient(0, 0, 0, height);
  baseGradient.addColorStop(0.0, '#05071c');
  baseGradient.addColorStop(0.28, '#172b5a');
  baseGradient.addColorStop(0.52, '#3b5f98');
  baseGradient.addColorStop(0.72, '#6e98ce');
  baseGradient.addColorStop(0.86, '#bed4ef');
  baseGradient.addColorStop(0.94, '#f2d6bb');
  baseGradient.addColorStop(1.0, '#f4a25f');
  ctx.fillStyle = baseGradient;
  ctx.fillRect(0, 0, width, height);

  const stripeCount = 9;
  const segments = 10;
  ctx.globalAlpha = 0.25;

  for (let i = 0; i < stripeCount; i++) {
    const base = (i + 0.5) / stripeCount;
    const timeShift = frameCount * 0.004 + i * 0.21;
    const stripeWidth = width * 0.12 + (noise(i * 0.3, timeShift * 0.15) - 0.5) * width * 0.05;
    const centerX = width * base + (noise(i * 0.13, timeShift * 0.08) - 0.5) * width * 0.22;

    const leftPoints = [];
    const rightPoints = [];
    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      const yPos = t * height;
      const flowLeft = (noise(i * 0.7, t * 2.2, timeShift) - 0.5) * stripeWidth * 0.75;
      const flowRight = (noise(i * 0.7 + 5.3, t * 2.2, timeShift) - 0.5) * stripeWidth * 0.75;
      leftPoints.push({ x: centerX - stripeWidth / 2 + flowLeft, y: yPos });
      rightPoints.push({ x: centerX + stripeWidth / 2 + flowRight, y: yPos });
    }

    const stripeGradient = ctx.createLinearGradient(centerX, 0, centerX, height);
    stripeGradient.addColorStop(0.0, 'rgba(33, 53, 116, 0.0)');
    stripeGradient.addColorStop(0.25, 'rgba(33, 61, 132, 0.25)');
    stripeGradient.addColorStop(0.55, 'rgba(84, 118, 181, 0.28)');
    stripeGradient.addColorStop(0.85, 'rgba(221, 206, 199, 0.18)');
    stripeGradient.addColorStop(1.0, 'rgba(242, 166, 107, 0.32)');
    ctx.fillStyle = stripeGradient;

    ctx.beginPath();
    ctx.moveTo(leftPoints[0].x, leftPoints[0].y);
    for (let s = 1; s < leftPoints.length; s++) {
      ctx.lineTo(leftPoints[s].x, leftPoints[s].y);
    }
    for (let s = rightPoints.length - 1; s >= 0; s--) {
      ctx.lineTo(rightPoints[s].x, rightPoints[s].y);
    }
    ctx.closePath();
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.restore();
  pop();
}

function getHourDigitOffset(index) {
  const time = frameCount * HOUR_DIGIT_SWAY_SPEED + index * PI * 0.85;
  const noiseRadius = noise(index * 1.91, frameCount * 0.01) * 0.45 + 0.55;
  const primaryRadius = HOUR_DIGIT_SWAY_RADIUS * noiseRadius;
  const secondaryRadius = primaryRadius * 0.55;
  const swirl = frameCount * (HOUR_DIGIT_SWAY_SPEED * 0.65) + index * 0.9;

  const offsetX = cos(time) * primaryRadius + sin(time * 2.3 + index * 0.4) * secondaryRadius * 0.55 + (noise(index * 4.7, frameCount * 0.018) - 0.5) * 14;
  const offsetY = sin(time * 1.2 + 0.6) * primaryRadius * 0.68 + cos(swirl) * secondaryRadius * 0.5 + (noise(index * 7.9 + 30, frameCount * 0.02) - 0.5) * 16;

  return { x: offsetX, y: offsetY };
}

function updateTime() {
  // get precise current time from Date (includes milliseconds)
  const now = new Date();

  const newHour = now.getHours();
  const newMinute = now.getMinutes();
  const newSecond = now.getSeconds();

  hourChanged = false;
  minuteChanged = false;
  secondChanged = false;

  if (newSecond !== second) {
    second = newSecond;
    secondChanged = true;
  }

  if (newMinute !== minute) {
    minute = newMinute;
    minuteChanged = true;
  }

  if (newHour !== hour) {
    hour = newHour;
    hourChanged = true;
  }

  millisecond = now.getMilliseconds();

  updateTimePercentages()
}

function updateTimePercentages() {
  // fraction of the current hour: 0 <= hourPercentage < 1
  hourPercentage = (minute * 60 + second + millisecond / 1000) / 3600;

  // fraction of the current minute: 0 <= minutePercentage < 1
  minutePercentage = (second + millisecond / 1000) / 60;

  // fraction of the current second: 0 <= secondPercentage < 1
  secondPercentage = millisecond / 1000;

  totalMillisecondsWithinHour = hourPercentage * secondsPerHour * 1000;
}

function updateFakeTimeSpeedupHour(fakeHour) {
  const totalRuntimeSeconds = HOUR_SIMULATION_MINUTES * 60;
  const totalRuntimeMillis = totalRuntimeSeconds * 1000;

  const prevHour = hour;
  const prevMinute = minute;
  const prevSecond = second;

  hour = fakeHour;

  const elapsedMillis = millis() - STARTUP_COUNTDOWN_SECONDS * 1000;

  // During startup countdown, freeze time at the beginning of the hour
  if (elapsedMillis < 0) {
    minute = 0;
    second = 0;
    millisecond = 0;

    minuteChanged = minute !== prevMinute;
    secondChanged = second !== prevSecond;
    hourChanged = hour !== prevHour;

    updateTimePercentages();

    return;
  }

  if (elapsedMillis >= totalRuntimeMillis) {
    hour = fakeHour + 1;
    minute = 0;
    second = 0;
    millisecond = 0;

    minuteChanged = minute !== prevMinute;
    secondChanged = second !== prevSecond;
    hourChanged = hour !== prevHour;

    updateTimePercentages();

    return;
  }

  // Clock started, calculate progress across the accelerated hour
  const clampedElapsed = constrain(elapsedMillis, 0, totalRuntimeMillis);
  const progress = clampedElapsed / totalRuntimeMillis; // 0..1 across the simulated hour
  const fakeTimeMillis = progress * secondsPerHour * 1000;

  const newMinute = floor((fakeTimeMillis / 1000 / 60) % 60);
  const newSecond = floor((fakeTimeMillis / 1000) % 60);

  minuteChanged = newMinute !== prevMinute;
  secondChanged = newSecond !== prevSecond;
  hourChanged = hour !== prevHour;

  minute = newMinute;
  second = newSecond;
  millisecond = fakeTimeMillis % 1000;

  updateTimePercentages();
}

function draw() {
  drawSunsetGradient();
  updateFakeTimeSpeedupHour(22);

  let spiralPosition = {x: WIDTH * 0.8, y: HEIGHT * 0.26}
  let eye1Position = {x: CENTER_X - 250, y: CENTER_Y};
  let eye2Position = {x: CENTER_X + 250, y: CENTER_Y};

  const hourString = nf(hour, 2)
  const hour1 = hourString.charAt(0);
  const hour2 = hourString.charAt(1);

  fill(255,0,0)
  drawColorBlindCircle(eye1Position.x, eye1Position.y, 400)
  fill(255,0,0) // Has to be reset because colors are shifted inside the function
  drawColorBlindCircle(eye2Position.x, eye2Position.y, 400)

  // setzt bubbleSpawnX / bubbleSpawnY
  drawWavyBlob(BLOB_CENTER_X, BLOB_CENTER_Y, 900, 10, 0.75, 0.01 / 1000);

  // globaler Sekundenindex 0..3599
  const secondIndex = Math.floor(totalMillisecondsWithinHour / 1000);

  // exakt 1 Bubble pro Sekunde am Spawnpunkt mit aktueller Sekundenzahl
  if (secondIndex !== lastSpawnedSecondIndex) {
    const spawnPoint = getBubbleSpawnPoint();
    bubbles.push(new Bubble(spawnPoint.x, spawnPoint.y, second, secondIndex));
    lastSpawnedSecondIndex = secondIndex;
  }

  // Bubbles: erst updaten (prüft exakt auf Sekundenwechsel), dann zeichnen
  for (let b of bubbles) {
    b.update(secondIndex);
    b.draw();
  }
  // tote Bubbles entfernen
  bubbles = bubbles.filter(b => !b.isDead);

  // Partikel updaten/zeichnen
  for (let p of particles) {
    p.update();
    p.draw();
  }
  particles = particles.filter(p => !p.dead);

  const hourDigitFont = (hour === 10 || hour === 11) ? zainFont : kablammoFont;
  const specialHour = hour === 10 || hour === 11;
  fill(255)
  drawNumberPoints(eye1Position.x, eye1Position.y, 300, hour1, {
    font: hourDigitFont,
    getOffset: specialHour ? () => getHourDigitOffset(0) : undefined
  });
  drawNumberPoints(eye2Position.x, eye2Position.y, 300, hour2, {
    font: hourDigitFont,
    getOffset: specialHour ? () => getHourDigitOffset(1) : undefined
  });

  drawSpiral(spiralPosition.x, spiralPosition.y, 0.68)
}

function getBubbleSpawnPoint() {
  const timeFactor = totalMillisecondsWithinHour * BUBBLE_SPAWN_NOISE_SPEED;

  const anchorX = bubbleSpawnX;
  const anchorY = bubbleSpawnY;

  let dirX = anchorX - BLOB_CENTER_X;
  let dirY = anchorY - BLOB_CENTER_Y;
  let magnitude = Math.hypot(dirX, dirY);
  if (magnitude === 0) {
    dirX = 0;
    dirY = -1;
    magnitude = 1;
  } else {
    dirX /= magnitude;
    dirY /= magnitude;
  }

  const perpX = -dirY;
  const perpY = dirX;

  const outwardNoise = noise(timeFactor, 0.79) * BUBBLE_OUTWARD_VARIATION;
  const outwardRandom = random(-BUBBLE_OUTWARD_VARIATION * 0.2, BUBBLE_OUTWARD_VARIATION * 0.8);
  const alongDirJitter = (noise(timeFactor, 1.67) - 0.4) * 35;
  const outwardDistance = Math.max(
    30,
    BUBBLE_OUTWARD_BASE + outwardNoise + outwardRandom + alongDirJitter
  );

  const lateralNoise = (noise(timeFactor, 1.31) - 0.5) * BUBBLE_PERP_SPREAD;
  const lateralRandom = random(-BUBBLE_PERP_SPREAD * 0.35, BUBBLE_PERP_SPREAD * 0.35);
  const lateralDistance = lateralNoise + lateralRandom;

  const spawnX = anchorX + dirX * outwardDistance + perpX * lateralDistance;
  const spawnY = anchorY + dirY * outwardDistance + perpY * lateralDistance;

  let finalX = lerp(anchorX, spawnX, 0.78);
  let finalY = lerp(anchorY, spawnY, 0.78) - random(22, 52);

  let offsetX = finalX - anchorX;
  let offsetY = finalY - anchorY;
  const distance = Math.hypot(offsetX, offsetY);
  const minimumDistance = Math.max(65, BUBBLE_OUTWARD_BASE * 0.9);
  if (distance < minimumDistance) {
    const scale = minimumDistance / (distance || 1);
    finalX = anchorX + offsetX * scale;
    finalY = anchorY + offsetY * scale;
  }

  finalY -= random(10, 22);

  return {
    x: constrain(finalX, -width * 0.05, width - width * 0.05),
    y: constrain(finalY, height * 0.6, height * 0.96)
  };
}

/**
 * Draws a circular wavy blob using Perlin noise.
 *
 * @param {number} xPosition - X position of blob center
 * @param {number} yPosition - Y position of blob center
 * @param {number} radius - Base radius of blob
 * @param {number} waveAmp - How strong the waviness is
 * @param {number} frequency -
 * @param {number} timeScale -
 */
function drawWavyBlob(xPosition, yPosition, radius = 200, waveAmp = 30, frequency = 0.5, timeScale = 0.02) {
  push()
  translate(xPosition, yPosition)

  noiseSeed(9)

  beginShape();

  for (let a = 0; a < TWO_PI; a += 0.05) {
    // Use Perlin noise to offset radius
    let xoff = map(cos(a), -1, 1, 0, 2);
    let yoff = map(sin(a), -1, 1, 0, 2);
    let r = radius + map(noise(xoff * frequency + (totalMillisecondsWithinHour * timeScale), yoff * frequency + (totalMillisecondsWithinHour * timeScale), totalMillisecondsWithinHour*timeScale), 0, 1, -25, 25)*waveAmp;

    let x = r * cos(a);
    let y = r * sin(a);
    vertex(x, y);


    const randomValue = (((totalMillisecondsWithinHour*20)*500)%79)/111

    if (a < 4.9 + randomValue) {
      bubbleSpawnX = x + xPosition;
      bubbleSpawnY = y + yPosition;
    }
  }
  endShape(CLOSE);

  pop()
}


function drawNumberPoints(x, y, size, numberStr, opts = {}) {
  x = x - (size / 8);
  const sampleFactor = opts.sampleFactor ?? 0.05; // density of points
  const basePointSize = opts.pointSize ?? max(2, size * 0.05);
  const font = hourFont;

  const fontCache = getFontPointCache(font);
  const key = `${numberStr}|${size}|${sampleFactor}`;
  if (!fontCache.has(key)) {
    const points = font.textToPoints(numberStr, 0, 0, size, { sampleFactor, simplifyThreshold: 0 });
    const bounds = font.textBounds(numberStr, 0, 0, size);
    fontCache.set(key, { points, bounds });
  }

  const cacheEntry = fontCache.get(key);
  const cachedPoints = cacheEntry.points;

  if (!cachedPoints || cachedPoints.length === 0) return;

  // compute bounds to center the glyph
  const b = cacheEntry.bounds;
  const offsetX = x - (b.x + b.w / 2);
  const offsetY = y - (b.y + b.h / 2);

  let dynamicOffset = { x: 0, y: 0 };
  if (typeof opts.getOffset === 'function') {
    const computed = opts.getOffset(frameCount);
    if (computed) {
      dynamicOffset = {
        x: computed.x ?? 0,
        y: computed.y ?? 0
      };
    }
  } else if (opts.offset) {
    dynamicOffset = {
      x: opts.offset.x ?? 0,
      y: opts.offset.y ?? 0
    };
  }

  noStroke();

  for (let i = 0; i < cachedPoints.length; i++) {
    const p = cachedPoints[i];
    // optional subtle jitter per-point
    const jitter = (noise(p.x * 0.01, p.y * 0.01, frameCount * 0.01) - 0.5) * (basePointSize * 1.6);
    const px = p.x + offsetX + dynamicOffset.x + jitter;
    const py = p.y + offsetY + dynamicOffset.y + jitter;

    // size varies by animation and small per-point noise
    const s = basePointSize;
    fill(255);
    ellipse(px, py, s, s);
  }
}

// javascript
function drawColorBlindCircle(x, y, size, opts = {}) {
  // options
  const variants = opts.variants ?? 6;
  const hueStep = opts.hueStep ?? 15; // degrees between variants
  const smallRadius = opts.smallRadius ?? max(2, size * 0.035);
  const density = 0.5; // packing density 0..1
  const jitter = opts.jitter ?? 0.6; // per-point jitter multiplier
  const jitterTime = frameCount * 0.02;

  // parse current canvas fill color (works if user called fill(...) before)
  let baseCss = (drawingContext && drawingContext.fillStyle) ? drawingContext.fillStyle : '#ffffff';
  let baseCol;
  try {
    baseCol = color(baseCss); // p5 Color
  } catch (e) {
    baseCol = color(255); // fallback
  }

  const r = red(baseCol);
  const g = green(baseCol);
  const b = blue(baseCol);
  const a = alpha(baseCol) / 255.0; // 0..1

  // helpers: rgb <-> hsl
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)); break;
        case g: h = ((b - r) / d + 2); break;
        case b: h = ((r - g) / d + 4); break;
      }
      h *= 60;
    }
    return { h, s, l };
  }
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    function hue2rgb(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    }
    if (s === 0) {
      const v = Math.round(l * 255);
      return { r: v, g: v, b: v };
    } else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      const hk = h / 360;
      const rr = hue2rgb(p, q, hk + 1/3);
      const gg = hue2rgb(p, q, hk);
      const bb = hue2rgb(p, q, hk - 1/3);
      return { r: Math.round(rr * 255), g: Math.round(gg * 255), b: Math.round(bb * 255) };
    }
  }

  const baseHsl = rgbToHsl(r, g, b);

  // prepare variant palette (array of {r,g,b,a})
  const palette = [];
  const mid = (variants - 1) / 2;
  for (let i = 0; i < variants; i++) {
    const shift = (i - mid) * hueStep + (random(-hueStep*0.2, hueStep*0.2)); // small jitter
    const nh = (baseHsl.h + shift + 360) % 360;
    const ns = clamp(baseHsl.s * (1 + random(-0.12, 0.12)), 0, 1);
    const nl = clamp(baseHsl.l * (1 + random(-0.12, 0.12)), 0, 1);
    const rgbv = hslToRgb(nh, ns, nl);
    palette.push({ r: rgbv.r, g: rgbv.g, b: rgbv.b, a: a * 255 });
  }

  // compute how many small circles to draw based on area and density
  const bigR = size / 2;
  const bigArea = PI * bigR * bigR;
  const smallArea = PI * smallRadius * smallRadius;
  let count = Math.floor((5 * bigArea / smallArea) * density);
  count = max(8, min(2000, count)); // clamp reasonable limits

  noStroke();
  // rejection sampling inside circle
  let placed = 0;
  let attempts = 0;
  const maxAttempts = count * 10 + 1000;
  randomSeed(x+y+size)
  while (placed < count && attempts < maxAttempts) {
    attempts++;
    // pick a random point inside bounding square and test distance
    const px = random(-bigR, bigR);
    const py = random(-bigR, bigR);
    if (px*px + py*py <= bigR*bigR) {
      // small per-point offset jitter
      const jx = (noise(px * 0.01, py * 0.01, frameCount * 0.01) - 0.5) * smallRadius * jitter;
      const jy = (noise(px * 0.02, py * 0.02, frameCount * 0.02) - 0.5) * smallRadius * jitter;
      const dynamicAmp = smallRadius * jitter * 0.55;
      const dx = (noise(px * 0.05 + 13.37, py * 0.05, jitterTime) - 0.5) * dynamicAmp;
      const dy = (noise(px * 0.05 - 42.1, py * 0.05 + 7.2, jitterTime + 40.0) - 0.5) * dynamicAmp;
      const finalX = x + px + jx + dx;
      const finalY = y + py + jy + dy;
      // pick a palette color
      const col = palette[placed % palette.length];
      fill(col.r, col.g, col.b, col.a);
      ellipse(finalX, finalY, smallRadius, smallRadius);
      placed++;
    }
  }
}

let numbers = [];

const SPIRAL_TRAVEL_SECONDS = 60; // seconds for the next minute to reach the center

function drawSpiral(x, y, scaleFactor = 1.0) {
  translate(x, y);
  scale(scaleFactor)

  let ms = totalMillisecondsWithinHour;

  const nextMinuteValue = (minute + 1) % 60;
  const displayMinute = (nextMinuteValue === 0) ? '0' : nf(nextMinuteValue, 2);

  if (minuteChanged) {
    numbers = [{
      value: displayMinute,
      born: ms,
      travelDuration: SPIRAL_TRAVEL_SECONDS
    }];
  } else if (numbers.length === 0 || numbers[0].value !== displayMinute) {
    const elapsedInCurrentMinute = second + millisecond / 1000;
    numbers = [{
      value: displayMinute,
      born: ms - elapsedInCurrentMinute * 1000,
      travelDuration: SPIRAL_TRAVEL_SECONDS
    }];
  }

  // --- Draw orange spiral ---
  stroke(255, 120, 0);
  strokeWeight(26);
  noFill();
  beginShape();

  let tailStartX = -x / scaleFactor;
  let tailStartY = y - (600 * scaleFactor);
  vertex(tailStartX, tailStartY);

  let startAngle = -HALF_PI;
  let endAngle = startAngle + TWO_PI * 3.5;
  let maxRadius = width / 4.5;

  for (let a = startAngle; a < endAngle; a += 0.05) {
    let r;
    if (a < startAngle + TWO_PI * 1) {
      r = map(a, startAngle, startAngle + TWO_PI * 1, maxRadius, maxRadius * 0.7);
    } else {
      r = map(a, startAngle + TWO_PI * 1, endAngle, maxRadius * 0.7, 0);
    }

    let wavy = sin(a * 5) * 6;
    let x = (r + wavy) * cos(a);
    let y = (r + wavy) * sin(a);
    vertex(x, y);
  }
  endShape();
  noStroke();

  // --- Animate numbers ---
  for (let i = 0; i < numbers.length; i++) {
    const entry = numbers[i];
    let life = (ms - entry.born) / 1000.0;
    if (life < 0) continue; // wait for staggered start

    let travelDuration = entry.travelDuration;
    let a_num, r_num;
    const progress = constrain(life / travelDuration, 0, 1);
    let currentAngleProgress = lerp(startAngle - PI * 1.5, endAngle, progress);

    // Tail phase
    if (currentAngleProgress < startAngle) {
      let spiralStartX = maxRadius * cos(startAngle);
      let spiralStartY = maxRadius * sin(startAngle);
      let tailProgressX = map(currentAngleProgress, startAngle - PI * 1.5, startAngle, tailStartX, spiralStartX);
      let tailProgressY = map(currentAngleProgress, startAngle - PI * 1.5, startAngle, tailStartY, spiralStartY);
      drawSpiralNumber(entry.value, tailProgressX, tailProgressY, 255);
      continue;
    }

    a_num = currentAngleProgress;

    if (a_num < startAngle + TWO_PI * 1) {
      r_num = map(a_num, startAngle, startAngle + TWO_PI * 1, maxRadius, maxRadius * 0.7);
    } else {
      r_num = map(a_num, startAngle + TWO_PI * 1, endAngle, maxRadius * 0.7, 0);
    }

    if (r_num < 0) continue;

    let wavy_num = sin(a_num * 5) * 6;
    let x = (r_num + wavy_num) * cos(a_num);
    let y = (r_num + wavy_num) * sin(a_num);

    let alpha = 255;
    if (r_num < 40) {
      let fadeProgress = map(r_num, 40, 0, 0, 1);
      alpha = map(fadeProgress, 0, 1, 255, 0);
      if (r_num < 5) {
        x = 0; y = 0;
      }
    }

    drawSpiralNumber(entry.value, x, y, alpha);
  }

  // --- Display CURRENT minute in center ---
  let currentMinuteDisplay = (minute === 0) ? '0' : nf(minute, 2);
  push();
  fill(255);
  textSize(84);
  textStyle(NORMAL);
  textFont(minuteFont);
  text(currentMinuteDisplay, 0, 0);
  pop();

  scale(1/scaleFactor);
  translate(-x, -y);
}

function drawSpiralNumber(val, x, y, alpha) {
  push();
  noStroke();
  fill(255, 140, 0, alpha * 0.4); // soft orange circle
  circle(x, y, 50); // circle background
  textSize(28);
  textStyle(NORMAL);
  textFont(minuteFont);
  fill(255, alpha); // text color
  text(val, x, y);
  pop();
}

// small helper clamp (since p5 doesn't expose clamp globally in strict mode)
function clamp(v, a, b) {
  return max(a, min(b, v));
}

function debugTimeDisplay() {
  // display for debugging/verification
  fill(255);
  textFont(kablammoFont);
  textSize(min(width, height) * 0.08);
  text(nf(hour, 2) + ':' + nf(minute, 2) + ':' + nf(second, 2), width / 2, height / 2 - 30);

  textSize(18);
  text('hourPercentage: ' + hourPercentage.toFixed(8), width / 2, height / 2 + 20);
  text('minutePercentage: ' + minutePercentage.toFixed(8), width / 2, height / 2 + 50);
  text('secondPercentage: ' + secondPercentage.toFixed(8), width / 2, height / 2 + 80);
}

class Droplet {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    const a = random(TWO_PI);
    const s = random(2, 7);     // Abfluggeschwindigkeit
    this.vx = cos(a) * s;
    this.vy = sin(a) * s - random(0, 1); // leichter „Splash“ nach außen/oben
    this.r = random(2, 5);      // Tropfengröße
    this.life = 220;            // Lebensdauer in ms
    this.birth = millis();
  }
  update() {
    // einfache Physik
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.15; // leichte „Schwerkraft“
  }
  draw() {
    fill(255);        // keine Transparenz/kein Fade gefordert
    noStroke();
    circle(this.x, this.y, this.r);
  }
  get dead() {
    return (millis() - this.birth) > this.life;
  }
}

class Bubble {
  constructor(x, y, secondValue, spawnSecondIndex) {
    this.d = random(50, 200);
    const clampedX = constrain(x, -this.d * 0.3, width - this.d * 0.7);
    const clampedY = constrain(y, height * 0.55, height * 1.05);
    this.x = clampedX;
    this.y = clampedY - 100;
    this.speed = random(1, 4);
    this.secondValue = secondValue;           // angezeigte Sekunde
    this.spawnSecondIndex = spawnSecondIndex; // 0..3599 beim Spawn
    this.isDead = false;
    this.popped = false;
    this.baseRadius = this.d / 2;
    this.vertexCount = floor(random(16, 26));
    this.noiseSeed = random(1000);
    this.noiseScale = random(0.6, 1.2);
    this.wobbleStrength = random(0.18, 0.32);
    this.wobbleSpeed = random(0.006, 0.015);
  }

  // currentSecondIndex = globaler Sekundenindex 0..3599 aus draw()
  update(currentSecondIndex) {
    // exakt beim Übergang auf die nächste Sekunde platzen:
    if (!this.popped && currentSecondIndex !== this.spawnSecondIndex) {
      this.pop();
    }
    if (this.isDead) return;

    // normales Aufsteigen bis zum Platzen
    this.y -= this.speed;
  }

  draw() {
    if (this.isDead) return;
    const cx = this.x + this.d / 2;
    const cy = this.y + this.d / 2;

    push();
    translate(cx, cy);

    const points = [];
    const step = TWO_PI / this.vertexCount;
    for (let i = 0; i < this.vertexCount; i++) {
      const angle = i * step;
      const noiseValue = noise(
        this.noiseSeed + cos(angle) * this.noiseScale,
        this.noiseSeed + sin(angle) * this.noiseScale,
        this.noiseSeed + frameCount * this.wobbleSpeed
      );
      const radius = this.baseRadius * (0.75 + noiseValue * this.wobbleStrength);
      const px = cos(angle) * radius;
      const py = sin(angle) * radius;
      points.push({ x: px, y: py });
    }

    const bubbleColor = color(BUBBLE_FILL);
    bubbleColor.setAlpha(188);
    stroke(255, 236, 170, 170);
    strokeWeight(max(2, this.d * 0.03));
    fill(bubbleColor);
    beginShape();
    const pointCount = points.length;
    if (pointCount >= 2) {
      const last = points[pointCount - 1];
      curveVertex(last.x, last.y);
      for (let i = 0; i < pointCount; i++) {
        const p = points[i];
        curveVertex(p.x, p.y);
      }
      const first = points[0];
      const second = points[1 % pointCount];
      curveVertex(first.x, first.y);
      curveVertex(second.x, second.y);
    }
    endShape();

    noStroke();
    fill(255, 245, 200, 120);
    ellipse(-this.baseRadius * 0.3, -this.baseRadius * 0.35, this.baseRadius * 0.9, this.baseRadius * 0.6);

    pop();

    // Sekundenzahl mittig
    fill(255);
    textAlign(CENTER, CENTER);
    textFont(secondsFont);
    textSize(this.d / 3);
    text(this.secondValue, this.x + this.d / 2, this.y + this.d / 2);
  }

  pop() {
    this.popped = true;

    // Splash-Tropfen erzeugen (ohne die Bubble noch zu zeigen)
    const cx = this.x + this.d / 2;
    const cy = this.y + this.d / 2;
    const n = floor(random(10, 18));
    for (let i = 0; i < n; i++) {
      particles.push(new Droplet(cx, cy));
    }

    // Bubble verschwindet sofort
    this.isDead = true;
  }
}
