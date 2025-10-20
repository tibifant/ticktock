let hour_percantage = 0;
let hour = 0;
let minute = 0;
let second = 0;

function setup() {
  createCanvas(1920, 1080);
  textAlign(CENTER, CENTER);
  noStroke();
  frameRate(120);
}

function updateTime() {
  // get precise current time from Date (includes milliseconds)
  const now = new Date();
  hour = now.getHours();
  minute = now.getMinutes();
  second = now.getSeconds();
  const ms = now.getMilliseconds();

  // fraction of the current hour: 0 <= hour_percantage < 1
  hour_percantage = (minute * 60 + second + ms / 1000) / 3600;
}

function debugTimeDisplay() {
  // display for debugging/verification
  fill(255, 220);
  textSize(min(width, height) * 0.08);
  text(nf(hour, 2) + ':' + nf(minute, 2) + ':' + nf(second, 2), width / 2, height / 2 - 30);

  textSize(18);
  text('hour_percantage: ' + hour_percantage.toFixed(8), width / 2, height / 2 + 20);
}

function draw() {
  updateTime()

  background(20, 24, 30);

  debugTimeDisplay()
}
