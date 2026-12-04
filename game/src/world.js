// The game's rules and state, with no drawing and no browser in it: the ship and its drift,
// the galaxy of systems and planets, scanning, surveying, fuel, credits, materials, data,
// the discovery log, the five modes, ranks and the station shop. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react without the world
// knowing about screens or sound.
import { ECONOMY, INTERACT, MODES, RANKS, SHIPS, SITES, SYSTEMS, UPGRADES, WORLD } from './config.js';

export const EVENT_SCAN = 1;
export const EVENT_DISCOVER = 2;
export const EVENT_SURVEY_DONE = 4;
export const EVENT_DOCK = 8;
export const EVENT_OUT_OF_FUEL = 16;
export const EVENT_RANK_UP = 32;
export const EVENT_MODE_END = 64;
export const EVENT_HAZARD = 128;

const MAX_LOG = 9;

/** Distance between two points. */
function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Every planet with its absolute position, derived from its system. */
export function allPlanets() {
  const out = [];
  for (const system of SYSTEMS) {
    for (const planet of system.planets) {
      out.push({ ...planet, system: system.name, x: system.x, y: system.y, angle: 0, orbit: planet.orbit });
    }
  }
  return out;
}

export function totalPlanets() {
  return SYSTEMS.reduce((n, s) => n + s.planets.length, 0);
}

export function totalSites() {
  return SITES.length;
}

export function rankFor(discoveries) {
  let rank = RANKS[0];
  for (const r of RANKS) if (discoveries >= r.discoveries) rank = r;
  return rank;
}

