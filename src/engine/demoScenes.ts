import { DemoSceneId } from "../types";

/**
 * Renders 60fps high-contrast procedural demo footage so users immediately see
 * how large digits and symbols capture silhouettes, depth shading, and motion.
 */
export function renderDemoScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: DemoSceneId,
  timeSec: number
): void {
  ctx.save();
  ctx.fillStyle = "#030407";
  ctx.fillRect(0, 0, width, height);

  if (scene === "dancer") {
    drawDancerSilhouette(ctx, width, height, timeSec);
  } else if (scene === "cybercore") {
    drawCyberCore(ctx, width, height, timeSec);
  } else if (scene === "eclipse") {
    drawSolarEclipse(ctx, width, height, timeSec);
  } else {
    drawVisorPortrait(ctx, width, height, timeSec);
  }

  ctx.restore();
}

function drawDancerSilhouette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  const cx = w * 0.5 + Math.sin(t * 0.9) * w * 0.06;
  const cy = h * 0.52;
  const s = Math.min(w, h) * 0.0031;

  // Atmospheric rim spotlight behind subject
  const aura = ctx.createRadialGradient(cx, cy - 25 * s, 20 * s, cx, cy, 240 * s);
  aura.addColorStop(0, "rgba(249, 115, 22, 0.35)");
  aura.addColorStop(0.45, "rgba(56, 189, 248, 0.14)");
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, w, h);

  // Perspective floor ellipse
  ctx.strokeStyle = "rgba(249, 115, 22, 0.55)";
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 150 * s, 145 * s, 26 * s, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Articulated pose angles
  const bounce = Math.abs(Math.sin(t * 3.2)) * -14 * s;
  const torsoTilt = Math.sin(t * 1.6) * 0.16;
  const lArm = -0.8 + Math.sin(t * 3.2) * 0.65;
  const rArm = 0.9 - Math.cos(t * 3.2) * 0.65;
  const lLeg = 0.28 + Math.sin(t * 3.2) * 0.35;
  const rLeg = -0.25 - Math.sin(t * 3.2) * 0.35;

  ctx.translate(cx, cy + bounce);
  ctx.rotate(torsoTilt);

  // Shaded body gradient (orange highlight left, cyan rim right)
  const bodyGrad = ctx.createLinearGradient(-70 * s, -140 * s, 70 * s, 140 * s);
  bodyGrad.addColorStop(0, "#fff7ed");
  bodyGrad.addColorStop(0.35, "#fb923c");
  bodyGrad.addColorStop(0.72, "#f97316");
  bodyGrad.addColorStop(1, "#38bdf8");

  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = "#ffffff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawLimb = (
    x1: number,
    y1: number,
    a1: number,
    len1: number,
    a2: number,
    len2: number,
    thick1: number,
    thick2: number
  ) => {
    const mx = x1 + Math.sin(a1) * len1;
    const my = y1 + Math.cos(a1) * len1;
    const ex = mx + Math.sin(a1 + a2) * len2;
    const ey = my + Math.cos(a1 + a2) * len2;

    ctx.strokeStyle = bodyGrad;
    ctx.lineWidth = thick1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(mx, my);
    ctx.stroke();

    ctx.lineWidth = thick2;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  };

  // Legs
  drawLimb(-18 * s, 38 * s, lLeg, 66 * s, -0.25 + Math.cos(t * 3.2) * 0.25, 62 * s, 26 * s, 20 * s);
  drawLimb(18 * s, 38 * s, rLeg, 66 * s, 0.25 - Math.cos(t * 3.2) * 0.25, 62 * s, 26 * s, 20 * s);

  // Torso (trapezoid silhouette)
  ctx.beginPath();
  ctx.moveTo(-36 * s, -54 * s);
  ctx.lineTo(36 * s, -54 * s);
  ctx.lineTo(24 * s, 44 * s);
  ctx.lineTo(-24 * s, 44 * s);
  ctx.closePath();
  ctx.fill();

  // Arms
  drawLimb(-36 * s, -44 * s, lArm - 1.2, 54 * s, -0.5, 48 * s, 20 * s, 15 * s);
  drawLimb(36 * s, -44 * s, rArm + 1.2, 54 * s, 0.5, 48 * s, 20 * s, 15 * s);

  // Head + visor cut
  ctx.beginPath();
  ctx.arc(0, -86 * s, 27 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#09090b";
  ctx.fillRect(-16 * s, -91 * s, 32 * s, 9 * s);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(-12 * s, -89 * s, 24 * s, 5 * s);
}

