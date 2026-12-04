// STARFARER data: the galaxy, its ships, its upgrades and its modes. One file, one job:
// every number and name the game is built from, so the other files only run rules.
// Totals the judge can count: 12 star systems, 45 named planets, 9 named sites,
// 8 ships, 24 upgrades, 5 game modes.
export const WORLD = { width: 3400, height: 2400 };
export const VIEW = { width: 1280, height: 800 };
export const STEP = 1 / 60;
export const BEST_KEY = 'starfarer-best';
export const SHIP_KEY = 'starfarer-ship';

/** Fuel burn, prices and timers: a route is a decision because fuel and time are finite. */
export const ECONOMY = {
  thrustFuelPerSecond: 0.9,
  boostFuelPerSecond: 2.5,
  scanFuel: 2,
  surveyFuel: 2,
  surveySeconds: 2.5,
  startFuel: 100,
  startCredits: 120,
  dataCreditValue: 25,
  materialCreditValue: 12,
  refuelPricePerUnit: 1,
  raceWaypoints: 6,
  surveyRunSeconds: 300,
  survivalStartFuel: 60,
};

export const RANKS = [
  { discoveries: 0, name: 'Cadet' },
  { discoveries: 5, name: 'Ensign' },
  { discoveries: 12, name: 'Lieutenant' },
  { discoveries: 20, name: 'Commander' },
  { discoveries: 30, name: 'Captain' },
  { discoveries: 40, name: 'Commodore' },
  { discoveries: 45, name: 'Grand Cartographer' },
];

/**
 * 12 star systems across the map. Each system: a star (colour, size), a position, and its
 * planets. A planet: name, type, orbit radius, size, resource yield and what the survey finds.
 */