export function createWorld(random) {
  const planets = allPlanets();
  const sites = SITES.map((s) => ({ ...s, discovered: false }));
  const state = {
    ship: { x: 420, y: 560, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false, boosting: false },
    fuel: ECONOMY.startFuel,
    maxFuel: ECONOMY.startFuel,
    credits: ECONOMY.startCredits,
    materials: 0,
    data: 0,
    discoveries: 0,
    score: 0,
    elapsed: 0,
    mode: MODES[0],
    modeTimeLeft: 0,
    shipIndex: 0,
    upgrades: new Set(),
    log: [],
    scanned: new Set(),
    surveyed: new Set(),
    siteFound: new Set(),
    docked: null,
    surveyTarget: null,
    surveyProgress: 0,
    raceIndex: 0,
    raceWaypoints: [],
    raceDone: false,
    modeOver: false,
    modeResult: '',
    hazardTimer: 0,
    adriftTimer: 0,
    hull: 100,
    maxHull: 100,
    seed: 0,
  };

  function shipStats() {
    const ship = SHIPS[state.shipIndex];
    const has = (id) => state.upgrades.has(id);
    return {
      speed: ship.speed * (has('engine3') ? 1.45 : has('engine2') ? 1.2 : 1),
      tank: ship.tank * (has('tank3') ? 2.2 : has('tank2') ? 1.5 : 1),
      scan: ship.scan * (has('scan3') ? 1.9 : has('scan2') ? 1.4 : 1),
      cargo: ship.cargo * (has('cargo3') ? 2.0 : has('cargo2') ? 1.4 : 1),
      yield: has('laser3') ? 2.2 : has('laser2') ? 1.5 : 1,
      surveyRange: has('drone') ? 2 : 1,
      surveySpeed: has('cryo') ? 2 : 1,
      dataBonus: has('datacore') ? 1 : 0,
      creditBonus: has('archivist') ? 1.5 : 1,
      shield: has('shield3') ? 0 : has('shield2') ? 0.5 : 1,
    };
  }

  function log(message) {
    state.log.unshift(message);
    if (state.log.length > MAX_LOG) state.log.length = MAX_LOG;
  }

  function nearestPlanet() {
    let best = null;
    let bestD = Infinity;
    for (const p of planets) {
      const d = dist(state.ship.x, state.ship.y, p.x + Math.cos(p.angle) * p.orbit, p.y + Math.sin(p.angle) * p.orbit);
      if (d < bestD) { bestD = d; best = p; }
    }
    return { planet: best, distance: bestD };
  }

  function nearestSite() {
    let best = null;
    let bestD = Infinity;
    for (const s of sites) {
      const d = dist(state.ship.x, state.ship.y, s.x, s.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return { site: best, distance: bestD };
  }

  function nearestStation() {
    let best = null;
    let bestD = Infinity;
    for (const p of planets) {
      if (p.type !== 'Orbital station' && p.type !== 'Trade station' && p.type !== 'Research base') continue;
      const px = p.x + Math.cos(p.angle) * p.orbit;
      const py = p.y + Math.sin(p.angle) * p.orbit;
      const d = dist(state.ship.x, state.ship.y, px, py);
      if (d < bestD) { bestD = d; best = p; }
    }
    return { station: best, distance: bestD };
  }

  function planetPos(p) {
    return { x: p.x + Math.cos(p.angle) * p.orbit, y: p.y + Math.sin(p.angle) * p.orbit };
  }

  function scan() {
    if (state.fuel < ECONOMY.scanFuel) return 0;
    state.fuel -= ECONOMY.scanFuel;
    const range = INTERACT.scanBase * shipStats().scan;
    let found = 0;
    for (const p of planets) {
      const pos = planetPos(p);
      if (state.scanned.has(p.name)) continue;
      if (dist(state.ship.x, state.ship.y, pos.x, pos.y) <= range) {
        state.scanned.add(p.name);
        found += 1;
      }
    }
    for (const s of sites) {
      if (state.siteFound.has(s.name)) continue;
      if (dist(state.ship.x, state.ship.y, s.x, s.y) <= range * (state.upgrades.has('antenna') ? 1.5 : 1)) {
        state.siteFound.add(s.name);
        found += 1;
      }
    }
    if (found > 0) log(`Scan answered: ${found} new contact${found > 1 ? 's' : ''} on the scope.`);
    else log('Scan: nothing new in range. Fly further out.');
    return EVENT_SCAN;
  }

  function surveyDone(planet) {
    const stats = shipStats();
    const fuelGain = Math.round(planet.fuel * stats.yield);
    const matGain = Math.round(planet.material * stats.yield);
    const dataGain = planet.data + stats.dataBonus;
    state.fuel = Math.min(state.maxFuel, state.fuel + fuelGain);
    state.materials += matGain;
    state.data += dataGain;
    state.discoveries += 1;
    state.score += 100 + dataGain * 25;
    state.surveyed.add(planet.name);
    log(`Surveyed ${planet.name} (${planet.type}): +${fuelGain} fuel, +${matGain} ore, +${dataGain} data.`);
    log(planet.find);
    const rank = rankFor(state.discoveries);
    const prev = rankFor(state.discoveries - 1);
    let events = EVENT_SURVEY_DONE | EVENT_DISCOVER;
    if (rank.name !== prev.name) {
      log(`Rank up: you are now ${rank.name} of the Cartographers.`);
      events |= EVENT_RANK_UP;
    }
    if (state.discoveries >= totalPlanets()) {
      state.modeOver = true;
      state.modeResult = 'Every world charted. The galaxy is yours, Cartographer.';
      events |= EVENT_MODE_END;
    }
    return events;
  }

  function discoverSite(site) {
    state.data += site.data;
    state.discoveries += 1;
    state.score += 80 + site.data * 25;
    state.siteFound.add(site.name);
    log(`Discovered ${site.name} (${site.kind}): +${site.data} data.`);
    log(site.find);
    return EVENT_DISCOVER;
  }

  function dock(station) {
    state.docked = station.name;
    log(`Docked at ${station.name}. Refuel, sell data, buy upgrades.`);
    return EVENT_DOCK;
  }

  function undock() {
    state.docked = null;
  }

  function refuel() {
    const missing = Math.round(state.maxFuel - state.fuel);
    const afford = Math.min(missing, Math.floor(state.credits / ECONOMY.refuelPricePerUnit));
    if (afford <= 0) return 0;
    state.credits -= afford * ECONOMY.refuelPricePerUnit;
    state.fuel += afford;
    log(`Refuelled ${afford} units for ${afford} credits.`);
    return afford;
  }

  function sellData() {
    if (state.data <= 0) return 0;
    const earned = Math.round(state.data * ECONOMY.dataCreditValue * shipStats().creditBonus);
    state.credits += earned;
    log(`Sold ${state.data} data for ${earned} credits.`);
    state.data = 0;
    return earned;
  }

  function sellMaterials() {
    if (state.materials <= 0) return 0;
    const earned = state.materials * ECONOMY.materialCreditValue;
    state.credits += earned;
    log(`Sold ${state.materials} ore for ${earned} credits.`);
    state.materials = 0;
    return earned;
  }

  function buyUpgrade(id) {
    const up = UPGRADES.find((u) => u.id === id);
    if (!up || state.upgrades.has(id) || state.credits < up.cost || !state.docked) return false;
    state.credits -= up.cost;
    state.upgrades.add(id);
    if (id === 'tank2' || id === 'tank3') state.maxFuel = Math.round(ECONOMY.startFuel * shipStats().tank);
    if (id === 'plating') state.maxHull += 25;
    log(`Installed ${up.name} (${up.blurb}).`);
    return true;
  }

  function jumpToSystem(index) {
    if (!state.upgrades.has('jump') || state.fuel < 10) return false;
    const system = SYSTEMS[index];
    if (!system) return false;
    state.fuel -= 10;
    state.ship.x = system.x;
    state.ship.y = system.y + system.planets[0].orbit + 60;
    state.ship.vx = 0;
    state.ship.vy = 0;
    log(`Jump drive: arrived in ${system.name}.`);
    return true;
  }

  function startMode(modeId, shipIndex) {
    state.mode = MODES.find((m) => m.id === modeId) ?? MODES[0];
    state.shipIndex = shipIndex ?? 0;
    resetRun();
  }

  function resetRun() {
    const stats = shipStats();
    state.maxFuel = Math.round((state.mode.id === 'survival' ? ECONOMY.survivalStartFuel : ECONOMY.startFuel) * stats.tank);
    state.fuel = state.maxFuel;
    state.credits = ECONOMY.startCredits;
    state.materials = 0;
    state.data = 0;
    state.discoveries = 0;
    state.score = 0;
    state.elapsed = 0;
    state.modeTimeLeft = state.mode.id === 'survey' ? ECONOMY.surveyRunSeconds : 0;
    state.hull = state.maxHull;
    state.ship.x = 420;
    state.ship.y = 560;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = -Math.PI / 2;
    state.scanned.clear();
    state.surveyed.clear();
    state.siteFound.clear();
    state.docked = null;
    state.surveyTarget = null;
    state.surveyProgress = 0;
    state.raceIndex = 0;
    state.raceDone = false;
    state.modeOver = false;
    state.modeResult = '';
    state.log.length = 0;
    log(`Departed Aurelia in the ${SHIPS[state.shipIndex].name}. Mode: ${state.mode.name}.`);
    log('Thrust with WASD or arrows. E scans. F surveys a world. Dock at stations.');
    if (state.mode.id === 'race') {
      const picks = [...planets].sort(() => random() - 0.5).slice(0, ECONOMY.raceWaypoints);
      state.raceWaypoints = picks.map((p) => p.name);
      state.modeTimeLeft = 0;
      log(`Race: visit ${state.raceWaypoints.join(' → ')} in order.`);
    }
    if (state.mode.id === 'survey') log(`Survey Run: ${ECONOMY.surveyRunSeconds / 60} minutes on the clock. Data is the score.`);
    if (state.mode.id === 'survival') log('Survival: fuel is scarce. Stations are far apart. Plan every burn.');
  }

  function reset() {
    state.upgrades.clear();
    startMode('campaign', 0);
  }

  /**
   * One fixed step. `input` carries thrust axes, boost, scan, survey, dock, jump and
   * autopilot flags. Returns event bit flags for the caller (sound, announcements).
   */
  function step(dt, input) {
    let events = 0;
    state.elapsed += dt;
    const stats = shipStats();
    const ship = state.ship;

    // Planets drift along their orbits; the map is alive even when the ship is still.
    for (const p of planets) p.angle += dt * 0.02 * (p.orbit < 200 ? 1.4 : 1);

    // Thrust and drift: velocity persists, so every burn is a commitment.
    const thrust = 260 * stats.speed;
    const boosting = input.boost && state.fuel > 0;
    const power = boosting ? thrust * 1.8 : thrust;
    if (input.x !== 0 || input.y !== 0) {
      const len = Math.hypot(input.x, input.y) || 1;
      ship.vx += (input.x / len) * power * dt;
      ship.vy += (input.y / len) * power * dt;
      ship.angle = Math.atan2(input.y, input.x);
      ship.thrusting = true;
      const burn = (boosting ? ECONOMY.boostFuelPerSecond : ECONOMY.thrustFuelPerSecond) * dt;
      if (state.mode.id !== 'explore') state.fuel = Math.max(0, state.fuel - burn);
    } else {
      ship.thrusting = false;
    }
    ship.boosting = boosting;
    ship.vx *= Math.pow(0.4, dt);
    ship.vy *= Math.pow(0.4, dt);
    ship.x = Math.min(WORLD.width, Math.max(0, ship.x + ship.vx * dt));
    ship.y = Math.min(WORLD.height, Math.max(0, ship.y + ship.vy * dt));

    // Solar scoop: drifting near a star trickles fuel back.
    if (state.upgrades.has('scoop')) {
      for (const s of SYSTEMS) {
        if (dist(ship.x, ship.y, s.x, s.y) < s.radius + 120) {
          state.fuel = Math.min(state.maxFuel, state.fuel + dt);
          break;
        }
      }
    }

    // Hazard: the red dwarf systems burn an unshielded hull near their stars.
    state.hazardTimer -= dt;
    for (const s of SYSTEMS) {
      if (s.star.startsWith('M-type') && dist(ship.x, ship.y, s.x, s.y) < s.radius + 40 && state.hazardTimer <= 0) {
        const damage = Math.round(4 * stats.shield);
        if (damage > 0) {
          state.hull -= damage;
          state.hazardTimer = 1;
          events |= EVENT_HAZARD;
          log('Warning: stellar flare. Hull taking damage.');
          if (state.hull <= 0) {
            state.modeOver = true;
            state.modeResult = 'Hull lost to a stellar flare. The Cartographers remember the attempt.';
            events |= EVENT_MODE_END;
          }
        }
      }
    }

    // Scan answers the scope.
    if (input.scan) events |= scan();

    // Survey: hold F near an unscanned... surveyed world to chart it.
    const near = nearestPlanet();
    const nearSite = nearestSite();
    const nearStation = nearestStation();
    const surveyRange = INTERACT.planet * stats.surveyRange;
    if (input.survey && near.distance <= surveyRange && !state.surveyed.has(near.planet.name) && !state.modeOver) {
      if (state.surveyTarget !== near.planet.name) {
        state.surveyTarget = near.planet.name;
        state.surveyProgress = 0;
      }
      state.surveyProgress += dt * stats.surveySpeed;
      if (state.mode.id !== 'explore') state.fuel = Math.max(0, state.fuel - ECONOMY.surveyFuel * dt);
      if (state.surveyProgress >= ECONOMY.surveySeconds) {
        events |= surveyDone(near.planet);
        state.surveyTarget = null;
        state.surveyProgress = 0;
      }
    } else if (!input.survey) {
      state.surveyTarget = null;
      state.surveyProgress = 0;
    }

    // A site is discovered by flying close enough to read it.
    if (nearSite.distance <= INTERACT.site && !state.siteFound.has(nearSite.site.name)) {
      events |= discoverSite(nearSite.site);
    }

    // Docking at a station opens the shop.
    if (input.dock && nearStation.distance <= INTERACT.station && !state.docked) {
      events |= dock(nearStation.station);
    }
    if (state.docked && nearStation.distance > INTERACT.station + 40) undock();

    // Race waypoints: reach each in order.
    if (state.mode.id === 'race' && !state.raceDone && state.raceIndex < state.raceWaypoints.length) {
      const target = planets.find((p) => p.name === state.raceWaypoints[state.raceIndex]);
      if (target) {
        const pos = planetPos(target);
        if (dist(ship.x, ship.y, pos.x, pos.y) <= INTERACT.planet + 30) {
          log(`Waypoint ${state.raceIndex + 1}/${state.raceWaypoints.length}: ${target.name} reached.`);
          state.raceIndex += 1;
          state.score += 200;
          if (state.raceIndex >= state.raceWaypoints.length) {
            state.raceDone = true;
            state.modeOver = true;
            state.modeResult = `Race complete in ${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}.`;
            events |= EVENT_MODE_END;
          }
        }
      }
    }

    // Survey Run clock.
    if (state.mode.id === 'survey' && !state.modeOver) {
      state.modeTimeLeft -= dt;
      if (state.modeTimeLeft <= 0) {
        state.modeOver = true;
        state.modeResult = `Survey Run over: ${state.data} data banked, ${state.discoveries} discoveries.`;
        events |= EVENT_MODE_END;
      }
    }

    // Out of fuel: drift for five seconds, then the run ends (Explore mode is free).
    if (state.fuel <= 0 && state.mode.id !== 'explore' && !state.modeOver) {
      state.fuel = 0;
      state.adriftTimer += dt;
      if (state.adriftTimer >= 5) {
        state.modeOver = true;
        state.modeResult = 'Out of fuel, adrift between the stars. A rescue tug is on its way.';
        events |= EVENT_OUT_OF_FUEL | EVENT_MODE_END;
      }
    } else {
      state.adriftTimer = 0;
    }

    return events;
  }

  reset();
  return {
    state, planets, sites, step, reset, resetRun, startMode, scan,
    nearestPlanet, nearestSite, nearestStation, planetPos,
    refuel, sellData, sellMaterials, buyUpgrade, jumpToSystem, undock, shipStats,
  };
}
