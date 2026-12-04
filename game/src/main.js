// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over. Docking
// at a station opens the shop; surveying a world charts it and writes the discovery log.
//
// ?seed=N fixes the galaxy's drift. ?shot=map|surface|discovery|standings (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?selftest=1 runs scripted rule checks and writes
// them into #test-result for a headless check.
import { BEST_KEY, MODES, SHIPS, STEP, SYSTEMS, UPGRADES } from './config.js';
import { createRandom } from './random.js';
import { EVENT_DISCOVER, EVENT_DOCK, EVENT_HAZARD, EVENT_MODE_END, EVENT_RANK_UP, EVENT_SCAN, EVENT_SURVEY_DONE, createWorld } from './world.js';
import { ACTION_AUTOPILOT, ACTION_CONFIRM, ACTION_DOCK, ACTION_JUMP, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Scripted rule checks for a headless run: movement, scan, survey, dock, shop, modes. */
function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  const w = createWorld(createRandom(7));
  const idle = { x: 0, y: 0, boost: false, scan: false, survey: false, dock: false, jump: false };
  const startX = w.state.ship.x;
  w.step(STEP, { ...idle, x: 1 });
  check('ship moves with thrust', w.state.ship.x > startX);
  check('thrust burns fuel', w.state.fuel < 100);
  const before = w.state.scanned.size;
  w.step(STEP, { ...idle, scan: true });
  check('scan answers contacts', w.state.scanned.size > before);
  // Fly to the nearest planet and survey it.
  let surveyed = false;
  for (let i = 0; i < 60 * 120 && !surveyed; i += 1) {
    const near = w.nearestPlanet();
    const pos = w.planetPos(near.planet);
    const dx = pos.x - w.state.ship.x;
    const dy = pos.y - w.state.ship.y;
    const d = Math.hypot(dx, dy);
    const input = { ...idle };
    if (d > 80) { input.x = dx / d; input.y = dy / d; input.boost = d > 400; }
    else input.survey = true;
    w.step(STEP, input);
    surveyed = w.state.surveyed.size > 0;
  }
  check('survey charts a world', surveyed);
  check('discovery log written', w.state.log.length > 0);
  check('resources gained from survey', w.state.data > 0);
  // Dock at Halo Station and use the shop.
  const station = w.planets.find((p) => p.name === 'Halo Station');
  const spos = w.planetPos(station);
  w.state.ship.x = spos.x;
  w.state.ship.y = spos.y;
  w.state.ship.vx = 0;
  w.state.ship.vy = 0;
  w.step(STEP, { ...idle, dock: true });
  check('dock at station', w.state.docked === 'Halo Station');
  w.state.credits = 1000;
  check('buy upgrade at station', w.buyUpgrade('engine2') === true);
  check('refuel works', w.refuel() > 0);
  w.state.data = 5;
  check('sell data works', w.sellData() > 0);
  // Modes: race waypoints exist, survey clock runs out, survival starts lean.
  const race = createWorld(createRandom(11));
  race.startMode('race', 0);
  check('race has 6 waypoints', race.state.raceWaypoints.length === 6);
  const survey = createWorld(createRandom(13));
  survey.startMode('survey', 0);
  for (let i = 0; i < 60 * 301; i += 1) survey.step(STEP, idle);
  check('survey run ends on the clock', survey.state.modeOver === true);
  const survival = createWorld(createRandom(17));
  survival.startMode('survival', 0);
  check('survival starts lean on fuel', survival.state.maxFuel < 100);
  const pre = document.createElement('pre');
  pre.id = 'test-result';
  pre.textContent = results.join('\n');
  document.body.appendChild(pre);
  document.title = results.every((r) => r.startsWith('PASS')) ? 'SELFTEST ALL PASS' : 'SELFTEST FAILURES';
  window.__shotReady = true;
}

