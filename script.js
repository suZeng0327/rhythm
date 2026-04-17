const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const bgm = document.getElementById('bgm');
const hitSound = document.getElementById('hit-sound'); // 효과음 엘리먼트
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const resumeBtn = document.getElementById('resume-btn');
const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const resultScreen = document.getElementById('result-screen');
const countdownEl = document.getElementById('countdown');
const currentScoreElement = document.getElementById('current-score');
const finalScoreElement = document.getElementById('final-score');
const volumeSlider = document.getElementById('volume-slider');
const menuButtons = document.querySelectorAll('.menu-btn');
const songItems = document.querySelectorAll('.song-item');

canvas.width = 400;
canvas.height = 600;

const LANES = 4;
const LANE_WIDTH = canvas.width / LANES;
const KEYS = ['a', 's', 'd', 'f'];
const KEY_MAP = { 'a': 0, 's': 1, 'd': 2, 'f': 3 };

const SONGS = [
    { title: "NEXT!", src: "NEXT!.mp4", bpm: 128 },
    { title: "Symbolism", src: "Electro-Light - Symbolism _ Trap _ NCS - Copyright Free Music.mp4", bpm: 140 }
];
let currentSongIndex = 0;

let noteSpeed = 5; 
let notes = [];
let particles = [];
let feedbackTexts = [];
let gameActive = false;
let isPaused = false;
let lastBeatTime = 0;
let hitNotesCount = 0;
let totalNotesSpawned = 0;

