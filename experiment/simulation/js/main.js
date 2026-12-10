// Navigation & Sidebar Toggle
const menuBtn = document.getElementById("menu-btn");
const sidebar = document.getElementById("sidebar");
const menuLinks = document.querySelectorAll(".menu-link");
const contentSections = document.querySelectorAll(".content-section");

menuBtn.addEventListener("click", () => {
  sidebar.classList.toggle("hidden");
});

function showTab(tabId) {
  menuLinks.forEach((link) => {
    link.classList.toggle("active", link.getAttribute("data-tab") === tabId);
  });
  contentSections.forEach((sec) => {
    sec.classList.toggle("active", sec.id === tabId);
  });
}

menuLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const targetTab = link.getAttribute("data-tab");
    showTab(targetTab);
  });
});

// Quiz Grading
function gradeQuiz(type) {
  const q1 = document.querySelector(`input[name="${type}1"]:checked`);
  const q2 = document.querySelector(`input[name="${type}2"]:checked`);
  const scoreEl = document.getElementById(`${type}-score`);

  if (!q1 || !q2) {
    scoreEl.style.color = "#c0392b";
    scoreEl.textContent = "Please select an answer for both questions.";
    return;
  }
  const score = Number(q1.value) + Number(q2.value);
  scoreEl.style.color = "#2b6cb0";
  scoreEl.textContent = `Score: ${score} / 2`;
}

// --- 2D Simulation Logic ---
const Tc = 92;
let wiresConnected = 0;
let isPowerOn = false;
let isFieldOn = false;
let tempK = 300;
let minReachedTemp = 300;
let reachedSuperState = false;
let verifiedReheating = false;
let tick = 0;

const wires = [
  { start: { x: 95, y: 90 }, end: { x: 205, y: 168 }, color: "#d35400", name: "I+ (Current In)" },
  { start: { x: 95, y: 125 }, end: { x: 315, y: 168 }, color: "#2980b9", name: "I- (Current Out)" },
  { start: { x: 95, y: 235 }, end: { x: 235, y: 196 }, color: "#27ae60", name: "V+ (Voltage +)" },
  { start: { x: 95, y: 270 }, end: { x: 285, y: 196 }, color: "#8e44ad", name: "V- (Voltage -)" }
];

const appCanvas = document.getElementById("apparatusCanvas");
const appCtx = appCanvas.getContext("2d");
const graphCanvas = document.getElementById("graphCanvas");
const graphCtx = graphCanvas.getContext("2d");

// Guide Elements
const guidePanel = document.getElementById("guide-panel");
const guideBadge = document.getElementById("guide-step-badge");
const guideTitle = document.getElementById("guide-title");
const guideAction = document.getElementById("guide-action");
const stepEls = [
  document.getElementById("chk-step-1"),
  document.getElementById("chk-step-2"),
  document.getElementById("chk-step-3"),
  document.getElementById("chk-step-4"),
  document.getElementById("chk-step-5")
];

// Control Elements
const btnConnect = document.getElementById("btn-connect");
const btnReset = document.getElementById("btn-reset");
const chkPower = document.getElementById("chk-power");
const chkField = document.getElementById("chk-field");
const rngTemp = document.getElementById("rng-temp");
const lblTemp = document.getElementById("lbl-temp");
const btnCool = document.getElementById("btn-cool");
const btnHeat = document.getElementById("btn-heat");
const lblVolt = document.getElementById("lbl-volt");
const lblRes = document.getElementById("lbl-res");
const lblPhase = document.getElementById("lbl-phase");

function getResistance(T) {
  if (T <= Tc) return 0;
  return parseFloat((0.5 + 0.045 * (T - Tc)).toFixed(3));
}

function updateGuide(activeStepIndex, badgeText, titleText, actionText, isDone = false) {
  guideBadge.textContent = badgeText;
  guideTitle.textContent = titleText;
  guideAction.textContent = actionText;
  guidePanel.classList.toggle("completed", isDone);

  stepEls.forEach((el, idx) => {
    el.classList.remove("done-step", "active-step");
    if (isDone || idx < activeStepIndex) {
      el.classList.add("done-step");
    } else if (idx === activeStepIndex) {
      el.classList.add("active-step");
    }
  });
}

