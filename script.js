// State
let isDarkMode = false;
const themeToggle = document.getElementById('theme-toggle');

themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    isDarkMode = document.body.classList.contains('dark-mode');
    themeToggle.innerText = isDarkMode ? '☀️' : '🌙';
    redrawAll();
});

window.addEventListener('load', () => {
    setTimeout(() => {
        document.getElementById('loader').style.opacity = '0';
        setTimeout(() => document.getElementById('loader').style.display = 'none', 600);
    }, 1200);
});

// Theory Data
const theoryData = {
    'line-coding': `<strong>Line Coding</strong> converts a digital sequence (bits) to a digital signal.<br><br>• <b>NRZ-L (Non-Return-to-Zero Level):</b> Positive voltage means '0', negative voltage means '1' (or vice versa). Signal doesn't return to zero.<br>• <b>NRZ-I (Non-Return-to-Zero Invert):</b> Signal inversion represents a '1'. No inversion represents a '0'.<br>• <b>Manchester:</b> Transition happens at the middle of every bit. A High-to-Low transition indicates a '0', Low-to-High indicates a '1'. Provides synchronization.<br>• <b>AMI (Alternate Mark Inversion):</b> A '0' is represented by zero voltage. A '1' is represented by alternating positive and negative voltages.`,
    'error-detect': `<strong>Error Detection</strong> adds redundancy to check for transmission errors.<br><br>• <b>Parity Check:</b> A single bit is added to ensure the total number of 1s in the data is Even (Even Parity) or Odd (Odd Parity). It detects single-bit errors.<br>• <b>CRC (Cyclic Redundancy Check):</b> Uses binary polynomial division. The data is appended with zeroes and divided by a predetermined Divisor. The remainder is attached to the transmitted data. If the receiver's division results in a non-zero remainder, an error occurred.`,
    'multiplexing': `<strong>Time Division Multiplexing (TDM)</strong> merges multiple low-rate channels into one high-rate channel by assigning a fixed time slot to each channel.<br><br>In synchronous TDM, if a channel has no data to send, its assigned time slot is left empty. The simulator visualizes the multiplexer cycling through input buffers to create continuous frames.`,
    'modulation': `<strong>Digital-to-Analog Modulation</strong> shifts characteristics of a carrier wave to encode binary data.<br><br>• <b>ASK (Amplitude Shift Keying):</b> Amplitude of the carrier varies (e.g., high amplitude for '1', low or zero for '0').<br>• <b>FSK (Frequency Shift Keying):</b> The frequency of the carrier changes between two values representing '0' and '1'.<br>• <b>PSK (Phase Shift Keying):</b> The phase of the carrier is shifted (e.g., by 180 degrees) when a '1' is encountered, while '0' maintains the original phase.`
};

document.querySelectorAll('.info-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-theory');
        document.getElementById('modal-text').innerHTML = theoryData[key] || '';
        document.getElementById('theory-modal').style.display = 'block';
    });
});

document.querySelector('.close-btn').addEventListener('click', () => {
    document.getElementById('theory-modal').style.display = 'none';
});

// Canvas Setup Utilities
function drawGrid(ctx, w, h) {
    ctx.strokeStyle = isDarkMode ? '#334155' : '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 0; y <= h; y += 40) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
}

function drawAxes(ctx, w, h, yOffset) {
    ctx.strokeStyle = isDarkMode ? '#9ca3af' : '#4b5563';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, yOffset); ctx.lineTo(w - 20, yOffset); // X axis
    ctx.moveTo(40, 20); ctx.lineTo(40, h - 20); // Y axis
    ctx.stroke();

    // Arrows
    ctx.fillStyle = isDarkMode ? '#9ca3af' : '#4b5563';
    ctx.beginPath(); ctx.moveTo(w - 20, yOffset - 5); ctx.lineTo(w - 10, yOffset); ctx.lineTo(w - 20, yOffset + 5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(35, 20); ctx.lineTo(40, 10); ctx.lineTo(45, 20); ctx.fill();

    ctx.font = "14px Inter";
    ctx.fillText("Time ➔", w - 70, yOffset - 15);
    ctx.fillText("Amp", 10, 20);
}

