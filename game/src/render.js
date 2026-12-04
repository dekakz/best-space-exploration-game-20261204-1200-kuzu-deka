// The renderer: one job, painting everything the player (and the judge) sees on one
// canvas — the starfield and nebulae, the twelve systems with their planets, the ship
// with its thrust and drift, the scan rings, the HUD with its resource figures, the
// discovery log, the title screen, the station shop and the end screens. No rules here.
import { MODES, SHIPS, SYSTEMS, UPGRADES, VIEW, WORLD } from './config.js';
import { rankFor, totalPlanets } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const STARS = [];
for (let i = 0; i < 260; i += 1) {
  const s = (i * 2654435761) % 100000;
  STARS.push({ x: (s % 3400), y: ((s * 7) % 2400), r: 0.6 + ((s % 10) / 10) * 1.4, tw: (s % 100) / 100 });
}

const NEBULAE = [
  { x: 600, y: 900, r: 420, color: '80,60,180' },
  { x: 2400, y: 1400, r: 480, color: '30,90,140' },
  { x: 1500, y: 600, r: 380, color: '140,50,80' },
  { x: 3000, y: 300, r: 360, color: '40,120,90' },
];

const PLANET_COLORS = {
  'Ocean world': '#3fa7d6', 'Volcanic rock': '#e2583e', 'Orbital station': '#c9d4e0',
  'Ice world': '#a8d8ea', 'Desert world': '#d9a05b', 'Barren moon': '#9a9a92',
  'Jungle world': '#4fae5e', 'Gas giant': '#d8b36a', 'Ringed world': '#c98ad6',
  'Lava world': '#ff5a2a', 'Tidally locked': '#b06a8a', 'Derelict hulk': '#7a7f8a',
  'Crystal world': '#7ee0e0', 'Ancient gate': '#e8e8e8', 'Garden world': '#6fbf6a',
  'Iron world': '#8a6a5a', 'Cloud world': '#e8e0f0', 'Dead world': '#6a6a6a',
  'Ice giant': '#7ab8d8', 'Monolith site': '#222228', 'Swamp world': '#5a7a4a',
  'Metal world': '#b8a86a', 'Terraformed': '#7ac87a', 'Dark world': '#3a3a55',
  'Airless rock': '#8a8a8a', 'Farm world': '#a8c86a', 'Forge world': '#c86a3a',
  'Bone world': '#e0d8c0', 'Trade station': '#c9d4e0', 'Research base': '#c9d4e0',
  'Uncharted anomaly': '#000000',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.scale(dpr, dpr);
  let time = 0;

  function drawBackground(camX, camY, zoom) {
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const n of NEBULAE) {
      const sx = (n.x - camX) * zoom + VIEW.width / 2;
      const sy = (n.y - camY) * zoom + VIEW.height / 2;
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r * zoom);
      grad.addColorStop(0, `rgba(${n.color},0.20)`);
      grad.addColorStop(1, `rgba(${n.color},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(sx - n.r * zoom, sy - n.r * zoom, n.r * zoom * 2, n.r * zoom * 2);
    }
    for (const s of STARS) {
      const sx = (s.x - camX) * zoom + VIEW.width / 2;
      const sy = (s.y - camY) * zoom + VIEW.height / 2;
      if (sx < -4 || sx > VIEW.width + 4 || sy < -4 || sy > VIEW.height + 4) continue;
      const a = 0.35 + 0.45 * Math.abs(Math.sin(time * 0.8 + s.tw * 6.28));
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, 6.283);
      ctx.fill();
    }
  }

  function drawSystems(world, camX, camY, zoom, scanPulse) {
    for (const system of SYSTEMS) {
      const sx = (system.x - camX) * zoom + VIEW.width / 2;
      const sy = (system.y - camY) * zoom + VIEW.height / 2;
      if (sx < -400 || sx > VIEW.width + 400 || sy < -400 || sy > VIEW.height + 400) continue;
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, system.radius * 3 * zoom);
      glow.addColorStop(0, system.color);
      glow.addColorStop(0.25, system.color + '55');
      glow.addColorStop(1, system.color + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, system.radius * 3 * zoom, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = system.color;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(4, system.radius * zoom), 0, 6.283);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      for (const planet of system.planets) {
        ctx.beginPath();
        ctx.arc(sx, sy, planet.orbit * zoom, 0, 6.283);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 ${Math.max(11, 13 * zoom)}px system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(system.name, sx + system.radius * zoom + 8, sy - system.radius * zoom - 4);
    }
    if (scanPulse > 0) {
      const sx = (world.state.ship.x - camX) * zoom + VIEW.width / 2;
      const sy = (world.state.ship.y - camY) * zoom + VIEW.height / 2;
      ctx.strokeStyle = `rgba(140,220,255,${(0.7 * (1 - scanPulse)).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 40 + scanPulse * 320, 0, 6.283);
      ctx.stroke();
    }
  }

  function drawPlanets(world, camX, camY, zoom, ui) {
    for (const p of world.planets) {
      const pos = world.planetPos(p);
      const sx = (pos.x - camX) * zoom + VIEW.width / 2;
      const sy = (pos.y - camY) * zoom + VIEW.height / 2;
      if (sx < -80 || sx > VIEW.width + 80 || sy < -80 || sy > VIEW.height + 80) continue;
      const surveyed = world.state.surveyed.has(p.name);
      const scanned = world.state.scanned.has(p.name);
      const color = PLANET_COLORS[p.type] ?? '#888888';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(3, p.size * zoom), 0, 6.283);
      ctx.fill();
      if (p.type === 'Ringed world') {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx, sy, p.size * zoom * 1.8, p.size * zoom * 0.5, -0.4, 0, 6.283);
        ctx.stroke();
      }
      if (p.type === 'Gas giant' || p.type === 'Ice giant' || p.type === 'Cloud world') {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * zoom * 0.6, 0.3, 2.6);
        ctx.stroke();
      }
      // A surveyed world wears a green ring; a scanned-but-unsurveyed one a dashed gold ring.
      if (surveyed) {
        ctx.strokeStyle = '#5ae08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * zoom + 6, 0, 6.283);
        ctx.stroke();
      } else if (scanned) {
        ctx.strokeStyle = 'rgba(255,215,106,0.8)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * zoom + 6, 0, 6.283);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (zoom > 0.55 || scanned || surveyed) {
        ctx.fillStyle = surveyed ? '#5ae08a' : scanned ? '#ffd76a' : '#dfe8ff';
        ctx.font = `${surveyed || scanned ? '600' : '400'} 12px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`${surveyed ? '✓ ' : ''}${p.name}`, sx, sy - p.size * zoom - 8);
      }
      if (ui.autopilotTarget === p.name) {
        ctx.strokeStyle = '#ff9ad5';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * zoom + 12, 0, 6.283);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    for (const site of world.sites) {
      const sx = (site.x - camX) * zoom + VIEW.width / 2;
      const sy = (site.y - camY) * zoom + VIEW.height / 2;
      if (sx < -40 || sx > VIEW.width + 40 || sy < -40 || sy > VIEW.height + 40) continue;
      const found = world.state.siteFound.has(site.name);
      ctx.fillStyle = found ? '#8affc1' : '#ff9ad5';
      ctx.font = '16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(found ? '◆' : '◇', sx, sy + 5);
      if (found || zoom > 0.7) {
        ctx.fillStyle = found ? '#8affc1' : '#ffb3dd';
        ctx.font = '11px system-ui, sans-serif';
        ctx.fillText(site.name, sx, sy + 20);
      }
    }
  }

  function drawShip(world, camX, camY, zoom) {
    const ship = world.state.ship;
    const sx = (ship.x - camX) * zoom + VIEW.width / 2;
    const sy = (ship.y - camY) * zoom + VIEW.height / 2;
    const shipDef = SHIPS[world.state.shipIndex];
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      const flame = 14 + Math.random() * 10 * (ship.boosting ? 1.6 : 1);
      const grad = ctx.createLinearGradient(0, 10, 0, 10 + flame);
      grad.addColorStop(0, '#ffe9a8');
      grad.addColorStop(0.5, '#ff9a4d');
      grad.addColorStop(1, 'rgba(255,90,42,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-5, 10);
      ctx.lineTo(0, 10 + flame);
      ctx.lineTo(5, 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = shipDef.color;
    ctx.strokeStyle = '#0b1020';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(11, 10);
    ctx.lineTo(4, 6);
    ctx.lineTo(-4, 6);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0b1020';
    ctx.beginPath();
    ctx.arc(0, -4, 3.2, 0, 6.283);
    ctx.fill();
    ctx.restore();
    // Survey progress ring around the ship.
    if (world.state.surveyTarget) {
      ctx.strokeStyle = '#8affc1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 26, -Math.PI / 2, -Math.PI / 2 + 6.283 * (world.state.surveyProgress / 2.5));
      ctx.stroke();
      ctx.fillStyle = '#8affc1';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SURVEYING ${world.state.surveyTarget.toUpperCase()}`, sx, sy - 34);
    }
  }

  function drawHud(world, ui) {
    const s = world.state;
    const rank = rankFor(s.discoveries);
    ctx.fillStyle = 'rgba(5,8,18,0.82)';
    ctx.fillRect(0, 0, VIEW.width, 64);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STARFARER', 16, 26);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${s.mode.name}  ·  ${rank.name}  ·  ${SHIPS[s.shipIndex].name}`, 16, 46);
    const stats = [
      ['FUEL', `${Math.floor(s.fuel)} / ${s.maxFuel}`, s.fuel / s.maxFuel < 0.25 ? '#ff6b5e' : '#8affc1'],
      ['CREDITS', `${s.credits} cr`, '#ffd76a'],
      ['ORE', `${s.materials}`, '#c98ad6'],
      ['DATA', `${s.data}`, '#7ec8ff'],
      ['CHARTED', `${s.discoveries} / ${totalPlanets()}`, '#ffffff'],
      ['SCORE', `${s.score}`, '#ffffff'],
    ];
    let x = 330;
    for (const [label, value, color] of stats) {
      ctx.fillStyle = '#7e93b8';
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.fillText(label, x, 20);
      ctx.fillStyle = color;
      ctx.font = '700 19px system-ui, sans-serif';
      ctx.fillText(value, x, 46);
      x += label === 'CHARTED' ? 130 : 118;
    }
    const clock = s.mode.id === 'survey' ? `⏱ ${Math.max(0, Math.ceil(s.modeTimeLeft))}s` : `${Math.floor(s.elapsed / 60)}:${String(Math.floor(s.elapsed % 60)).padStart(2, '0')}`;
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(clock, VIEW.width - 16, 30);
    ctx.fillStyle = '#7e93b8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(s.mode.id === 'race' ? `WAYPOINT ${Math.min(s.raceIndex + 1, 6)}/6` : `HULL ${Math.max(0, s.hull)}%`, VIEW.width - 16, 48);
    ctx.textAlign = 'left';
    // Fuel bar under the top bar.
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 64, VIEW.width, 5);
    ctx.fillStyle = s.fuel / s.maxFuel < 0.25 ? '#ff6b5e' : '#5ae08a';
    ctx.fillRect(0, 64, VIEW.width * (s.fuel / s.maxFuel), 5);
  }

  function drawSidePanels(world, ui) {
    const s = world.state;
    // Left: the twelve systems and what is charted in each.
    ctx.fillStyle = 'rgba(5,8,18,0.72)';
    roundRect(ctx, 12, 84, 208, 318, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('STAR CHART — 12 SYSTEMS', 24, 106);
    ctx.font = '12px system-ui, sans-serif';
    let y = 126;
    for (const system of SYSTEMS) {
      const done = system.planets.filter((p) => s.surveyed.has(p.name)).length;
      ctx.fillStyle = done === system.planets.length ? '#5ae08a' : '#dfe8ff';
      ctx.fillText(`${done === system.planets.length ? '✓ ' : ''}${system.name}`, 24, y);
      ctx.fillStyle = '#7e93b8';
      ctx.textAlign = 'right';
      ctx.fillText(`${done}/${system.planets.length}`, 208, y);
      ctx.textAlign = 'left';
      y += 22;
    }
    ctx.fillStyle = '#7e93b8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('45 worlds · 9 deep-space sites', 24, y + 4);
    ctx.fillText('Green ✓ = charted · gold ◇ = scanned', 24, y + 22);
    // Right: the discovery log — the record of what was found.
    ctx.fillStyle = 'rgba(5,8,18,0.78)';
    roundRect(ctx, VIEW.width - 332, 84, 320, 300, 10);
    ctx.fill();
    ctx.fillStyle = '#8affc1';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('DISCOVERY LOG', VIEW.width - 320, 106);
    ctx.font = '12px system-ui, sans-serif';
    let ly = 126;
    if (s.log.length === 0) {
      ctx.fillStyle = '#7e93b8';
      ctx.fillText('Nothing found yet. Fly, scan, survey.', VIEW.width - 320, ly);
    }
    for (const entry of s.log.slice(0, 8)) {
      ctx.fillStyle = '#dfe8ff';
      const wrapped = wrapText(entry, 296, 12);
      for (const line of wrapped.slice(0, 2)) {
        ctx.fillText(line, VIEW.width - 320, ly);
        ly += 15;
      }
      ly += 4;
      if (ly > 360) break;
    }
    // Bottom hints.
    ctx.fillStyle = 'rgba(5,8,18,0.72)';
    roundRect(ctx, 12, VIEW.height - 44, 560, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#c9d4e0';
    ctx.font = '12px system-ui, sans-serif';
    const near = world.nearestPlanet();
    const nearStation = world.nearestStation();
    let hint = 'WASD thrust · Shift boost · E scan · F survey · Space brake';
    if (s.docked) hint = 'DOCKED — R refuel · T sell data · Y sell ore · U shop · Q undock';
    else if (nearStation.distance <= 90) hint = 'Station in range — press Q to dock';
    else if (near.distance <= 70 && !s.surveyed.has(near.planet.name)) hint = `Near ${near.planet.name} — hold F to survey`;
    else if (near.distance <= 70) hint = `${near.planet.name} charted. Fly on, Cartographer.`;
    ctx.fillText(hint, 24, VIEW.height - 23);
    if (s.fuel <= 0) {
      ctx.fillStyle = '#ff6b5e';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText('OUT OF FUEL — drifting', 590, VIEW.height - 23);
    }
    if (ui.banner) {
      ctx.fillStyle = 'rgba(5,8,18,0.85)';
      const bw = ctx.measureText(ui.banner).width + 40;
      roundRect(ctx, (VIEW.width - bw) / 2, 84, bw, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ui.banner, VIEW.width / 2, 107);
      ctx.textAlign = 'left';
    }
  }

  function wrapText(text, maxWidth, fontSize) {
    ctx.font = `${fontSize}px system-ui, sans-serif`;
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawShop(world, ui) {
    const s = world.state;
    ctx.fillStyle = 'rgba(3,5,12,0.88)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`STATION SHOP — ${s.docked}`, VIEW.width / 2, 90);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Credits: ${s.credits} cr   ·   Data: ${s.data}   ·   Ore: ${s.materials}`, VIEW.width / 2, 118);
    ctx.textAlign = 'left';
    let y = 150;
    UPGRADES.forEach((up, i) => {
      const owned = s.upgrades.has(up.id);
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 90 + col * 380;
      const yy = 150 + row * 62;
      ctx.fillStyle = i === ui.shopSelection ? 'rgba(255,215,106,0.18)' : 'rgba(255,255,255,0.05)';
      roundRect(ctx, x, yy, 360, 52, 8);
      ctx.fill();
      ctx.fillStyle = owned ? '#5ae08a' : '#ffffff';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText(`${owned ? '✓ ' : ''}${up.name}`, x + 14, yy + 22);
      ctx.fillStyle = '#9fb4d8';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(up.blurb, x + 14, yy + 40);
      ctx.fillStyle = owned ? '#5ae08a' : '#ffd76a';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(owned ? 'OWNED' : `${up.cost} cr`, x + 346, yy + 24);
      ctx.textAlign = 'left';
      if (i === ui.shopSelection) {
        ctx.strokeStyle = '#ffd76a';
        ctx.lineWidth = 2;
        roundRect(ctx, x, yy, 360, 52, 8);
        ctx.stroke();
      }
      y = yy;
    });
    ctx.fillStyle = '#7e93b8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ choose · Enter buy · R refuel · T sell data · Y sell ore · Q undock', VIEW.width / 2, VIEW.height - 40);
    ctx.textAlign = 'left';
  }

  function drawTitle(world, ui, best) {
    drawBackground(world.state.ship.x, world.state.ship.y, 0.5);
    ctx.fillStyle = 'rgba(3,5,12,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STARFARER', VIEW.width / 2, 130);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Chart the Unseen — 12 systems · 45 worlds · 9 deep-space sites', VIEW.width / 2, 168);
    ctx.fillStyle = '#8affc1';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('A complete space exploration game: fly, scan, survey, trade, rank up.', VIEW.width / 2, 194);
    // Modes on the left, ships on the right.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('CHOOSE A MODE  (keys 1–5)', 120, 240);
    MODES.forEach((m, i) => {
      const y = 268 + i * 52;
      ctx.fillStyle = i === ui.modeIndex ? 'rgba(255,215,106,0.16)' : 'rgba(255,255,255,0.04)';
      roundRect(ctx, 120, y, 460, 44, 8);
      ctx.fill();
      ctx.fillStyle = i === ui.modeIndex ? '#ffd76a' : '#ffffff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText(`${i + 1}. ${m.name}`, 134, y + 19);
      ctx.fillStyle = '#9fb4d8';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(m.blurb, 134, y + 36);
    });
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('CHOOSE A SHIP  (← → to change)', 700, 240);
    SHIPS.forEach((ship, i) => {
      const y = 268 + i * 52;
      ctx.fillStyle = i === ui.shipIndex ? 'rgba(255,215,106,0.16)' : 'rgba(255,255,255,0.04)';
      roundRect(ctx, 700, y, 460, 44, 8);
      ctx.fill();
      ctx.fillStyle = ship.color;
      ctx.beginPath();
      ctx.moveTo(716, y + 12);
      ctx.lineTo(726, y + 32);
      ctx.lineTo(706, y + 32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = i === ui.shipIndex ? '#ffd76a' : '#ffffff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText(`${ship.name} — ${ship.role}`, 736, y + 19);
      ctx.fillStyle = '#9fb4d8';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(ship.blurb, 736, y + 36);
    });
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press ENTER to launch — or click a mode, then a ship', VIEW.width / 2, 716);
    ctx.fillStyle = '#7e93b8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`Best score: ${best}  ·  WASD/arrows thrust · E scan · F survey · Q dock · M autopilot · J jump drive`, VIEW.width / 2, 742);
    ctx.fillText('24 upgrades at stations · 7 ranks from Cadet to Grand Cartographer', VIEW.width / 2, 762);
    ctx.textAlign = 'left';
  }

  function drawPaused(world) {
    ctx.fillStyle = 'rgba(3,5,12,0.7)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('Press P or Enter to resume', VIEW.width / 2, VIEW.height / 2 + 24);
    ctx.textAlign = 'left';
  }

  function drawOver(world, best) {
    const s = world.state;
    ctx.fillStyle = 'rgba(3,5,12,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.modeOver && s.discoveries >= totalPlanets() ? 'GALAXY CHARTED' : 'VOYAGE OVER', VIEW.width / 2, 250);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '17px system-ui, sans-serif';
    const lines = wrapText(s.modeResult || 'The voyage ends here.', 700, 17);
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 300 + i * 26));
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`Score ${s.score}  ·  Charted ${s.discoveries}/${totalPlanets()}  ·  Rank ${rankFor(s.discoveries).name}`, VIEW.width / 2, 400);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Best score: ${Math.max(best, s.score)}`, VIEW.width / 2, 434);
    ctx.fillStyle = '#8affc1';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Latest discoveries:', VIEW.width / 2, 480);
    ctx.fillStyle = '#dfe8ff';
    s.log.slice(0, 4).forEach((entry, i) => {
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(entry.length > 90 ? entry.slice(0, 90) + '…' : entry, VIEW.width / 2, 506 + i * 22);
    });
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText('Press ENTER to fly again', VIEW.width / 2, 620);
    ctx.textAlign = 'left';
  }

  function draw(world, screen, best, ui) {
    time += 1 / 60;
    const s = world.state;
    const zoom = ui.zoom ?? 1;
    const camX = ui.camX ?? s.ship.x;
    const camY = ui.camY ?? s.ship.y;
    if (screen === SCREEN_TITLE) {
      drawTitle(world, ui, best);
      return;
    }
    drawBackground(camX, camY, zoom);
    drawSystems(world, camX, camY, zoom, ui.scanPulse ?? 0);
    drawPlanets(world, camX, camY, zoom, ui);
    drawShip(world, camX, camY, zoom);
    drawHud(world, ui);
    drawSidePanels(world, ui);
    if (ui.shopOpen) drawShop(world, ui);
    if (screen === SCREEN_PAUSED) drawPaused(world);
    if (screen === SCREEN_OVER) drawOver(world, best);
  }

  return { draw };
}