function syncUI() {
  lblTemp.textContent = `${tempK} K`;
  rngTemp.value = tempK;

  // Step 1: Connect all 4 wires
  if (wiresConnected < 4) {
    chkPower.disabled = true;
    chkField.disabled = true;
    rngTemp.disabled = true;
    btnCool.disabled = true;
    btnHeat.disabled = true;
    lblVolt.textContent = "-- mV";
    lblRes.textContent = "-- Ω";
    lblPhase.textContent = "Disconnected";

    updateGuide(
      0,
      "STEP 1 OF 5",
      `Connect Circuit Wire ${wiresConnected + 1} of 4 (${wires[wiresConnected].name})`,
      `Next: Click the pulsing orange terminal on the left apparatus box to connect wire ${wiresConnected + 1}, or click "Connect Wires" to auto-connect all.`
    );
    return;
  }

  chkPower.disabled = false;
  chkField.disabled = false;

  // Step 2: Turn ON DC Current Source
  if (!isPowerOn) {
    rngTemp.disabled = true;
    btnCool.disabled = true;
    btnHeat.disabled = true;
    lblVolt.textContent = "0.00 mV";
    lblRes.textContent = "-- Ω";
    lblPhase.textContent = "Standby";

    updateGuide(
      1,
      "STEP 2 OF 5",
      "Switch ON the DC Constant Current Source",
      'Next: Check the "DC Current Source (10 mA)" box on the right control panel to supply current through the YBCO sample.'
    );
    return;
  }

  // Enable temperature controls once power is ON
  rngTemp.disabled = false;
  btnCool.disabled = false;
  btnHeat.disabled = false;

  if (tempK < minReachedTemp) {
    minReachedTemp = tempK;
  }

  const R = getResistance(tempK);
  const V = (0.01 * R * 1000).toFixed(2);
  lblVolt.textContent = `${V} mV`;
  lblRes.textContent = `${R.toFixed(2)} Ω`;

  // Step 3: Turn ON External Magnetic Field
  if (!isFieldOn) {
    lblPhase.textContent = tempK <= Tc ? "Superconducting (No Field)" : "Normal State";
    updateGuide(
      2,
      "STEP 3 OF 5",
      "Switch ON the External Magnetic Field",
      'Next: Check the "External Magnetic Field" box to turn on the North-South electromagnet and visualize magnetic flux lines.'
    );
    return;
  }

  // Track states for Steps 4 & 5
  if (tempK <= Tc) {
    reachedSuperState = true;
    lblPhase.textContent = "Superconducting";
    updateGuide(
      4,
      "STEP 5 OF 5",
      "Meissner Effect Observed! Now Verify Reversibility",
      'Observe R = 0.00 Ω and symmetrical magnetic flux expulsion around the levitating YBCO pellet. Next: Click "+ Increase Temp" above 92 K to verify normal state recovery.',
      false
    );
  } else {
    lblPhase.textContent = "Normal State";
    if (reachedSuperState) {
      verifiedReheating = true;
      updateGuide(
        5,
        "EXPERIMENT COMPLETE",
        "All Steps Completed Successfully!",
        "Normal resistance and magnetic flux penetration have returned above Tc = 92 K. You can continue exploring temperatures or proceed to the Posttest tab.",
        true
      );
    } else {
      updateGuide(
        3,
        "STEP 4 OF 5",
        "Cool the Sample Below Critical Temperature (Tc = 92 K)",
        'Next: Drag the Temperature slider left or click "- Decrease Temp" until Temperature drops below 92 K.'
      );
    }
  }
}

appCanvas.addEventListener("click", (e) => {
  if (wiresConnected >= 4) return;
  const rect = appCanvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (appCanvas.width / rect.width);
  const y = (e.clientY - rect.top) * (appCanvas.height / rect.height);
  const target = wires[wiresConnected].start;
  if (Math.hypot(x - target.x, y - target.y) < 28) {
    wiresConnected++;
    syncUI();
  }
});

btnConnect.addEventListener("click", () => {
  wiresConnected = 4;
  syncUI();
});

btnReset.addEventListener("click", () => {
  wiresConnected = 0;
  isPowerOn = false;
  isFieldOn = false;
  tempK = 300;
  minReachedTemp = 300;
  reachedSuperState = false;
  verifiedReheating = false;
  chkPower.checked = false;
  chkField.checked = false;
  syncUI();
});

chkPower.addEventListener("change", (e) => {
  isPowerOn = e.target.checked;
  if (isPowerOn) {
    minReachedTemp = tempK;
  }
  syncUI();
});

chkField.addEventListener("change", (e) => {
  isFieldOn = e.target.checked;
  syncUI();
});

