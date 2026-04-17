// Elements
const hoursInput = document.getElementById('hoursInput');
const minutesInput = document.getElementById('minutesInput');
const timeDisplay = document.getElementById('timeDisplay');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const restartBtn = document.getElementById('restartBtn');
const controlsSection = document.getElementById('controlsSection');
const toggleVisibleBtn = document.getElementById('toggleVisibleBtn');

// Variables
let countdownInterval;
let totalSeconds = 0;
let isRunning = false;
let isPaused = false;
let initialTotalSeconds = 0;
let controlsHidden = false;
let meltTimeout = null;

// Populate dropdowns
for (let i = 0; i < 100; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = i.toString().padStart(2, '0');
    hoursInput.appendChild(opt);
}
hoursInput.value = "0";

for (let i = 0; i < 60; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = i.toString().padStart(2, '0');
    minutesInput.appendChild(opt);
}
minutesInput.value = "30";

function resetMelt() {
    clearTimeout(meltTimeout);
    if (window.cancelRealisticBurn) {
        window.cancelRealisticBurn();
    }
}

// Format time from seconds to HH:MM:SS or MM:SS
function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    
    if (h === 0) {
        return [
            m.toString().padStart(2, '0'),
            s.toString().padStart(2, '0')
        ].join(':');
    }
    
    return [
        h.toString().padStart(2, '0'),
        m.toString().padStart(2, '0'),
        s.toString().padStart(2, '0')
    ].join(':');
}

function updateDisplay() {
    timeDisplay.value = formatTime(totalSeconds);
}

function parseDisplayToSeconds() {
    let parts = timeDisplay.value.split(':').reverse();
    let seconds = 0;
    if (parts[0]) seconds += parseInt(parts[0]) || 0;
    if (parts[1]) seconds += (parseInt(parts[1]) || 0) * 60;
    if (parts[2]) seconds += (parseInt(parts[2]) || 0) * 3600;
    return Math.max(0, seconds);
}

function timerTick() {
    if (totalSeconds > 0) {
        totalSeconds--;
        
        // 1-minute warning
        if (totalSeconds === 60) {
            document.body.classList.add('pulse-warning');
        }
        
        // Trigger fire 15 seconds before the end
        if (totalSeconds === 15) {
            if (window.startFire) window.startFire();
        }
        
        updateDisplay();
    } else {
        clearInterval(countdownInterval);
        timeUp();
    }
}

function timeUp() {
    isRunning = false;
    isPaused = false;
    startBtn.textContent = 'Пуск';
    startBtn.className = 'btn btn-primary';
    
    document.body.classList.remove('pulse-warning');
    document.body.classList.add('blink-bg');
    
    // Just in case we reached 0 without hitting 15 (e.g., entered 5s)
    if (window.startFire && !window.fireActive) window.startFire();
    
    meltTimeout = setTimeout(() => {
        if (!isRunning && !isPaused) {
            if (window.startRealisticBurn) {
                window.startRealisticBurn(timeDisplay, 25);
            }
        }
    }, 15000);
    
    controlsSection.classList.remove('hidden-slide');
    controlsHidden = false;
    toggleVisibleBtn.textContent = 'Сховати управління';
    toggleVisibleBtn.style.display = 'none';
}

function resetAllVisuals() {
    document.body.classList.remove('blink-bg');
    document.body.classList.remove('pulse-warning');
    if (window.stopFire) window.stopFire();
    resetMelt();
}

startBtn.addEventListener('click', () => {
    resetAllVisuals();
    if (isRunning) {
        clearInterval(countdownInterval);
        isRunning = false;
        isPaused = true;
        startBtn.textContent = 'Продовжити';
        startBtn.className = 'btn btn-primary';
    } else {
        if (!isPaused) {
            totalSeconds = parseDisplayToSeconds();
            if (totalSeconds === 0) {
                updateDisplayFromInputs();
                totalSeconds = parseDisplayToSeconds();
            }
            initialTotalSeconds = totalSeconds;
        }
        
        if (totalSeconds > 0) {
            isRunning = true;
            isPaused = false;
            startBtn.textContent = 'Пауза';
            startBtn.className = 'btn btn-warning';
            toggleVisibleBtn.style.display = 'block';
            updateDisplay();
            
            // Check current time threshold for effects
            if (totalSeconds <= 60 && totalSeconds > 0) document.body.classList.add('pulse-warning');
            if (totalSeconds <= 15) if (window.startFire) window.startFire();
            
            countdownInterval = setInterval(timerTick, 1000);
        }
    }
});

