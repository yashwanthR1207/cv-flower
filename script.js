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
    // Typical values: closed fist ~1.2, fully open hand ~2.6
    let openness = (ratio - 1.2) / (2.6 - 1.2);
    return Math.max(0, Math.min(1, openness));
}

function drawElegantRose(ctx, x, y, maxRadius, bloom, growth, time) {
    if (growth < 0.01) return;
    
    ctx.save();
    
    // swaying animation
    let sway = Math.sin(time * 0.001) * 0.08 * growth;
    
    // anchor at bottom of the center
    ctx.translate(x, y + 250 * (1 - growth*0.4));
    ctx.rotate(sway);
    
    ctx.scale(growth, growth);
    
    // Define the 5 flowers
    const flowers = [
        { bx: 0, by: 0, cx: 0, cy: -100, fx: 0, fy: -280, delay: 0.0, scale: 1.1, angle: 0 },
        { bx: 0, by: -100, cx: -60, cy: -150, fx: -130, fy: -210, delay: 0.2, scale: 0.85, angle: -0.5 },
        { bx: 0, by: -130, cx: 70, cy: -180, fx: 140, fy: -240, delay: 0.3, scale: 0.9, angle: 0.6 },
        { bx: 0, by: -40, cx: -80, cy: -60, fx: -160, fy: -90, delay: 0.5, scale: 0.75, angle: -0.8 },
        { bx: 0, by: -60, cx: 90, cy: -80, fx: 170, fy: -110, delay: 0.4, scale: 0.8, angle: 0.7 }
    ];
    
    // Draw stems
    ctx.strokeStyle = '#4a6352'; // muted green
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    
    // Main stem
    ctx.beginPath();
    ctx.moveTo(0, 150); // goes down off screen
    ctx.quadraticCurveTo(0, -100, 0, -280);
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
        { x: 0, y: -50, angle: -0.8, scale: 1 },
        { x: 0, y: -150, angle: 0.8, scale: 0.9 },
        { x: -65, y: -130, angle: -1.2, scale: 0.7 },
        { x: 70, y: -150, angle: 1.0, scale: 0.8 },
        { x: -85, y: -60, angle: -2.0, scale: 0.8 },
        { x: 95, y: -70, angle: 1.5, scale: 0.7 },
        { x: 0, y: -220, angle: -0.6, scale: 0.85 }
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
}

const hands = new Hands({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});
hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
});
hands.onResults(onResults);

const camera = new Camera(videoElement, {
    onFrame: async () => {
        await hands.send({image: videoElement});
    },
    width: 1280,
    height: 720
});

// Let the UI render before starting the heavy camera request
setTimeout(() => {
    camera.start();
}, 500);