rngTemp.addEventListener("input", (e) => {
  tempK = parseInt(e.target.value, 10);
  syncUI();
});

btnCool.addEventListener("click", () => {
  tempK = Math.max(40, tempK - 10);
  syncUI();
});

btnHeat.addEventListener("click", () => {
  tempK = Math.min(300, tempK + 10);
  syncUI();
});

function renderApparatus() {
  appCtx.clearRect(0, 0, appCanvas.width, appCanvas.height);
  const superState = wiresConnected === 4 && isPowerOn && tempK <= Tc;

  // Current Source
  appCtx.fillStyle = "#f4f6f8";
  appCtx.strokeStyle = "#34495e";
  appCtx.lineWidth = 1.5;
  appCtx.fillRect(15, 65, 80, 85);
  appCtx.strokeRect(15, 65, 80, 85);
  appCtx.fillStyle = "#222";
  appCtx.font = "bold 11px Arial";
  appCtx.fillText("DC Source", 24, 84);
  appCtx.font = "11px Arial";
  appCtx.fillText(isPowerOn ? "10 mA ON" : "OFF", 28, 114);

  // Voltmeter
  appCtx.fillStyle = "#f4f6f8";
  appCtx.fillRect(15, 210, 80, 85);
  appCtx.strokeRect(15, 210, 80, 85);
  appCtx.fillStyle = "#222";
  appCtx.font = "bold 11px Arial";
  appCtx.fillText("Voltmeter", 26, 229);
  appCtx.font = "11px Arial";
  const vVal = wiresConnected === 4 && isPowerOn ? `${(10 * getResistance(tempK)).toFixed(2)} mV` : "0.00 mV";
  appCtx.fillText(vVal, 26, 258);

  // Magnet Poles (Centered at x = 260)
  appCtx.fillStyle = "#d9534f";
  appCtx.fillRect(200, 22, 120, 28);
  appCtx.fillStyle = "#fff";
  appCtx.font = "bold 12px Arial";
  appCtx.fillText("NORTH POLE", 221, 40);

  appCtx.fillStyle = "#2b6cb0";
  appCtx.fillRect(200, 310, 120, 28);
  appCtx.fillStyle = "#fff";
  appCtx.fillText("SOUTH POLE", 221, 328);

  // Cryostat
  appCtx.strokeStyle = "#888";
  appCtx.strokeRect(170, 74, 180, 212);
  appCtx.fillStyle = superState ? "rgba(0, 153, 230, 0.06)" : "rgba(0,0,0,0.02)";
  appCtx.fillRect(170, 74, 180, 212);
  appCtx.fillStyle = "#555";
  appCtx.font = "11px Arial";
  appCtx.fillText(`Cryostat (${tempK} K)`, 212, 90);

  // YBCO Pellet (Centered at px = 260)
  const px = 260;
  const lift = superState && isFieldOn ? -12 : 0;
  const py = 182 + lift;

  appCtx.fillStyle = superState ? "#0099e6" : "#7f8c8d";
  appCtx.strokeStyle = "#2c3e50";
  appCtx.fillRect(px - 58, py - 12, 116, 24);
  appCtx.strokeRect(px - 58, py - 12, 116, 24);
  appCtx.fillStyle = "#fff";
  appCtx.font = "bold 11px Arial";
  appCtx.fillText(superState ? "YBCO (Superconducting)" : "YBCO Sample", px - 52, py + 4);

  // Symmetrical Magnetic Field Lines
  if (isFieldOn) {
    drawFieldLines(px, py, superState);
  }

  // Wires
  wires.forEach((w, i) => {
    appCtx.fillStyle = i < wiresConnected ? w.color : "#bbb";
    appCtx.beginPath();
    appCtx.arc(w.start.x, w.start.y, 4.5, 0, Math.PI * 2);
    appCtx.arc(w.end.x, w.end.y + lift, 4.5, 0, Math.PI * 2);
    appCtx.fill();

    if (i < wiresConnected) {
      appCtx.strokeStyle = w.color;
      appCtx.lineWidth = 2;
      appCtx.beginPath();
      appCtx.moveTo(w.start.x, w.start.y);
      appCtx.bezierCurveTo(w.start.x + 55, w.start.y, w.end.x - 35, w.end.y + lift, w.end.x, w.end.y + lift);
      appCtx.stroke();
    }
  });

  if (wiresConnected < 4) {
    const t = wires[wiresConnected].start;
    appCtx.strokeStyle = "#f37021";
    appCtx.lineWidth = 2;
    appCtx.beginPath();
    appCtx.arc(t.x, t.y, 8 + Math.sin(tick * 0.14) * 3, 0, Math.PI * 2);
    appCtx.stroke();
  }
}

