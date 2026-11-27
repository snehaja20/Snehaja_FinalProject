/* DM3014 Interactive Devices, Snehaja 2026
 * Final Project- "Interactive Sound Garden"
 */

let socket;
let video;

let detectedColour = "NONE";
let lastSentColour = "";

//audio files
let blueSound;
let greenSound;
let audioUnlocked = false;

function preload() {
  blueSound = new Audio("BLUE.mov");
  greenSound = new Audio("GREEN.mov");

  blueSound.preload = "auto";
  greenSound.preload = "auto";
}

// click canvas to allow browser audio playback
function mousePressed() {
  audioUnlocked = true;
}

// play stem growth sound
function playBlueSound() {
  if (!audioUnlocked) return;

  blueSound.pause();
  blueSound.currentTime = 0;

  blueSound.play().catch(error => {
    console.log("BLUE AUDIO ERROR:", error);
  });
}

// play flower growth sound
function playGreenSound() {
  if (!audioUnlocked) return;

  greenSound.pause();
  greenSound.currentTime = 0;

  greenSound.play().catch(error => {
    console.log("GREEN AUDIO ERROR:", error);
  });
}


//setup
function setup() {
  createCanvas(640, 480);
  pixelDensity(1);

  // connect to touchdesigner
  socket = new WebSocket("ws://127.0.0.1:9980");

  socket.onopen = function() {
    console.log("CONNECTED TO TOUCHDESIGNER!");

    socket.send(JSON.stringify({
      colour: "NONE"
    }));
  };

  socket.onmessage = function(event) {
    console.log("TOUCHDESIGNER REPLIED:", event.data);
  };

  socket.onerror = function(error) {
    console.log("WEBSOCKET ERROR:", error);
  };

  socket.onclose = function(event) {
    console.log("CONNECTION CLOSED:", event.code);
  };

  // start webcam
  video = createCapture(VIDEO);
  video.size(160, 120);
  video.hide();
}


function draw() {
  background(0);

  // display webcam
  image(video, 0, 0, width, height);


  // read webcam pixels for colour detection
  video.loadPixels();

  let totalR = 0;
  let totalG = 0;
  let totalB = 0;
  let count = 0;

  if (video.pixels.length > 0) {

    for (let y = 45; y < 75; y++) {
      for (let x = 65; x < 95; x++) {

        let index = (x + y * 160) * 4;

        totalR += video.pixels[index];
        totalG += video.pixels[index + 1];
        totalB += video.pixels[index + 2];

        count++;
      }
    }

    let r = totalR / count;
    let g = totalG / count;
    let b = totalB / count;

      // neither blue nor green detected
    detectedColour = "NONE";

    // blue detection
    if (b > 100 && b > r * 1.3 && b > g * 1.2) {
      detectedColour = "BLUE";
    }

    // green detection
    else if (g > 100 && g > r * 1.3 && g > b * 1.2) {
      detectedColour = "GREEN";
    }
  }


  // send colour to touchdesigner
  if (
    socket &&
    socket.readyState === WebSocket.OPEN &&
    detectedColour !== lastSentColour
  ) {

    // play sound when stem grows
    if (detectedColour === "BLUE") {
      playBlueSound();
    }

    // play sound when flower blooms
    if (detectedColour === "GREEN") {
      playGreenSound();
    }

    socket.send(JSON.stringify({
      colour: detectedColour
    }));

    console.log("SENT TO TD:", detectedColour);

    lastSentColour = detectedColour;
  }


  // detection area on webcam
  noFill();
  stroke(255);
  strokeWeight(3);
  rect(210, 140, 200, 200);

  // display detected colour
  fill(255);
  noStroke();
  textSize(30);
  text(detectedColour, 30, 50);
}


// reset flower and stem to bud form with R key
function keyPressed() {

  if (key === 'r' || key === 'R') {

    if (socket && socket.readyState === WebSocket.OPEN) {

      socket.send(JSON.stringify({
        action: "RESET"
      }));

      console.log("RESETTING STEM AND FLOWER!");
    }
  }
}
