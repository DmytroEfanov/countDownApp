// burnText.js
window.cancelRealisticBurn = null;

window.startRealisticBurn = async function(element, durationSeconds) {
    if (window.cancelRealisticBurn) {
        window.cancelRealisticBurn();
    }
    
    // Create the rendering canvas
    const renderCanvas = document.createElement('canvas');
    renderCanvas.width = window.innerWidth;
    renderCanvas.height = window.innerHeight;
    renderCanvas.style.position = 'absolute';
    renderCanvas.style.top = '0';
    renderCanvas.style.left = '0';
    renderCanvas.style.zIndex = '100'; // Make sure it renders above everything else
    renderCanvas.style.pointerEvents = 'none';
    
    // First, ensure the element is visible to capture it
    element.style.opacity = '1';
    element.style.visibility = 'visible';
    
    let captureTarget = element;
    let isTempTarget = false;
    
    // html2canvas notoriously fails to render large transparent inputs accurately.
    // So we clone its visual text into a temporary DIV perfectly overlaid.
    if (element.tagName.toLowerCase() === 'input') {
        captureTarget = document.createElement('div');
        captureTarget.textContent = element.value;
        const comp = window.getComputedStyle(element);
        
        captureTarget.style.fontFamily = comp.fontFamily;
        captureTarget.style.fontSize = comp.fontSize;
        captureTarget.style.fontWeight = comp.fontWeight;
        captureTarget.style.letterSpacing = comp.letterSpacing;
        captureTarget.style.color = comp.color;
        captureTarget.style.textAlign = comp.textAlign;
        captureTarget.style.lineHeight = comp.lineHeight;
        captureTarget.style.display = 'flex';
        captureTarget.style.justifyContent = 'center';
        captureTarget.style.alignItems = 'center';
        captureTarget.style.position = 'absolute';
        captureTarget.style.boxSizing = 'border-box';
        
        const rect = element.getBoundingClientRect();
        captureTarget.style.width = rect.width + 'px';
        captureTarget.style.height = rect.height + 'px';
        captureTarget.style.top = rect.top + 'px';
        captureTarget.style.left = rect.left + 'px';
        captureTarget.style.zIndex = '-1000'; // Keep hidden out of way until captured
        
        document.body.appendChild(captureTarget);
    }
    
    try {
        const canvas = await html2canvas(captureTarget, { 
            backgroundColor: null, 
            scale: 1,
            logging: false
        });
        
        if (isTempTarget || captureTarget !== element) {
            document.body.removeChild(captureTarget);
        }
        
        document.body.appendChild(renderCanvas);
        const renderCtx = renderCanvas.getContext('2d');
        
        // Hide original element now that we have the capture
        element.style.opacity = '0';
        
        // Take the rect from the original element to be precise
        const rect = element.getBoundingClientRect();
        const offsetX = rect.left;
        const offsetY = rect.top;
        
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        
        const particles = [];
        // Dynamically calculate step to never exceed roughly ~5,000-10,000 particles
        const step = Math.max(6, Math.floor(Math.max(canvas.width, canvas.height) / 100)); 
        
        // Get pixels
        for (let y = 0; y < canvas.height; y += step) {
            for (let x = 0; x < canvas.width; x += step) {
                const i = (y * canvas.width + x) * 4;
                const alpha = data[i + 3];
                if (alpha > 30) {
                    particles.push({
                        x: offsetX + x,
                        y: offsetY + y,
                        r: data[i],
                        g: data[i + 1],
                        b: data[i + 2],
                        a: alpha / 255,
                        life: 1,
                        isBurning: false,
                        size: step * (Math.random() * 0.4 + 0.8)
                    });
                }
            }
        }
        
        // Add random burn timeline from bottom to top
        particles.forEach(p => {
            const normalizedY = (p.y - offsetY) / canvas.height; // 0 (top) to 1 (bottom)
            const noise = Math.random() * 0.3; // Adds organic roughness
            // Burn starts sooner for higher normalizedY (bottom of text)
            p.burnDelay = (1 - normalizedY + noise) * (durationSeconds * 0.7); 
        });
        
        const startTime = performance.now();
        let isRunning = true;
        
        function draw() {
            if (!isRunning) return;
            renderCtx.clearRect(0, 0, renderCanvas.width, renderCanvas.height);
            
            let aliveCount = 0;
            const elapsedSec = (performance.now() - startTime) / 1000;
            
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                if (p.life <= 0) continue;
                aliveCount++;
                
                if (elapsedSec >= p.burnDelay && !p.isBurning) {
                    p.isBurning = true;
                    // GSAP physically animates the burning particle up into the air
                    gsap.to(p, {
                        x: p.x + (Math.random() - 0.5) * 60,
                        y: p.y - 150 - Math.random() * 200, 
                        life: 0,
                        duration: 1.5 + Math.random() * 2,
                        ease: "power2.in"
                    });
                }
                
                if (!p.isBurning) {
                    renderCtx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${p.a})`;
                    renderCtx.fillRect(p.x, p.y, p.size, p.size);
                } else {
                    // Realistic fire simulation colors based on life span
                    let r, g, b;
                    if (p.life > 0.6) {
                        r = 255; g = 200 + Math.random()*55; b = 100; // Bright hot core
                    } else if (p.life > 0.3) {
                        r = 255; g = 100; b = 0; // Orange flames
                    } else {
                        r = 30; g = 30; b = 30; // Ash
                    }
                    renderCtx.globalAlpha = p.life;
                    renderCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
                    renderCtx.fillRect(p.x, p.y, p.size * (1 + (1-p.life)), p.size * (1 + (1-p.life)));
                    renderCtx.globalAlpha = 1;
                }
            }
            
            if (aliveCount > 0) {
                requestAnimationFrame(draw);
            } else {
                isRunning = false;
                if (document.body.contains(renderCanvas)) {
                    document.body.removeChild(renderCanvas);
                }
            }
        }
        
        draw();
        
        window.cancelRealisticBurn = () => {
            isRunning = false;
            gsap.killTweensOf(particles);
            if (document.body.contains(renderCanvas)) {
                document.body.removeChild(renderCanvas);
            }
            element.style.opacity = '1';
            window.cancelRealisticBurn = null;
        };
        
    } catch (err) {
        console.error("html2canvas failed", err);
        // Fallback
        element.style.opacity = '1';
    }
};