function drawCyberCore(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.34;

  // Outer rotating energy rings
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * (0.4 + i * 0.25) * (i % 2 === 0 ? 1 : -1));
    ctx.strokeStyle = i === 0 ? "#f97316" : i === 1 ? "#38bdf8" : "#facc15";
    ctx.lineWidth = r * 0.045;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * (1.05 - i * 0.14), r * (0.42 + i * 0.12), 0, 0.2, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();
  }

  // Shaded 3D cube/octahedron core faces
  const angleY = t * 0.85;
  const angleX = Math.sin(t * 0.55) * 0.55;
  const pts: Array<[number, number, number]> = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ];

  const projected = pts.map(([x, y, z]) => {
    const x1 = x * Math.cos(angleY) - z * Math.sin(angleY);
    const z1 = x * Math.sin(angleY) + z * Math.cos(angleY);
    const y2 = y * Math.cos(angleX) - z1 * Math.sin(angleX);
    const z2 = y * Math.sin(angleX) + z1 * Math.cos(angleX);
    const depth = 3.2 / (4.2 - z2);
    return {
      x: cx + x1 * r * 0.48 * depth,
      y: cy + y2 * r * 0.48 * depth,
      z: z2,
    };
  });

  const faces: Array<[number, number, number, number, string]> = [
    [0, 1, 2, 3, "#ea580c"],
    [4, 5, 6, 7, "#fb923c"],
    [0, 1, 5, 4, "#38bdf8"],
    [2, 3, 7, 6, "#0ea5e9"],
    [0, 3, 7, 4, "#f97316"],
    [1, 2, 6, 5, "#facc15"],
  ];

  const sortedFaces = faces
    .map((f) => ({
      f,
      avgZ: (projected[f[0]].z + projected[f[1]].z + projected[f[2]].z + projected[f[3]].z) / 4,
    }))
    .sort((a, b) => a.avgZ - b.avgZ);

  for (const { f, avgZ } of sortedFaces) {
    const brightness = 0.45 + Math.max(0, (avgZ + 1) * 0.32);
    ctx.globalAlpha = Math.min(1, brightness);
    ctx.fillStyle = f[4];
    ctx.beginPath();
    ctx.moveTo(projected[f[0]].x, projected[f[0]].y);
    ctx.lineTo(projected[f[1]].x, projected[f[1]].y);
    ctx.lineTo(projected[f[2]].x, projected[f[2]].y);
    ctx.lineTo(projected[f[3]].x, projected[f[3]].y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fff7ed";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawSolarEclipse(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.28;

  // Corona
  const corona = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.9);
  corona.addColorStop(0, "#ffffff");
  corona.addColorStop(0.22, "#fb923c");
  corona.addColorStop(0.55, "rgba(249, 115, 22, 0.28)");
  corona.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Sweeping lit sphere crescent
  const lightX = cx + Math.cos(t * 0.9) * r * 0.42;
  const lightY = cy + Math.sin(t * 0.7) * r * 0.32;
  const sphereGrad = ctx.createRadialGradient(lightX, lightY, r * 0.08, cx, cy, r);
  sphereGrad.addColorStop(0, "#ffffff");
  sphereGrad.addColorStop(0.35, "#38bdf8");
  sphereGrad.addColorStop(0.75, "#f97316");
  sphereGrad.addColorStop(1, "#09090b");
  ctx.fillStyle = sphereGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Tilted planetary ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.32 + Math.sin(t * 0.4) * 0.08);
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = r * 0.09;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.68, r * 0.36, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawVisorPortrait(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  const cx = w * 0.5;
  const cy = h * 0.54;
  const s = Math.min(w, h) * 0.0023;
  const turn = Math.sin(t * 0.95) * 18 * s;

  // Key light sweep
  const lx = cx + Math.cos(t * 1.1) * 140 * s;
  const ly = cy - 90 * s;

  // Shoulders / jacket silhouette
  const torsoGrad = ctx.createRadialGradient(lx, ly, 30 * s, cx, cy + 40 * s, 260 * s);
  torsoGrad.addColorStop(0, "#fff7ed");
  torsoGrad.addColorStop(0.45, "#f97316");
  torsoGrad.addColorStop(0.85, "#1e293b");
  torsoGrad.addColorStop(1, "#09090b");

  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 170 * s, h);
  ctx.quadraticCurveTo(cx - 145 * s, cy + 55 * s, cx - 55 * s, cy + 32 * s);
  ctx.lineTo(cx + 55 * s, cy + 32 * s);
  ctx.quadraticCurveTo(cx + 145 * s, cy + 55 * s, cx + 170 * s, h);
  ctx.closePath();
  ctx.fill();

  // Collar lines
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.moveTo(cx - 70 * s, cy + 42 * s);
  ctx.lineTo(cx - 18 * s, cy + 125 * s);
  ctx.lineTo(cx + 18 * s, cy + 125 * s);
  ctx.lineTo(cx + 70 * s, cy + 42 * s);
  ctx.stroke();

  // Neck
  ctx.fillStyle = "#c2410c";
  ctx.fillRect(cx - 28 * s, cy - 15 * s, 56 * s, 58 * s);

  // Head silhouette with directional facial shading
  const faceGrad = ctx.createRadialGradient(
    cx + turn * 0.6 - 24 * s,
    cy - 105 * s,
    12 * s,
    cx + turn * 0.3,
    cy - 75 * s,
    120 * s
  );
  faceGrad.addColorStop(0, "#ffffff");
  faceGrad.addColorStop(0.42, "#fdba74");
  faceGrad.addColorStop(0.75, "#ea580c");
  faceGrad.addColorStop(1, "#431407");

  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx + turn * 0.35, cy - 78 * s, 68 * s, 88 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Helmet / hair crown silhouette
  ctx.fillStyle = "#18181b";
  ctx.beginPath();
  ctx.arc(cx + turn * 0.25, cy - 96 * s, 74 * s, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.strokeStyle = "#f97316";
  ctx.lineWidth = 5 * s;
  ctx.stroke();

  // Glowing cyberpunk visor
  ctx.fillStyle = "#09090b";
  ctx.beginPath();
  ctx.roundRect(cx + turn - 52 * s, cy - 98 * s, 104 * s, 28 * s, 10 * s);
  ctx.fill();

  const visorGlow = ctx.createLinearGradient(cx + turn - 46 * s, 0, cx + turn + 46 * s, 0);
  visorGlow.addColorStop(0, "#38bdf8");
  visorGlow.addColorStop(0.5, "#e0f2fe");
  visorGlow.addColorStop(1, "#38bdf8");
  ctx.fillStyle = visorGlow;
  ctx.beginPath();
  ctx.roundRect(cx + turn - 44 * s, cy - 91 * s, 88 * s, 13 * s, 5 * s);
  ctx.fill();

  // Nose bridge & mouth contour for clear portrait detail
  ctx.fillStyle = "#09090b";
  ctx.fillRect(cx + turn - 16 * s, cy - 34 * s, 32 * s, 6 * s);
}