function drawLabels(ctx, bits, startX, bitWidth, h) {
    ctx.fillStyle = isDarkMode ? '#64748b' : '#94a3b8';
    ctx.strokeStyle = isDarkMode ? '#334155' : '#e2e8f0';
    ctx.font = "16px Inter";
    ctx.textAlign = "center";
    ctx.lineWidth = 1;
    for (let i = 0; i < bits.length; i++) {
        let x = startX + i * bitWidth;
        ctx.beginPath();
        ctx.setLineDash([5, 5]);
        ctx.moveTo(x, 20); ctx.lineTo(x, h - 20);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = isDarkMode ? '#e2e8f0' : '#1e293b';
        ctx.fillText(bits[i], x + bitWidth / 2, h - 10);
    }
}

// Helpers
const isValidBinary = str => /^[01]+$/.test(str);
const showError = msg => alert("Error: " + msg);

// Global Redraw for Theme Toggling
let currentLCState = null;
let currentModState = null;
function redrawAll() {
    if (currentLCState) {
        let canvas = document.getElementById('lc-canvas');
        let ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawGrid(ctx, canvas.width, canvas.height);
        drawAxes(ctx, canvas.width, canvas.height, canvas.height / 2);
        startLineCodingAnimation(currentLCState.bits, currentLCState.scheme, true);
    }
    if (currentModState) {
        let canvas = document.getElementById('mod-canvas');
        let ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawGrid(ctx, canvas.width, canvas.height);
        drawAxes(ctx, canvas.width, canvas.height, canvas.height / 2);
        startModulationAnimation(currentModState.bits, currentModState.scheme, true);
    }
}

/* =======================================
   1. LINE CODING
======================================= */
let lcAnimId;
let lcPaued = false;

document.getElementById('lc-simulate').addEventListener('click', () => {
    const bits = document.getElementById('lc-input').value.trim();
    const scheme = document.getElementById('lc-scheme').value;
    if (!bits || !isValidBinary(bits)) return showError("Please enter valid binary data (0s and 1s only).");
    currentLCState = { bits, scheme };
    lcPaued = false;
    document.getElementById('lc-playpause').innerText = '⏸ Pause';
    startLineCodingAnimation(bits, scheme, false);
});

document.getElementById('lc-scheme').addEventListener('change', () => {
    if (document.getElementById('lc-input').value.trim() !== '') {
        document.getElementById('lc-simulate').click();
    }
});

function startLineCodingAnimation(bits, scheme, instant) {
    cancelAnimationFrame(lcAnimId);
    const canvas = document.getElementById('lc-canvas');
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const yOffset = h / 2;
    const bitWidth = 50;
    const startX = 40;
    const amp = 80;

    let t = 0;
    let maxT = bits.length * bitWidth;
    let speed = parseInt(document.getElementById('lc-speed').value) * 1.5;
    if (instant) t = maxT + speed; // Jump to end for theme toggle

    let points = [];
    if (scheme === 'NRZ-L') points = getNRZL(bits, startX, bitWidth, yOffset, amp);
    else if (scheme === 'NRZ-I') points = getNRZI(bits, startX, bitWidth, yOffset, amp);
    else if (scheme === 'Manchester') points = getManchester(bits, startX, bitWidth, yOffset, amp);
    else if (scheme === 'AMI') points = getAMI(bits, startX, bitWidth, yOffset, amp);

    let expObj = document.getElementById('lc-explanation');
    if (!instant) expObj.innerText = `Simulating ${scheme} Line Coding\nStep 1: Constructing Waveform...`;

    function animate() {
        if (!lcPaued || instant) {
            ctx.clearRect(0, 0, w, h);
            drawGrid(ctx, w, h);
            drawAxes(ctx, w, h, yOffset);
            drawLabels(ctx, bits, startX, bitWidth, h);

            ctx.strokeStyle = '#2563eb';
            ctx.lineWidth = 3;
            ctx.lineJoin = 'round';

            ctx.beginPath();
            if (points.length > 0) {
                ctx.moveTo(points[0].x, points[0].y);
                let currentLastY = points[0].y;
                for (let i = 1; i < points.length; i++) {
                    if (points[i].x <= startX + t) {
                        ctx.lineTo(points[i].x, points[i].y);
                        currentLastY = points[i].y;
                    } else break;
                }
                if (startX + t <= startX + maxT) {
                    ctx.lineTo(startX + t, currentLastY);
                }
                ctx.stroke();
            }
            if (!instant) t += speed;
        }
        if (t <= maxT + speed && !instant) {
            lcAnimId = requestAnimationFrame(animate);
        } else if (!instant) {
            expObj.innerText += `\nStep 2: Simulation Complete.`;
        }
    }
    animate();
}

