// Turkey Run — every pixel the player sees. All art is drawn with canvas paths:
// an autumn farm at dawn that warms toward dusk as the run goes on, a proud
// turkey with fanned tail feathers, and a red-faced farmer in hot pursuit.
import {
  ESCAPE_DISTANCE, GROUND_Y, TURKEY_H, TURKEY_SLIDE_H, TURKEY_W, VIEW,
} from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_FEATHER, KIND_GATE, KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PIE } from './world.js';

// Sky warms from pale dawn to deep Thanksgiving dusk across the run.
function skyColors(progress) {
  const stops = [
    ['#ffe9b8', '#ffd28a', '#f7b267'], // dawn
    ['#ffd9a0', '#ffb26b', '#e8873a'], // morning
    ['#ffc27d', '#f4843c', '#c65d21'], // afternoon
    ['#e89a6b', '#c65d4e', '#7d3b4f'], // dusk
  ];
  const i = Math.min(stops.length - 1, Math.floor(progress * stops.length));
  return stops[i];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ellipse(ctx, x, y, 42 * s, 20 * s);
  ellipse(ctx, x + 30 * s, y + 4 * s, 34 * s, 17 * s);
  ellipse(ctx, x - 32 * s, y + 5 * s, 30 * s, 15 * s);
}

function drawBarn(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#a83226';
  ctx.fillRect(-90, -70, 180, 110);
  ctx.fillStyle = '#7e2318';
  ctx.beginPath();
  ctx.moveTo(-100, -70);
  ctx.lineTo(0, -130);
  ctx.lineTo(100, -70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(-34, -40, 68, 80);
  ctx.strokeStyle = '#7e2318';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-34, -40); ctx.lineTo(34, 40);
  ctx.moveTo(34, -40); ctx.lineTo(-34, 40);
  ctx.stroke();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(-72, -52, 30, 30);
  ctx.fillRect(42, -52, 30, 30);
  ctx.restore();
}

function drawTree(ctx, x, y, s, hue) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-7, -40, 14, 44);
  ctx.fillStyle = hue;
  ellipse(ctx, 0, -62, 42, 34);
  ellipse(ctx, -28, -44, 26, 22);
  ellipse(ctx, 28, -44, 26, 22);
  ctx.restore();
}

function drawFenceRun(ctx, x0, x1, y) {
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x0, y - 26); ctx.lineTo(x1, y - 26);
  ctx.moveTo(x0, y - 8); ctx.lineTo(x1, y - 8);
  ctx.stroke();
  ctx.fillStyle = '#7a4e24';
  for (let x = x0; x <= x1; x += 90) ctx.fillRect(x - 4, y - 38, 8, 42);
}

function drawBackground(ctx, world) {
  const progress = Math.min(1, world.distance / ESCAPE_DISTANCE);
  const [top, mid, low] = skyColors(progress);
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, top);
  sky.addColorStop(0.55, mid);
  sky.addColorStop(1, low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

  // Sun low over the farm.
  const sunX = 1060;
  const sunY = 120 + progress * 60;
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, sunX, sunY, 52, 52);
  ctx.fillStyle = '#ffe27a';
  ellipse(ctx, sunX, sunY, 40, 40);

  const drift = -(world.distance * 50) % 1400;
  drawCloud(ctx, 220 + drift * 0.2, 90, 1, 'rgba(255,250,235,0.9)');
  drawCloud(ctx, 700 + drift * 0.2, 150, 0.8, 'rgba(255,250,235,0.75)');
  drawCloud(ctx, 1150 + drift * 0.2, 70, 1.1, 'rgba(255,250,235,0.85)');

  // Hills, barn and trees parallax past.
  const far = -(world.distance * 12) % 640;
  ctx.fillStyle = '#c98a4b';
  for (let i = -1; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(far + i * 640 + 320, GROUND_Y + 6, 360, 90, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  drawBarn(ctx, 1080 - ((world.distance * 30) % 1600), GROUND_Y - 40, 0.9);
  drawTree(ctx, 120 - ((world.distance * 45) % 1500), GROUND_Y - 4, 1, '#d97b2f');
  drawTree(ctx, 560 - ((world.distance * 45 + 700) % 1500), GROUND_Y - 4, 0.85, '#e8a13c');
  drawTree(ctx, 940 - ((world.distance * 45 + 300) % 1500), GROUND_Y - 4, 1.1, '#c65d21');

  // Ground: packed autumn earth with grass tufts.
  ctx.fillStyle = '#9c6b30';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = '#7d5222';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
  ctx.fillStyle = '#b98a4a';
  const tuft = -(world.distance * 50) % 90;
  for (let x = tuft; x < VIEW.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 34);
    ctx.lineTo(x + 5, GROUND_Y + 18);
    ctx.lineTo(x + 10, GROUND_Y + 34);
    ctx.fill();
  }
  drawFenceRun(ctx, 0, VIEW.width, GROUND_Y - 2);
}

