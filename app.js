let gameseq = [];
let userseq = [];

let btns = ["yellow", "red", "green", "purpule"];

let started = false;
let level = 0;
let highestScore = localStorage.getItem("simonHighestScore") || 0;

let h2 = document.querySelector("h2");
let highestDisplay = document.querySelector("#highest");
if (highestDisplay) highestDisplay.innerText = highestScore;

let timerInterval;
let timerLimit = 3000;
let timeRemaining = timerLimit;
let timerContainer = document.querySelector("#timerContainer");
let timerBar = document.querySelector("#timerBar");
let btnContainer = document.querySelector(".btn-container");

// Audio context for sound effects
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;

const frequencies = {
    green: 329.6,   // E4
    red: 261.6,     // C4
    yellow: 392.0,  // G4
    purpule: 220.0  // A3
};

function initAudio() {
    if (!audioCtx) {
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playTone(color, duration = 250) {
    if (!audioCtx) return;
    
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'sine';
    oscillator.frequency.value = frequencies[color] || 440;
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.05);
    gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime + duration/1000 - 0.05);
    gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + duration/1000);
    
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + duration/1000);
}

function playErrorTone() {
    if (!audioCtx) return;
    
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = 100; // Low buzz
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
    
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.5);
}

document.addEventListener("keypress", function() {
    initAudio();
    if (started === false) {
        console.log("Game is started");
        started = true;   
        setTimeout(levelup, 500); // Small delay to prevent initial double-press mapping
    }
});

function createShockwave(btn) {
    let shockwave = document.createElement("div");
    shockwave.classList.add("shockwave");
    shockwave.style.left = "50%";
    shockwave.style.top = "50%";
    btn.appendChild(shockwave);
    setTimeout(() => shockwave.remove(), 600);
}

function gameflash(btn, color) {
    btn.classList.add("flash");
    playTone(color);
    createShockwave(btn);
    setTimeout(function() {
        btn.classList.remove("flash");
    }, 250);
}

function userflash(btn, color) {
    btn.classList.add("userflash");
    playTone(color, 150);
    createShockwave(btn);
    setTimeout(function() {
        btn.classList.remove("userflash");
    }, 150);
}

function playSequence() {
    let delay = 0;
    // Speed up sequence as game progresses, floor at 300ms
    let currentSpeed = Math.max(300, 800 - (level * 50)); 
    let flashDuration = Math.max(150, currentSpeed - 100);

    // Disable clicks natively via css pointer events
    document.querySelector('.btn-container').style.pointerEvents = 'none';

    for (let i = 0; i < gameseq.length; i++) {
        setTimeout(function() {
            let color = gameseq[i];
            let randBtn = document.querySelector(`.${color}`); 
            randBtn.classList.add("flash");
            playTone(color, flashDuration);
            
            setTimeout(function() {
                randBtn.classList.remove("flash");
            }, flashDuration);
            
            // Re-enable clicks after last flash completes
            if (i === gameseq.length - 1) {
                setTimeout(() => { 
                    document.querySelector('.btn-container').style.pointerEvents = 'auto'; 
                    startTimer();
                }, flashDuration + 50);
            }
        }, delay);
        delay += currentSpeed;
    }
}

function hideTimer() {
    clearInterval(timerInterval);
    if(timerContainer) timerContainer.classList.add("hidden");
}

function startTimer() {
    clearInterval(timerInterval);
    if(timerContainer) timerContainer.classList.remove("hidden");
    
    // adjust time limit based on level to make it harder
    timerLimit = Math.max(1000, 3000 - (level * 100));
    timeRemaining = timerLimit;
    
    updateTimerUI();

    timerInterval = setInterval(() => {
        timeRemaining -= 50; 
        updateTimerUI();
        
        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            timeRemaining = 0;
            updateTimerUI();
            gameOverFromTimeout();
        }
    }, 50);
}

function updateTimerUI() {
    if(!timerBar) return;
    let percentage = (timeRemaining / timerLimit) * 100;
    timerBar.style.width = `${percentage}%`;
    
    if (percentage > 50) {
        timerBar.style.backgroundColor = "#2a9d8f"; 
    } else if (percentage > 25) {
        timerBar.style.backgroundColor = "#ffb703"; 
    } else {
        timerBar.style.backgroundColor = "#e63946"; 
    }
}

