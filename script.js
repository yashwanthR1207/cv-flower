const videoElement = document.getElementById('input_video');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const loadingElement = document.getElementById('loading');

const growthBar = document.getElementById('growth-bar');
const bloomBar = document.getElementById('bloom-bar');

let targetGrowth = 0.0;
let currentGrowth = 0.0;
let targetBloom = 0.0;
let currentBloom = 0.0;

function lerp(start, end, amt) {
  return (1 - amt) * start + amt * end;
}

function getHandOpenness(landmarks, aspect) {
    const wrist = landmarks[0];
    const indexBase = landmarks[5];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];
    const pinkyTip = landmarks[20];
    
    function dist(p1, p2) {
        return Math.hypot((p1.x - p2.x) * aspect, p1.y - p2.y);
    }

    const palmDist = dist(indexBase, wrist);
    if (palmDist === 0) return 0;
    
    let tipDist = 0;
    const tips = [indexTip, middleTip, ringTip, pinkyTip];
    tips.forEach(tip => {
        tipDist += dist(tip, wrist);
    });
    tipDist /= 4;
    
    const ratio = tipDist / palmDist;
    // Tweaked for better accuracy (reaches fully open/closed more reliably)
    let openness = (ratio - 1.1) / (2.4 - 1.1);
    return Math.max(0, Math.min(1, openness));
}

