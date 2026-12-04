// The screenshot scenes behind ?shot=map|surface|discovery|standings. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (thrust toward the nearest undiscovered world, scan when in range, hold survey
// when close), so the frame is what a real game looks like and the same seed always gives
// the same frame. The scenes return the camera, the zoom and the UI the renderer needs.
import { INTERACT, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAP_SECONDS = 55;
const SURFACE_SECONDS = 70;
const DISCOVERY_SECONDS = 95;
const CAMERA_ZOOM = 1;

/**
 * Steer toward a point with a proportional approach controller: thrust toward the
 * target while the speed toward it is below what the distance calls for, brake when
 * it is above. The wanted approach speed shrinks to zero at 55 units out, so the
 * ship settles inside survey range (70) instead of orbiting just outside it.
 */
function steerToward(world, tx, ty) {
  const ship = world.state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return { x: 0, y: 0 };
  const ux = dx / d;
  const uy = dy / d;
  const toward = ship.vx * ux + ship.vy * uy;
  const want = Math.min(220, Math.max(0, (d - 55) * 1.2));
  if (toward < want) return { x: ux, y: uy };
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 1) return { x: -ship.vx / speed, y: -ship.vy / speed };
  return { x: 0, y: 0 };
}

/** Where a planet will be in `lead` seconds: planets drift along their orbits. */
function futurePos(world, planet, lead) {
  const rate = 0.02 * (planet.orbit < 200 ? 1.4 : 1);
  const angle = planet.angle + rate * lead;
  return { x: planet.x + Math.cos(angle) * planet.orbit, y: planet.y + Math.sin(angle) * planet.orbit };
}

/** The nearest world not yet charted, or the nearest world at all. */
function nextTarget(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (world.state.surveyed.has(p.name)) continue;
    const pos = world.planetPos(p);
    const d = Math.hypot(pos.x - world.state.ship.x, pos.y - world.state.ship.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) return best;
  return world.nearestPlanet().planet;
}

/** One autopilot step: fly, scan, survey — the same inputs a player would give. */
function autopilotStep(world) {
  const input = { x: 0, y: 0, boost: false, scan: false, survey: false, dock: false, jump: false };
  // Low on fuel: divert to the nearest station, dock, refuel and sell, then fly on.
  const station = world.nearestStation();
  if (world.state.docked) {
    world.refuel();
    world.sellData();
    world.sellMaterials();
    world.undock();
    return world.step(STEP, input);
  }
  if (world.state.fuel < 40 && station.distance < 500) {
    const spos = world.planetPos(station.station);
    const dir = steerToward(world, spos.x, spos.y);
    input.x = dir.x;
    input.y = dir.y;
    if (station.distance <= INTERACT.station) input.dock = true;
    return world.step(STEP, input);
  }
  const target = nextTarget(world);
  const pos = world.planetPos(target);
  const near = world.nearestPlanet();
  // Lead the target: aim where the planet will be, not where it is.
  const distToTarget = Math.hypot(pos.x - world.state.ship.x, pos.y - world.state.ship.y);
  const lead = Math.min(2, distToTarget / 300);
  const aim = futurePos(world, target, lead);
  const dir = steerToward(world, aim.x, aim.y);
  input.x = dir.x;
  input.y = dir.y;
  input.boost = distToTarget > 900;
  if (near.distance < INTERACT.scanBase * 1.1 && !world.state.scanned.has(near.planet.name)) input.scan = true;
  if (near.distance <= INTERACT.planet && !world.state.surveyed.has(near.planet.name)) {
    input.survey = true;
    input.x = 0;
    input.y = 0;
  }
  return world.step(STEP, input);
}

function runFor(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    autopilotStep(world);
    if (world.state.modeOver) break;
  }
}

/**
 * Set `world` to the named scene and return what to draw: the screen, the camera, the
 * zoom, the shop state and the banner line. Unknown names stage the map scene.
 */
export function stageShot(name, world) {
  world.reset();
  const ui = {
    modeIndex: 0, shipIndex: 0, shopOpen: false, shopSelection: 0,
    scanPulse: 0, autopilotTarget: null, banner: null, zoom: CAMERA_ZOOM,
    camX: world.state.ship.x, camY: world.state.ship.y,
  };
  if (name === 'surface') {
    runFor(world, SURFACE_SECONDS);
    const near = world.nearestPlanet();
    const pos = world.planetPos(near.planet);
    ui.camX = pos.x;
    ui.camY = pos.y;
    ui.zoom = 1.5;
    ui.banner = `ORBITING ${near.planet.name.toUpperCase()} — ${near.planet.type.toUpperCase()}`;
    ui.autopilotTarget = near.planet.name;
    return { screen: SCREEN_PLAY, ui };
  }
  if (name === 'discovery') {
    runFor(world, DISCOVERY_SECONDS);
    ui.banner = `DISCOVERY LOG — ${world.state.discoveries} WORLDS CHARTED`;
    return { screen: SCREEN_PLAY, ui };
  }
  if (name === 'standings') {
    return { screen: SCREEN_TITLE, ui };
  }
  // map: the cover — mid-flight, mid-survey, log full, resources on show.
  runFor(world, MAP_SECONDS);
  const near = world.nearestPlanet();
  ui.autopilotTarget = near.planet.name;
  ui.scanPulse = 0.4;
  ui.zoom = 1.25;
  ui.banner = `EN ROUTE TO ${near.planet.name.toUpperCase()} — ${world.state.discoveries} WORLDS CHARTED`;
  return { screen: SCREEN_PLAY, ui };
}
