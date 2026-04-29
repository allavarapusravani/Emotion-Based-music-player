// ===============================
// Elements
// ===============================
const chooseUploadBtn = document.getElementById("chooseUploadBtn");
const chooseWebcamBtn = document.getElementById("chooseWebcamBtn");

const uploadSection = document.getElementById("uploadSection");
const webcamSection = document.getElementById("webcamSection");

const uploadImage = document.getElementById("uploadImage");
const uploadBtn = document.getElementById("uploadBtn");

const video = document.getElementById("video");
const startWebcamBtn = document.getElementById("startWebcamBtn");
const stopWebcamBtn = document.getElementById("stopWebcamBtn");
const captureBtn = document.getElementById("captureBtn");

const multiFaceResults = document.getElementById("multiFaceResults");

let webcamStream = null;

// ===============================
// Toggle Sections
// ===============================
chooseUploadBtn.onclick = () => {
    uploadSection.style.display = "block";
    webcamSection.style.display = "none";
    clearResults();
};

chooseWebcamBtn.onclick = () => {
    uploadSection.style.display = "none";
    webcamSection.style.display = "block";
    clearResults();
};

// ===============================
// Clear Results
// ===============================
function clearResults() {
    multiFaceResults.innerHTML = "";
}

// ===============================
// Base64 Converter
// ===============================
function getBase64(file, callback) {
    const reader = new FileReader();
    reader.onload = () => callback(reader.result);
    reader.readAsDataURL(file);
}

// ===============================
// Send Image to Flask
// ===============================
async function sendImage(base64) {
    try {
        const response = await fetch("/detect_emotion_base64", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: base64 })
        });

        const data = await response.json();
        console.log("📦 Flask response:", data);
        displayResults(data);

    } catch (err) {
        console.error("❌ Error:", err);
        multiFaceResults.innerHTML =
            "<p style='color:red;'>Server error</p>";
    }
}

// ===============================
// Display Results (SINGLE + MULTI)
// ===============================
function displayResults(data) {
    clearResults();

    if (!Array.isArray(data) || data.length === 0) {
        multiFaceResults.innerHTML =
            "<p style='color:#ffd6ff;'>No face detected</p>";
        return;
    }

    data.forEach((person, index) => {
        const card = document.createElement("div");
        card.className = "person-card";

        const personTitle =
            data.length > 1 ? `Person ${index + 1}` : "Emotion Result";

        card.innerHTML = `
            <div class="person-title">${personTitle}</div>

            <div class="emotion-box">
                <div class="emotion-value">
                    <span>${person.emotion}</span>
                    <span class="emotion-emoji">${getEmoji(person.emotion)}</span>
                </div>

                <div class="emotion-suggestion">
                    ${person.suggestion || "Enjoy the music 🎵"}
                </div>
            </div>

            <div class="song-box">
                ${
                    person.song
                        ? `<audio controls autoplay src="${person.song}"></audio>`
                        : "<div>No song available</div>"
                }
            </div>
        `;

        multiFaceResults.appendChild(card);

        // Trigger confetti for happy or surprise
        triggerConfetti(person.emotion);
    });
}

// ===============================
// Emoji Mapping
// ===============================
function getEmoji(emotion) {
    const map = {
        happy: "😊",
        sad: "😢",
        angry: "😠",
        neutral: "😐",
        surprise: "😲",
        fear: "😨",
        disgust: "🤢"
    };
    return map[emotion?.toLowerCase()] || "🙂";
}

// ===============================
// Upload Image
// ===============================
uploadBtn.onclick = () => {
    const file = uploadImage.files[0];
    if (!file) {
        alert("Please select an image!");
        return;
    }
    getBase64(file, sendImage);
};

// ===============================
// Webcam Start / Stop
// ===============================
startWebcamBtn.onclick = async () => {
    try {
        webcamStream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = webcamStream;
        video.style.display = "block";
        startWebcamBtn.style.display = "none";
        stopWebcamBtn.style.display = "inline";
    } catch (err) {
        alert("Webcam not accessible");
        console.error(err);
    }
};

stopWebcamBtn.onclick = () => {
    if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
        webcamStream = null;
    }
    video.style.display = "none";
    stopWebcamBtn.style.display = "none";
    startWebcamBtn.style.display = "inline";
};

// ===============================
// Capture & Detect
// ===============================
captureBtn.onclick = () => {
    if (!webcamStream) {
        alert("Start webcam first!");
        return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageBase64 = canvas.toDataURL("image/jpeg");

    sendImage(imageBase64);
};

// ===============================
// Confetti Effect
// ===============================
const confettiCanvas = document.getElementById("confettiCanvas");
const ctx = confettiCanvas.getContext("2d");
confettiCanvas.width = window.innerWidth;
confettiCanvas.height = window.innerHeight;

let confettiParticles = [];

function createConfetti() {
    for (let i = 0; i < 80; i++) {
        confettiParticles.push({
            x: Math.random() * confettiCanvas.width,
            y: Math.random() * confettiCanvas.height - confettiCanvas.height,
            r: Math.random() * 6 + 4,
            d: Math.random() * 50,
            color: `hsl(${Math.random() * 360}, 70%, 50%)`,
            tilt: Math.random() * 10 - 10,
            tiltAngleIncremental: Math.random() * 0.07 + 0.05
        });
    }
}

function drawConfetti() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiParticles.forEach((p) => {
        ctx.beginPath();
        ctx.lineWidth = p.r / 2;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r / 4, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 4);
        ctx.stroke();
    });
    updateConfetti();
}

function updateConfetti() {
    confettiParticles.forEach((p) => {
        p.tiltAngle += p.tiltAngleIncremental;
        p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2;
        p.x += Math.sin(p.d);
        p.tilt = Math.sin(p.tiltAngle) * 15;

        if (p.y > confettiCanvas.height) {
            p.y = -10;
            p.x = Math.random() * confettiCanvas.width;
        }
    });
}

let confettiActive = false;
function startConfetti() {
    if (!confettiActive) {
        confettiActive = true;
        createConfetti();
        (function run() {
            if (!confettiActive) return;
            drawConfetti();
            requestAnimationFrame(run);
        })();
        setTimeout(stopConfetti, 4000);
    }
}

function stopConfetti() {
    confettiActive = false;
    confettiParticles = [];
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
}

function triggerConfetti(emotion) {
    if (emotion.toLowerCase() === "happy" || emotion.toLowerCase() === "surprise") {
        startConfetti();
    }
}

console.log("✅ script.js loaded successfully");