function drawElegantRose(ctx, x, y, maxRadius, bloom, growth, time) {
    if (growth < 0.01) return;
    
    ctx.save();
    
    // swaying animation
    let sway = Math.sin(time * 0.001) * 0.06 * growth;
    
    // anchor near the bottom of the screen to allow full-screen growth
    ctx.translate(x, y + y * 0.85);
    ctx.rotate(sway);
    
    // Massively scale up to fill the screen
    let baseScale = 2.4;
    ctx.scale(growth * baseScale, growth * baseScale);
    
    // Define the flowers (more of them)
    const flowers = [
        // Main top
        { bx: 0, by: 0, cx: 0, cy: -100, fx: 0, fy: -350, delay: 0.0, scale: 1.3, angle: 0 },
        // Top cluster
        { bx: 0, by: -150, cx: -70, cy: -200, fx: -150, fy: -270, delay: 0.1, scale: 1.0, angle: -0.4 },
        { bx: 0, by: -180, cx: 80, cy: -220, fx: 160, fy: -290, delay: 0.15, scale: 1.1, angle: 0.5 },
        // Mid cluster
        { bx: 0, by: -80, cx: -100, cy: -100, fx: -190, fy: -140, delay: 0.3, scale: 0.9, angle: -0.7 },
        { bx: 0, by: -110, cx: 120, cy: -120, fx: 210, fy: -170, delay: 0.35, scale: 0.95, angle: 0.8 },
        // Lower cluster
        { bx: 0, by: -30, cx: -130, cy: -30, fx: -220, fy: -40, delay: 0.5, scale: 0.8, angle: -1.0 },
        { bx: 0, by: -50, cx: 150, cy: -40, fx: 250, fy: -60, delay: 0.55, scale: 0.85, angle: 1.1 },
        // Extra mini branches
        { bx: 0, by: -240, cx: -40, cy: -270, fx: -80, fy: -310, delay: 0.2, scale: 0.7, angle: -0.3 },
        { bx: 0, by: -260, cx: 50, cy: -290, fx: 90, fy: -330, delay: 0.25, scale: 0.75, angle: 0.4 },
        // Dense filler flowers
        { bx: 0, by: -200, cx: -90, cy: -240, fx: -180, fy: -220, delay: 0.18, scale: 0.8, angle: -0.6 },
        { bx: 0, by: -190, cx: 100, cy: -230, fx: 190, fy: -210, delay: 0.22, scale: 0.85, angle: 0.7 },
        { bx: 0, by: -140, cx: -30, cy: -160, fx: -60, fy: -200, delay: 0.32, scale: 0.65, angle: -0.2 }
    ];
    
    // Draw stems
    ctx.strokeStyle = '#4a6352'; // muted green
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    
    // Main stem
    ctx.beginPath();
    ctx.moveTo(0, 100); // base
    ctx.quadraticCurveTo(0, -100, 0, -350);
    ctx.stroke();
    
    // Branches
    for (let f of flowers) {
        if (f === flowers[0]) continue;
        ctx.beginPath();
        ctx.moveTo(f.bx, f.by);
        ctx.quadraticCurveTo(f.cx, f.cy, f.fx, f.fy);
        ctx.lineWidth = 6 * f.scale;
        ctx.stroke();
    }
    
    // Draw leaves
    const leaves = [
        { x: 0, y: -40, angle: -0.8, scale: 1.2 },
        { x: 0, y: -160, angle: 0.8, scale: 1.1 },
        { x: -80, y: -120, angle: -1.2, scale: 0.9 },
        { x: 90, y: -140, angle: 1.0, scale: 0.95 },
        { x: -120, y: -60, angle: -2.0, scale: 0.8 },
        { x: 140, y: -70, angle: 1.5, scale: 0.85 },
        { x: 0, y: -260, angle: -0.6, scale: 1.0 },
        { x: 40, y: -220, angle: 1.2, scale: 0.8 },
        { x: -50, y: -200, angle: -1.0, scale: 0.9 },
        { x: -160, y: -100, angle: -1.5, scale: 0.7 },
        { x: 180, y: -120, angle: 1.3, scale: 0.75 },
        // 5 new leaves added
        { x: -30, y: -100, angle: -0.9, scale: 1.0 },
        { x: 50, y: -80, angle: 1.1, scale: 1.1 },
        { x: -110, y: -160, angle: -1.4, scale: 0.85 },
        { x: 130, y: -190, angle: 1.4, scale: 0.8 },
        { x: -20, y: -290, angle: -0.7, scale: 0.95 }
    ];
    
    for (let l of leaves) {
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.angle + Math.sin(time*0.002 + l.y)*0.05);
        drawSimpleLeaf(ctx, l.scale * growth);
        ctx.restore();
    }
    
    // Draw Flowers
    for (let f of flowers) {
        let fBloom = Math.max(0, (bloom - f.delay) / (1 - f.delay));
        if (fBloom > 0) {
            ctx.save();
            ctx.translate(f.fx, f.fy);
            ctx.rotate(f.angle + Math.sin(time*0.0015 + f.fx)*0.1);
            drawSimpleFlower(ctx, fBloom, f.scale);
            ctx.restore();
        }
    }
    
    ctx.restore();
}

function drawSimpleLeaf(ctx, scale) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.fillStyle = '#5c7a65';
    
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-25, -10, -25, -50, 0, -80);
    ctx.bezierCurveTo(25, -50, 25, -10, 0, 0);
    ctx.fill();
    
    ctx.strokeStyle = '#3e5244';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-3, -40, 0, -75);
    ctx.stroke();
    ctx.restore();
}

function drawSimpleFlower(ctx, bloom, scale) {
    ctx.save();
    // easeOut cubic for bloom
    let easeBloom = 1 - Math.pow(1 - bloom, 3);
    ctx.scale(scale * easeBloom, scale * easeBloom);
    
    const numPetals = 6;
    const petalColor = '#eb9887';
    
    // Draw Petals
    for (let i = 0; i < numPetals; i++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 / numPetals) * i);
        
        ctx.fillStyle = petalColor;
        ctx.shadowBlur = 4;
        ctx.shadowColor = 'rgba(0,0,0,0.15)';
        
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(30, -20, 30, -75, 0, -85);
        ctx.bezierCurveTo(-30, -75, -30, -20, 0, 0);
        ctx.fill();
        
        // Petal veins
        ctx.strokeStyle = 'rgba(200, 100, 100, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(0, -65);
        ctx.moveTo(-6, -20);
        ctx.lineTo(-12, -55);
        ctx.moveTo(6, -20);
        ctx.lineTo(12, -55);
        ctx.stroke();
        
        ctx.restore();
    }
    
    // Outer center ring
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#e0aa53';
    ctx.fill();
    
    // Inner center dark
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#332314';
    ctx.fill();
    
    // Pollen dots
    ctx.fillStyle = '#f5c678';
    for (let i=0; i<15; i++) {
        let ang = (Math.PI*2/15) * i;
        let rad = 4 + Math.random() * 6;
        ctx.beginPath();
        ctx.arc(Math.cos(ang)*rad, Math.sin(ang)*rad, 1.5, 0, Math.PI*2);
        ctx.fill();
    }
    
    ctx.restore();
}