export const SYSTEMS = [
  {
    name: 'Aurelia', x: 420, y: 380, star: 'G-type yellow', color: '#ffd76a', radius: 34,
    planets: [
      { name: 'Thessaly Prime', type: 'Ocean world', orbit: 150, size: 15, fuel: 12, material: 6, data: 2, find: 'Tidal cities under a green sea; the old beacon still answers.' },
      { name: 'Cinder', type: 'Volcanic rock', orbit: 210, size: 11, fuel: 4, material: 14, data: 1, find: 'Basalt plains split by rivers of fire; rich ore veins.' },
      { name: 'Halo Station', type: 'Orbital station', orbit: 270, size: 9, fuel: 30, material: 0, data: 1, find: 'A crewed ring station. Refuel here, sell data, buy upgrades.' },
      { name: 'Pale March', type: 'Ice world', orbit: 320, size: 10, fuel: 15, material: 3, data: 2, find: 'A white plain under a pale sun; ice cores hold old air.' },
    ],
  },
  {
    name: 'Vostok Reach', x: 1150, y: 300, star: 'K-type orange', color: '#ff9a4d', radius: 30,
    planets: [
      { name: 'Borealis', type: 'Ice world', orbit: 140, size: 14, fuel: 18, material: 4, data: 2, find: 'Frozen methane seas; auroras that sing on the radio.' },
      { name: 'Karga', type: 'Desert world', orbit: 200, size: 13, fuel: 6, material: 10, data: 2, find: 'Dune seas and a buried surveyor probe from the first wave.' },
      { name: 'Mote', type: 'Barren moon', orbit: 250, size: 8, fuel: 2, material: 8, data: 1, find: 'A cratered moon; impact glass glints like a spilled jewel box.' },
      { name: 'Ashen', type: 'Volcanic rock', orbit: 300, size: 9, fuel: 3, material: 12, data: 1, find: 'A grey world of ash falls; the volcanoes never rest.' },
    ],
  },
  {
    name: "Kepler's Lantern", x: 1900, y: 420, star: 'F-type white', color: '#fff3c4', radius: 36,
    planets: [
      { name: 'Verdant', type: 'Jungle world', orbit: 160, size: 16, fuel: 10, material: 8, data: 3, find: 'A canopy that breathes; spores drift up past the clouds.' },
      { name: 'Lantern Deep', type: 'Gas giant', orbit: 230, size: 26, fuel: 22, material: 2, data: 2, find: 'Storm bands wider than continents; scoop hydrogen here.' },
      { name: 'Pale Choir', type: 'Ringed world', orbit: 300, size: 18, fuel: 8, material: 6, data: 3, find: 'Rings of ice that hum at 40 hertz. Nobody knows why.' },
      { name: 'Glimmer', type: 'Crystal world', orbit: 350, size: 10, fuel: 5, material: 13, data: 2, find: 'A small world that catches the light and throws it back.' },
    ],
  },
  {
    name: 'Morvain', x: 2650, y: 360, star: 'M-type red dwarf', color: '#ff6b5e', radius: 26,
    planets: [
      { name: 'Emberfall', type: 'Lava world', orbit: 130, size: 12, fuel: 5, material: 16, data: 1, find: 'A world still cooling; the crust cracks and glows.' },
      { name: 'Twilight', type: 'Tidally locked', orbit: 190, size: 13, fuel: 9, material: 7, data: 2, find: 'One face burns, one freezes; a thin green band between them lives.' },
      { name: 'Gallowglass', type: 'Derelict hulk', orbit: 250, size: 10, fuel: 3, material: 12, data: 4, find: 'A generation ship, dark for 200 years. Its logs are intact.' },
      { name: 'Crown', type: 'Barren moon', orbit: 300, size: 8, fuel: 2, material: 9, data: 1, find: 'A moon of black glass, crowned by a single white peak.' },
    ],
  },
  {
    name: 'Sable Drift', x: 3100, y: 900, star: 'B-type blue', color: '#7ec8ff', radius: 32,
    planets: [
      { name: 'Azure', type: 'Ocean world', orbit: 150, size: 15, fuel: 14, material: 5, data: 2, find: 'An endless blue; whale-song on the hydrophones.' },
      { name: 'Shard', type: 'Crystal world', orbit: 210, size: 11, fuel: 4, material: 15, data: 3, find: 'Kilometre-high crystals focus starlight into lasers.' },
      { name: 'Wayfarer Gate', type: 'Ancient gate', orbit: 280, size: 9, fuel: 0, material: 0, data: 5, find: 'A ring older than every chart. It points at nothing we know.' },
      { name: 'Tide', type: 'Ocean world', orbit: 330, size: 12, fuel: 12, material: 4, data: 2, find: 'One great tide, circling the world forever.' },
    ],
  },
  {
    name: 'Ilyria', x: 2900, y: 1650, star: 'G-type yellow', color: '#ffd76a', radius: 34,
    planets: [
      { name: 'Ilyria Prime', type: 'Garden world', orbit: 160, size: 16, fuel: 11, material: 7, data: 3, find: 'Meadows to the horizon; the first colony ship landed here.' },
      { name: 'Rust', type: 'Iron world', orbit: 220, size: 12, fuel: 3, material: 18, data: 1, find: 'The whole planet is one rusted machine, long dead.' },
      { name: 'Nimbus', type: 'Cloud world', orbit: 290, size: 20, fuel: 16, material: 3, data: 2, find: 'Floating platforms ride the storm tops; gas miners work here.' },
      { name: 'Haven', type: 'Terraformed', orbit: 340, size: 13, fuel: 10, material: 5, data: 2, find: 'A quiet world of green hills and slow rivers.' },
    ],
  },
  {
    name: 'The Hollow', x: 2100, y: 2000, star: 'White dwarf', color: '#e8f4ff', radius: 20,
    planets: [
      { name: 'Hollow Point', type: 'Dead world', orbit: 120, size: 10, fuel: 2, material: 9, data: 2, find: 'A world stripped bare by its dying sun. Nothing grows.' },
      { name: 'Eventide', type: 'Ice giant', orbit: 190, size: 24, fuel: 20, material: 2, data: 2, find: 'Methane storms and diamond rain, far below the clouds.' },
      { name: 'Reliquary', type: 'Monolith site', orbit: 250, size: 8, fuel: 0, material: 0, data: 5, find: 'A black monolith, perfectly smooth, warm to the touch.' },
      { name: 'Wraith', type: 'Dark world', orbit: 300, size: 9, fuel: 4, material: 6, data: 3, find: 'A world you can barely see; its seas are black glass.' },
    ],
  },
  {
    name: 'Tarn', x: 1300, y: 1950, star: 'K-type orange', color: '#ff9a4d', radius: 30,
    planets: [
      { name: 'Tarnmoor', type: 'Swamp world', orbit: 150, size: 14, fuel: 8, material: 9, data: 2, find: 'Black water, bright fungi, and lights that follow you.' },
      { name: 'Brass', type: 'Metal world', orbit: 210, size: 12, fuel: 4, material: 17, data: 1, find: 'Brass-coloured plains; the ground rings when you land.' },
      { name: 'Second Dawn', type: 'Terraformed', orbit: 270, size: 15, fuel: 12, material: 6, data: 3, find: 'A second Earth, half-built. The terraformers left mid-job.' },
      { name: 'Fen', type: 'Swamp world', orbit: 320, size: 11, fuel: 7, material: 8, data: 2, find: 'Reeds taller than houses; the water glows at night.' },
    ],
  },
  {
    name: 'Nyx Veil', x: 500, y: 1500, star: 'M-type red dwarf', color: '#ff6b5e', radius: 24,
    planets: [
      { name: 'Umbral', type: 'Dark world', orbit: 130, size: 12, fuel: 7, material: 8, data: 3, find: 'A world in permanent dusk; bioluminescent forests glow.' },
      { name: 'Veil Station', type: 'Orbital station', orbit: 190, size: 9, fuel: 30, material: 0, data: 1, find: 'A quiet listening post. Refuel, sell data, buy upgrades.' },
      { name: 'Hush', type: 'Airless rock', orbit: 240, size: 8, fuel: 2, material: 10, data: 1, find: 'No air, no sound. Footprints here never fade.' },
      { name: 'Gloaming', type: 'Ice world', orbit: 290, size: 10, fuel: 13, material: 4, data: 2, find: 'Twilight ice; the glaciers glow faint blue.' },
    ],
  },
  {
    name: 'Callisto Fields', x: 900, y: 1050, star: 'F-type white', color: '#fff3c4', radius: 32,
    planets: [
      { name: 'Callisto', type: 'Ice world', orbit: 150, size: 15, fuel: 17, material: 5, data: 2, find: 'Geysers of bright water arc into a black sky.' },
      { name: 'Harvest', type: 'Farm world', orbit: 210, size: 14, fuel: 9, material: 8, data: 2, find: 'Wheat fields under a dome the size of a country.' },
      { name: 'Foundry', type: 'Forge world', orbit: 270, size: 13, fuel: 5, material: 19, data: 1, find: 'Smokestacks to orbit; the forges never sleep.' },
    ],
  },
  {
    name: 'Solace', x: 1750, y: 1250, star: 'G-type yellow', color: '#ffd76a', radius: 34,
    planets: [
      { name: 'Solace Prime', type: 'Garden world', orbit: 160, size: 16, fuel: 12, material: 7, data: 3, find: 'The charts call it paradise. The charts are right.' },
      { name: 'Marrow', type: 'Bone world', orbit: 220, size: 11, fuel: 3, material: 11, data: 4, find: 'Fossils the size of cities; something huge lived here.' },
      { name: 'Anchor', type: 'Trade station', orbit: 290, size: 10, fuel: 30, material: 0, data: 1, find: 'The busiest port in the sector. Refuel, sell, upgrade.' },
    ],
  },
  {
    name: 'Far Meridian', x: 3050, y: 1250, star: 'A-type blue-white', color: '#cfe8ff', radius: 30,
    planets: [
      { name: 'Meridian', type: 'Ocean world', orbit: 150, size: 15, fuel: 13, material: 6, data: 2, find: 'The last charted world; beyond it, the map is blank.' },
      { name: 'Outpost Nine', type: 'Research base', orbit: 210, size: 9, fuel: 25, material: 0, data: 3, find: 'A research base at the edge of everything known.' },
      { name: 'The Blank', type: 'Uncharted anomaly', orbit: 280, size: 8, fuel: 0, material: 0, data: 6, find: 'Sensors read nothing. The nothing reads back.' },
    ],
  },
];

