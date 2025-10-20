// js/app.js
let balls = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  noStroke();
  // seed with a few balls
  for (let i = 0; i < 8; i++) {
    balls.push(createBall(random(width), random(height)));
  }
}

function draw() {
  background(20, 24, 30);
  // subtle vignette
  fill(0, 60);
  rect(0, 0, width, height);

  for (let b of balls) {
    updateBall(b);
    drawBall(b);
  }

  // instructions
  noStroke();
  fill(255, 180);
  textSize(14);
  textAlign(LEFT, BOTTOM);
  text('Click or tap to add balls • Resize the window', 12, height - 12);
}

function mousePressed() {
  balls.push(createBall(mouseX, mouseY));
}

// works on touch devices too
function touchStarted() {
  balls.push(createBall(mouseX, mouseY));
  // prevent default scrolling behavior on some devices
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// factory for a ball object
function createBall(x, y) {
  return {
    x: x,
    y: y,
    r: random(12, 36),
    vx: random(-3, 3),
    vy: random(-2, 2),
    hueOffset: random(360)
  };
}

function updateBall(b) {
  b.x += b.vx;
  b.y += b.vy;
  // gravity-like effect
  b.vy += 0.12;
  // slight air resistance
  b.vx *= 0.999;
  b.vy *= 0.999;

  // bounce off edges
  if (b.x - b.r < 0) {
    b.x = b.r;
    b.vx *= -0.9;
  } else if (b.x + b.r > width) {
    b.x = width - b.r;
    b.vx *= -0.9;
  }
  if (b.y - b.r < 0) {
    b.y = b.r;
    b.vy *= -0.9;
  } else if (b.y + b.r > height) {
    b.y = height - b.r;
    b.vy *= -0.75;
    // small floor friction
    b.vx *= 0.98;
  }
}

function drawBall(b) {
  // color shifts with time and position
  let h = (b.hueOffset + frameCount * 0.3 + b.x * 0.02) % 360;
  colorMode(HSL, 360, 100, 100, 1);
  fill(h, 80, 60, 0.95);
  ellipse(b.x, b.y, b.r * 2);

  // subtle glow
  fill(h, 80, 60, 0.12);
  for (let i = 1; i <= 3; i++) {
    ellipse(b.x, b.y, b.r * 2 + i * 30);
  }
  colorMode(RGB, 255);
}