function drawMagicalHeart(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    
    // Heart beats!
    let pulse = 1 + Math.sin(time * 0.01) * 0.15;
    ctx.scale(pulse, pulse);
    
    ctx.shadowBlur = 30;
    ctx.shadowColor = '#ff2a5f';
    ctx.fillStyle = '#ff2a5f';
    
    // Standard bezier heart path
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.bezierCurveTo(0, -45, -45, -45, -45, -15);
    ctx.bezierCurveTo(-45, 15, 0, 45, 0, 60);
    ctx.bezierCurveTo(0, 45, 45, 15, 45, -15);
    ctx.bezierCurveTo(45, -45, 0, -45, 0, -15);
    ctx.fill();
    
    // Inner glowing core
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#fff';
    ctx.fillStyle = 'rgba(255, 200, 220, 0.9)';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.bezierCurveTo(0, -30, -25, -30, -25, -10);
    ctx.bezierCurveTo(-25, 10, 0, 30, 0, 40);
    ctx.bezierCurveTo(0, 30, 25, 10, 25, -10);
    ctx.bezierCurveTo(25, -30, 0, -30, 0, -10);
    ctx.fill();
    
    // Sparkles
    for(let i=0; i<5; i++) {
        let sx = Math.sin(time * 0.005 + i) * 60;
        let sy = Math.cos(time * 0.003 + i) * 60 - 20;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(sx, sy, 2 + Math.random()*2, 0, Math.PI*2);
        ctx.fill();
    }
    
    ctx.restore();
}

