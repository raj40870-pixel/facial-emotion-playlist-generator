const MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/model";

const SPOTIFY_MOODS = {
  happy: {
    label: "Happy",
    playlistId: "37i9dQZF1DXdPec7aLTmlC",
    summary: "Upbeat pop and feel-good hits to match your happy mood.",
  },
  sad: {
    label: "Sad",
    playlistId: "37i9dQZF1DX7qK8ma5wgG1",
    summary: "Calm acoustic and soothing tracks when you're feeling low.",
  },
  angry: {
    label: "Angry",
    playlistId: "37i9dQZF1DX76Wlfdnj7AP",
    summary: "High-energy workout and rock beats to channel your energy.",
  },
  neutral: {
    label: "Neutral",
    playlistId: "37i9dQZF1DX4WYpdgoIcn6",
    summary: "Chill lo-fi and acoustic picks matched to your current expression.",
  },
  surprised: {
    label: "Surprised",
    playlistId: "37i9dQZF1DX4dyzvuaRJ0n",
    summary: "Fresh electronic and dance tracks for an energetic vibe.",
  },
  fearful: {
    label: "Fearful",
    playlistId: "37i9dQZF1DX3rxVfibe1L0",
    summary: "Warm, reassuring ambient and calming melodies.",
  },
  disgusted: {
    label: "Disgusted",
    playlistId: "37i9dQZF1DX0XUsuxWHRQd",
    summary: "Fresh hip-hop and groove tracks to reset your mood.",
  },
};

const modelStatus = document.getElementById("modelStatus");
const consentCheckbox = document.getElementById("consentCheckbox");
const toggleCamBtn = document.getElementById("toggleCamBtn");
const lockMoodBtn = document.getElementById("lockMoodBtn");
const webcamEl = document.getElementById("webcam");
const overlayEl = document.getElementById("overlay");
const camPlaceholder = document.getElementById("camPlaceholder");
const photoInput = document.getElementById("photoInput");
const detectedEmotionEl = document.getElementById("detectedEmotion");
const detectedConfEl = document.getElementById("detectedConf");
const moodBadge = document.getElementById("moodBadge");
const playlistSummary = document.getElementById("playlistSummary");
const spotifyEmbed = document.getElementById("spotifyEmbed");
const spotifyToken = document.getElementById("spotifyToken");
const fetchTracksBtn = document.getElementById("fetchTracksBtn");
const apiTracks = document.getElementById("apiTracks");

let modelsLoaded = false;
let stream = null;
let detectTimer = null;
let currentMood = "neutral";

async function loadEmotionModels() {
  try {
    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
    modelsLoaded = true;
    modelStatus.textContent = "Model Ready (CNN)";
    modelStatus.classList.add("ready");
  } catch (err) {
    modelStatus.textContent = "Model offline — use Quick Mood";
  }
}

function applyMood(emotion, confidence) {
  const key = SPOTIFY_MOODS[emotion] ? emotion : "neutral";
  const info = SPOTIFY_MOODS[key];
  detectedEmotionEl.textContent = info.label;
  detectedConfEl.textContent = confidence != null ? `${Math.round(confidence * 100)}%` : "Manual";

  if (currentMood !== key || confidence == null) {
    currentMood = key;
    moodBadge.textContent = info.label;
    playlistSummary.textContent = info.summary;
    spotifyEmbed.src = `https://open.spotify.com/embed/playlist/${info.playlistId}?utm_source=generator&theme=0`;
  }
}

async function detectFrame() {
  if (!modelsLoaded || !stream || webcamEl.readyState < 2) return;
  const result = await faceapi
    .detectSingleFace(webcamEl, new faceapi.TinyFaceDetectorOptions())
    .withFaceExpressions();

  const ctx = overlayEl.getContext("2d");
  overlayEl.width = webcamEl.videoWidth;
  overlayEl.height = webcamEl.videoHeight;
  ctx.clearRect(0, 0, overlayEl.width, overlayEl.height);

  if (result) {
    const box = result.detection.box;
    ctx.strokeStyle = "#1db954";
    ctx.lineWidth = 3;
    ctx.strokeRect(box.x, box.y, box.width, box.height);

    const sorted = Object.entries(result.expressions).sort((a, b) => b[1] - a[1]);
    const [topEmotion, topScore] = sorted[0];
    applyMood(topEmotion, topScore);
  }
}

function stopCamera() {
  if (detectTimer) clearInterval(detectTimer);
  detectTimer = null;
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  webcamEl.srcObject = null;
  camPlaceholder.style.display = "block";
  toggleCamBtn.textContent = "Start Camera";
  lockMoodBtn.disabled = true;
}

toggleCamBtn.addEventListener("click", async () => {
  if (stream) {
    stopCamera();
    return;
  }
  if (!consentCheckbox.checked) {
    alert("Please check the Camera Privacy & Consent box first.");
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    webcamEl.srcObject = stream;
    camPlaceholder.style.display = "none";
    toggleCamBtn.textContent = "Stop Camera";
    lockMoodBtn.disabled = false;
    detectTimer = setInterval(detectFrame, 900);
  } catch (err) {
    alert("Camera access denied or unavailable. You can still upload a photo or use Quick Mood.");
  }
});

lockMoodBtn.addEventListener("click", detectFrame);

photoInput.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file || !modelsLoaded) return;
  const img = await faceapi.bufferToImage(file);
  const result = await faceapi
    .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
    .withFaceExpressions();
  if (result) {
    const [topEmotion, topScore] = Object.entries(result.expressions).sort((a, b) => b[1] - a[1])[0];
    applyMood(topEmotion, topScore);
  } else {
    alert("No face detected in the uploaded image. Try a clearer front-facing photo.");
  }
});

document.querySelectorAll(".chip").forEach((btn) => {
  btn.addEventListener("click", () => applyMood(btn.dataset.mood, null));
});

fetchTracksBtn.addEventListener("click", async () => {
  const token = spotifyToken.value.trim();
  if (!token) {
    alert("Paste a valid Spotify OAuth token to fetch live track names.");
    return;
  }
  const playlistId = SPOTIFY_MOODS[currentMood].playlistId;
  apiTracks.innerHTML = "<li>Fetching tracks from Spotify API...</li>";
  try {
    const res = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=5`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || "Spotify API error");
    apiTracks.innerHTML = "";
    data.items.forEach((entry) => {
      const track = entry.track;
      if (!track) return;
      const li = document.createElement("li");
      li.textContent = `${track.name} — ${track.artists.map((a) => a.name).join(", ")}`;
      apiTracks.appendChild(li);
    });
  } catch (err) {
    apiTracks.innerHTML = `<li>Error: ${err.message}</li>`;
  }
});

window.addEventListener("DOMContentLoaded", loadEmotionModels);
