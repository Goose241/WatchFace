import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "watchface-wff", "res", "drawable-nodpi");
fs.mkdirSync(outDir, { recursive: true });

const CHROME_PATHS = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];
const chromeExe = CHROME_PATHS.find((p) => fs.existsSync(p));
if (!chromeExe) {
  throw new Error("Chrome or Edge not found for headless canvas asset rendering.");
}

const RENDER_HTML = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;background:transparent;">
<script>
const PRESETS = {
  midnight: {
    bgCenter: "#0f172b", bgMid: "#080d1a", bgEdge: "#040710",
    weaveLight: "rgba(30, 49, 86, 0.42)", weaveDark: "rgba(4, 7, 16, 0.72)",
    glowA: "rgba(0, 217, 255, 0.08)", glowB: "rgba(255, 42, 133, 0.07)",
    rimStroke: "rgba(0, 217, 255, 0.24)",
    majorTick: "#eef4ff", majorTick12: "#00d9ff", minorTick: "#3e557c",
    numeral: "#eef4ff",
    powerTriangle: "#ff2a85", powerLabel: "#93a7c8", powerTickEmpty: "#1d2e52",
    dayBg: "#16223d", dayBorder: "#29416e", dateBg: "#eef4ff",
    digital: "#00d9ff", powerNum: "#00d9ff", dayText: "#cedbf0", dateText: "#070b17",
    stepsNum: "#cedbf0", stepsLabel: "#93a7c8",
    secondHand: "#ff2a85", secondGlow: "rgba(255, 42, 133, 0.36)", hubCore: "#00d9ff",
    powerMode: "neon_spectrum"
  },
  cyan: {
    bgCenter: "#0f172b", bgMid: "#080d1a", bgEdge: "#040710",
    weaveLight: "rgba(30, 49, 86, 0.40)", weaveDark: "rgba(4, 7, 16, 0.72)",
    glowA: "rgba(0, 217, 255, 0.10)", glowB: "rgba(59, 130, 246, 0.06)",
    rimStroke: "rgba(0, 217, 255, 0.25)",
    majorTick: "#eef4ff", majorTick12: "#00d9ff", minorTick: "#3b82f6",
    numeral: "#eef4ff",
    powerTriangle: "#ff2a85", powerLabel: "#93a7c8", powerTickEmpty: "#1d2e52",
    dayBg: "#16223d", dayBorder: "#1e3156", dateBg: "#eef4ff",
    digital: "#00d9ff", powerNum: "#00d9ff", dayText: "#cedbf0", dateText: "#070b17",
    stepsNum: "#cedbf0", stepsLabel: "#93a7c8",
    secondHand: "#00d9ff", secondGlow: "rgba(0, 217, 255, 0.35)", hubCore: "#00d9ff",
    powerMode: "solid", powerTickFill: "#00d9ff"
  },
  spectrum: {
    bgCenter: "#111b33", bgMid: "#080d1a", bgEdge: "#050814",
    weaveLight: "rgba(38, 59, 102, 0.42)", weaveDark: "rgba(4, 7, 16, 0.72)",
    glowA: "rgba(0, 217, 255, 0.13)", glowB: "rgba(255, 42, 133, 0.12)",
    rimStroke: "rgba(255, 42, 133, 0.25)",
    majorTick: "#eef4ff", majorTick12: "#00d9ff", minorTick: "#3e557c",
    numeral: "#eef4ff",
    powerTriangle: "#ff2a85", powerLabel: "#93a7c8", powerTickEmpty: "#1d2e52",
    dayBg: "#16223d", dayBorder: "#29416e", dateBg: "#ff2a85",
    digital: "#00d9ff", powerNum: "#00d9ff", dayText: "#eef4ff", dateText: "#ffffff",
    stepsNum: "#eef4ff", stepsLabel: "#ff85bc",
    secondHand: "#ff2a85", secondGlow: "rgba(255, 42, 133, 0.40)", hubCore: "#ff2a85",
    powerMode: "neon_spectrum"
  },
  chiefs_red_white: {
    bgCenter: "#3a0710", bgMid: "#1e0408", bgEdge: "#0c0204",
    weaveLight: "rgba(227, 24, 55, 0.30)", weaveDark: "rgba(12, 2, 4, 0.78)",
    glowA: "rgba(227, 24, 55, 0.18)", glowB: "rgba(255, 184, 28, 0.10)",
    rimStroke: "rgba(227, 24, 55, 0.55)",
    majorTick: "#ffffff", majorTick12: "#ffb81c", minorTick: "#9c3343",
    numeral: "#ffffff",
    powerTriangle: "#e31837", powerLabel: "#f3c7ce", powerTickEmpty: "#4a121b",
    dayBg: "#520a16", dayBorder: "#e31837", dateBg: "#ffffff",
    digital: "#ffb81c", powerNum: "#ffb81c", dayText: "#ffffff", dateText: "#a80f27",
    stepsNum: "#ffffff", stepsLabel: "#ffb81c",
    secondHand: "#e31837", secondGlow: "rgba(227, 24, 55, 0.55)", hubCore: "#ffb81c",
    powerMode: "chiefs_gold_red"
  },
  chiefs_white_red: {
    bgCenter: "#1b1d24", bgMid: "#111217", bgEdge: "#07080b",
    weaveLight: "rgba(255, 255, 255, 0.14)", weaveDark: "rgba(5, 6, 8, 0.78)",
    glowA: "rgba(255, 255, 255, 0.08)", glowB: "rgba(227, 24, 55, 0.14)",
    rimStroke: "rgba(255, 255, 255, 0.42)",
    majorTick: "#ffffff", majorTick12: "#e31837", minorTick: "#7b808c",
    numeral: "#ffffff",
    powerTriangle: "#ffb81c", powerLabel: "#c8cdd6", powerTickEmpty: "#353842",
    dayBg: "#252830", dayBorder: "#ffffff", dateBg: "#e31837",
    digital: "#e31837", powerNum: "#ffffff", dayText: "#ffffff", dateText: "#ffffff",
    stepsNum: "#ffffff", stepsLabel: "#ffb81c",
    secondHand: "#ffb81c", secondGlow: "rgba(255, 184, 28, 0.45)", hubCore: "#e31837",
    powerMode: "chiefs_gold_red"
  },
  chiefs_red_red: {
    bgCenter: "#5a0916", bgMid: "#36050d", bgEdge: "#180205",
    weaveLight: "rgba(227, 24, 55, 0.44)", weaveDark: "rgba(24, 2, 5, 0.74)",
    glowA: "rgba(227, 24, 55, 0.28)", glowB: "rgba(255, 184, 28, 0.12)",
    rimStroke: "rgba(255, 184, 28, 0.48)",
    majorTick: "#ffffff", majorTick12: "#ffb81c", minorTick: "#c23b50",
    numeral: "#ffffff",
    powerTriangle: "#ffffff", powerLabel: "#ffd6dc", powerTickEmpty: "#661220",
    dayBg: "#690c1b", dayBorder: "#ffb81c", dateBg: "#e31837",
    digital: "#ffb81c", powerNum: "#ffb81c", dayText: "#ffffff", dateText: "#ffffff",
    stepsNum: "#ffffff", stepsLabel: "#ffb81c",
    secondHand: "#ffb81c", secondGlow: "rgba(255, 184, 28, 0.48)", hubCore: "#e31837",
    powerMode: "solid", powerTickFill: "#ffb81c"
  },
  chiefs_white_white: {
    bgCenter: "#22262f", bgMid: "#14171e", bgEdge: "#080a0f",
    weaveLight: "rgba(255, 255, 255, 0.18)", weaveDark: "rgba(8, 10, 15, 0.72)",
    glowA: "rgba(255, 255, 255, 0.12)", glowB: "rgba(255, 184, 28, 0.08)",
    rimStroke: "rgba(255, 255, 255, 0.62)",
    majorTick: "#ffffff", majorTick12: "#e31837", minorTick: "#949ca8",
    numeral: "#ffffff",
    powerTriangle: "#e31837", powerLabel: "#d8dde6", powerTickEmpty: "#3a3f4a",
    dayBg: "#2a2f3a", dayBorder: "#ffffff", dateBg: "#ffffff",
    digital: "#ffffff", powerNum: "#ffffff", dayText: "#ffffff", dateText: "#14171e",
    stepsNum: "#ffffff", stepsLabel: "#d8dde6",
    secondHand: "#e31837", secondGlow: "rgba(227, 24, 55, 0.45)", hubCore: "#ffb81c",
    powerMode: "chiefs_white_red"
  }
};

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function drawRoundedRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function createWeavePattern(ctx, p) {
  const pat = makeCanvas(10, 10);
  const pctx = pat.getContext("2d");
  pctx.fillStyle = p.weaveLight;
  pctx.fillRect(1, 1, 3.4, 1.8);
  pctx.fillRect(6, 6, 3.4, 1.8);
  pctx.fillStyle = p.weaveDark;
  pctx.fillRect(6, 1, 3.4, 1.8);
  pctx.fillRect(1, 6, 3.4, 1.8);
  return ctx.createPattern(pat, "repeat");
}

