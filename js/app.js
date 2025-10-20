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

  drawNumberEye(100,100, 300, nf(hour, 2), { pointSize: 8, sampleFactor: 0.2 });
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

function drawNumberEye(x, y, size, numberStr, opts = {}) {
  const sampleFactor = opts.sampleFactor ?? 0.14; // density of points
  const basePointSize = opts.pointSize ?? max(2, size * 0.01);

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
  // animate point size with secondPercentage (0..1) if available
  const anim = typeof secondPercentage === 'number' ? secondPercentage : 0;
  for (let i = 0; i < _cachedPoints.length; i++) {
    const p = _cachedPoints[i];
    // optional subtle jitter per-point
    const jitter = (noise(p.x * 0.01, p.y * 0.01, frameCount * 0.01) - 0.5) * (basePointSize * 0.6);
    const px = p.x + offsetX + jitter;
    const py = p.y + offsetY + jitter;

    // size varies by animation and small per-point noise
    const s = basePointSize * (0.6 + anim * 2.4) * (0.8 + 0.4 * noise(i * 0.05 + frameCount * 0.02));
    fill(255, 220);
    ellipse(px, py, s, s);
  }
}