function getNRZL(bits, startX, bitWidth, yOffset, amp) {
    let pts = [];
    for (let i = 0; i < bits.length; i++) {
        let y = bits[i] === '1' ? yOffset + amp : yOffset - amp;
        if (i > 0) pts.push({ x: startX + i * bitWidth, y: pts[pts.length - 1].y });
        pts.push({ x: startX + i * bitWidth, y: y });
        pts.push({ x: startX + (i + 1) * bitWidth, y: y });
    }
    return pts;
}

function getNRZI(bits, startX, bitWidth, yOffset, amp) {
    let pts = [];
    let currentY = yOffset - amp;
    for (let i = 0; i < bits.length; i++) {
        if (bits[i] === '1') currentY = (currentY === yOffset - amp) ? yOffset + amp : yOffset - amp;
        if (i > 0) pts.push({ x: startX + i * bitWidth, y: pts[pts.length - 1].y });
        pts.push({ x: startX + i * bitWidth, y: currentY });
        pts.push({ x: startX + (i + 1) * bitWidth, y: currentY });
    }
    return pts;
}

function getManchester(bits, startX, bitWidth, yOffset, amp) {
    let pts = [];
    for (let i = 0; i < bits.length; i++) {
        let x1 = startX + i * bitWidth;
        let xMid = x1 + bitWidth / 2;
        let x2 = startX + (i + 1) * bitWidth;
        if (bits[i] === '0') {
            if (i > 0) pts.push({ x: x1, y: yOffset - amp });
            pts.push({ x: x1, y: yOffset - amp }, { x: xMid, y: yOffset - amp });
            pts.push({ x: xMid, y: yOffset + amp }, { x: x2, y: yOffset + amp });
        } else {
            if (i > 0) pts.push({ x: x1, y: yOffset + amp });
            pts.push({ x: x1, y: yOffset + amp }, { x: xMid, y: yOffset + amp });
            pts.push({ x: xMid, y: yOffset - amp }, { x: x2, y: yOffset - amp });
        }
    }
    return pts;
}

function getAMI(bits, startX, bitWidth, yOffset, amp) {
    let pts = [];
    let lastOne = yOffset + amp;
    for (let i = 0; i < bits.length; i++) {
        let y = yOffset;
        if (bits[i] === '1') {
            y = (lastOne === yOffset - amp) ? yOffset + amp : yOffset - amp;
            lastOne = y;
        }
        if (i > 0) pts.push({ x: startX + i * bitWidth, y: pts[pts.length - 1].y });
        pts.push({ x: startX + i * bitWidth, y: y });
        pts.push({ x: startX + (i + 1) * bitWidth, y: y });
    }
    return pts;
}

document.getElementById('lc-reset').addEventListener('click', () => {
    cancelAnimationFrame(lcAnimId);
    let canvas = document.getElementById('lc-canvas');
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    document.getElementById('lc-input').value = '';
    document.getElementById('lc-explanation').innerText = 'Waiting for input...';
    currentLCState = null;
});
document.getElementById('lc-download').addEventListener('click', () => {
    let a = document.createElement('a');
    a.download = 'LineCoding.png';
    a.href = document.getElementById('lc-canvas').toDataURL('image/png');
    a.click();
});
document.getElementById('lc-playpause').addEventListener('click', (e) => {
    lcPaued = !lcPaued;
    e.target.innerText = lcPaued ? '▶ Play' : '⏸ Pause';
});

/* =======================================
   2. ERROR DETECTION
======================================= */
let edCurrentData = "";
let edHasError = false;

document.getElementById('ed-type').addEventListener('change', (e) => {
    document.getElementById('ed-parity-options').style.display = e.target.value === 'parity' ? 'inline' : 'none';
    document.getElementById('ed-crc-options').style.display = e.target.value === 'crc' ? 'inline' : 'none';
});

document.getElementById('ed-simulate').addEventListener('click', () => {
    const input = document.getElementById('ed-input').value.trim();
    if (!input || !isValidBinary(input)) return showError("Invalid binary data.");
    edCurrentData = input;
    edHasError = false;
    runErrorDetection();
});