// The turkey: brown body, fanned tail, red wattle, bright eye. `flap` animates
// the wings; `slide` flattens the pose; `stumble` flashes the bird pale.
export function drawTurkey(ctx, x, y, flap, sliding, stumble, invulnerable) {
  const h = sliding ? TURKEY_SLIDE_H : TURKEY_H;
  ctx.save();
  ctx.translate(x, y + (TURKEY_H - h));
  if (invulnerable > 0 && Math.floor(invulnerable * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  if (stumble > 0) ctx.rotate(-0.12);

  // Fanned tail feathers.
  const tailColors = ['#b5651d', '#d98e32', '#8a4b1f', '#e8a13c', '#b5651d'];
  for (let i = 0; i < 5; i += 1) {
    const angle = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(16, 46);
    ctx.rotate(angle);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -34, 13, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5e3410';
    ctx.beginPath();
    ctx.ellipse(0, -56, 6, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#7a4a21';
  ellipse(ctx, 52, 58, 40, 34);
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, 56, 66, 32, 24);

  // Wing, flapping.
  const wingLift = Math.sin(flap) * 10;
  ctx.fillStyle = '#5e3410';
  ctx.beginPath();
  ctx.ellipse(48, 52 - wingLift, 26, 15, -0.4 - wingLift * 0.01, 0, Math.PI * 2);
  ctx.fill();

  // Legs (two, mid-stride) — hidden while sliding.
  if (!sliding) {
    const stride = Math.sin(flap * 2.2) * 12;
    ctx.strokeStyle = '#e8a13c';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(44, 88); ctx.lineTo(44 + stride, 102);
    ctx.moveTo(62, 88); ctx.lineTo(62 - stride, 102);
    ctx.stroke();
  }

  // Head, beak, wattle, eye.
  ctx.fillStyle = '#7a4a21';
  ellipse(ctx, 86, 26, 17, 18);
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(100, 22);
  ctx.lineTo(118, 28);
  ctx.lineTo(100, 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ellipse(ctx, 96, 40, 6, 10);
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, 90, 20, 3.5, 4.5);
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, 91.5, 18.5, 1.2, 1.5);
  ctx.restore();
}

function drawFarmer(ctx, x, y, stride) {
  ctx.save();
  ctx.translate(x, y);
  const step = Math.sin(stride) * 14;
  // Legs, running hard.
  ctx.strokeStyle = '#2e4057';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(40, 96); ctx.lineTo(40 + step, 146);
  ctx.moveTo(62, 96); ctx.lineTo(62 - step, 146);
  ctx.stroke();
  // Body: checked shirt and overalls.
  ctx.fillStyle = '#b03a2e';
  roundRect(ctx, 22, 46, 62, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(30, 52, 10, 44);
  ctx.fillRect(52, 52, 10, 44);
  ctx.fillStyle = '#2e4057';
  ctx.fillRect(30, 78, 46, 26);
  // Arms pumping, one gripping a pitchfork.
  ctx.strokeStyle = '#e8b48a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(26, 56); ctx.lineTo(6, 78 - step * 0.5);
  ctx.moveTo(78, 56); ctx.lineTo(100, 44 + step * 0.4);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(100, 20); ctx.lineTo(108, 96);
  ctx.stroke();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(100, 20); ctx.lineTo(92, 4);
  ctx.moveTo(100, 20); ctx.lineTo(100, 2);
  ctx.moveTo(100, 20); ctx.lineTo(108, 4);
  ctx.stroke();
  // Head: red face, moustache, straw hat.
  ctx.fillStyle = '#e8b48a';
  ellipse(ctx, 54, 30, 22, 22);
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(54, 42, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(54, 14, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(54, 10, 20, 12, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, 62, 26, 3, 3.5);
  ctx.restore();
}

function drawOven(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  // A cast-iron farmhouse oven, door glowing, chimney smoking.
  ctx.fillStyle = '#3a3a3a';
  roundRect(ctx, 0, 0, o.w, o.h, 12);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillRect(o.w - 34, -44, 26, 48);
  ctx.fillStyle = 'rgba(200,200,200,0.5)';
  ellipse(ctx, o.w - 21, -52, 14, 8);
  ellipse(ctx, o.w - 14, -66, 10, 6);
  const glow = ctx.createLinearGradient(0, 40, 0, 110);
  glow.addColorStop(0, '#ff9d00');
  glow.addColorStop(1, '#e53d00');
  ctx.fillStyle = glow;
  roundRect(ctx, 22, 42, 76, 66, 8);
  ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 5;
  ctx.strokeRect(22, 42, 76, 66);
  ctx.beginPath();
  ctx.moveTo(22, 75); ctx.lineTo(98, 75);
  ctx.stroke();
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', 60, 30);
  ctx.fillStyle = '#c0c0c0';
  ctx.fillRect(14, 118, 92, 8);
  ctx.restore();
}

function drawKnife(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  // A hook above, a rope, and a great carving knife swinging below it.
  ctx.fillStyle = '#5e3410';
  ctx.fillRect(o.w / 2 - 4, 0, 8, 26);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(o.w / 2, 26);
  const swingX = Math.sin(o.swing) * 46;
  ctx.lineTo(o.w / 2 + swingX, 128);
  ctx.stroke();
  ctx.save();
  ctx.translate(o.w / 2 + swingX, 128);
  ctx.rotate(Math.sin(o.swing) * 0.35);
  ctx.fillStyle = '#2b1a0e';
  ctx.fillRect(-8, -14, 16, 30);
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath();
  ctx.moveTo(-7, 14);
  ctx.lineTo(7, 14);
  ctx.lineTo(0, 84);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa5ab';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 16); ctx.lineTo(0, 78);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawFence(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, 10, 12, o.h - 10);
  ctx.fillRect(o.w - 12, 10, 12, o.h - 10);
  ctx.fillStyle = '#a06a35';
  ctx.fillRect(0, 14, o.w, 12);
  ctx.fillRect(0, 48, o.w, 12);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(o.w / 2 - 16, 0);
  ctx.lineTo(o.w / 2 + 16, 0);
  ctx.lineTo(o.w / 2, 22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHay(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.fillStyle = '#e8b64c';
  ellipse(ctx, o.w / 2, o.h / 2, o.w / 2, o.h / 2);
  ctx.strokeStyle = '#c98f2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(o.w / 2, o.h / 2, o.w / 2 - 12, o.h / 2 - 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(o.w / 2, o.h / 2, o.w / 2 - 26, o.h / 2 - 24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPickup(ctx, p, time) {
  const bobY = p.y + Math.sin(time * 3 + p.bob) * 6;
  ctx.save();
  ctx.translate(p.x, bobY);
  if (p.kind === KIND_CORN) {
    ctx.fillStyle = '#2f7d32';
    ctx.beginPath();
    ctx.ellipse(10, 30, 9, 26, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(34, 30, 9, 26, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffca28';
    ellipse(ctx, 22, 28, 15, 26);
    ctx.fillStyle = '#e8a13c';
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 3; col += 1) ellipse(ctx, 13 + col * 9, 12 + row * 11, 3, 3.5);
    }
  } else if (p.kind === KIND_PIE) {
    ctx.fillStyle = '#d98e32';
    ctx.beginPath();
    ctx.ellipse(29, 26, 29, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a83226';
    ctx.beginPath();
    ctx.ellipse(29, 22, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ellipse(ctx, 14, 14, 4, 3);
    ellipse(ctx, 29, 10, 4, 3);
    ellipse(ctx, 44, 14, 4, 3);
  } else if (p.kind === KIND_FEATHER) {
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.ellipse(20, 26, 12, 24, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 4); ctx.lineTo(20, 50);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGate(ctx, gate) {
  ctx.save();
  ctx.translate(gate.x, gate.y);
  ctx.fillStyle = '#5e8c3a';
  ctx.fillRect(0, 0, 12, gate.h);
  ctx.fillRect(gate.w - 12, 0, 12, gate.h);
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(-26, -34, gate.w + 52, 44);
  ctx.strokeStyle = '#5e8c3a';
  ctx.lineWidth = 4;
  ctx.strokeRect(-26, -34, gate.w + 52, 44);
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', gate.w / 2, -8);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, 60, gate.w, 10);
  ctx.fillRect(0, 120, gate.w, 10);
  ctx.fillRect(0, 180, gate.w, 10);
  ctx.restore();
}

function drawHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = filled ? '#e53935' : 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -4, -7, -14, 0, -7);
  ctx.bezierCurveTo(7, -14, 12, -4, 0, 8);
  ctx.fill();
  ctx.restore();
}

function drawHUD(ctx, world) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(43,26,14,0.72)';
  roundRect(ctx, 16, 14, 560, 64, 14);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${world.score}`, 34, 46);
  ctx.fillStyle = '#ffd28a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${Math.floor(world.distance)} m`, 300, 46);
  ctx.fillText(`BEST ${world.best}`, 420, 46);

  // Lives.
  for (let i = 0; i < 3; i += 1) drawHeart(ctx, 620 + i * 36, 46, 1.5, i < world.lives);

  // Distance to freedom: a progress bar with a little gate at the end.
  const barX = 760;
  const barW = 440;
  const progress = Math.min(1, world.distance / ESCAPE_DISTANCE);
  ctx.fillStyle = 'rgba(43,26,14,0.72)';
  roundRect(ctx, barX - 12, 22, barW + 24, 48, 14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, 40, barW, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, barX, 40, barW * progress, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('FREEDOM GATE', barX, 32);
  ctx.fillText(`${Math.max(0, Math.ceil(ESCAPE_DISTANCE - world.distance))} m`, barX + barW - 52, 32);

  // Farmer closeness: a warning strip when he is near.
  const danger = 1 - (world.farmerGap - 26) / (210 - 26);
  if (danger > 0.45) {
    ctx.fillStyle = `rgba(229,57,53,${0.25 + danger * 0.3})`;
    roundRect(ctx, 16, 88, 320, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('⚠ THE FARMER IS CLOSE!', 30, 105);
  }
  if (world.messageTime > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, VIEW.width / 2, 150);
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(43,26,14,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 92px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18;
  ctx.fillText('TURKEY RUN', VIEW.width / 2, 150);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd28a';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Escape Thanksgiving dinner — outrun the farmer!', VIEW.width / 2, 205);

  // The hero turkey, big, centre stage.
  ctx.save();
  ctx.translate(VIEW.width / 2 - 60, 300);
  ctx.scale(2.1, 2.1);
  drawTurkey(ctx, 0, 0, world.time * 2, false, 0, 0);
  ctx.restore();

  // How to play.
  ctx.fillStyle = 'rgba(43,26,14,0.78)';
  roundRect(ctx, VIEW.width / 2 - 330, 480, 660, 96, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('SPACE / CLICK — jump      ↓ / S — slide under the carving knife', VIEW.width / 2, 516);
  ctx.fillText('Dodge the oven, grab corn & pie, reach the Freedom Gate at 1500 m', VIEW.width / 2, 548);

  // Start button.
  ctx.fillStyle = '#e8873a';
  roundRect(ctx, VIEW.width / 2 - 150, 596, 300, 62, 16);
  ctx.fill();
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 3;
  roundRect(ctx, VIEW.width / 2 - 150, 596, 300, 62, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('▶  START RUN', VIEW.width / 2, 628);
  ctx.restore();
}

function drawEnd(ctx, world, escaped) {
  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(46,125,50,0.55)' : 'rgba(90,20,10,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 16;
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 180);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(
    escaped
      ? 'The turkey made it past the Freedom Gate — no dinner tonight!'
      : 'The farmer finally grabbed the turkey… better luck next Thanksgiving.',
    VIEW.width / 2, 232,
  );

  ctx.fillStyle = 'rgba(43,26,14,0.8)';
  roundRect(ctx, VIEW.width / 2 - 260, 280, 520, 150, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score}`, VIEW.width / 2, 322);
  ctx.font = '22px sans-serif';
  ctx.fillText(`Distance  ${Math.floor(world.distance)} m      Best  ${world.best}`, VIEW.width / 2, 360);
  ctx.fillText(`Time  ${world.runTime.toFixed(1)} s`, VIEW.width / 2, 394);

  ctx.fillStyle = '#e8873a';
  roundRect(ctx, VIEW.width / 2 - 150, 470, 300, 62, 16);
  ctx.fill();
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 3;
  roundRect(ctx, VIEW.width / 2 - 150, 470, 300, 62, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('↻  RUN AGAIN  (R)', VIEW.width / 2, 502);
  ctx.restore();
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 18;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, world);

  if (world.gate) drawGate(ctx, world.gate);
  for (const p of world.pickups) drawPickup(ctx, p, world.time);
  for (const o of world.obstacles) {
    if (o.kind === KIND_OVEN) drawOven(ctx, o);
    else if (o.kind === KIND_KNIFE) drawKnife(ctx, o);
    else if (o.kind === KIND_FENCE) drawFence(ctx, o);
    else if (o.kind === KIND_HAY) drawHay(ctx, o);
  }

  // The farmer chases from behind, the turkey ahead of him.
  drawFarmer(ctx, world.farmer.x, world.farmer.y, world.farmer.stride);
  const t = world.turkey;
  drawTurkey(ctx, t.x, t.y, t.flap, t.sliding > 0, t.stumble, t.invulnerable);

  if (world.screen === 'play') drawHUD(ctx, world);
  else if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'caught') drawEnd(ctx, world, false);
  else if (world.screen === 'escaped') drawEnd(ctx, world, true);
  ctx.restore();
}