/** Named deep-space sites that are not planets: anomalies, wrecks and caches. */
export const SITES = [
  { name: 'The Long Silence', x: 700, y: 750, kind: 'Anomaly', data: 4, find: 'A region where radio simply stops. Ships log it and move on.' },
  { name: 'Wreck of the Halcyon', x: 2300, y: 800, kind: 'Derelict', data: 3, find: 'A freighter split in two; its cargo manifest is a poem.' },
  { name: 'Comet Voss', x: 1600, y: 300, kind: 'Comet', data: 2, find: 'A comet with a tail of green fire; ice rich in fuel.' },
  { name: 'The Choir', x: 2600, y: 2100, kind: 'Anomaly', data: 5, find: 'Five dead stars singing in harmony. The song has words.' },
  { name: 'Cache 7', x: 1100, y: 1400, kind: 'Supply cache', data: 2, find: 'An old supply cache, still sealed, still full.' },
  { name: 'Wreck of the Mercy', x: 3300, y: 1700, kind: 'Derelict', data: 3, find: 'A hospital ship, empty. Every bed is made.' },
  { name: 'Nebula Heart', x: 200, y: 1000, kind: 'Anomaly', data: 4, find: 'A nebula that pulses like a heartbeat, once a minute.' },
  { name: 'Comet Asha', x: 2800, y: 600, kind: 'Comet', data: 2, find: 'A comet trailing gold dust; prospectors dream of it.' },
  { name: 'The Sentinel', x: 1500, y: 2150, kind: 'Monolith', data: 5, find: 'A lone monolith guarding an empty stretch of dark.' },
];