// [블럭 높이 설정] 여기서 블럭의 위아래 길이를 마음껏 늘리세요!
class Note {
    constructor(lane) {
        this.lane = lane;
        this.y = -100; // 블럭이 길어질 수 있으므로 시작 지점을 더 위로 설정
        this.width = LANE_WIDTH - 10;
        this.height = 60; // <--- 이제 이 값을 크게 늘려도 판정이 정확하게 됩니다.
    }
    draw() {
        ctx.fillStyle = '#00f2ff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f2ff';
        ctx.fillRect(this.lane * LANE_WIDTH + 5, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }
    update() {
        if (!isPaused) this.y += noteSpeed;
    }
}

class Particle {
    constructor(x, y) {
        this.x = x; this.y = y;
        this.size = Math.random() * 5 + 2;
        this.speedX = (Math.random() - 0.5) * 10;
        this.speedY = (Math.random() - 0.5) * 10;
        this.life = 1.0;
    }
    draw() {
        ctx.fillStyle = `rgba(0, 242, 255, ${this.life})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
    update() {
        this.x += this.speedX; this.y += this.speedY;
        this.life -= 0.05;
    }
}

songItems.forEach(item => {
    item.addEventListener('click', () => {
        songItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        currentSongIndex = parseInt(item.dataset.index);
        bgm.src = SONGS[currentSongIndex].src;
    });
});

function updateAccuracy() {
    if (totalNotesSpawned === 0) { currentScoreElement.innerText = "100"; return; }
    let accuracy = (hitNotesCount / totalNotesSpawned) * 100;
    currentScoreElement.innerText = accuracy.toFixed(1);
}

function startGame() {
    hitNotesCount = 0; totalNotesSpawned = 0;
    notes = []; particles = []; feedbackTexts = []; lastBeatTime = 0;
    gameActive = true; isPaused = false;
    updateAccuracy();
    startScreen.classList.add('hidden'); resultScreen.classList.add('hidden'); pauseScreen.classList.add('hidden');
    bgm.currentTime = 0; bgm.play();
    animate();
}

function backToMenu() {
    gameActive = false; bgm.pause(); bgm.currentTime = 0;
    startScreen.classList.remove('hidden'); pauseScreen.classList.add('hidden'); resultScreen.classList.add('hidden');
}

// [색상 변경] PERFECT를 핑크색으로 변경
function createFeedback(lane, type) {
    const isPerfect = type === 'PERFECT';
    feedbackTexts.push({
        text: type,
        x: lane * LANE_WIDTH + LANE_WIDTH / 2,
        y: canvas.height - 120,
        life: 1.0,
        color: isPerfect ? '#ff00ff' : 'white' // <--- 핑크색(#ff00ff)으로 변경
    });
    if (isPerfect) {
        // Perfect일 때 효과음 재생
        hitSound.currentTime = 0; 
        hitSound.play();
        
        for (let i = 0; i < 15; i++) {
            particles.push(new Particle(lane * LANE_WIDTH + LANE_WIDTH / 2, canvas.height - 50));
        }
    }
}

function togglePause() {
    if (!gameActive || !resultScreen.classList.contains('hidden')) return;
    if (!isPaused) { isPaused = true; bgm.pause(); pauseScreen.classList.remove('hidden'); }
}

function resumeGame() {
    pauseScreen.classList.add('hidden');
    countdownEl.classList.remove('hidden');
    let count = 3; countdownEl.innerText = count;
    let timer = setInterval(() => {
        count--;
        if (count <= 0) {
            clearInterval(timer); countdownEl.classList.add('hidden');
            isPaused = false; bgm.play();
        } else { countdownEl.innerText = count; }
    }, 1000);
}

function animate() {
    if (!gameActive) return;
    if (!isPaused) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#222';
        for (let i = 1; i < LANES; i++) {
            ctx.beginPath(); ctx.moveTo(i * LANE_WIDTH, 0); ctx.lineTo(i * LANE_WIDTH, canvas.height); ctx.stroke();
        }
        
        // 판정 박스 위치
        const judgeBoxY = canvas.height - 70;
        const judgeBoxHeight = 50;

        ctx.strokeStyle = '#00f2ff'; ctx.lineWidth = 3;
        ctx.strokeRect(5, judgeBoxY, canvas.width - 10, judgeBoxHeight);

        let bpm = SONGS[currentSongIndex].bpm;
        let beatInterval = 60 / bpm;
        if (bgm.currentTime - lastBeatTime >= beatInterval) {
            notes.push(new Note(Math.floor(Math.random() * LANES)));
            lastBeatTime = bgm.currentTime;
        }

        notes.forEach((note, index) => {
            note.update(); note.draw();
            // 블럭의 끝부분(note.y)이 화면 끝까지 내려갔을 때만 Miss 판정
            if (note.y > canvas.height) {
                totalNotesSpawned++;
                createFeedback(note.lane, 'MISS');
                notes.splice(index, 1);
                updateAccuracy();
            }
        });

        particles.forEach((p, index) => {
            p.update(); p.draw();
            if (p.life <= 0) particles.splice(index, 1);
        });

        feedbackTexts.forEach((t, index) => {
            ctx.fillStyle = t.color; ctx.globalAlpha = t.life;
            ctx.font = "bold 30px Arial"; ctx.textAlign = "center";
            ctx.fillText(t.text, t.x, t.y);
            t.y -= 1; t.life -= 0.03;
            if (t.life <= 0) feedbackTexts.splice(index, 1);
        });
        ctx.globalAlpha = 1.0;
        if (bgm.ended) {
            gameActive = false; finalScoreElement.innerText = currentScoreElement.innerText;
            resultScreen.classList.remove('hidden');
        }
    }
    requestAnimationFrame(animate);
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { togglePause(); return; }
    if (!gameActive || isPaused) return;
    const key = e.key.toLowerCase();
    if (KEYS.includes(key)) {
        const lane = KEY_MAP[key];
        
        // 판정 박스 위치 변수
        const judgeLineTop = canvas.height - 100; // 좀 더 넉넉하게 위쪽 범위
        const judgeLineBottom = canvas.height - 10; // 아래쪽 범위

        // [판정 로직 개선] 
        // 블럭의 '아랫면'이 판정선 시작보다 아래에 있고, 
        // 블럭의 '윗면'이 판정선 끝보다 위에 있을 때 (즉, 겹쳐있을 때)
        const hitNoteIndex = notes.findIndex(n => {
            const noteBottom = n.y + n.height;
            const noteTop = n.y;
            return n.lane === lane && 
                   noteBottom > judgeLineTop && 
                   noteTop < judgeLineBottom;
        });

        if (hitNoteIndex !== -1) {
            hitNotesCount++; totalNotesSpawned++;
            createFeedback(lane, 'PERFECT');
            notes.splice(hitNoteIndex, 1);
            updateAccuracy();
        }
    }
});

volumeSlider.addEventListener('input', (e) => { 
    const val = parseFloat(e.target.value);
    bgm.volume = val; 
    // 효과음 볼륨은 슬라이더 값의 2배로 설정 (최대 1.0 넘지 않게)
    hitSound.volume = Math.min(val * 2, 1); 
});

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
resumeBtn.addEventListener('click', resumeGame);
menuButtons.forEach(btn => btn.addEventListener('click', backToMenu));