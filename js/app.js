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

let hourFont;
let minuteFont;
let secondsFont;

let _cachedPoints = null;
let _cacheKey = '';

const WIDTH = 1920;
const HEIGHT = 1080;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;

const secondsPerHour = 60 * 60;

let bubbleSpawnX = 0;
let bubbleSpawnY = 0;

let bubbleImg1 , bubbleImg2, bubbleImg3;
let bubbles = [];
let total = 1;
let lastSpawnedSecondIndex = -1; // bleibt
let particles = [];

function preload() {
  bubbleImg1 = loadImage('img/final1.png');
  bubbleImg2 = loadImage('img/final2.png');
  bubbleImg3 = loadImage('img/final3.png');
  //hourFont = loadFont('fonts/PlusJakartaSans-VariableFont_wght.ttf'); <-- weridly alligned so we will not use that one...
  hourFont = loadFont('fonts/Zain-Regular.ttf');
  minuteFont = loadFont('fonts/PoetsenOne-Regular.ttf');
  secondsFont = loadFont('fonts/Inter-VariableFont_opsz,wght.ttf');
}


// --- Farben & Stil ---
const ORANGE = '#FF3A01';
const MAGENTA = '#FF007B';  // cyberpunkiges Magenta
const BG = '#000429';

function setup() {
  createCanvas(1920, 1080);
  textAlign(CENTER, CENTER);
  noStroke();
  frameRate(120);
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
  const startupCountdownSeconds = 10; // How long the sketch waits before starting, so you can start recording
  const totalRuntimeSeconds = 60 * 60; // 3 Minute for full hour cycle <--------- for 3am change back to 3 * 60
  const totalRuntimeMillis = totalRuntimeSeconds * 1000;
  const speedupFactor = secondsPerHour / totalRuntimeSeconds;

  hour = fakeHour

  // During startup countdown, freeze time
  if (millis() / 1000 < startupCountdownSeconds) {
    minute = 0
    second = 0
    millisecond = 0;

    updateTimePercentages()

    return;
  }

  if (millis() - (startupCountdownSeconds * 1000) > totalRuntimeMillis) {
    hour = fakeHour + 1;
    minute = 0;
    second = 0;
    millisecond = 0;

    updateTimePercentages()

    return;
  }

  // Clock started, calculate fake speedup time

  const fakeTimeMillis = (millis() - (startupCountdownSeconds * 1000)) * speedupFactor;

  hour = fakeHour;

  const newMinute = floor((fakeTimeMillis / 1000 / 60) % 60);
  const newSecond = floor((fakeTimeMillis / 1000) % 60);

  minuteChanged = newMinute !== minute;
  secondChanged = newSecond !== second;

  minute = newMinute;
  second = newSecond;
  millisecond = fakeTimeMillis % 1000;

  updateTimePercentages()
}

function draw() {
  background(BG);
  updateFakeTimeSpeedupHour(22); // <--------- number to change for 3am.

  let spiralPosition = {x: WIDTH * 0.8, y: HEIGHT * 0.3}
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
  drawWavyBlob(WIDTH*0.1, HEIGHT*1.3, 800, 10, 0.75, 0.01/1000);

  // globaler Sekundenindex 0..3599
  const secondIndex = Math.floor(totalMillisecondsWithinHour / 1000);

  // exakt 1 Bubble pro Sekunde am Spawnpunkt mit aktueller Sekundenzahl
  if (secondIndex !== lastSpawnedSecondIndex) {
    bubbles.push(new Bubble(bubbleSpawnX, bubbleSpawnY, second, secondIndex));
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

  fill(255)
  drawNumberPoints(eye1Position.x, eye1Position.y, 300, hour1);
  drawNumberPoints(eye2Position.x, eye2Position.y, 300, hour2);

  drawSpiral(spiralPosition.x, spiralPosition.y, 0.5);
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
  x = x-(size/8)
  const sampleFactor = opts.sampleFactor ?? 0.05; // density of points
  const basePointSize = opts.pointSize ?? max(2, size * 0.05);

  // build a cache key so we don't call textToPoints every frame
  const key = `${numberStr}|${size}|${sampleFactor}`;
  if (_cacheKey !== key) {
    _cacheKey = key;
    _cachedPoints = hourFont.textToPoints(numberStr, 0, 0, size, { sampleFactor, simplifyThreshold: 0 });
  }

  if (!_cachedPoints || _cachedPoints.length === 0) return;

  // compute bounds to center the glyph
  const b = hourFont.textBounds(numberStr, 0, 0, size);
  const offsetX = x - (b.x + b.w / 2);
  const offsetY = y - (b.y + b.h / 2);

  noStroke();

  for (let i = 0; i < _cachedPoints.length; i++) {
    const p = _cachedPoints[i];
    // optional subtle jitter per-point
    const jitter = (noise(p.x * 0.01, p.y * 0.01, frameCount * 0.01) - 0.5) * (basePointSize * 1.6);
    const px = p.x + offsetX + jitter;
    const py = p.y + offsetY + jitter;

    // size varies by animation and small per-point noise
    const s = basePointSize;
    fill(255, 220);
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
      const finalX = x + px + jx;
      const finalY = y + py + jy;
      // pick a palette color
      const col = palette[placed % palette.length];
      fill(col.r, col.g, col.b, col.a);
      ellipse(finalX, finalY, smallRadius, smallRadius);
      placed++;
    }
  }
}