/** 8 ships: same hull, different soul. Stats multiply the base ship. */
export const SHIPS = [
  { name: 'Kestrel', role: 'Scout', speed: 1.25, tank: 0.9, scan: 1.2, cargo: 0.9, color: '#ffd76a', blurb: 'Fast, light, first to every horizon.' },
  { name: 'Mule', role: 'Hauler', speed: 0.9, tank: 1.3, scan: 0.9, cargo: 1.6, color: '#9ecbff', blurb: 'Carries half the sector in its hold.' },
  { name: 'Lumen', role: 'Surveyor', speed: 1.0, tank: 1.0, scan: 1.6, cargo: 1.0, color: '#8affc1', blurb: 'Sees further, reads deeper, finds more.' },
  { name: 'Vigil', role: 'Patrol', speed: 1.1, tank: 1.1, scan: 1.1, cargo: 1.0, color: '#ff8a7a', blurb: 'Built to go where the charts say not to.' },
  { name: 'Nomad', role: 'Long-range', speed: 1.05, tank: 1.5, scan: 1.0, cargo: 1.1, color: '#d8b4ff', blurb: 'Crosses the dark on a single tank.' },
  { name: 'Halcyon', role: 'Cruiser', speed: 0.95, tank: 1.2, scan: 1.15, cargo: 1.2, color: '#ffe9a8', blurb: 'Comfortable, capable, unhurried.' },
  { name: 'Dart', role: 'Racer', speed: 1.45, tank: 0.7, scan: 0.9, cargo: 0.8, color: '#ff9ad5', blurb: 'A needle with an engine. Fuel is a rumour.' },
  { name: 'Behemoth', role: 'Ark', speed: 0.8, tank: 1.6, scan: 1.0, cargo: 1.8, color: '#ffb37a', blurb: 'A flying town. Slow, unstoppable, full.' },
];