document.getElementById('ed-error-btn').addEventListener('click', () => {
    if (!edCurrentData) return showError("Simulate the data first before adding an error.");
    edHasError = true;
    runErrorDetection();
});

document.getElementById('ed-reset').addEventListener('click', () => {
    document.getElementById('ed-input').value = "";
    document.getElementById('ed-steps').innerHTML = "Steps will appear here...";
    let res = document.getElementById('ed-result');
    res.innerHTML = "Result: N/A";
    res.style.color = "";
    edCurrentData = "";
    edHasError = false;
});

function runErrorDetection() {
    let steps = document.getElementById('ed-steps');
    let result = document.getElementById('ed-result');
    let scheme = document.getElementById('ed-type').value;

    let html = `> Original Data: <strong>${edCurrentData}</strong>\n`;

    let activeData = edCurrentData;
    let errIdx = -1;
    if (edHasError) {
        errIdx = Math.floor(Math.random() * edCurrentData.length);
        let arr = activeData.split('');
        arr[errIdx] = arr[errIdx] === '1' ? '0' : '1';
        activeData = arr.join('');
        html += `> Intercepting Transmission... Fliping bit at index ${errIdx}\n`;
    }

    if (scheme === 'parity') {
        let pType = document.getElementById('ed-parity-type').value;
        let ones = (edCurrentData.match(/1/g) || []).length;
        let pBit = (pType === 'even') ? (ones % 2 !== 0 ? '1' : '0') : (ones % 2 === 0 ? '1' : '0');

        html += `> Calculating ${pType} parity bit...\n`;
        html += `> Sender adds Parity Bit: <span class="bit-box parity-bit">${pBit}</span>\n\n`;

        let txData = activeData + pBit;
        let renderBits = txData.split('').map((b, i) => {
            if (edHasError && i === errIdx) return `<span class="bit-box error-bit">${b}</span>`;
            if (i === txData.length - 1) return `<span class="bit-box parity-bit">${b}</span>`;
            return `<span class="bit-box">${b}</span>`;
        }).join('');

        html += `Transmitted Data Stream:\n${renderBits}\n\n`;

        let rxOnes = (txData.match(/1/g) || []).length;
        html += `> Receiver counts 1s: ${rxOnes}\n`;

        let valid = (pType === 'even' && rxOnes % 2 === 0) || (pType === 'odd' && rxOnes % 2 !== 0);
        steps.innerHTML = html.replace(/\n/g, '<br>');

        if (valid) {
            result.innerHTML = "✔ No Error Detected";
            result.style.color = "var(--success-color)";
            result.style.borderColor = "var(--success-color)";
        } else {
            result.innerHTML = "❌ Error Detected! Parity matching failed.";
            result.style.color = "var(--danger-color)";
            result.style.borderColor = "var(--danger-color)";
        }
    } else {
        // CRC
        let div = document.getElementById('ed-divisor').value.trim();
        if (!div || !isValidBinary(div) || div.length < 2) return showError("Valid CRC divisor required (length > 1).");

        html += `> Sender Divisor: <strong>${div}</strong>\n`;
        let pad = "0".repeat(div.length - 1);
        let appData = edCurrentData + pad;
        html += `> Appending ${div.length - 1} zeroes: <strong>${appData}</strong>\n`;

        function crc(data, div) {
            let msg = data.split('');
            for (let i = 0; i <= msg.length - div.length; i++) {
                if (msg[i] === '1') {
                    for (let j = 0; j < div.length; j++) msg[i + j] = msg[i + j] === div[j] ? '0' : '1';
                }
            }
            return msg.slice(-(div.length - 1)).join('');
        }

        let rem = crc(appData, div);
        html += `> Sender Remainder (CRC Checksum): <span class="bit-box parity-bit" style="width:auto;padding:0 8px">${rem}</span>\n\n`;

        let txData = activeData + rem;
        let renderBits = txData.split('').map((b, i) => {
            if (edHasError && i === errIdx) return `<span class="bit-box error-bit">${b}</span>`;
            return `<span class="bit-box">${b}</span>`;
        }).join('');

        html += `Transmitted Data Stream:\n${renderBits}\n\n`;

        let rxRem = crc(txData, div);
        html += `> Receiver divides txData by Divisor...\n`;
        html += `> Receiver Remainder: <strong>${rxRem}</strong>\n`;
        steps.innerHTML = html.replace(/\n/g, '<br>');

        if (rxRem.includes('1')) {
            result.innerHTML = "❌ Error Detected! CRC remainder is non-zero.";
            result.style.color = "var(--danger-color)";
            result.style.borderColor = "var(--danger-color)";
        } else {
            result.innerHTML = "✔ No Error Detected";
            result.style.color = "var(--success-color)";
            result.style.borderColor = "var(--success-color)";
        }
    }
}

