// ==============================
// 🎥 Setup
// ==============================

const video = document.getElementById("video");
const track = document.getElementById("track");
const slider = document.getElementById("slider");

const cards = document.querySelectorAll(".card");
const totalImages = cards.length;

const IMAGE_WIDTH = 300;

let sliderX = 0;
let prevX = null;

let smoothX = 0;
let smoothY = 0;


// ==============================
// 🖐️ MediaPipe Setup
// ==============================

const hands = new Hands({
  locateFile: (file) =>
    `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});


// ==============================
// 🎯 Utility Functions
// ==============================

// Distance between two points
function getDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Check if cursor inside slider
function isInsideSlider(x, y) {
  const rect = slider.getBoundingClientRect();
  return (
    x > rect.left &&
    x < rect.right &&
    y > rect.top &&
    y < rect.bottom
  );
}

// Highlight center image
function updateActiveImage() {

  const screenCenter = window.innerWidth / 2;

  let closestIndex = 0;
  let minDistance = Infinity;

  cards.forEach((card, i) => {
    const rect = card.getBoundingClientRect();
    const cardCenter = rect.left + rect.width / 2;

    const distance = Math.abs(screenCenter - cardCenter);

    if (distance < minDistance) {
      minDistance = distance;
      closestIndex = i;
    }
  });

  cards.forEach((card, i) => {
    if (i === closestIndex) {
      card.classList.add("active");
    } else {
      card.classList.remove("active");
    }
  });
}


// ==============================
// ✋ Hand Tracking
// ==============================

hands.onResults((results) => {

  if (!results.multiHandLandmarks.length) return;

  const landmarks = results.multiHandLandmarks[0];

  const index = landmarks[8];
  const thumb = landmarks[4];

  // Mirror fix
  const currentX = 1 - index.x;
  const currentY = index.y;

  const x = currentX * window.innerWidth;
  const y = currentY * window.innerHeight;

  // ==============================
  // 🎯 Smooth Cursor
  // ==============================

  smoothX = smoothX * 0.8 + x * 0.2;
  smoothY = smoothY * 0.8 + y * 0.2;

  const cursor = document.getElementById("cursor");
  cursor.style.left = `${smoothX}px`;
  cursor.style.top = `${smoothY}px`;

  // ==============================
  // ✋ Gesture Detection (PINCH)
  // ==============================

  const distance = getDistance(index, thumb);

  const isPinching = distance < 0.08; // threshold

  // ==============================
  // 🎯 FIRST FRAME
  // ==============================

  if (prevX === null) {
    prevX = currentX;
    return;
  }

  // ==============================
  // 🎯 CONTROL LOGIC
  // ==============================

  if (isPinching) {
  cursor.style.background = "red";
} else {
  cursor.style.background = "#38bdf8";
}
  if (isPinching && isInsideSlider(smoothX, smoothY)) {

    let deltaX = currentX - prevX;

    if (Math.abs(deltaX) > 0.003) {
      sliderX += deltaX * 2000;
    }

    // Boundaries
    const maxLeft = 0;
    const maxRight = -(totalImages - 1) * IMAGE_WIDTH;

    sliderX = Math.max(maxRight, Math.min(maxLeft, sliderX));

    // Apply movement
    track.style.transform = `translateX(${sliderX}px)`;

    updateActiveImage();
  }

  prevX = currentX;
});


// ==============================
// 📷 Camera
// ==============================

const camera = new Camera(video, {
  onFrame: async () => {
    await hands.send({ image: video });
  },
  width: 640,
  height: 480
});

camera.start();