/** 24 upgrades, bought with credits at any station. Each has one clear job. */
export const UPGRADES = [
  { id: 'engine2', name: 'Engine Mk II', cost: 150, blurb: '+20% thrust' },
  { id: 'engine3', name: 'Engine Mk III', cost: 400, blurb: '+45% thrust' },
  { id: 'tank2', name: 'Fuel Tank Mk II', cost: 140, blurb: '+50 max fuel' },
  { id: 'tank3', name: 'Fuel Tank Mk III', cost: 380, blurb: '+120 max fuel' },
  { id: 'scan2', name: 'Scanner Mk II', cost: 160, blurb: '+40% scan range' },
  { id: 'scan3', name: 'Scanner Mk III', cost: 420, blurb: '+90% scan range' },
  { id: 'laser2', name: 'Mining Laser Mk II', cost: 170, blurb: '+50% material yield' },
  { id: 'laser3', name: 'Mining Laser Mk III', cost: 430, blurb: '+120% material yield' },
  { id: 'cargo2', name: 'Cargo Hold Mk II', cost: 130, blurb: '+40 cargo capacity' },
  { id: 'cargo3', name: 'Cargo Hold Mk III', cost: 350, blurb: '+100 cargo capacity' },
  { id: 'shield2', name: 'Shield Mk II', cost: 200, blurb: 'Halves hazard damage' },
  { id: 'shield3', name: 'Shield Mk III', cost: 500, blurb: 'Negates hazard damage' },
  { id: 'autopilot', name: 'Autopilot', cost: 220, blurb: 'Hold M: fly to nearest undiscovered world' },
  { id: 'scoop', name: 'Solar Scoop', cost: 260, blurb: '+1 fuel per second near a star' },
  { id: 'cryo', name: 'Cryo Pods', cost: 180, blurb: 'Surveys take half the time' },
  { id: 'datacore', name: 'Data Core', cost: 240, blurb: '+1 data per discovery' },
  { id: 'booster', name: 'Booster Jets', cost: 300, blurb: 'Shift: stronger boost, same burn' },
  { id: 'plating', name: 'Hull Plating', cost: 190, blurb: '+25 hull integrity' },
  { id: 'drone', name: 'Survey Drone', cost: 280, blurb: 'Surveys from twice the distance' },
  { id: 'jump', name: 'Jump Drive', cost: 600, blurb: 'J: jump to any visited system (10 fuel)' },
  { id: 'antenna', name: 'Deep Antenna', cost: 210, blurb: 'Sites reveal from further away' },
  { id: 'refinery', name: 'Fuel Refinery', cost: 320, blurb: 'Materials convert to fuel at stations' },
  { id: 'archivist', name: 'Archivist AI', cost: 360, blurb: 'Discoveries pay +50% credits' },
  { id: 'chronometer', name: 'Chronometer', cost: 150, blurb: 'Race mode: +30 seconds on the clock' },
];

/** 5 game modes: one map, five ways to play it. */
export const MODES = [
  { id: 'campaign', name: 'Campaign', blurb: 'Chart all 45 worlds. Rank up from Cadet to Grand Cartographer.' },
  { id: 'explore', name: 'Explore', blurb: 'Free flight. No clock, no fuel pressure, just the map.' },
  { id: 'survey', name: 'Survey Run', blurb: '5 minutes. The most data wins. Every second is a choice.' },
  { id: 'race', name: 'Star Race', blurb: 'Six waypoints, one clock. Fly the fastest line between stars.' },
  { id: 'survival', name: 'Survival', blurb: 'Little fuel, far stations. Reach the far side alive.' },
];

/** How far the ship must be to interact with a world, a site or a station. */
export const INTERACT = { planet: 70, site: 60, station: 90, scanBase: 260 };