/* =======================================
   3. MULTIPLEXING
======================================= */
document.getElementById('tdm-channels').addEventListener('change', (e) => {
    let c = parseInt(e.target.value);
    for (let i = 1; i <= 4; i++) {
        document.getElementById('tdm-ch' + i).style.display = i <= c ? 'inline-block' : 'none';
    }
});

let tdmTimeoutX;
document.getElementById('tdm-simulate').addEventListener('click', () => {
    clearTimeout(tdmTimeoutX);
    let numC = parseInt(document.getElementById('tdm-channels').value);
    let inputs = [];
    let maxL = 0;
    for (let i = 1; i <= numC; i++) {
        let val = document.getElementById('tdm-ch' + i).value.trim();
        if (val && !isValidBinary(val)) return showError("Ch " + i + " has invalid binary data.");
        inputs.push(val || "");
        if (val.length > maxL) maxL = val.length;
    }

    const canvas = document.getElementById('tdm-canvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
    ctx.font = "bold 16px Inter";

    // Draw buffers
    for (let i = 0; i < numC; i++) {
        ctx.fillStyle = isDarkMode ? '#f1f5f9' : '#0f172a';
        ctx.fillText(`Ch ${i + 1}:`, 10, 50 + i * 60);
        for (let j = 0; j < inputs[i].length; j++) {
            ctx.fillStyle = colors[i];
            ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = 4;
            ctx.fillRect(80 + j * 35, 30 + i * 60, 28, 28);
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#fff';
            ctx.fillText(inputs[i][j], 88 + j * 35, 50 + i * 60);
        }
    }

    // Mux Unit
    ctx.fillStyle = isDarkMode ? '#475569' : '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(280, 20); ctx.lineTo(340, 40);
    ctx.lineTo(340, numC * 60); ctx.lineTo(280, numC * 60 + 20);
    ctx.fill();
    ctx.fillStyle = isDarkMode ? '#f8fafc' : '#0f172a';
    ctx.fillText("MUX", 295, (numC * 60) / 2 + 25);

    // Stream logic
    let output = [];
    for (let j = 0; j < maxL; j++) {
        for (let i = 0; i < numC; i++) {
            if (inputs[i][j] !== undefined) {
                output.push({ b: inputs[i][j], c: colors[i] });
            } else {
                output.push({ b: "-", c: '#64748b' }); // empty slot sync TDM
            }
        }
    }

    let t = 0;
    let expMsg = "> Initializing Multiplexer...\n> Framing data slots:\n";
    function tdmAnim() {
        if (t < output.length) {
            let item = output[t];
            ctx.fillStyle = item.c;
            ctx.fillRect(360 + t * 32, (numC * 60) / 2 + 5, 28, 28);
            ctx.fillStyle = '#fff';
            ctx.fillText(item.b, 368 + t * 32, (numC * 60) / 2 + 25);

            expMsg += `[${item.b}] `;
            if ((t + 1) % numC === 0) expMsg += " | ";
            document.getElementById('tdm-explanation').innerText = expMsg;

            t++;
            tdmTimeoutX = setTimeout(tdmAnim, 300);
        } else {
            expMsg += "\n\n> Transmission Sequence Complete.";
            document.getElementById('tdm-explanation').innerText = expMsg;
        }
    }
    tdmAnim();
});

document.getElementById('tdm-reset').addEventListener('click', () => {
    clearTimeout(tdmTimeoutX);
    let canvas = document.getElementById('tdm-canvas');
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    document.getElementById('tdm-explanation').innerText = 'Waiting for simulation...';
});


/* =======================================
   4. MODULATION
======================================= */
let modAnimId;

document.getElementById('mod-simulate').addEventListener('click', () => {
    let bits = document.getElementById('mod-input').value.trim();
    let scheme = document.getElementById('mod-scheme').value;
    if (!bits || !isValidBinary(bits)) return showError("Please enter valid binary data.");
    currentModState = { bits, scheme };
    startModulationAnimation(bits, scheme, false);
});

document.getElementById('mod-scheme').addEventListener('change', () => {
    if (document.getElementById('mod-input').value.trim() !== '') {
        document.getElementById('mod-simulate').click();
    }
});

function startModulationAnimation(bits, scheme, instant) {
    cancelAnimationFrame(modAnimId);
    let canvas = document.getElementById('mod-canvas');
    let ctx = canvas.getContext('2d');
    let w = canvas.width, h = canvas.height;
    let yOffset = h / 2;
    let bitWidth = 80;
    let startX = 40;

    let t = 0;
    let speed = parseInt(document.getElementById('mod-speed').value) * 2;
    let maxT = bits.length * bitWidth;
    if (instant) t = maxT + speed;

    let expObj = document.getElementById('mod-explanation');
    if (!instant) expObj.innerText = `Simulating ${scheme} Digital to Analog Modulation\nStep 1: Generating Carrier Wave...`;

    function animate() {
        ctx.clearRect(0, 0, w, h);
        drawGrid(ctx, w, h);
        drawAxes(ctx, w, h, yOffset);
        drawLabels(ctx, bits, startX, bitWidth, h);

        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();

        for (let x = 0; x <= t; x++) {
            if (x > maxT) break;
            let currentBitIdx = Math.floor(x / bitWidth);
            if (currentBitIdx >= bits.length) break;
            let bit = bits[currentBitIdx];

            let y = yOffset;
            let timePos = x / bitWidth;

            if (scheme === 'ASK') {
                let amp = bit === '1' ? 70 : 0;
                y = yOffset - amp * Math.sin(timePos * Math.PI * 4);
            } else if (scheme === 'FSK') {
                let freq = bit === '1' ? 8 : 2;
                y = yOffset - 70 * Math.sin(timePos * Math.PI * freq);
            } else if (scheme === 'PSK') {
                let phase = bit === '1' ? 0 : Math.PI;
                y = yOffset - 70 * Math.sin(timePos * Math.PI * 4 + phase);
            }

            if (x === 0) ctx.moveTo(startX + x, y);
            else ctx.lineTo(startX + x, y);
        }
        ctx.stroke();

        if (!instant) t += speed;
        if (t <= maxT + speed && !instant) {
            modAnimId = requestAnimationFrame(animate);
        } else if (!instant) {
            expObj.innerText += `\nStep 2: Signal Modulation Complete.`;
        }
    }
    animate();
}

document.getElementById('mod-reset').addEventListener('click', () => {
    cancelAnimationFrame(modAnimId);
    let canvas = document.getElementById('mod-canvas');
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    document.getElementById('mod-input').value = "";
    document.getElementById('mod-explanation').innerText = "Waiting for input...";
    currentModState = null;
});

document.getElementById('mod-download').addEventListener('click', () => {
    let a = document.createElement('a');
    a.download = 'Modulation.png';
    a.href = document.getElementById('mod-canvas').toDataURL('image/png');
    a.click();
});

// Shortcuts logic
document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    let k = e.key.toLowerCase();

    if (k === 'd') return themeToggle.click();

    // Find section centered in screen
    let centers = Array.from(document.querySelectorAll('.section')).map(s => {
        let rect = s.getBoundingClientRect();
        return { id: s.id, dist: Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2) };
    });
    centers.sort((a, b) => a.dist - b.dist);
    let active = centers[0].id;

    if (k === 's') {
        if (active === 'line-coding') document.getElementById('lc-simulate').click();
        if (active === 'error-detect') document.getElementById('ed-simulate').click();
        if (active === 'multiplexing') document.getElementById('tdm-simulate').click();
        if (active === 'modulation') document.getElementById('mod-simulate').click();
    }
    if (k === 'r') {
        if (active === 'line-coding') document.getElementById('lc-reset').click();
        if (active === 'error-detect') document.getElementById('ed-reset').click();
        if (active === 'multiplexing') document.getElementById('tdm-reset').click();
        if (active === 'modulation') document.getElementById('mod-reset').click();
    }
});
