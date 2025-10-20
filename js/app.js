let hourPercentage = 0;
let minutePercentage = 0;
let secondPercentage = 0;

let hour = 0;
let minute = 0;
let second = 0;

let hourChanged = false;
let minuteChanged = false;
let secondChanged = false;

let hourFont;

let _cachedPoints = null;
let _cacheKey = '';

function preload() {
  hourFont = loadFont('fonts/Zain-Regular.ttf');
}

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
    onSecondChange();
  }

  if (newMinute !== minute) {
    minute = newMinute;
    minuteChanged = true;
    onMinuteChange();
  }

  if (newHour !== hour) {
    hour = newHour;
    hourChanged = true;
    onHourChange();
  }

  const ms = now.getMilliseconds();

  // fraction of the current hour: 0 <= hourPercentage < 1
  hourPercentage = (minute * 60 + second + ms / 1000) / 3600;

  // fraction of the current minute: 0 <= minutePercentage < 1
  minutePercentage = (second + ms / 1000) / 60;

  // fraction of the current second: 0 <= secondPercentage < 1
  secondPercentage = ms / 1000;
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

function draw() {
  background(20, 24, 30);

  updateTime();

  debugTimeDisplay()

  const hourString = nf(hour, 2)
  const hour1 = hourString.charAt(0);
  const hour2 = hourString.charAt(1);

  fill(255,0,0)
  drawColorBlindCircle(1920/2-200, 1080/2 - 250, 400)

  fill(255)
  drawNumberPoints(1920/2-200,1080/2 - 250, 300, hour1);
  drawNumberPoints(1920/2+200,1080/2 - 250, 300, hour2);
}

function onSecondChange() {
  background(255,0,0)
}

function onMinuteChange() {
  background(0,255,0)
}

function onHourChange() {
  background(0,0,255)
}

function debugFontDisplay(font) {
  const loaded = !!font;
  let fontName =  "Unknown Font";

  console.log(Object.keys(font))

  if (font && font.font && font.font.names && font.font.names.fullName && font.font.names.fullName.en) {
    fontName = font.font.names.fullName.en;
  }

  const status = loaded ? 'Font loaded: ' +  fontName: 'Font NOT loaded';
console.log(font)


  push();
  // translucent panel for readability
  noStroke();
  fill(0, 0, 0, 180);
  rect(12, 12, 420, 92, 6);

  // use the loaded font if available
  if (loaded) {
    textFont(font);
  } else {
    textFont(); // fallback to default
  }

  textAlign(LEFT, TOP);
  fill(255);
  textSize(20);
  text(status, 24, 20);

  // larger sample glyphs to visually verify
  textSize(48);
  text('0123456789 :', 24, 48);
  pop();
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

// small helper clamp (since p5 doesn't expose clamp globally in strict mode)
function clamp(v, a, b) {
  return max(a, min(b, v));
}