let numbers = [];

const NUMBERS_PER_GROUP = 20; // numbers spawned per minute

function drawSpiral(x, y, scaleFactor = 1.0) {
  translate(x, y);
  scale(scaleFactor)

  let ms = totalMillisecondsWithinHour;

  // Spawn numbers at the start of each minute
  if (minuteChanged) {
    let nextMinute = (minute + 1) % 60;
    let displayMinute = (nextMinute === 0) ? '0' : nf(nextMinute, 2);

    // Calculate dynamic travel duration to reach center exactly at next minute
     // time until next minute
    let travelDuration = 60 - second; // travel time in seconds

    for (let i = 0; i < NUMBERS_PER_GROUP; i++) {
      numbers.push({
        value: displayMinute,
        born: ms + i * (travelDuration * 1000 / NUMBERS_PER_GROUP),
        travelDuration: travelDuration
      });
    }

    // Keep reasonable cap
    while (numbers.length > NUMBERS_PER_GROUP * 2) {
      numbers.shift();
    }
  }

  // --- Draw orange spiral ---
  stroke(255, 120, 0);
  strokeWeight(20);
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
    let life = (ms - numbers[i].born) / 1000.0;
    if (life < 0) continue; // wait for staggered start

    let travelDuration = numbers[i].travelDuration;
    let a_num, r_num;
    let currentAngleProgress = map(life, 0, travelDuration, startAngle - PI * 1.5, endAngle);

    // Tail phase
    if (currentAngleProgress < startAngle) {
      let spiralStartX = maxRadius * cos(startAngle);
      let spiralStartY = maxRadius * sin(startAngle);
      let tailProgressX = map(currentAngleProgress, startAngle - PI * 1.5, startAngle, tailStartX, spiralStartX);
      let tailProgressY = map(currentAngleProgress, startAngle - PI * 1.5, startAngle, tailStartY, spiralStartY);
      drawSpiralNumber(numbers[i].value, tailProgressX, tailProgressY, 255);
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

    drawSpiralNumber(numbers[i].value, x, y, alpha);
  }

  // --- Display CURRENT minute in center ---
  let currentMinuteDisplay = (minute === 0) ? '0' : nf(minute, 2);
  push();
  textFont(minuteFont);
  fill(255, 255, 255);
  textSize(84);
  textStyle(BOLD);
  text(currentMinuteDisplay, 0, 0);
  pop();
  
  scale(1/scaleFactor);
  translate(-x, -y);
}

function drawSpiralNumber(val, x, y, alpha) {
  push();
  textFont(minuteFont);
  noStroke();
  fill(255, 140, 0, alpha * 0.4); // soft orange circle
  circle(x, y, 50); // circle background
  textSize(28);
  fill(255, 255, 255, alpha); // text color
  textStyle(BOLD);
  text(val, x, y);
  pop();
}

// small helper clamp (since p5 doesn't expose clamp globally in strict mode)
function clamp(v, a, b) {
  return max(a, min(b, v));
}

function debugTimeDisplay() {
  // display for debugging/verification
  fill(255, 220);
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
    this.x = x;
    this.y = y-100;
    this.speed = random(1, 4);
    this.currentImage = random([bubbleImg1, bubbleImg2, bubbleImg3]);
    this.secondValue = secondValue;           // angezeigte Sekunde
    this.spawnSecondIndex = spawnSecondIndex; // 0..3599 beim Spawn
    this.isDead = false;
    this.popped = false;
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
    image(this.currentImage, this.x, this.y, this.d, this.d);

    // Sekundenzahl mittig
    fill(255);
    textFont(secondsFont);
    textAlign(CENTER, CENTER);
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
