/** Draws the personalised cartoon certificate on a canvas (fully local, no assets). */
const W = 1600,
  H = 1130;

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 ? r * 0.46 : r;
    c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  c.closePath();
}
function flake(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = col;
  c.lineWidth = Math.max(2, r * 0.14);
  c.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -r);
    c.moveTo(0, -r * 0.55);
    c.lineTo(r * 0.25, -r * 0.8);
    c.moveTo(0, -r * 0.55);
    c.lineTo(-r * 0.25, -r * 0.8);
    c.stroke();
  }
  c.restore();
}
function pine(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.fillStyle = "#6b4a2f";
  c.fillRect(x - 7 * s, y - 20 * s, 14 * s, 24 * s);
  for (let i = 0; i < 3; i++) {
    const w = (62 - i * 14) * s,
      top = y - (60 + i * 42) * s,
      bot = y - (14 + i * 40) * s;
    c.fillStyle = ["#2e6f4e", "#347a56", "#3b8560"][i];
    c.beginPath();
    c.moveTo(x, top - 30 * s);
    c.lineTo(x + w / 2, bot);
    c.lineTo(x - w / 2, bot);
    c.closePath();
    c.fill();
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.moveTo(x, top - 30 * s);
    c.lineTo(x + w * 0.27, top - 30 * s + (bot - top + 30 * s) * 0.5);
    c.quadraticCurveTo(x + w * 0.1, top - 30 * s + (bot - top + 30 * s) * 0.42, x, top - 30 * s + (bot - top + 30 * s) * 0.55);
    c.quadraticCurveTo(x - w * 0.12, top - 30 * s + (bot - top + 30 * s) * 0.42, x - w * 0.27, top - 30 * s + (bot - top + 30 * s) * 0.5);
    c.closePath();
    c.fill();
  }
}
function houseDraw(c: CanvasRenderingContext2D, x: number, y: number, s: number, wall: string, roof: string) {
  c.fillStyle = wall;
  rr(c, x - 50 * s, y - 70 * s, 100 * s, 70 * s, 6 * s);
  c.fill();
  c.fillStyle = roof;
  c.beginPath();
  c.moveTo(x - 64 * s, y - 66 * s);
  c.lineTo(x, y - 126 * s);
  c.lineTo(x + 64 * s, y - 66 * s);
  c.closePath();
  c.fill();
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.moveTo(x - 64 * s, y - 66 * s);
  c.lineTo(x, y - 126 * s);
  c.lineTo(x + 64 * s, y - 66 * s);
  c.quadraticCurveTo(x + 30 * s, y - 76 * s, x, y - 84 * s);
  c.quadraticCurveTo(x - 30 * s, y - 76 * s, x - 64 * s, y - 66 * s);
  c.fill();
  // warm windows
  for (const dx of [-26, 26]) {
    const g = c.createRadialGradient(x + dx * s, y - 38 * s, 2, x + dx * s, y - 38 * s, 34 * s);
    g.addColorStop(0, "rgba(255,210,110,0.75)");
    g.addColorStop(1, "rgba(255,210,110,0)");
    c.fillStyle = g;
    c.fillRect(x + dx * s - 36 * s, y - 74 * s, 72 * s, 72 * s);
    c.fillStyle = "#ffd36e";
    rr(c, x + dx * s - 13 * s, y - 50 * s, 26 * s, 26 * s, 4 * s);
    c.fill();
    c.strokeStyle = "#fff6dc";
    c.lineWidth = 3 * s;
    c.stroke();
  }
  c.fillStyle = "#c4553d";
  rr(c, x - 9 * s, y - 34 * s, 18 * s, 34 * s, 4 * s);
  c.fill();
  c.fillStyle = "#b9533d";
  c.fillRect(x + 28 * s, y - 112 * s, 14 * s, 26 * s);
}
function mascot(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  // snowflakes falling from the cloud
  flake(c, -70, 120, 14, "#cfe9ff");
  flake(c, 10, 150, 10, "#ffffff");
  flake(c, 70, 118, 13, "#cfe9ff");
  // cloud body
  const cloud = () => {
    c.beginPath();
    c.arc(-70, 20, 56, 0, Math.PI * 2);
    c.arc(-20, -22, 70, 0, Math.PI * 2);
    c.arc(48, -12, 62, 0, Math.PI * 2);
    c.arc(82, 28, 46, 0, Math.PI * 2);
    c.rect(-70, 20, 152, 50);
    c.arc(-70, 20, 56, 0, Math.PI * 2);
  };
  c.shadowColor = "rgba(30,60,120,0.35)";
  c.shadowBlur = 24;
  c.shadowOffsetY = 12;
  c.fillStyle = "#e7f3ff";
  cloud();
  c.fill();
  c.shadowColor = "transparent";
  const g = c.createLinearGradient(0, -80, 0, 80);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, "#c9e2fb");
  c.fillStyle = g;
  cloud();
  c.fill();
  c.lineWidth = 5;
  c.strokeStyle = "#7fa8d8";
  cloud();
  c.stroke();
  // beanie
  c.fillStyle = "#ff8a2a";
  c.beginPath();
  c.arc(-14, -62, 44, Math.PI, 0);
  c.closePath();
  c.fill();
  c.fillStyle = "#ffd23a";
  rr(c, -62, -66, 96, 16, 8);
  c.fill();
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.arc(-14, -110, 13, 0, Math.PI * 2);
  c.fill();
  // face
  c.fillStyle = "#26365a";
  c.beginPath();
  c.ellipse(-48, 4, 9, 13, 0, 0, Math.PI * 2);
  c.ellipse(18, 4, 9, 13, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#fff";
  c.beginPath();
  c.arc(-45, -1, 3.5, 0, Math.PI * 2);
  c.arc(21, -1, 3.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "rgba(255,130,150,0.55)";
  c.beginPath();
  c.ellipse(-70, 26, 13, 8, 0, 0, Math.PI * 2);
  c.ellipse(40, 26, 13, 8, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#26365a";
  c.lineWidth = 5;
  c.lineCap = "round";
  c.beginPath();
  c.arc(-15, 22, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  // scarf
  c.fillStyle = "#e0463f";
  rr(c, -70, 50, 110, 20, 10);
  c.fill();
  c.fillRect(24, 56, 20, 46);
  c.fillStyle = "#fff";
  c.fillRect(24, 76, 20, 8);
  // waving arm
  c.strokeStyle = "#7fa8d8";
  c.lineWidth = 12;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(96, 20);
  c.quadraticCurveTo(130, -10, 126, -44);
  c.stroke();
  c.strokeStyle = "#e7f3ff";
  c.lineWidth = 7;
  c.stroke();
  c.restore();
}

export function drawCertificate(canvas: HTMLCanvasElement, rawName: string) {
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  const name = rawName.trim().replace(/\s+/g, " ");
  // --- sky
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8fd0f5");
  sky.addColorStop(0.5, "#d6efff");
  sky.addColorStop(1, "#ffffff");
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  // soft sun glow (warm orange)
  const sg = c.createRadialGradient(W * 0.86, H * 0.12, 10, W * 0.86, H * 0.12, 330);
  sg.addColorStop(0, "rgba(255,196,110,0.75)");
  sg.addColorStop(1, "rgba(255,196,110,0)");
  c.fillStyle = sg;
  c.fillRect(0, 0, W, H);
  // snowflakes
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    c.globalAlpha = 0.35 + rnd() * 0.5;
    if (i % 4 === 0) flake(c, rnd() * W, rnd() * H * 0.8, 10 + rnd() * 18, "#ffffff");
    else {
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(rnd() * W, rnd() * H, 2 + rnd() * 4, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  // --- snowy hills
  const hill = (y: number, amp: number, col: string, ph: number) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x / 210 + ph) * amp + Math.sin(x / 90 + ph * 2) * amp * 0.25);
    c.lineTo(W, H);
    c.closePath();
    c.fill();
  };
  hill(H * 0.78, 30, "#e3f1fd", 0.4);
  hill(H * 0.84, 26, "#f4faff", 2.0);
  hill(H * 0.92, 18, "#ffffff", 4.0);
  // villages & trees (bottom band)
  const baseY = H * 0.9;
  [[170, 1.0, "#f2b49c", "#6b4c8a"], [330, 0.8, "#9fd0e8", "#b4503c"], [1290, 0.85, "#f6dc8c", "#3f6fa8"], [1450, 1.05, "#f3a3a8", "#4b5a9a"]].forEach(([x, s, w, r]) => houseDraw(c, x as number, baseY, s as number, w as string, r as string));
  [[80, 1.0], [255, 0.8], [400, 0.7], [1210, 0.75], [1370, 0.9], [1530, 0.8]].forEach(([x, s]) => pine(c, x, baseY + 6, s));
  // --- paper panel
  c.save();
  c.shadowColor = "rgba(30,60,110,0.35)";
  c.shadowBlur = 40;
  c.shadowOffsetY = 14;
  c.fillStyle = "#fffdf6";
  rr(c, 110, 90, W - 220, H - 250, 36);
  c.fill();
  c.restore();
  const pg = c.createLinearGradient(0, 90, 0, H - 160);
  pg.addColorStop(0, "#ffffff");
  pg.addColorStop(1, "#f1f8ff");
  c.fillStyle = pg;
  rr(c, 110, 90, W - 220, H - 250, 36);
  c.fill();
  // colourful borders
  const bcols = ["#3aa3e8", "#ffffff", "#ff8a2a", "#f6c64a"];
  const widths = [16, 6, 8, 5];
  let inset = 0;
  bcols.forEach((col, i) => {
    c.strokeStyle = col;
    c.lineWidth = widths[i];
    rr(c, 110 + inset + widths[i] / 2, 90 + inset + widths[i] / 2, W - 220 - inset * 2 - widths[i], H - 250 - inset * 2 - widths[i], 36 - inset * 0.6);
    c.stroke();
    inset += widths[i] + 3;
  });
  // candy-cane dashes on the outer border
  c.strokeStyle = "rgba(255,255,255,0.8)";
  c.lineWidth = 5;
  c.setLineDash([22, 26]);
  rr(c, 118, 98, W - 236, H - 266, 32);
  c.stroke();
  c.setLineDash([]);
  // corner stars
  [[110, 90], [W - 110, 90], [110, H - 160], [W - 110, H - 160]].forEach(([x, y], i) => {
    c.fillStyle = "#f6c64a";
    star(c, x, y, 38, i * 0.2);
    c.fill();
    c.strokeStyle = "#c98c10";
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = "#fff3b0";
    star(c, x, y, 16, i * 0.2);
    c.fill();
  });

  // --- header ribbon
  const cx = W / 2;
  c.fillStyle = "#e86a2c";
  rr(c, cx - 330, 118, 660, 62, 31);
  c.fill();
  c.strokeStyle = "#ffd9a8";
  c.lineWidth = 4;
  rr(c, cx - 322, 126, 644, 46, 24);
  c.stroke();
  c.fillStyle = "#ffffff";
  c.font = "800 31px 'Trebuchet MS','Segoe UI',Arial,sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("CERTIFICATE OF COMPLETION", cx, 150);

  // heading
  c.font = "900 76px 'Trebuchet MS','Arial Rounded MT Bold','Segoe UI',Arial,sans-serif";
  c.lineJoin = "round";
  const heading = "WINTER SURVIVAL LESSONS";
  c.fillStyle = "#1c4d8c";
  c.strokeStyle = "#1c4d8c";
  c.lineWidth = 14;
  c.strokeText(heading, cx, 250);
  const hg = c.createLinearGradient(0, 210, 0, 290);
  hg.addColorStop(0, "#7fd0ff");
  hg.addColorStop(1, "#2f8fe0");
  c.fillStyle = hg;
  c.fillText(heading, cx, 250);
  c.font = "700 27px 'Trebuchet MS','Segoe UI',Arial,sans-serif";
  c.fillStyle = "#e86a2c";
  c.fillText("SNOWBOUND  ·  PINEVALE", cx, 312);
  flake(c, cx - 360, 312, 14, "#7fb8e8");
  flake(c, cx + 360, 312, 14, "#7fb8e8");

  c.font = "italic 600 31px Georgia,'Times New Roman',serif";
  c.fillStyle = "#3b4f72";
  c.fillText("This certificate is proudly presented to", cx, 378);

  // --- name (always fits)
  const maxW = 860;
  let lines = [name || "Player"];
  let fs = 120;
  const font = (n: number) => `900 ${n}px 'Trebuchet MS','Arial Rounded MT Bold','Segoe UI',Arial,sans-serif`;
  c.font = font(fs);
  while (c.measureText(lines[0]).width > maxW && fs > 70) {
    fs -= 4;
    c.font = font(fs);
  }
  if (c.measureText(lines[0]).width > maxW) {
    // split in two balanced lines
    const words = lines[0].split(" ");
    let best = 1,
      diff = Infinity;
    if (words.length > 1) {
      for (let i = 1; i < words.length; i++) {
        const d = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
        if (d < diff) {
          diff = d;
          best = i;
        }
      }
      lines = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
    } else {
      const half = Math.ceil(lines[0].length / 2);
      lines = [lines[0].slice(0, half), lines[0].slice(half)];
    }
    fs = 84;
    c.font = font(fs);
    while (Math.max(...lines.map((l) => c.measureText(l).width)) > maxW && fs > 34) {
      fs -= 3;
      c.font = font(fs);
    }
  }
  const ny = lines.length === 1 ? 482 : 458;
  lines.forEach((l, i) => {
    const y = ny + i * (fs * 0.98);
    c.lineWidth = 12;
    c.strokeStyle = "#ffffff";
    c.strokeText(l, cx, y);
    c.shadowColor = "rgba(232,106,44,0.35)";
    c.shadowBlur = 12;
    c.shadowOffsetY = 5;
    const ng = c.createLinearGradient(0, y - fs / 2, 0, y + fs / 2);
    ng.addColorStop(0, "#ff9a3c");
    ng.addColorStop(1, "#e2561c");
    c.fillStyle = ng;
    c.fillText(l, cx, y);
    c.shadowColor = "transparent";
  });
  const ly = ny + (lines.length - 1) * fs * 0.98 + fs * 0.6 + 18;
  const lg = c.createLinearGradient(cx - 420, 0, cx + 420, 0);
  lg.addColorStop(0, "rgba(246,198,74,0)");
  lg.addColorStop(0.5, "#f6c64a");
  lg.addColorStop(1, "rgba(246,198,74,0)");
  c.fillStyle = lg;
  c.fillRect(cx - 420, ly, 840, 6);
  c.fillStyle = "#f6c64a";
  star(c, cx, ly + 3, 15);
  c.fill();

  // --- description (wrapped)
  c.font = "600 26px Georgia,'Times New Roman',serif";
  c.fillStyle = "#33445f";
  const text = "For successfully completing all 15 levels of SNOWBOUND: WINTER SURVIVAL LESSONS and learning important lessons about winter emergency preparedness, community support, and responsible decision-making.";
  const words = text.split(" ");
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (c.measureText(t).width > 900) {
      out.push(cur);
      cur = w;
    } else cur = t;
  }
  out.push(cur);
  const ty = Math.max(ly + 50, 640);
  out.forEach((l, i) => c.fillText(l, cx, ty + i * 37));

  // --- footer: date + game title + disclaimer
  const date = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  const fy = H - 292;
  c.font = "700 24px 'Trebuchet MS','Segoe UI',Arial,sans-serif";
  c.textAlign = "left";
  c.fillStyle = "#1c4d8c";
  c.fillText("COMPLETED ON", 220, fy - 16);
  c.font = "700 30px Georgia,serif";
  c.fillStyle = "#e86a2c";
  c.fillText(date, 220, fy + 24);
  c.fillStyle = "#c8d8ea";
  c.fillRect(220, fy + 36, 300, 3);
  c.textAlign = "right";
  c.font = "700 24px 'Trebuchet MS','Segoe UI',Arial,sans-serif";
  c.fillStyle = "#1c4d8c";
  c.fillText("GAME", W - 220, fy - 16);
  c.font = "800 30px 'Trebuchet MS','Segoe UI',Arial,sans-serif";
  c.fillStyle = "#e86a2c";
  c.fillText("SNOWBOUND", W - 220, fy + 24);
  c.fillStyle = "#c8d8ea";
  c.fillRect(W - 520, fy + 36, 300, 3);
  c.textAlign = "center";
  c.font = "italic 600 19px Georgia,serif";
  c.fillStyle = "#6a7b95";
  c.fillText("An educational game certificate — not an official emergency-services certification.", cx, H - 226);

  // gold seal
  c.save();
  c.translate(cx, fy + 8);
  c.scale(0.78, 0.78);
  c.fillStyle = "#f6c64a";
  star(c, 0, 0, 52, 0);
  c.fill();
  c.strokeStyle = "#c98c10";
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = "#ffe58a";
  c.beginPath();
  c.arc(0, 0, 28, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#c98c10";
  c.stroke();
  c.fillStyle = "#b5730b";
  star(c, 0, 0, 16);
  c.fill();
  c.restore();

  // mascot (left) + cute extras
  mascot(c, 262, 560, 0.7);
  flake(c, 1390, 470, 34, "#9fd0f5");
  flake(c, 1400, 600, 20, "#cfe9ff");
  flake(c, 220, 330, 22, "#9fd0f5");
  c.fillStyle = "#f6c64a";
  star(c, 1410, 400, 26, 0.3);
  c.fill();
  star(c, 1290, 575, 18, 0.1);
  c.fill();
  star(c, 215, 440, 20, 0.5);
  c.fill();
  // right-side small mascot echo: snowman
  c.save();
  c.translate(1352, 735);
  c.scale(0.85, 0.85);
  c.fillStyle = "#ffffff";
  c.strokeStyle = "#a9c8ea";
  c.lineWidth = 4;
  [[0, 0, 44], [0, -62, 32], [0, -112, 24]].forEach(([x, y, r]) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
  c.fillStyle = "#ff8a2a";
  c.beginPath();
  c.moveTo(0, -112);
  c.lineTo(28, -106);
  c.lineTo(0, -102);
  c.fill();
  c.fillStyle = "#26365a";
  c.beginPath();
  c.arc(-8, -120, 3, 0, 7);
  c.arc(8, -120, 3, 0, 7);
  c.fill();
  c.fillStyle = "#e0463f";
  c.fillRect(-26, -90, 52, 9);
  c.restore();
}