function gameOverFromTimeout() {
    if (!started) return;
    playErrorTone();
    h2.innerHTML = `Time's Up! Your score was <b>${level - 1}</b>.<br>Press any key to restart.`;
    triggerGameOverEffects();
}

function triggerGameOverEffects() {
    let body = document.querySelector("body");
    body.classList.add("game-error");
    
    let actualScore = level - 1;
    if (actualScore > highestScore) {
        highestScore = actualScore;
        localStorage.setItem("simonHighestScore", highestScore);
        if(highestDisplay) highestDisplay.innerText = highestScore;
    }

    setTimeout(function() {
        body.classList.remove("game-error");
    }, 500);
    reset();
}

function applyLevelEffects() {
    let body = document.querySelector("body");
    
    // Level 5+: Rotate Board
    if (level >= 5 && level < 15) {
        btnContainer.classList.add("rotate");
    } else {
        btnContainer.classList.remove("rotate");
    }
    
    // Level 10+: Pulsing Background
    if (level >= 10) {
        body.classList.add("pulse-bg");
    } else {
        body.classList.remove("pulse-bg");
    }
    
    // Level 15+: Fast rotation + Shuffle buttons
    if (level >= 15) {
        btnContainer.classList.add("rotate-fast");
        shuffleButtons();
    } else {
        btnContainer.classList.remove("rotate-fast");
    }
}

function shuffleButtons() {
    let lineOne = document.querySelector(".line-one");
    let lineTwo = document.querySelector(".line-two");
    let allButtons = Array.from(document.querySelectorAll(".btn"));
    
    for (let i = allButtons.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [allButtons[i], allButtons[j]] = [allButtons[j], allButtons[i]];
    }
    
    lineOne.innerHTML = "";
    lineTwo.innerHTML = "";
    lineOne.appendChild(allButtons[0]);
    lineOne.appendChild(allButtons[1]);
    lineTwo.appendChild(allButtons[2]);
    lineTwo.appendChild(allButtons[3]);
}

function levelup() {
    hideTimer();
    userseq = [];
    level++;
    h2.innerText = `Level ${level}`;

    applyLevelEffects();

    let randIdx = Math.floor(Math.random() * btns.length);
    let randColor = btns[randIdx];
    gameseq.push(randColor);
    
    setTimeout(playSequence, 500);
}

function checkans(idx) {
    if (userseq[idx] === gameseq[idx]) {
        startTimer(); // reset timer for next press
        if (userseq.length === gameseq.length) {
            hideTimer(); // sequence complete
            setTimeout(levelup, 1000);
        }
    } else {
        playErrorTone();
        h2.innerHTML = `Game Over! Your score was <b>${level - 1}</b>.<br>Press any key to restart.`;
        triggerGameOverEffects();
    }
}

function btnpress() {
    if (!started) return; 
    initAudio(); // Initialize audio just in case they clicked before pressing a key
    
    let btn = this;
    let usercolor = btn.getAttribute("id");
    userflash(btn, usercolor);
    userseq.push(usercolor);
    checkans(userseq.length - 1);
}

// Add event listener to start game if clicking (for mobile convenience)
document.addEventListener("click", function(event) {
    if (started === false && !event.target.classList.contains("btn")) {
        initAudio();
        console.log("Game is started via click");
        started = true;   
        setTimeout(levelup, 500); 
    }
});

let allBtns = document.querySelectorAll(".btn");
for (let btn of allBtns) {
    btn.addEventListener("click", btnpress);
}

function reset() {
    started = false;
    gameseq = [];
    userseq = [];
    level = 0;
    document.querySelector('.btn-container').style.pointerEvents = 'auto'; 
    hideTimer();
    let body = document.querySelector("body");
    body.classList.remove("pulse-bg");
    if(btnContainer) {
        btnContainer.classList.remove("rotate");
        btnContainer.classList.remove("rotate-fast");
    }
}