function onResults(results) {
    if (loadingElement.style.display !== 'none') {
        loadingElement.style.display = 'none';
    }

    if (canvasElement.width !== window.innerWidth || canvasElement.height !== window.innerHeight) {
        canvasElement.width = window.innerWidth;
        canvasElement.height = window.innerHeight;
    }

    const ctx = canvasCtx;
    ctx.save();
    
    // Draw mirrored video
    ctx.translate(canvasElement.width, 0);
    ctx.scale(-1, 1);
    
    const videoRatio = results.image.width / results.image.height;
    const windowRatio = canvasElement.width / canvasElement.height;
    
    let drawWidth, drawHeight, offsetX, offsetY;
    if (windowRatio > videoRatio) {
        drawWidth = canvasElement.width;
        drawHeight = canvasElement.width / videoRatio;
        offsetX = 0;
        offsetY = (canvasElement.height - drawHeight) / 2;
    } else {
        drawWidth = canvasElement.height * videoRatio;
        drawHeight = canvasElement.height;
        offsetX = (canvasElement.width - drawWidth) / 2;
        offsetY = 0;
    }
    
    ctx.drawImage(results.image, offsetX, offsetY, drawWidth, drawHeight);
    
    // Atmospheric dark vignette overlay for aesthetics
    let gradient = ctx.createRadialGradient(
        canvasElement.width/2, canvasElement.height/2, 0,
        canvasElement.width/2, canvasElement.height/2, canvasElement.width
    );
    gradient.addColorStop(0, 'rgba(10, 10, 10, 0.4)');
    gradient.addColorStop(1, 'rgba(5, 5, 5, 0.85)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasElement.width, canvasElement.height);
    
    let leftActive = false;
    let rightActive = false;
    const aspect = canvasElement.width / canvasElement.height;
    
    if (results.multiHandLandmarks && results.multiHandedness) {
        for (let i = 0; i < results.multiHandLandmarks.length; i++) {
            const landmarks = results.multiHandLandmarks[i];
            const xPos = landmarks[0].x; 
            const openness = getHandOpenness(landmarks, aspect);
            
            // Camera is mirrored, so xPos > 0.5 is left side of physical user (right side of camera image)
            if (xPos > 0.5) {
                targetGrowth = openness;
                leftActive = true;
                drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {color: 'rgba(46, 204, 113, 0.6)', lineWidth: 3});
                drawLandmarks(ctx, landmarks, {color: '#2ecc71', lineWidth: 1, radius: 4});
            } else {
                targetBloom = openness;
                rightActive = true;
                drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {color: 'rgba(255, 71, 126, 0.6)', lineWidth: 3});
                drawLandmarks(ctx, landmarks, {color: '#ff477e', lineWidth: 1, radius: 4});
            }
        }
    }
    
    ctx.restore(); // Restore context to normal coordinate system for drawing the rose
    
    let isHeart = false;
    let heartX = 0, heartY = 0;
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length === 2) {
        let h1 = results.multiHandLandmarks[0];
        let h2 = results.multiHandLandmarks[1];
        
        // Thumbs touching and index fingers touching
        let thumbDist = Math.hypot(h1[4].x - h2[4].x, h1[4].y - h2[4].y);
        let indexDist = Math.hypot(h1[8].x - h2[8].x, h1[8].y - h2[8].y);
        
        if (thumbDist < 0.12 && indexDist < 0.12) {
            isHeart = true;
            let midXNorm = (h1[4].x + h2[4].x + h1[8].x + h2[8].x) / 4;
            let midYNorm = (h1[4].y + h2[4].y + h1[8].y + h2[8].y) / 4;
            
            let drawMidX = midXNorm * drawWidth;
            heartX = canvasElement.width - (offsetX + drawMidX);
            heartY = offsetY + (midYNorm * drawHeight);
        }
    }
    
    // Decay variables smoothly to 0 if hand is out of frame
    if (!leftActive) targetGrowth = Math.max(0, targetGrowth - 0.015);
    if (!rightActive) targetBloom = Math.max(0, targetBloom - 0.015);
    
    // Smooth interpolation for silky animations
    currentGrowth = lerp(currentGrowth, targetGrowth, 0.1);
    currentBloom = lerp(currentBloom, targetBloom, 0.1);
    
    // Update UI Progress Bars
    growthBar.style.width = `${currentGrowth * 100}%`;
    bloomBar.style.width = `${currentBloom * 100}%`;
    
    // Render the beautiful mathematical rose on top
    const time = performance.now();
    drawElegantRose(canvasCtx, canvasElement.width / 2, canvasElement.height / 2, 120, currentBloom, currentGrowth, time);
    
    // Draw magical heart on top of everything if gesture is detected
    if (isHeart) {
        drawMagicalHeart(canvasCtx, heartX, heartY, time);
    }
}

const hands = new Hands({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});
hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.75,
    minTrackingConfidence: 0.75
});
hands.onResults(onResults);

const camera = new Camera(videoElement, {
    onFrame: async () => {
        await hands.send({image: videoElement});
    },
    width: 1280,
    height: 720
});

// Login Logic
document.getElementById('login-button').addEventListener('click', () => {
    const pwd = document.getElementById('password-input').value;
    if (pwd === '1221') {
        document.getElementById('login-screen').style.opacity = '0';
        setTimeout(() => {
            document.getElementById('login-screen').style.display = 'none';
            // Start camera after login
            camera.start();
        }, 500);
    } else {
        document.getElementById('login-error').style.display = 'block';
    }
});

// Allow pressing Enter to login
document.getElementById('password-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        document.getElementById('login-button').click();
    }
});
