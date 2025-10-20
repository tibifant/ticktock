let hourPercentage = 0;
let minutePercentage = 0;
let secondPercentage = 0;

let hour = 0;
let minute = 0;
let second = 0;

let hourChanged = false;
let minuteChanged = false;
let secondChanged = false;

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