function drawFieldLines(cx, cy, expel) {
  appCtx.strokeStyle = "#e74c3c";
  appCtx.lineWidth = 1.5;

  // 8 perfectly symmetrical offsets around cx = 260 (4 left, 4 right)
  const offsets = [-49, -35, -21, -7, 7, 21, 35, 49];
  const halfWidth = 65;
  const halfHeight = 36;

  offsets.forEach((offset) => {
    const x0 = cx + offset;
    const side = Math.sign(offset);
    const rank = Math.abs(offset) / 49;

    appCtx.beginPath();
    for (let y = 50; y <= 310; y += 2) {
      let x = x0;
      if (expel) {
        const dy = Math.abs(y - cy);
        if (dy < halfHeight) {
          const bell = Math.cos((dy / halfHeight) * (Math.PI / 2));
          const targetX = cx + side * (halfWidth + rank * 22);
          x = x0 + (targetX - x0) * (bell * bell);
        }
      }
      if (y === 50) appCtx.moveTo(x, y);
      else appCtx.lineTo(x, y);
    }
    appCtx.stroke();
  });
}

function renderGraph() {
  const w = graphCanvas.width;
  const h = graphCanvas.height;
  graphCtx.clearRect(0, 0, w, h);

  const pL = 40, pB = 26, pT = 14, pR = 14;
  const pw = w - pL - pR;
  const ph = h - pT - pB;

  // Axes
  graphCtx.strokeStyle = "#333";
  graphCtx.lineWidth = 1.2;
  graphCtx.beginPath();
  graphCtx.moveTo(pL, pT);
  graphCtx.lineTo(pL, h - pB);
  graphCtx.lineTo(w - pR, h - pB);
  graphCtx.stroke();

  graphCtx.fillStyle = "#333";
  graphCtx.font = "11px Arial";
  graphCtx.fillText("R (Ω)", 6, pT + 8);
  graphCtx.fillText("Temperature T (K)", w / 2 - 36, h - 5);

  // Critical Temperature Dashed Line
  const tcX = pL + ((Tc - 40) / 260) * pw;
  graphCtx.strokeStyle = "#0099e6";
  graphCtx.setLineDash([4, 4]);
  graphCtx.beginPath();
  graphCtx.moveTo(tcX, pT);
  graphCtx.lineTo(tcX, h - pB);
  graphCtx.stroke();
  graphCtx.setLineDash([]);
  graphCtx.fillStyle = "#0077b6";
  graphCtx.fillText("Tc=92K", tcX - 18, pT + 10);

  // Full faint theoretical guide curve (40 K to 300 K)
  graphCtx.strokeStyle = "#e0e0e0";
  graphCtx.lineWidth = 1.5;
  graphCtx.beginPath();
  for (let t = 40; t <= 300; t += 1) {
    const px = pL + ((t - 40) / 260) * pw;
    const py = h - pB - (getResistance(t) / 10.5) * ph;
    if (t === 40) graphCtx.moveTo(px, py);
    else graphCtx.lineTo(px, py);
  }
  graphCtx.stroke();

  // Single crisp traced orange line from minReachedTemp up to 300 K
  if (wiresConnected === 4 && isPowerOn) {
    graphCtx.strokeStyle = "#f37021";
    graphCtx.lineWidth = 2;
    graphCtx.beginPath();
    for (let t = minReachedTemp; t <= 300; t += 1) {
      const px = pL + ((t - 40) / 260) * pw;
      const py = h - pB - (getResistance(t) / 10.5) * ph;
      if (t === minReachedTemp) graphCtx.moveTo(px, py);
      else graphCtx.lineTo(px, py);
    }
    graphCtx.stroke();

    // Red dot at current active temperature
    const curR = getResistance(tempK);
    const cx = pL + ((tempK - 40) / 260) * pw;
    const cy = h - pB - (curR / 10.5) * ph;
    graphCtx.fillStyle = "#d9534f";
    graphCtx.beginPath();
    graphCtx.arc(cx, cy, 4, 0, Math.PI * 2);
    graphCtx.fill();
  }
}

function loop() {
  tick++;
  renderApparatus();
  renderGraph();
  requestAnimationFrame(loop);
}

syncUI();
loop();