stopBtn.addEventListener('click', () => {
    resetAllVisuals();
    clearInterval(countdownInterval);
    isRunning = false;
    isPaused = false;
    updateDisplayFromInputs();
    initialTotalSeconds = totalSeconds;
    
    controlsSection.classList.remove('hidden-slide');
    controlsHidden = false;
    toggleVisibleBtn.textContent = 'Сховати управління';
    toggleVisibleBtn.style.display = 'none';
    
    startBtn.textContent = 'Пуск';
    startBtn.className = 'btn btn-primary';
});

restartBtn.addEventListener('click', () => {
    resetAllVisuals();
    clearInterval(countdownInterval);
    
    totalSeconds = initialTotalSeconds > 0 ? initialTotalSeconds : parseDisplayToSeconds();
    
    if (totalSeconds > 0) {
        updateDisplay();
        isRunning = true;
        isPaused = false;
        startBtn.textContent = 'Пауза';
        startBtn.className = 'btn btn-warning';
        toggleVisibleBtn.style.display = 'block';
        
        if (totalSeconds <= 60 && totalSeconds > 0) document.body.classList.add('pulse-warning');
        if (totalSeconds <= 15) if (window.startFire) window.startFire();
            
        countdownInterval = setInterval(timerTick, 1000);
    } else {
        isRunning = false;
        isPaused = false;
        startBtn.textContent = 'Пуск';
        startBtn.className = 'btn btn-primary';
        controlsSection.classList.remove('hidden-slide');
        controlsHidden = false;
        toggleVisibleBtn.textContent = 'Сховати управління';
        toggleVisibleBtn.style.display = 'none';
        updateDisplay();
    }
});

// Drag and drop logic for toggleVisibleBtn
let isDraggingBtn = false;
let hasDraggedBtn = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

function startDrag(clientX, clientY) {
    isDraggingBtn = true;
    hasDraggedBtn = false;
    const rect = toggleVisibleBtn.getBoundingClientRect();
    dragOffsetX = clientX - rect.left;
    dragOffsetY = clientY - rect.top;
}

function onDrag(clientX, clientY) {
    if (!isDraggingBtn) return;
    hasDraggedBtn = true;
    
    // Bounds check to keep it mostly inside the window
    let newLeft = clientX - dragOffsetX;
    let newTop = clientY - dragOffsetY;
    
    toggleVisibleBtn.style.left = newLeft + 'px';
    toggleVisibleBtn.style.top = newTop + 'px';
    toggleVisibleBtn.style.bottom = 'auto';
    toggleVisibleBtn.style.transform = 'none';
}

function endDrag() {
    isDraggingBtn = false;
}

// Mouse events
toggleVisibleBtn.addEventListener('mousedown', (e) => {
    startDrag(e.clientX, e.clientY);
});

document.addEventListener('mousemove', (e) => {
    onDrag(e.clientX, e.clientY);
});

document.addEventListener('mouseup', () => {
    endDrag();
});

// Touch events
toggleVisibleBtn.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    startDrag(touch.clientX, touch.clientY);
}, { passive: true });

document.addEventListener('touchmove', (e) => {
    if (isDraggingBtn) {
        e.preventDefault(); // Prevent scrolling while dragging
        const touch = e.touches[0];
        onDrag(touch.clientX, touch.clientY);
    }
}, { passive: false });

document.addEventListener('touchend', () => {
    endDrag();
});

// Click logic
toggleVisibleBtn.addEventListener('click', (e) => {
    if (hasDraggedBtn) {
        e.preventDefault();
        e.stopPropagation();
        return;
    }
    
    controlsHidden = !controlsHidden;
    if (controlsHidden) {
        controlsSection.classList.add('hidden-slide');
        toggleVisibleBtn.textContent = 'Показати управління';
    } else {
        controlsSection.classList.remove('hidden-slide');
        toggleVisibleBtn.textContent = 'Сховати управління';
    }
});

function updateDisplayFromInputs() {
    resetAllVisuals();
    if (!isRunning && !isPaused) {
        const h = parseInt(hoursInput.value) || 0;
        const m = parseInt(minutesInput.value) || 0;
        totalSeconds = (h * 3600) + (m * 60);
        updateDisplay();
    }
}

hoursInput.addEventListener('change', updateDisplayFromInputs);
minutesInput.addEventListener('change', updateDisplayFromInputs);

// Handle manual input in the timer display
timeDisplay.addEventListener('focus', () => {
    // If running, pause the timer while typing
    if (isRunning) {
        startBtn.click();
    }
});

timeDisplay.addEventListener('change', () => {
    resetAllVisuals();
    
    totalSeconds = parseDisplayToSeconds();
    
    // Sync back to dropdown inputs
    let h = Math.floor(totalSeconds / 3600);
    let m = Math.floor((totalSeconds % 3600) / 60);
    
    // Cap dropdown sync to valid ranges based on our generated options
    hoursInput.value = h > 99 ? 99 : h;
    minutesInput.value = m > 59 ? 59 : m;
    
    updateDisplay();
});

updateDisplayFromInputs();