function interpRGB(stops, t) {
  const u = Math.max(0, Math.min(1, t));
  const a = u < 0.5 ? stops[0] : stops[1];
  const b = u < 0.5 ? stops[1] : stops[2];
  const f = u < 0.5 ? u * 2 : (u - 0.5) * 2;
  return \`rgb(\${Math.round(a[0]+(b[0]-a[0])*f)},\${Math.round(a[1]+(b[1]-a[1])*f)},\${Math.round(a[2]+(b[2]-a[2])*f)})\`;
}

function powerTickColor(p, t) {
  if (p.powerMode === "neon_spectrum") return interpRGB([[0,217,255],[59,130,246],[255,42,133]], t);
  if (p.powerMode === "chiefs_gold_red") return interpRGB([[227,24,55],[255,184,28],[255,255,255]], t);
  if (p.powerMode === "chiefs_white_red") return interpRGB([[227,24,55],[255,255,255],[255,184,28]], t);
  return p.powerTickFill || "#00d9ff";
}

function drawAnatomicalHeart(c, x, y, scale, color, lineWidth, fillBg) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.strokeStyle = color;
  c.lineWidth = lineWidth / scale;
  c.lineCap = "round";
  c.lineJoin = "round";

  if (fillBg) {
    c.fillStyle = fillBg;
    c.beginPath();
    c.moveTo(-2, -6);
    c.bezierCurveTo(-10, -4, -12, 4, -5, 10);
    c.bezierCurveTo(0, 14, 5, 14, 8, 9);
    c.bezierCurveTo(12, 3, 11, -5, 5, -7);
    c.closePath();
    c.fill();
  }

  // Main ventricular body
  c.beginPath();
  c.moveTo(-7.5, -2.5);
  c.bezierCurveTo(-11.5, 1.5, -9.5, 8.5, -3.5, 11.8);
  c.bezierCurveTo(0.8, 14.2, 4.8, 14.2, 6.8, 11.5);
  c.bezierCurveTo(10.8, 6.5, 10.6, -1.5, 6.2, -5.2);
  c.bezierCurveTo(4.0, -7.0, 0.2, -6.8, -2.2, -5.0);
  c.stroke();

  // Right auricle
  c.beginPath();
  c.moveTo(-7.5, -2.5);
  c.bezierCurveTo(-10.5, -5.5, -9.5, -9.2, -6.2, -9.5);
  c.bezierCurveTo(-4.8, -9.6, -4.2, -8.0, -4.2, -6.2);
  c.stroke();

  // Superior vena cava
  c.beginPath();
  c.moveTo(-6.2, -9.5); c.lineTo(-5.8, -14.2);
  c.moveTo(-3.4, -7.2); c.lineTo(-3.0, -14.2);
  c.stroke();

  // Aortic arch + branches
  c.beginPath();
  c.moveTo(-2.5, -5.2);
  c.bezierCurveTo(-2.6, -13.2, 4.6, -14.0, 5.2, -7.2);
  c.stroke();
  c.beginPath();
  c.moveTo(-0.5, -11.4); c.lineTo(-0.7, -14.4);
  c.moveTo(2.1, -11.4);  c.lineTo(2.6, -14.2);
  c.stroke();

  // Pulmonary artery
  c.beginPath();
  c.moveTo(0.2, -4.5); c.bezierCurveTo(3.2, -7.8, 7.6, -8.5, 10.2, -6.8);
  c.moveTo(2.6, -2.8); c.bezierCurveTo(5.2, -5.0, 8.0, -5.2, 9.8, -4.2);
  c.stroke();

  // Interventricular coronary groove
  c.beginPath();
  c.moveTo(1.2, -1.5); c.bezierCurveTo(0.8, 3.0, -1.2, 6.2, -3.2, 8.5);
  c.moveTo(0.2, 3.2);  c.lineTo(3.4, 5.8);
  c.stroke();
  c.restore();
}

function renderDial(p, isAOD, includeDemoData) {
  const c = makeCanvas(450, 450);
  const ctx = c.getContext("2d");
  const cx = 225, cy = 225, R = 225;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  if (isAOD) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 450, 450);
  } else {
    const bgGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, R);
    bgGrad.addColorStop(0, p.bgCenter);
    bgGrad.addColorStop(0.65, p.bgMid);
    bgGrad.addColorStop(1, p.bgEdge);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 450, 450);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = createWeavePattern(ctx, p);
    ctx.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3);
    ctx.restore();

    const gA = ctx.createRadialGradient(cx - 85, cy - 89, 8, cx - 85, cy - 89, 178);
    gA.addColorStop(0, p.glowA);
    gA.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gA;
    ctx.fillRect(0, 0, 450, 450);

    const gB = ctx.createRadialGradient(cx + 89, cy + 93, 8, cx + 89, cy + 93, 178);
    gB.addColorStop(0, p.glowB);
    gB.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gB;
    ctx.fillRect(0, 0, 450, 450);

    const vig = ctx.createRadialGradient(cx, cy, R * 0.58, cx, cy, R);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(3,5,12,0.72)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, 450, 450);

    ctx.beginPath();
    ctx.arc(cx, cy, R - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = p.rimStroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 60 Outer Ticks
  for (let i = 0; i < 60; i++) {
    const isMajor = i % 5 === 0;
    if (isAOD && !isMajor) continue;
    const ang = (i * 6 - 90) * Math.PI / 180;
    const rOuter = R - 10;
    const rInner = isMajor ? rOuter - 16.5 : rOuter - 10;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
    ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
    ctx.lineCap = "round";
    if (isMajor) {
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = isAOD ? "rgba(238,244,255,0.42)" : (i === 0 ? p.majorTick12 : p.majorTick);
    } else {
      ctx.lineWidth = 2.0;
      ctx.strokeStyle = p.minorTick;
    }
    ctx.stroke();
    ctx.restore();
  }

  // Note: Dial numerals are rendered in separate transparent overlay PNGs (numerals_XX.png)
  // so users can resize dial numbers live in Galaxy Wearable without duplicating dial plates.
  if (includeDemoData) {
    ctx.drawImage(renderNumeralsOverlay(48, false), 0, 0);
  }

  // Top POWER static elements: dim track ticks + triangle + POWER label
  if (!isAOD) {
    const tickAngles = [-34, -29.5, -25, -20.5, -16, 16, 20.5, 25, 29.5, 34];
    for (let t = 0; t < tickAngles.length; t++) {
      const a = (tickAngles[t] - 90) * Math.PI / 180;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 87, cy + Math.sin(a) * 87);
      ctx.lineTo(cx + Math.cos(a) * 100, cy + Math.sin(a) * 100);
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.strokeStyle = includeDemoData ? powerTickColor(p, t / 9) : p.powerTickEmpty;
      ctx.stroke();
    }
    ctx.fillStyle = p.powerTriangle;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 77);
    ctx.lineTo(cx - 4.5, cy - 70);
    ctx.lineTo(cx + 4.5, cy - 70);
    ctx.closePath();
    ctx.fill();

    ctx.font = "600 11px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = p.powerLabel;
    ctx.fillText("POWER", cx, cy - 57);
  }

  // Right 3 o'clock Day + Date Aperture frames
  const boxY = cy - 18, boxH = 36, dayX = cx + 50, dayW = 66, dateX = dayX + dayW + 4, dateW = 44;
  drawRoundedRect(ctx, dayX, boxY, dayW, boxH, 5);
  ctx.fillStyle = isAOD ? "#000000" : p.dayBg;
  ctx.fill();
  ctx.strokeStyle = isAOD ? "rgba(238,244,255,0.32)" : p.dayBorder;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  drawRoundedRect(ctx, dateX, boxY, dateW, boxH, 5);
  if (isAOD) {
    ctx.strokeStyle = "rgba(238,244,255,0.42)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = p.dateBg;
    ctx.fill();
  }

  // Optional static demo text & hands for preview.png
  if (includeDemoData) {
    ctx.save();
    ctx.font = "700 21px 'Bahnschrift', 'Segoe UI', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = p.powerNum;
    ctx.fillText("100", cx, cy - 93);

    ctx.font = "700 50px 'Bahnschrift', 'Segoe UI', sans-serif";
    ctx.fillStyle = p.digital;
    ctx.fillText("10:08", 118, cy + 1);

    ctx.font = "600 20px 'Segoe UI', sans-serif";
    ctx.fillStyle = p.dayText;
    ctx.fillText("MON", dayX + dayW / 2, cy + 1);

    ctx.font = "800 22px 'Bahnschrift', 'Segoe UI', sans-serif";
    ctx.fillStyle = p.dateText;
    ctx.fillText("28", dateX + dateW / 2, cy + 1);

    ctx.font = "300 26px 'Segoe UI', sans-serif";
    ctx.fillStyle = p.stepsNum;
    ctx.fillText("3,457", cx, cy + 78);
    ctx.font = "500 15px 'Segoe UI', sans-serif";
    ctx.fillStyle = p.stepsLabel;
    ctx.fillText("Steps", cx, cy + 102);
    ctx.restore();

    // Draw hands at 10:08:06
    const drawLayer = (imgCanvas, deg) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(deg * Math.PI / 180);
      ctx.drawImage(imgCanvas, -imgCanvas.width / 2, -imgCanvas.height / 2);
      ctx.restore();
    };
    drawLayer(renderSkeletonHand(123, 15, 14.5, false), (10 + 8/60) * 30);
    drawLayer(renderSkeletonHand(177, 13.5, 13, false), 8 * 6);
    drawLayer(renderSecondHand(p.secondHand, p.secondGlow, p.bgMid), 6.2 * 6);
    const hub = renderHub(p.hubCore, p.bgMid, false);
    ctx.drawImage(hub, cx - 22, cy - 22);
  }

  ctx.restore();
  return c;
}

function renderNumeralsOverlay(numeralPx, isAOD) {
  const c = makeCanvas(450, 450);
  const ctx = c.getContext("2d");
  const cx = 225, cy = 225;
  const numerals = [
    { h: 12, rot: 0 }, { h: 1, rot: 30 }, { h: 2, rot: 60 },
    { h: 4, rot: -60 }, { h: 5, rot: -30 }, { h: 6, rot: 0 },
    { h: 7, rot: 30 }, { h: 8, rot: 60 }, { h: 10, rot: -60 }, { h: 11, rot: -30 }
  ];
  const numR = 159 + (numeralPx - 37) * 0.22;
  ctx.save();
  ctx.font = \`700 \${numeralPx}px 'Bahnschrift', 'DIN Alternate', 'Roboto Condensed', 'Segoe UI', sans-serif\`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const item of numerals) {
    const ang = (item.h * 30 - 90) * Math.PI / 180;
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * numR, cy + Math.sin(ang) * numR);
    ctx.rotate(item.rot * Math.PI / 180);
    if (!isAOD) {
      ctx.shadowColor = "rgba(0,0,0,0.82)";
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 2.5;
    }
    ctx.fillStyle = isAOD ? "rgba(238,244,255,0.48)" : "#f4f8ff";
    ctx.fillText(String(item.h), 0, 1);
    ctx.restore();
  }
  ctx.restore();
  return c;
}

// 90x450 vertical sprite pointing straight UP (0 degrees = 12 o'clock)
function renderSkeletonHand(length, width, tipLen, isAOD) {
  const c = makeCanvas(90, 450);
  const ctx = c.getContext("2d");
  const cx = 45, cy = 225;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 2); // +X points UP toward 12 o'clock

  if (!isAOD) {
    ctx.shadowColor = "rgba(0,0,0,0.72)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
  }
  ctx.beginPath();
  ctx.moveTo(11, -3.1);
  ctx.lineTo(29, -width / 2);
  ctx.lineTo(length - tipLen, -width / 2);
  ctx.lineTo(length, 0);
  ctx.lineTo(length - tipLen, width / 2);
  ctx.lineTo(29, width / 2);
  ctx.lineTo(11, 3.1);
  ctx.closePath();
  ctx.fillStyle = isAOD ? "rgba(238,244,255,0.65)" : "#eef4ff";
  ctx.fill();

  ctx.shadowColor = "transparent";
  const pad = 3.4;
  ctx.beginPath();
  ctx.moveTo(32, -(width / 2 - pad));
  ctx.lineTo(length - tipLen - 4, -(width / 2 - pad));
  ctx.lineTo(length - tipLen + 3.2, 0);
  ctx.lineTo(length - tipLen - 4, width / 2 - pad);
  ctx.lineTo(32, width / 2 - pad);
  ctx.closePath();
  ctx.fillStyle = isAOD ? "#000000" : "#080d1a";
  ctx.fill();
  ctx.restore();
  return c;
}

function renderSecondHand(color, glow, fillBg) {
  const c = makeCanvas(90, 450);
  const ctx = c.getContext("2d");
  const cx = 45, cy = 225;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 2); // +X points UP (tip), -X points DOWN (heart tail)
  ctx.shadowColor = glow;
  ctx.shadowBlur = 8;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(-44, 0);
  ctx.lineTo(198, 0);
  ctx.stroke();

  ctx.save();
  ctx.translate(-57, 0);
  ctx.rotate(Math.PI / 2);
  drawAnatomicalHeart(ctx, 0, 0, 0.98, color, 2.0, fillBg);
  ctx.restore();

  ctx.restore();
  return c;
}

function renderHub(coreColor, midBg, isAOD) {
  const c = makeCanvas(44, 44);
  const ctx = c.getContext("2d");
  const cx = 22, cy = 22;

  ctx.beginPath();
  ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
  ctx.fillStyle = isAOD ? "rgba(238,244,255,0.65)" : "#eef4ff";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 7.6, 0, Math.PI * 2);
  ctx.fillStyle = isAOD ? "#000000" : midBg;
  ctx.fill();

  if (!isAOD) {
    ctx.beginPath();
    ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = coreColor;
    ctx.fill();
  }
  return c;
}

function renderLauncherIcon() {
  const preview = renderDial(PRESETS.midnight, false, true);
  const c = makeCanvas(192, 192);
  const ctx = c.getContext("2d");
  ctx.drawImage(preview, 0, 0, 192, 192);
  return c;
}

function renderOptionIcon(title, subtitle, bgA, bgB, ringStops, titleColor, subColor, accentDots) {
  const c = makeCanvas(160, 160);
  const ctx = c.getContext("2d");
  const cx = 80, cy = 80, r = 74;

  // Inner circle fill
  const bg = ctx.createRadialGradient(cx, cy - 12, 8, cx, cy, r);
  bg.addColorStop(0, bgA);
  bg.addColorStop(1, bgB);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();

  // Vibrant gradient outer ring
  const ring = ctx.createLinearGradient(12, 12, 148, 148);
  ringStops.forEach(([pos, col]) => ring.addColorStop(pos, col));
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.strokeStyle = ring;
  ctx.lineWidth = 8;
  ctx.stroke();

  // Color swatch dots along top arc
  const dotSpacing = 18;
  const startX = cx - ((accentDots.length - 1) * dotSpacing) / 2;
  accentDots.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(startX + i * dotSpacing, 44, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  // Main label
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 30px 'Bahnschrift', 'Segoe UI', sans-serif";
  ctx.fillStyle = titleColor;
  ctx.fillText(title, cx, 84);

  // Subtitle
  ctx.font = "700 15px 'Segoe UI', sans-serif";
  ctx.fillStyle = subColor;
  ctx.fillText(subtitle, cx, 114);

  return c;
}

async function saveCanvas(name, canvas) {
  const dataUrl = canvas.toDataURL("image/png");
  const res = await fetch("/save?name=" + encodeURIComponent(name), {
    method: "POST",
    body: dataUrl
  });
  if (!res.ok) throw new Error("Failed saving " + name);
}

(async () => {
  try {
    // 7 themed dial plates
    for (const [key, preset] of Object.entries(PRESETS)) {
      await saveCanvas("dial_" + key + ".png", renderDial(preset, false, false));
    }
    // AOD dial
    await saveCanvas("dial_aod.png", renderDial(PRESETS.midnight, true, false));

    // Skeletonized Hour & Minute hands (Active + AOD)
    await saveCanvas("hand_hour.png", renderSkeletonHand(123, 15, 14.5, false));
    await saveCanvas("hand_hour_aod.png", renderSkeletonHand(123, 15, 14.5, true));
    await saveCanvas("hand_minute.png", renderSkeletonHand(177, 13.5, 13, false));
    await saveCanvas("hand_minute_aod.png", renderSkeletonHand(177, 13.5, 13, true));

    // 4 Second hands with anatomical heart counterweight
    await saveCanvas("hand_second_magenta.png", renderSecondHand("#ff2a85", "rgba(255,42,133,0.38)", "#080d1a"));
    await saveCanvas("hand_second_cyan.png", renderSecondHand("#00d9ff", "rgba(0,217,255,0.38)", "#080d1a"));
    await saveCanvas("hand_second_red.png", renderSecondHand("#e31837", "rgba(227,24,55,0.52)", "#1e0408"));
    await saveCanvas("hand_second_gold.png", renderSecondHand("#ffb81c", "rgba(255,184,28,0.48)", "#14171e"));

    // Center hubs
    await saveCanvas("hub_cyan.png", renderHub("#00d9ff", "#080d1a", false));
    await saveCanvas("hub_magenta.png", renderHub("#ff2a85", "#080d1a", false));
    await saveCanvas("hub_gold.png", renderHub("#ffb81c", "#1e0408", false));
    await saveCanvas("hub_red.png", renderHub("#e31837", "#111217", false));
    await saveCanvas("hub_aod.png", renderHub("#00d9ff", "#000000", true));

    // Preview + App launcher icon
    await saveCanvas("preview.png", renderDial(PRESETS.midnight, false, true));
    await saveCanvas("ic_launcher.png", renderLauncherIcon());

    // Galaxy Wearable Customize circular option icons
    await saveCanvas(
      "opt_midnight.png",
      renderOptionIcon("NEON", "MIDNIGHT", "#16223d", "#070b17", [[0, "#00d9ff"], [0.5, "#3b82f6"], [1, "#ff2a85"]], "#eef4ff", "#00d9ff", ["#00d9ff", "#3b82f6", "#ff2a85"])
    );
    await saveCanvas(
      "opt_cyan.png",
      renderOptionIcon("CYAN", "FOCUS", "#132645", "#070b17", [[0, "#4de8ff"], [0.6, "#00d9ff"], [1, "#3b82f6"]], "#00d9ff", "#cedbf0", ["#00d9ff", "#3b82f6", "#eef4ff"])
    );
    await saveCanvas(
      "opt_spectrum.png",
      renderOptionIcon("SPEC", "MAGENTA", "#1c1233", "#070b17", [[0, "#00d9ff"], [0.5, "#ff2a85"], [1, "#ff85bc"]], "#ff85bc", "#00d9ff", ["#00d9ff", "#ff2a85", "#ff85bc"])
    );
    await saveCanvas(
      "opt_chiefs.png",
      renderOptionIcon("KC", "CHIEFS", "#5a0916", "#180205", [[0, "#e31837"], [0.55, "#ffb81c"], [1, "#ffffff"]], "#ffb81c", "#ffffff", ["#e31837", "#ffb81c", "#ffffff"])
    );

    // Selectable Dial Numeral Overlays (Active + AOD)
    for (const sz of [37, 42, 45, 48, 51]) {
      await saveCanvas(\`numerals_\${sz}.png\`, renderNumeralsOverlay(sz, false));
      await saveCanvas(\`numerals_aod_\${sz}.png\`, renderNumeralsOverlay(sz, true));
      await saveCanvas(
        \`opt_num_\${sz}.png\`,
        renderOptionIcon(String(sz), "DIAL PX", "#16223d", "#070b17", [[0, "#eef4ff"], [0.6, "#3b82f6"], [1, "#00d9ff"]], "#eef4ff", "#93a7c8", ["#eef4ff"])
      );
    }

    // Selectable Digital Clock Size Badges
    for (const sz of [40, 44, 47, 50, 52]) {
      await saveCanvas(
        \`opt_digi_\${sz}.png\`,
        renderOptionIcon(String(sz), "TIME PX", "#0f172b", "#070b17", [[0, "#00d9ff"], [0.5, "#3b82f6"], [1, "#ff2a85"]], "#00d9ff", "#cedbf0", ["#00d9ff"])
      );
    }

    await fetch("/done", { method: "POST" });
  } catch (err) {
    await fetch("/error", { method: "POST", body: String(err) });
  }
})();
</script>
</body>
</html>`;

let savedCount = 0;
let resolveDone, rejectDone;
const donePromise = new Promise((res, rej) => {
  resolveDone = res;
  rejectDone = rej;
});

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://127.0.0.1");
  if (req.method === "GET" && u.pathname === "/render.html") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(RENDER_HTML);
    return;
  }
  if (req.method === "POST" && u.pathname === "/save") {
    const name = path.basename(u.searchParams.get("name") || "");
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const dataUrl = Buffer.concat(chunks).toString("utf8");
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
      const buf = Buffer.from(base64, "base64");
      const dest = path.join(outDir, name);
      fs.writeFileSync(dest, buf);
      savedCount++;
      console.log(`Saved ${name} (${(buf.length / 1024).toFixed(1)} KB)`);
      res.writeHead(200);
      res.end("ok");
    });
    return;
  }
  if (req.method === "POST" && u.pathname === "/done") {
    res.writeHead(200);
    res.end("ok");
    resolveDone();
    return;
  }
  if (req.method === "POST" && u.pathname === "/error") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      res.writeHead(500);
      res.end("err");
      rejectDone(new Error(Buffer.concat(chunks).toString("utf8")));
    });
    return;
  }
  res.writeHead(404);
  res.end("not found");
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const userDataDir = path.join(os.tmpdir(), `watchface-chrome-render-${Date.now()}`);
fs.mkdirSync(userDataDir, { recursive: true });

const chrome = spawn(
  chromeExe,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-extensions",
    `--user-data-dir=${userDataDir}`,
    `http://127.0.0.1:${port}/render.html`,
  ],
  { stdio: "ignore" }
);

const timer = setTimeout(() => rejectDone(new Error("Timed out rendering watch assets")), 25000);
try {
  await donePromise;
  console.log(`All ${savedCount} watch face assets rendered cleanly to ${outDir}`);
} finally {
  clearTimeout(timer);
  chrome.kill();
  server.close();
  try {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  } catch {
    // Chrome may hold temp profile lock briefly on Windows
  }
}