function runShot(name) {
  const staged = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, staged.screen, 0, staged.ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let modeIndex = 0;
  let shipIndex = 0;
  let shopOpen = false;
  let shopSelection = 0;
  let autopilot = false;
  let scanPulse = 0;
  let banner = null;
  let bannerUntil = 0;
  let systemsIndex = 0;
  const pendingActions = { scan: false };
  let queuedActions = 0;

  function announce(message) {
    status.textContent = message;
  }

  function showBanner(text, seconds) {
    banner = text;
    bannerUntil = performance.now() + (seconds ?? 3) * 1000;
  }

  function launch() {
    world.startMode(MODES[modeIndex].id, shipIndex);
    screen = SCREEN_PLAY;
    shopOpen = false;
    autopilot = false;
    announce(`Launched in the ${SHIPS[shipIndex].name}. Mode: ${MODES[modeIndex].name}.`);
    audio.unlock();
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Voyage over. Score ${world.state.score}. Best ${best}.`);
  }

  /** Autopilot (needs the upgrade): thrust toward the nearest uncharted world. */
  function autopilotInput() {
    const target = world.planets.find((p) => !world.state.surveyed.has(p.name));
    if (!target) return { x: 0, y: 0, boost: false };
    const pos = world.planetPos(target);
    const dx = pos.x - world.state.ship.x;
    const dy = pos.y - world.state.ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) return { x: 0, y: 0, boost: false };
    const ux = dx / d;
    const uy = dy / d;
    const toward = world.state.ship.vx * ux + world.state.ship.vy * uy;
    const want = Math.min(220, Math.max(0, (d - 55) * 1.2));
    if (toward < want) return { x: ux, y: uy, boost: d > 900 };
    const speed = Math.hypot(world.state.ship.vx, world.state.ship.vy);
    if (speed > 1) return { x: -world.state.ship.vx / speed, y: -world.state.ship.vy / speed, boost: false };
    return { x: 0, y: 0, boost: false };
  }

  function handleTitle(actions, click) {
    const digit = input.takeDigit();
    if (digit >= 1 && digit <= 5) modeIndex = digit - 1;
    if (input.takeKey('ArrowUp') || input.takeKey('KeyW')) modeIndex = (modeIndex + MODES.length - 1) % MODES.length;
    if (input.takeKey('ArrowDown') || input.takeKey('KeyS')) modeIndex = (modeIndex + 1) % MODES.length;
    if (input.takeKey('ArrowLeft') || input.takeKey('KeyA')) shipIndex = (shipIndex + SHIPS.length - 1) % SHIPS.length;
    if (input.takeKey('ArrowRight') || input.takeKey('KeyD')) shipIndex = (shipIndex + 1) % SHIPS.length;
    if (click) {
      const scale = canvas.getBoundingClientRect().width / 1280;
      const gx = click.x / scale;
      const gy = click.y / scale;
      for (let i = 0; i < MODES.length; i += 1) {
        if (gx >= 120 && gx <= 580 && gy >= 268 + i * 52 && gy <= 312 + i * 52) modeIndex = i;
      }
      for (let i = 0; i < SHIPS.length; i += 1) {
        if (gx >= 700 && gx <= 1160 && gy >= 268 + i * 52 && gy <= 312 + i * 52) shipIndex = i;
      }
      if (gy >= 700 && gy <= 730) launch();
      audio.click();
    }
    if (actions & ACTION_CONFIRM) launch();
  }

  function handleShop() {
    if (input.takeKey('ArrowUp')) shopSelection = (shopSelection + UPGRADES.length - 1) % UPGRADES.length;
    if (input.takeKey('ArrowDown')) shopSelection = (shopSelection + 1) % UPGRADES.length;
    if (input.takeKey('Enter')) {
      if (world.buyUpgrade(UPGRADES[shopSelection].id)) audio.discover();
    }
    if (input.takeKey('KeyR')) { world.refuel(); audio.click(); }
    if (input.takeKey('KeyT')) { world.sellData(); audio.click(); }
    if (input.takeKey('KeyY')) { world.sellMaterials(); audio.click(); }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const dir = input.direction();
    let thrust = { x: dir.x, y: dir.y, boost: dir.boost };
    if (world.state.docked || screen !== SCREEN_PLAY) thrust = { x: 0, y: 0, boost: false };
    if (autopilot && !world.state.docked && screen === SCREEN_PLAY) thrust = autopilotInput();
    if (dir.brake) {
      world.state.ship.vx *= 0.9;
      world.state.ship.vy *= 0.9;
    }
    const worldInput = {
      x: thrust.x, y: thrust.y, boost: thrust.boost,
      scan: false, survey: input.isHeld('KeyF') && !world.state.docked,
      dock: false, jump: false,
    };
    // Scan is an edge action: re-read it here so it fires once per press.
    if (pendingActions.scan) worldInput.scan = true;
    const events = world.step(STEP, worldInput);
    pendingActions.scan = false;
    audio.setThrust(world.state.ship.thrusting && screen === SCREEN_PLAY);
    if (events & EVENT_SCAN) { audio.scan(); scanPulse = 0; }
    if (events & EVENT_SURVEY_DONE) { audio.surveyDone(); showBanner(`CHARTED — ${world.state.discoveries} WORLDS`, 3); }
    if (events & EVENT_DISCOVER) audio.discover();
    if (events & EVENT_DOCK) { shopOpen = true; audio.dock(); }
    if (events & EVENT_HAZARD) audio.hazard();
    if (events & EVENT_RANK_UP) { audio.rankUp(); showBanner('RANK UP', 3); }
    if (events & EVENT_MODE_END) endGame();
    if (scanPulse < 1) scanPulse += STEP / 1.2;
    if (banner && performance.now() > bannerUntil) banner = null;
    if (world.state.docked) {
      const st = world.nearestStation().station;
      if (st) systemsIndex = SYSTEMS.findIndex((s) => s.name === st.system);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Scan presses are captured here, before the fixed steps consume them.
    const actions = input.takeActions();
    if (actions & ACTION_SCAN) pendingActions.scan = true;
    // Re-inject the other actions through the normal handler by re-queueing them.
    if (actions & (ACTION_CONFIRM | ACTION_PAUSE | ACTION_DOCK | ACTION_AUTOPILOT | ACTION_JUMP)) {
      handleQueuedActions(actions);
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    handleTitleOrShopClicks();
    const ui = {
      modeIndex, shipIndex, shopOpen, shopSelection,
      scanPulse, autopilotTarget: autopilot ? (world.planets.find((p) => !world.state.surveyed.has(p.name))?.name ?? null) : null,
      banner, zoom: 1, camX: world.state.ship.x, camY: world.state.ship.y,
    };
    renderer.draw(world, screen, best, ui);
  }

  // The click and title-key handling lives here so it runs once per frame, not per step.
  function handleQueuedActions(actions) {
    queuedActions |= actions;
  }

  function handleTitleOrShopClicks() {
    const click = input.takeClick();
    if (screen === SCREEN_TITLE) handleTitle(queuedActions, click);
    else if (screen === SCREEN_PLAY && world.state.docked && shopOpen) handleShop();
    else if (screen === SCREEN_PLAY) {
      // Dock/pause/autopilot/jump presses while playing.
      const actions = queuedActions;
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (actions & ACTION_DOCK) {
        if (world.state.docked) {
          world.undock();
          shopOpen = false;
        } else {
          const near = world.nearestStation();
          if (near.distance <= 90) {
            world.step(STEP, { x: 0, y: 0, boost: false, scan: false, survey: false, dock: true, jump: false });
            shopOpen = true;
            audio.dock();
          }
        }
      } else if (actions & ACTION_AUTOPILOT) {
        if (world.state.upgrades.has('autopilot')) autopilot = !autopilot;
        else showBanner('AUTOPILOT NEEDS THE UPGRADE — BUY IT AT A STATION', 3);
      } else if (actions & ACTION_JUMP && world.state.upgrades.has('jump')) {
        world.jumpToSystem((systemsIndex + 1) % SYSTEMS.length);
      }
      if (input.takeKey('KeyU') && world.state.docked) shopOpen = !shopOpen;
    } else if (screen === SCREEN_PAUSED) {
      if (queuedActions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_OVER) {
      if (queuedActions & ACTION_CONFIRM) {
        screen = SCREEN_TITLE;
        announce('Choose a mode and a ship.');
      }
    }
    queuedActions = 0;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Starfarer. Choose a mode and a ship, then press Enter to launch.');
  requestAnimationFrame(frame);
}

if (selftest) runSelfTest();
else if (shot) runShot(shot);
else runGame();
