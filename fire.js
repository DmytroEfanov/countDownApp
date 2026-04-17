// fire.js
const fireCanvas = document.createElement('canvas');
fireCanvas.id = 'fireCanvas';
document.body.insertBefore(fireCanvas, document.body.firstChild);
const ctx = fireCanvas.getContext('2d');

fireCanvas.style.position = 'absolute';
fireCanvas.style.bottom = '0';
fireCanvas.style.left = '0';
fireCanvas.style.width = '100vw';
fireCanvas.style.height = '100vh';
fireCanvas.style.zIndex = '1';
fireCanvas.style.pointerEvents = 'none';

window.fireActive = false;
let particles = [];
let fireIntensity = 0;
let requestID;
const particleCount = 60; // Extra low count for max performance (fixes lag)

function resizeFire() {
    fireCanvas.width = window.innerWidth;
    fireCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeFire);
resizeFire();

class FireParticle {
    constructor() {
        this.reset(true);
    }
    
    reset(initial = false) {
        this.x = Math.random() * fireCanvas.width;
        this.y = fireCanvas.height + (initial ? Math.random() * 100 : Math.random() * 20 + 20);
        this.radius = Math.random() * 40 + 10;
        this.vx = (Math.random() - 0.5) * 1.5;
        this.vy = -(Math.random() * 5 + 2);
        this.life = 1;
        this.decay = Math.random() * 0.02 + 0.01; 
        
        this.r = 255;
        this.g = Math.floor(Math.random() * 100 + 100);
        this.b = 0;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy * (0.5 + fireIntensity * 0.5);
        this.life -= this.decay;
        this.radius *= 0.96;
        
        if (this.life <= 0 || this.radius <= 0.5 || this.y < -50) {
            this.reset();
        }
    }
    
    draw() {
        if (this.life <= 0.02) return;
        const rad = Math.max(0.1, this.radius * (0.3 + fireIntensity * 0.7));
        const currentG = Math.floor(this.g * this.life);
        const currentAlpha = Math.max(0, this.life * fireIntensity * 0.8);
        
        ctx.beginPath();
        ctx.arc(this.x, this.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${this.r}, ${currentG}, 0, ${currentAlpha})`;
        ctx.fill();
    }
}

for (let i = 0; i < particleCount; i++) {
    particles.push(new FireParticle());
}

function animateFire() {
    if (!window.fireActive) {
        ctx.clearRect(0, 0, fireCanvas.width, fireCanvas.height);
        return;
    }
    
    ctx.clearRect(0, 0, fireCanvas.width, fireCanvas.height);
    
    if (fireIntensity < 1) {
        fireIntensity += 0.002;
    }
    
    for (let p of particles) {
        p.update();
        p.draw();
    }
    
    requestID = requestAnimationFrame(animateFire);
}

window.startFire = function() {
    if (window.fireActive) return;
    window.fireActive = true;
    fireIntensity = 0;
    resizeFire();
    
    for (let p of particles) {
        p.reset(true);
    }
    
    animateFire();
};

window.stopFire = function() {
    window.fireActive = false;
    cancelAnimationFrame(requestID);
    ctx.clearRect(0, 0, fireCanvas.width, fireCanvas.height);
};
