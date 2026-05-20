/* ══════════════════════════════════════════
   AeroFuel Optimizer — Application Logic
   Data: Backend API (falls back to localStorage)
══════════════════════════════════════════ */

const API_BASE = window.location.origin;

/* ── LOADER ── */
const AUTH_KEY = 'aerofuel_logged_in';

function isAuthenticated() {
  return localStorage.getItem(AUTH_KEY) === 'true';
}

function logout() {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem('aerofuel_user');
  window.location.href = 'login.html';
}

window.addEventListener('load', () => {
  if (!isAuthenticated()) {
    setTimeout(() => { window.location.href = 'login.html'; }, 2000);
    return;
  }
  setTimeout(() => { document.getElementById('loader').classList.add('out'); }, 1200);
});

/* ── BACKGROUND CANVAS ── */
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');
let W, H, particles = [];

function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
window.addEventListener('resize', resize);
resize();

class Particle {
  constructor() { this.reset(true); }
  reset(init) {
    this.x = Math.random() * W;
    this.y = init ? Math.random() * H : H + 10;
    this.vx = (Math.random() - 0.5) * 0.3;
    this.vy = -Math.random() * 0.4 - 0.1;
    this.alpha = Math.random() * 0.4 + 0.05;
    this.r = Math.random() * 1.2 + 0.3;
  }
  update() { this.x += this.vx; this.y += this.vy; if (this.y < -10) this.reset(false); }
  draw() {
    ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(232,240,50,${this.alpha})`; ctx.fill();
  }
}

const routeLines = [
  { x1: 0.1, y1: 0.3, x2: 0.9, y2: 0.1, prog: 0, speed: 0.0008 },
  { x1: 0.0, y1: 0.6, x2: 0.7, y2: 0.4, prog: 0.3, speed: 0.0006 },
  { x1: 0.2, y1: 0.9, x2: 0.95, y2: 0.55, prog: 0.6, speed: 0.0007 },
  { x1: 0.05, y1: 0.15, x2: 0.85, y2: 0.7, prog: 0.5, speed: 0.0005 },
];
for (let i = 0; i < 80; i++) particles.push(new Particle());

function animateBg() {
  ctx.clearRect(0, 0, W, H);
  particles.forEach(p => { p.update(); p.draw(); });
  ctx.strokeStyle = 'rgba(245,243,238,0.025)'; ctx.lineWidth = 0.5;
  for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  routeLines.forEach(l => {
    l.prog = (l.prog + l.speed) % 1;
    const sx = l.x1 * W, sy = l.y1 * H, ex = l.x2 * W, ey = l.y2 * H;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey);
    ctx.strokeStyle = 'rgba(232,240,50,0.04)'; ctx.lineWidth = 0.5; ctx.stroke();
    const px = sx + (ex - sx) * l.prog, py = sy + (ey - sy) * l.prog;
    ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(232,240,50,0.7)'; ctx.fill();
    const t0 = Math.max(0, l.prog - 0.05);
    const tx0 = sx + (ex - sx) * t0, ty0 = sy + (ey - sy) * t0;
    const grad = ctx.createLinearGradient(tx0, ty0, px, py);
    grad.addColorStop(0, 'rgba(232,240,50,0)'); grad.addColorStop(1, 'rgba(232,240,50,0.35)');
    ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.lineTo(px, py);
    ctx.strokeStyle = grad; ctx.lineWidth = 1.2; ctx.stroke();
  });
  requestAnimationFrame(animateBg);
}
animateBg();

/* ── NAV SCROLL ── */
window.addEventListener('scroll', () => {
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 60);
});

/* ── SCROLL REVEAL ── */
const reveals = document.querySelectorAll('.reveal');
const ro = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); ro.unobserve(e.target); } });
}, { threshold: 0.08 });
reveals.forEach(el => ro.observe(el));

/* ── LABEL HELPERS ── */
function updateLabel(id, val, unit) { document.getElementById(id).textContent = Number(val).toLocaleString() + unit; }
function updateWindLabel() {
  const v = parseInt(document.getElementById('wind').value);
  const label = v === 0 ? '0 km/h (calm)' : v > 0 ? `+${v} km/h headwind` : `${Math.abs(v)} km/h tailwind`;
  document.getElementById('lbl-wind').textContent = label;
}

/* ══════════════════════════════════════════
   AIRCRAFT DATA
══════════════════════════════════════════ */
const aircraftData = {
  A320: {
    baseFuel: 3.50, stdWeight: 73500, optAlt: 35000,
    cruiseSpeed: 840, fuelPrice: 0.72,
    minAlt: 28000, maxAlt: 39000, minWeight: 42000, maxWeight: 78000,
    minSpeed: 780, maxSpeed: 900,
    label: 'Airbus A320', typicalDist: 2000,
  },
  B737: {
    baseFuel: 3.30, stdWeight: 72000, optAlt: 35000,
    cruiseSpeed: 840, fuelPrice: 0.72,
    minAlt: 28000, maxAlt: 41000, minWeight: 41000, maxWeight: 79000,
    minSpeed: 780, maxSpeed: 900,
    label: 'Boeing 737-800', typicalDist: 2200,
  },
  B777: {
    baseFuel: 7.80, stdWeight: 248000, optAlt: 37000,
    cruiseSpeed: 905, fuelPrice: 0.68,
    minAlt: 31000, maxAlt: 43000, minWeight: 145000, maxWeight: 299000,
    minSpeed: 850, maxSpeed: 960,
    label: 'Boeing 777-300ER', typicalDist: 9000,
  },
  ATR72: {
    baseFuel: 1.20, stdWeight: 20700, optAlt: 25000,
    cruiseSpeed: 510, fuelPrice: 0.78,
    minAlt: 14000, maxAlt: 27000, minWeight: 13000, maxWeight: 23000,
    minSpeed: 420, maxSpeed: 560,
    label: 'ATR 72-600', typicalDist: 600,
  },
  C172: {
    baseFuel: 0.15, stdWeight: 1040, optAlt: 8500,
    cruiseSpeed: 225, fuelPrice: 1.10,
    minAlt: 2000, maxAlt: 14000, minWeight: 750, maxWeight: 1200,
    minSpeed: 160, maxSpeed: 280,
    label: 'Cessna 172', typicalDist: 300,
  },
  C130: {
    baseFuel: 5.50, stdWeight: 55000, optAlt: 25000,
    cruiseSpeed: 592, fuelPrice: 0.70,
    minAlt: 10000, maxAlt: 30000, minWeight: 35000, maxWeight: 70300,
    minSpeed: 450, maxSpeed: 650,
    label: 'Lockheed C-130 Hercules', typicalDist: 2500,
  },
  B2: {
    baseFuel: 12.50, stdWeight: 152200, optAlt: 40000,
    cruiseSpeed: 1010, fuelPrice: 0.75,
    minAlt: 20000, maxAlt: 50000, minWeight: 90000, maxWeight: 152200,
    minSpeed: 700, maxSpeed: 1060,
    label: 'Northrop B-2 Spirit', typicalDist: 6000,
  },
  F16: {
    baseFuel: 3.80, stdWeight: 8570, optAlt: 30000,
    cruiseSpeed: 2124, fuelPrice: 0.80,
    minAlt: 15000, maxAlt: 50000, minWeight: 5500, maxWeight: 19200,
    minSpeed: 800, maxSpeed: 2170,
    label: 'General Dynamics F-16', typicalDist: 1500,
  },
};

function applyAircraftDefaults(type) {
  const ac = aircraftData[type];
  if (!ac) return;

  const setSlider = (id, val, min, max, labelId, suffix, decimals) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (min != null) el.min = min;
    if (max != null) el.max = max;
    el.value = val;
    const lbl = document.getElementById(labelId);
    if (!lbl) return;
    const display = decimals != null ? parseFloat(val).toFixed(decimals) : Number(val).toLocaleString();
    lbl.textContent = display + suffix;
  };

  const distMax = ac.typicalDist > 5000 ? 15000 : ac.typicalDist > 1000 ? 10000 : 2000;
  const distStep = ac.typicalDist > 1000 ? 50 : 10;
  const distEl = document.getElementById('distance');
  if (distEl) { distEl.max = distMax; distEl.step = distStep; distEl.value = ac.typicalDist; }
  const distLbl = document.getElementById('lbl-dist');
  if (distLbl) distLbl.textContent = Number(ac.typicalDist).toLocaleString() + ' km';

  const setHint = (minId, maxId, min, max, suffix) => {
    const mn = document.getElementById(minId);
    const mx = document.getElementById(maxId);
    if (mn) mn.textContent = Number(min).toLocaleString() + suffix;
    if (mx) mx.textContent = Number(max).toLocaleString() + suffix;
  };
  setHint('hint-dist-min', 'hint-dist-max', 100, distMax, ' km');
  setHint('hint-weight-min', 'hint-weight-max', ac.minWeight, ac.maxWeight, ' kg');
  setHint('hint-alt-min', 'hint-alt-max', ac.minAlt, ac.maxAlt, ' ft');
  setHint('hint-speed-min', 'hint-speed-max', ac.minSpeed, ac.maxSpeed, ' km/h');

  setSlider('payload', ac.stdWeight, ac.minWeight, ac.maxWeight, 'lbl-weight', ' kg', null);
  setSlider('altitude', ac.optAlt, ac.minAlt, ac.maxAlt, 'lbl-alt', ' ft', null);
  setSlider('speed', ac.cruiseSpeed, ac.minSpeed, ac.maxSpeed, 'lbl-speed', ' km/h', null);
  setSlider('price', ac.fuelPrice, 0.3, 2.0, 'lbl-price', ' USD', 2);
  setSlider('wind', 0, -150, 150, 'lbl-wind', '', null);
  updateWindLabel();
  document.getElementById('lbl-aircraft').textContent = ac.label;
}

let globalAircraftType = 'A320';
let globalDepCode = null;
let globalDestCode = null;
let globalRouteDist = null;

function syncAircraftGlobal(type) {
  if (!aircraftData[type]) return;
  globalAircraftType = type;
  const ac = aircraftData[type];

  ['aircraft','ml-aircraft','sc-aircraft','rv-aircraft','div-aircraft'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = type;
  });

  const lblAc = document.getElementById('lbl-aircraft');
  if (lblAc) lblAc.textContent = ac.label;

  applyAircraftDefaults(type);

  if (globalRouteDist) {
    syncDistanceEverywhere(globalRouteDist);
  } else {
    syncDistanceEverywhere(ac.typicalDist);
  }

  const mlSpeed = document.getElementById('ml-speed');
  const mlAlt = document.getElementById('ml-altitude');
  if (mlSpeed) mlSpeed.value = ac.cruiseSpeed;
  if (mlAlt) mlAlt.value = ac.optAlt;

  if (!globalRouteDist) {
    const scPrice = document.getElementById('sc-price');
    const rvPrice = document.getElementById('rv-price');
    const rvWeight = document.getElementById('rv-weight');
    if (scPrice) scPrice.value = ac.fuelPrice.toFixed(2);
    if (rvPrice) rvPrice.value = ac.fuelPrice.toFixed(2);
    if (rvWeight) rvWeight.value = ac.stdWeight;
  }
}

function syncDistanceEverywhere(dist) {
  const distEl = document.getElementById('distance');
  const distLbl = document.getElementById('lbl-dist');
  if (distEl && dist) {
    const ac = aircraftData[globalAircraftType];
    const distMax = dist > 5000 ? 15000 : dist > 1000 ? 10000 : 2000;
    distEl.max = distMax;
    distEl.step = dist > 1000 ? 50 : 10;
    distEl.value = dist;
    if (distLbl) distLbl.textContent = Number(dist).toLocaleString() + ' km';
    const mn = document.getElementById('hint-dist-min');
    const mx = document.getElementById('hint-dist-max');
    if (mn) mn.textContent = '100 km';
    if (mx) mx.textContent = Number(distMax).toLocaleString() + ' km';
  }

  const scDist = document.getElementById('sc-dist');
  if (scDist && dist) scDist.value = dist;

  const rvDist = document.getElementById('rv-dist');
  if (rvDist && dist) rvDist.value = dist;
}

function onRouteResolved() {
  const dep = globalDepCode;
  const dest = globalDestCode;
  if (!dep || !dest) return;

  const dist = lookupDist(dep, dest);
  if (dist) {
    globalRouteDist = dist;
    syncDistanceEverywhere(dist);

    const lbl = document.getElementById('lbl-route-dist');
    if (lbl) {
      lbl.textContent = `${cityDB[dep]?.name || dep} → ${cityDB[dest]?.name || dest} · ${dist.toLocaleString()} km`;
      lbl.style.color = 'var(--success)';
    }

    const destFuel = getCityFuelPrice(dest);
    if (destFuel) {
      const priceEl = document.getElementById('price');
      const priceLbl = document.getElementById('lbl-price');
      if (priceEl) { priceEl.value = destFuel; }
      if (priceLbl) priceLbl.textContent = destFuel.toFixed(2) + ' USD';

      const scPrice = document.getElementById('sc-price');
      const rvPrice = document.getElementById('rv-price');
      if (scPrice) scPrice.value = destFuel.toFixed(2);
      if (rvPrice) rvPrice.value = destFuel.toFixed(2);
    }
  } else {
    const lbl = document.getElementById('lbl-route-dist');
    if (lbl) {
      lbl.textContent = `${dep} → ${dest} — distance not in DB (set manually)`;
      lbl.style.color = 'var(--very-muted)';
    }
  }

  syncRouteGlobal(dep, dest);
}

function syncRouteGlobal(dep, dest) {
  globalDepCode = dep;
  globalDestCode = dest;

  const weatherDest = document.getElementById('weather-dest');
  if (weatherDest && dest) {
    const city = cityDB[dest];
    weatherDest.value = city ? `${dest} — ${city.name}` : dest;
    weatherDest.dataset.resolved = dest;
  }

  const divDest = document.getElementById('div-destination');
  if (divDest && dest) {
    const city = cityDB[dest];
    divDest.value = city ? `${dest} — ${city.name}` : dest;
    divDest.dataset.resolved = dest;
  }

  const divPos = document.getElementById('div-position');
  if (divPos && dep) {
    const city = cityDB[dep];
    divPos.value = city ? `${dep} — ${city.name}` : dep;
    divPos.dataset.resolved = dep;
  }
}

applyAircraftDefaults('A320');

(function wireCalcRouteInputs() {
  const depEl = document.getElementById('calc-dep');
  const destEl = document.getElementById('calc-dest');
  if (!depEl || !destEl) return;

  attachCityAutocomplete(depEl, (code) => {
    globalDepCode = code;
    onRouteResolved();
  });
  attachCityAutocomplete(destEl, (code) => {
    globalDestCode = code;
    onRouteResolved();
  });
})();

/* ══════════════════════════════════════════
   CITY / AIRPORT DATABASE
══════════════════════════════════════════ */
const cityDB = {
  KHI: { name: 'Karachi', country: 'PK', fuelPrice: 0.55, aliases: ['karachi','khi'] },
  LHE: { name: 'Lahore', country: 'PK', fuelPrice: 0.57, aliases: ['lahore','lhe'] },
  ISB: { name: 'Islamabad', country: 'PK', fuelPrice: 0.58, aliases: ['islamabad','isb','rwp','rawalpindi'] },
  PEW: { name: 'Peshawar', country: 'PK', fuelPrice: 0.60, aliases: ['peshawar','pew'] },
  MUX: { name: 'Multan', country: 'PK', fuelPrice: 0.59, aliases: ['multan','mux'] },
  UET: { name: 'Quetta', country: 'PK', fuelPrice: 0.62, aliases: ['quetta','uet'] },
  SKZ: { name: 'Sukkur', country: 'PK', fuelPrice: 0.61, aliases: ['sukkur','skz'] },
  DEL: { name: 'Delhi', country: 'IN', fuelPrice: 0.88, aliases: ['delhi','del','new delhi'] },
  BOM: { name: 'Mumbai', country: 'IN', fuelPrice: 0.87, aliases: ['mumbai','bom','bombay'] },
  MAA: { name: 'Chennai', country: 'IN', fuelPrice: 0.86, aliases: ['chennai','maa','madras'] },
  BLR: { name: 'Bangalore', country: 'IN', fuelPrice: 0.85, aliases: ['bangalore','blr','bengaluru'] },
  HYD: { name: 'Hyderabad', country: 'IN', fuelPrice: 0.86, aliases: ['hyderabad','hyd'] },
  CCU: { name: 'Kolkata', country: 'IN', fuelPrice: 0.87, aliases: ['kolkata','ccu','calcutta'] },
  AMD: { name: 'Ahmedabad', country: 'IN', fuelPrice: 0.86, aliases: ['ahmedabad','amd'] },
  DXB: { name: 'Dubai', country: 'AE', fuelPrice: 0.52, aliases: ['dubai','dxb'] },
  AUH: { name: 'Abu Dhabi', country: 'AE', fuelPrice: 0.51, aliases: ['abu dhabi','auh'] },
  SHJ: { name: 'Sharjah', country: 'AE', fuelPrice: 0.53, aliases: ['sharjah','shj'] },
  DOH: { name: 'Doha', country: 'QA', fuelPrice: 0.50, aliases: ['doha','doh'] },
  KWI: { name: 'Kuwait City', country: 'KW', fuelPrice: 0.48, aliases: ['kuwait','kwi'] },
  BAH: { name: 'Bahrain', country: 'BH', fuelPrice: 0.49, aliases: ['bahrain','bah','manama'] },
  RUH: { name: 'Riyadh', country: 'SA', fuelPrice: 0.46, aliases: ['riyadh','ruh'] },
  JED: { name: 'Jeddah', country: 'SA', fuelPrice: 0.47, aliases: ['jeddah','jed'] },
  MCT: { name: 'Muscat', country: 'OM', fuelPrice: 0.54, aliases: ['muscat','mct'] },
  AMM: { name: 'Amman', country: 'JO', fuelPrice: 0.82, aliases: ['amman','amm'] },
  BEY: { name: 'Beirut', country: 'LB', fuelPrice: 0.90, aliases: ['beirut','bey'] },
  CAI: { name: 'Cairo', country: 'EG', fuelPrice: 0.65, aliases: ['cairo','cai'] },
  KBL: { name: 'Kabul', country: 'AF', fuelPrice: 0.95, aliases: ['kabul','kbl'] },
  TAS: { name: 'Tashkent', country: 'UZ', fuelPrice: 0.70, aliases: ['tashkent','tas'] },
  ALA: { name: 'Almaty', country: 'KZ', fuelPrice: 0.68, aliases: ['almaty','ala'] },
  DAC: { name: 'Dhaka', country: 'BD', fuelPrice: 0.80, aliases: ['dhaka','dac'] },
  CMB: { name: 'Colombo', country: 'LK', fuelPrice: 0.83, aliases: ['colombo','cmb'] },
  KTM: { name: 'Kathmandu', country: 'NP', fuelPrice: 0.92, aliases: ['kathmandu','ktm'] },
  BKK: { name: 'Bangkok', country: 'TH', fuelPrice: 0.75, aliases: ['bangkok','bkk'] },
  SIN: { name: 'Singapore', country: 'SG', fuelPrice: 0.78, aliases: ['singapore','sin'] },
  KUL: { name: 'Kuala Lumpur', country: 'MY', fuelPrice: 0.72, aliases: ['kuala lumpur','kul'] },
  CGK: { name: 'Jakarta', country: 'ID', fuelPrice: 0.74, aliases: ['jakarta','cgk'] },
  MNL: { name: 'Manila', country: 'PH', fuelPrice: 0.79, aliases: ['manila','mnl'] },
  HKG: { name: 'Hong Kong', country: 'HK', fuelPrice: 0.90, aliases: ['hong kong','hkg'] },
  PEK: { name: 'Beijing', country: 'CN', fuelPrice: 0.82, aliases: ['beijing','pek'] },
  PVG: { name: 'Shanghai', country: 'CN', fuelPrice: 0.81, aliases: ['shanghai','pvg'] },
  NRT: { name: 'Tokyo', country: 'JP', fuelPrice: 1.05, aliases: ['tokyo','nrt'] },
  LHR: { name: 'London', country: 'GB', fuelPrice: 1.10, aliases: ['london','lhr','heathrow'] },
  CDG: { name: 'Paris', country: 'FR', fuelPrice: 1.05, aliases: ['paris','cdg'] },
  FRA: { name: 'Frankfurt', country: 'DE', fuelPrice: 1.02, aliases: ['frankfurt','fra'] },
  AMS: { name: 'Amsterdam', country: 'NL', fuelPrice: 1.04, aliases: ['amsterdam','ams'] },
  MUC: { name: 'Munich', country: 'DE', fuelPrice: 1.03, aliases: ['munich','muc'] },
  IST: { name: 'Istanbul', country: 'TR', fuelPrice: 0.88, aliases: ['istanbul','ist'] },
  MAD: { name: 'Madrid', country: 'ES', fuelPrice: 1.00, aliases: ['madrid','mad'] },
  FCO: { name: 'Rome', country: 'IT', fuelPrice: 1.06, aliases: ['rome','fco'] },
  ZRH: { name: 'Zurich', country: 'CH', fuelPrice: 1.08, aliases: ['zurich','zrh'] },
  JFK: { name: 'New York', country: 'US', fuelPrice: 0.95, aliases: ['new york','jfk'] },
  LAX: { name: 'Los Angeles', country: 'US', fuelPrice: 0.93, aliases: ['los angeles','lax'] },
  ORD: { name: 'Chicago', country: 'US', fuelPrice: 0.91, aliases: ['chicago','ord'] },
  DFW: { name: 'Dallas', country: 'US', fuelPrice: 0.90, aliases: ['dallas','dfw'] },
  YYZ: { name: 'Toronto', country: 'CA', fuelPrice: 0.97, aliases: ['toronto','yyz'] },
  EWR: { name: 'Newark', country: 'US', fuelPrice: 0.94, aliases: ['newark','ewr'] },
  IAD: { name: 'Washington D.C.', country: 'US', fuelPrice: 0.93, aliases: ['washington','dulles','iad'] },
  MAN: { name: 'Manchester', country: 'GB', fuelPrice: 1.08, aliases: ['manchester','man'] },
  SKT: { name: 'Sialkot', country: 'PK', fuelPrice: 0.57, aliases: ['sialkot','skt'] },
  FSD: { name: 'Faisalabad', country: 'PK', fuelPrice: 0.58, aliases: ['faisalabad','fsd'] },
  GWD: { name: 'Gwadar', country: 'PK', fuelPrice: 0.62, aliases: ['gwadar','gwd'] },
  RYK: { name: 'Rahim Yar Khan', country: 'PK', fuelPrice: 0.60, aliases: ['rahim yar khan','ryk'] },
  KDU: { name: 'Skardu', country: 'PK', fuelPrice: 0.65, aliases: ['skardu','kdu'] },
  GIL: { name: 'Gilgit', country: 'PK', fuelPrice: 0.65, aliases: ['gilgit','gil'] },
  BHV: { name: 'Bahawalpur', country: 'PK', fuelPrice: 0.60, aliases: ['bahawalpur','bhv'] },
  HDD: { name: 'Hyderabad', country: 'PK', fuelPrice: 0.56, aliases: ['hyderabad pk','hdd'] },
  DSK: { name: 'Dera Ismail Khan', country: 'PK', fuelPrice: 0.61, aliases: ['dera ismail khan','dsk'] },
  MFG: { name: 'Muzaffarabad', country: 'PK', fuelPrice: 0.63, aliases: ['muzaffarabad','mfg'] },
};

const distDB = {
  'KHI-LHE': 1300, 'KHI-ISB': 1411, 'KHI-PEW': 1600, 'KHI-MUX': 950,
  'KHI-UET': 680, 'KHI-SKZ': 445, 'KHI-DEL': 1486, 'KHI-BOM': 1037,
  'KHI-DXB': 1524, 'KHI-DOH': 1663, 'KHI-RUH': 2350, 'KHI-JED': 2885,
  'KHI-MCT': 1128, 'KHI-IST': 4190, 'KHI-LHR': 6330, 'KHI-CDG': 6470,
  'KHI-KBL': 1020, 'KHI-AUH': 1502, 'KHI-BAH': 1620,
  'LHE-ISB': 375, 'LHE-PEW': 530, 'LHE-MUX': 582, 'LHE-DEL': 510,
  'LHE-DXB': 2140, 'LHE-DOH': 2230, 'LHE-KBL': 750,
  'ISB-PEW': 175, 'ISB-DEL': 720, 'ISB-DXB': 2205, 'ISB-KBL': 480,
  'ISB-TAS': 1780, 'ISB-ALA': 2180,
  'DEL-BOM': 1415, 'DEL-MAA': 2180, 'DEL-BLR': 2150, 'DEL-HYD': 1750,
  'DEL-CCU': 1305, 'DEL-DXB': 2200, 'DEL-DOH': 2390, 'DEL-RUH': 2820,
  'DEL-SIN': 5630, 'DEL-BKK': 4520, 'DEL-LHR': 6740, 'DEL-CDG': 6810,
  'DEL-JFK': 11750, 'DEL-NRT': 5860, 'DEL-KTM': 1250, 'DEL-DAC': 1580,
  'DEL-CMB': 2800, 'DEL-AMD': 946,
  'BOM-DXB': 1925, 'BOM-DOH': 2040, 'BOM-SIN': 5140, 'BOM-BKK': 4560,
  'BOM-LHR': 7190, 'BOM-CDG': 7250, 'BOM-JFK': 12550, 'BOM-CMB': 1740,
  'DXB-DOH': 370, 'DXB-RUH': 1310, 'DXB-JED': 2320, 'DXB-MCT': 380,
  'DXB-AUH': 140, 'DXB-KWI': 930, 'DXB-BAH': 770, 'DXB-CAI': 2415,
  'DXB-BOM': 1925, 'DXB-DEL': 2200, 'DXB-SIN': 5840, 'DXB-BKK': 5970,
  'DXB-LHR': 5470, 'DXB-FRA': 5130, 'DXB-CDG': 5240, 'DXB-IST': 3360,
  'DXB-JFK': 11040, 'DXB-NRT': 7960, 'DXB-HKG': 5970,
  'DOH-RUH': 1050, 'DOH-JED': 1900, 'DOH-KWI': 720, 'DOH-BAH': 390,
  'DOH-IST': 3720, 'DOH-LHR': 5730, 'DOH-CDG': 5870, 'DOH-FRA': 5690,
  'RUH-JED': 1070, 'RUH-MCT': 1510, 'RUH-CAI': 1900, 'RUH-IST': 2980,
  'RUH-LHR': 5700, 'RUH-CDG': 5800,
  'SIN-BKK': 1440, 'SIN-KUL': 350, 'SIN-HKG': 2580, 'SIN-NRT': 5320,
  'SIN-SYD': 6300, 'SIN-LHR': 10840, 'SIN-JFK': 15340,
  'BKK-KUL': 1780, 'BKK-HKG': 2260, 'BKK-NRT': 4610, 'BKK-LHR': 9540,
  'HKG-NRT': 2900, 'HKG-PEK': 1980, 'HKG-LHR': 9650, 'HKG-JFK': 13280,
  'LHR-CDG': 340, 'LHR-FRA': 640, 'LHR-AMS': 370, 'LHR-IST': 2510,
  'LHR-JFK': 5540, 'LHR-NRT': 9560, 'LHR-DXB': 5470, 'LHR-MAD': 1260,
  'LHR-FCO': 1430, 'LHR-ZRH': 760, 'LHR-MUC': 920,
  'CDG-FRA': 450, 'CDG-AMS': 430, 'CDG-IST': 2250, 'CDG-JFK': 5830,
  'FRA-IST': 2235, 'FRA-JFK': 6200, 'FRA-DXB': 5130,
  'IST-CAI': 1600, 'IST-AMM': 1100, 'IST-BEY': 1200, 'IST-RUH': 2980,
  'JFK-LAX': 3980, 'JFK-ORD': 1200, 'JFK-DFW': 2200, 'JFK-YYZ': 550,
  'NRT-PEK': 2090, 'NRT-PVG': 1760,
};

function resolveCity(input) {
  if (!input) return null;
  const q = input.trim().toUpperCase();
  if (cityDB[q]) return q;
  const lower = input.trim().toLowerCase();
  for (const [code, city] of Object.entries(cityDB)) {
    if (city.aliases.includes(lower)) return code;
    if (city.name.toLowerCase() === lower) return code;
  }
  return null;
}

function lookupDist(codeA, codeB) {
  if (!codeA || !codeB) return null;
  const key1 = `${codeA}-${codeB}`;
  const key2 = `${codeB}-${codeA}`;
  return distDB[key1] || distDB[key2] || null;
}

function getCityFuelPrice(code) {
  return code && cityDB[code] ? cityDB[code].fuelPrice : null;
}

function buildSuggestions(input) {
  const q = input.trim().toLowerCase();
  if (q.length < 1) return [];
  const results = [];
  for (const [code, city] of Object.entries(cityDB)) {
    if (
      code.toLowerCase().startsWith(q) ||
      city.name.toLowerCase().startsWith(q) ||
      city.aliases.some(a => a.startsWith(q))
    ) {
      results.push({ code, city });
      if (results.length >= 6) break;
    }
  }
  return results;
}

let activeDropdown = null;

function showDropdown(inputEl, suggestions, onSelect) {
  closeDropdown();
  if (!suggestions.length) return;
  const wrap = inputEl.parentElement;
  wrap.style.position = 'relative';
  const dd = document.createElement('div');
  dd.className = 'city-dropdown';
  dd.style.cssText = `
    position:absolute; top:100%; left:0; right:0; z-index:999;
    background:#1a1a1a; border:0.5px solid rgba(232,240,50,0.3);
    border-top:none; border-radius:0 0 2px 2px; max-height:200px; overflow-y:auto;
  `;
  suggestions.forEach(({ code, city }) => {
    const item = document.createElement('div');
    item.style.cssText = `
      padding:9px 14px; cursor:pointer; display:flex; justify-content:space-between;
      align-items:center; font-family:var(--font-mono); font-size:12px;
      border-bottom:0.5px solid rgba(245,243,238,0.06); transition:background 0.15s;
    `;
    item.innerHTML = `
      <span style="color:var(--accent);letter-spacing:0.08em;">${code}</span>
      <span style="color:var(--muted);font-size:11px;">${city.name} · ${city.country}</span>
      <span style="color:var(--success);font-size:11px;">$${city.fuelPrice.toFixed(2)}/L</span>
    `;
    item.addEventListener('mouseenter', () => item.style.background = 'rgba(232,240,50,0.07)');
    item.addEventListener('mouseleave', () => item.style.background = '');
    item.addEventListener('mousedown', (e) => { e.preventDefault(); onSelect(code, city); closeDropdown(); });
    dd.appendChild(item);
  });
  const rect = inputEl.getBoundingClientRect();
  inputEl.parentElement.appendChild(dd);
  activeDropdown = dd;
}

function closeDropdown() {
  if (activeDropdown) { activeDropdown.remove(); activeDropdown = null; }
}

document.addEventListener('click', closeDropdown);

function attachCityAutocomplete(inputEl, onCodeResolved) {
  inputEl.addEventListener('input', () => {
    const val = inputEl.value;
    const suggestions = buildSuggestions(val);
    showDropdown(inputEl, suggestions, (code, city) => {
      inputEl.value = code;
      inputEl.dataset.resolved = code;
      if (onCodeResolved) onCodeResolved(code, city);
    });
  });
  inputEl.addEventListener('blur', () => {
    setTimeout(() => {
      const code = resolveCity(inputEl.value);
      if (code) { inputEl.value = code; inputEl.dataset.resolved = code; }
    }, 200);
  });
}

/* ══════════════════════════════════════════
   DB-READY RUN STORE
   API first, falls back to localStorage
══════════════════════════════════════════ */
const RUN_STORE_KEY = 'aerofuel_runs_v1';

async function saveRun(run) {
  run.id = Date.now();
  run.timestamp = new Date().toISOString();

  console.log('[saveRun] API_BASE:', API_BASE);

  // Try API first
  try {
    console.log('[saveRun] Attempting POST to API...');
    const resp = await fetch(`${API_BASE}/api/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(run)
    });
    if (resp.ok) {
      const data = await resp.json();
      console.log('[saveRun] Saved to Supabase:', data.id);
      refreshDashboard();
      return;
    }
    console.warn('[saveRun] API returned non-ok status:', resp.status);
  } catch (e) {
    console.warn('[saveRun] API failed, falling back to localStorage:', e.message);
  }

  // Fallback: localStorage
  const runs = loadRunsLocal();
  runs.push(run);
  if (runs.length > 20) runs.splice(0, runs.length - 20);
  try { localStorage.setItem(RUN_STORE_KEY, JSON.stringify(runs)); } catch(e) {}
  console.log('[saveRun] Saved to localStorage, total runs:', runs.length);
  refreshDashboard();
}

async function loadRuns() {
  try {
    const resp = await fetch(`${API_BASE}/api/runs?limit=20`);
    if (resp.ok) {
      const raw = await resp.json();
      // Normalize snake_case from Supabase → camelCase for dashboard
      return raw.map(r => ({
        id: r.id,
        aircraft: r.aircraft,
        aircraftLabel: r.aircraft_label,
        departure: r.departure,
        destination: r.destination,
        distance: r.distance,
        totalFuel: r.total_fuel,
        cost: r.cost,
        score: r.score,
        windFactor: r.wind_factor,
        weightFactor: r.weight_factor,
        altFactor: r.alt_factor,
        altitude: r.altitude,
        weight: r.weight,
        headwind: r.headwind,
        fuelPrice: r.fuel_price,
      }));
    }
  } catch (e) {}
  return loadRunsLocal();
}

function loadRunsLocal() {
  try {
    return JSON.parse(localStorage.getItem(RUN_STORE_KEY) || '[]');
  } catch(e) { return []; }
}

/* ── CALCULATE ── */
async function calculate() {
  const type = document.getElementById('aircraft').value;
  const dist = parseFloat(document.getElementById('distance').value);
  const weight = parseFloat(document.getElementById('payload').value);
  const altitude = parseFloat(document.getElementById('altitude').value);
  const speed = parseFloat(document.getElementById('speed').value);
  const headwind = parseFloat(document.getElementById('wind').value);
  const fuelPrice = parseFloat(document.getElementById('price').value);

  const ac = aircraftData[type];
  const weightFactor = weight / ac.stdWeight;
  const windFactor = 1 + (headwind / speed);
  const altDiff = Math.abs(altitude - ac.optAlt);
  const altFactor = 1 + (altDiff / ac.optAlt) * 0.15;
  const totalFuel = ac.baseFuel * dist * weightFactor * windFactor * altFactor;
  const per100 = (totalFuel / dist) * 100;
  const cost = totalFuel * fuelPrice;
  const rawScore = 100 * (1 / windFactor) * (1 / weightFactor) * (1 / altFactor);
  const score = Math.min(100, Math.max(0, rawScore));
  const altPenalty = ((altFactor - 1) * 100).toFixed(1);

  // Show results
  displayResults({
    totalFuel, per100, cost, weightFactor, windFactor, altFactor,
    score, altPenalty, altDiff, ac, headwind
  });

  // Save run
  saveRun({
    aircraft: type,
    aircraftLabel: ac.label,
    departure: globalDepCode,
    destination: globalDestCode,
    distance: dist,
    totalFuel: Math.round(totalFuel),
    cost: Math.round(cost),
    score: parseFloat(score.toFixed(1)),
    windFactor: parseFloat(windFactor.toFixed(3)),
    weightFactor: parseFloat(weightFactor.toFixed(3)),
    altFactor: parseFloat(altFactor.toFixed(3)),
    altitude, weight, headwind, fuelPrice,
  });

  addTrendPoint(totalFuel, type);
  updateCO2Emissions(totalFuel);
}

function displayResults({ totalFuel, per100, cost, weightFactor, windFactor, altFactor, score, altPenalty, altDiff, ac, headwind }) {
  document.getElementById('placeholder').style.display = 'none';
  const res = document.getElementById('results');
  res.style.display = 'flex';

  document.getElementById('r-fuel').textContent = Math.round(totalFuel).toLocaleString();
  document.getElementById('r-per100').textContent = per100.toFixed(1) + ' L';
  document.getElementById('r-cost').textContent = '$' + Math.round(cost).toLocaleString();
  document.getElementById('r-wf').textContent = weightFactor.toFixed(3);
  document.getElementById('r-wind').textContent = windFactor.toFixed(3);
  document.getElementById('r-optalt').textContent = ac.optAlt.toLocaleString() + ' ft';
  document.getElementById('r-altpen').textContent = '+' + altPenalty + '%';
  document.getElementById('r-score').textContent = score.toFixed(1) + ' / 100';

  setTimeout(() => { document.getElementById('r-bar').style.width = score + '%'; }, 100);

  const badge = document.getElementById('r-badge');
  if (score >= 70) badge.innerHTML = '<span class="score-badge good">✓ Good Efficiency</span>';
  else if (score >= 45) badge.innerHTML = '<span class="score-badge avg">⚠ Average Efficiency</span>';
  else badge.innerHTML = '<span class="score-badge poor">✗ Poor Efficiency</span>';

  const windPenalty = Math.min(100, ((windFactor - 1) / 0.5) * 100);
  const weightPenalty = Math.min(100, ((weightFactor - 1) / 0.5) * 100);
  const altPenaltyPct = Math.min(100, ((altFactor - 1) / 0.15) * 100);

  setTimeout(() => {
    document.getElementById('fb-wind').style.width = Math.max(2, windPenalty) + '%';
    document.getElementById('fb-weight').style.width = Math.max(2, weightPenalty) + '%';
    document.getElementById('fb-alt').style.width = Math.max(2, altPenaltyPct) + '%';
  }, 150);

  document.getElementById('fv-wind').textContent = ((windFactor - 1) * 100).toFixed(1) + '%';
  document.getElementById('fv-weight').textContent = ((weightFactor - 1) * 100).toFixed(1) + '%';
  document.getElementById('fv-alt').textContent = altPenalty + '%';

  let recs = [];
  if (altDiff > 2000) recs.push(`Adjust cruise altitude to ${ac.optAlt.toLocaleString()} ft to reduce fuel burn by approximately ${altPenalty}%.`);
  if (headwind > 50) recs.push(`High headwind (${headwind} km/h) is adding ${((windFactor - 1) * 100).toFixed(1)}% to fuel burn. Consider route adjustment.`);
  if (weightFactor > 1.15) recs.push(`Aircraft is ${((weightFactor - 1) * 100).toFixed(0)}% above standard weight. Reducing payload could significantly cut costs.`);
  if (recs.length === 0) recs.push('Flight parameters are well-optimized. No critical adjustments needed for this route profile.');
  document.getElementById('r-rec').textContent = recs.join(' ');
}

/* ── DASHBOARD CHARTS ── */
Chart.defaults.color = '#f5f3ee';
Chart.defaults.borderColor = 'rgba(245,243,238,0.1)';
Chart.defaults.font = { family: "'DM Mono', monospace", size: 11 };

const trendCtx = document.getElementById('trendChart').getContext('2d');
const trendChart = new Chart(trendCtx, {
  type: 'line',
  data: {
    labels: [],
    datasets: [{
      label: 'Fuel Burn (L)',
      data: [],
      borderColor: '#e8f032', backgroundColor: 'rgba(232,240,50,0.08)',
      borderWidth: 1.5, pointRadius: 4,
      pointBackgroundColor: '#e8f032', pointBorderColor: '#050505', pointBorderWidth: 1.5,
      fill: true, tension: 0.3
    }]
  },
  options: {
    responsive: true, maintainAspectRatio: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: 'rgba(245,243,238,0.06)' }, ticks: { font: { size: 10 } } },
      y: { grid: { color: 'rgba(245,243,238,0.06)' }, ticks: { font: { size: 10 } } }
    }
  }
});

const scoreCtx = document.getElementById('scoreChart').getContext('2d');
const scoreChart = new Chart(scoreCtx, {
  type: 'bar',
  data: {
    labels: ['A320', 'B737', 'B777', 'ATR72', 'C172', 'C130', 'B2', 'F16'],
    datasets: [{
      label: 'Avg Efficiency Score',
      data: [0, 0, 0, 0, 0],
      backgroundColor: ['rgba(232,240,50,0.5)', 'rgba(232,240,50,0.5)', 'rgba(232,240,50,0.5)', 'rgba(232,240,50,0.5)', 'rgba(232,240,50,0.5)'],
      borderWidth: 0, borderRadius: 2
    }]
  },
  options: {
    responsive: true, maintainAspectRatio: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 10 } } },
      y: { min: 0, max: 100, grid: { color: 'rgba(245,243,238,0.06)' }, ticks: { font: { size: 10 } } }
    }
  }
});

const weightCtx = document.getElementById('weightChart').getContext('2d');
const weightChart = new Chart(weightCtx, {
  type: 'scatter',
  data: {
    datasets: [{
      label: 'Runs',
      data: [],
      backgroundColor: 'rgba(232,240,50,0.6)',
      pointRadius: 5,
      pointHoverRadius: 7,
    }]
  },
  options: {
    responsive: true, maintainAspectRatio: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { title: { display: true, text: 'Distance (km)', color: 'rgba(245,243,238,0.4)', font: { size: 10 } }, grid: { color: 'rgba(245,243,238,0.06)' }, ticks: { font: { size: 10 } } },
      y: { title: { display: true, text: 'Fuel (L)', color: 'rgba(245,243,238,0.4)', font: { size: 10 } }, grid: { color: 'rgba(245,243,238,0.06)' }, ticks: { font: { size: 10 } } }
    }
  }
});

const altCtx = document.getElementById('altChart').getContext('2d');
const factorChart = new Chart(altCtx, {
  type: 'bar',
  data: {
    labels: ['Wind', 'Weight', 'Altitude'],
    datasets: [{
      label: 'Avg Penalty %',
      data: [0, 0, 0],
      backgroundColor: ['rgba(232,240,50,0.6)', 'rgba(255,75,54,0.6)', 'rgba(54,212,255,0.6)'],
      borderWidth: 0, borderRadius: 2
    }]
  },
  options: {
    responsive: true, maintainAspectRatio: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 10 } } },
      y: { min: 0, grid: { color: 'rgba(245,243,238,0.06)' }, ticks: { font: { size: 10 }, callback: v => v + '%' } }
    }
  }
});

function addTrendPoint(val, type) {
  refreshDashboard();
}

async function refreshDashboard() {
  const runs = await loadRuns();

  const totalRuns = runs.length;
  const avgScore = totalRuns ? (runs.reduce((s,r) => s + r.score, 0) / totalRuns).toFixed(1) : '—';
  const totalFuelSum = runs.reduce((s,r) => s + r.totalFuel, 0);
  const bestScore = totalRuns ? Math.max(...runs.map(r => r.score)).toFixed(1) : '—';

  document.getElementById('stat-total-runs').textContent = totalRuns;
  document.getElementById('stat-avg-score').textContent = totalRuns ? avgScore : '—';
  document.getElementById('stat-total-fuel').textContent = totalRuns ? (totalFuelSum / 1000).toFixed(0) + 'k' : '0';
  document.getElementById('stat-best-score').textContent = totalRuns ? bestScore : '—';

  const noRuns = document.getElementById('dashboard-no-runs');
  if (noRuns) noRuns.style.display = totalRuns === 0 ? 'block' : 'none';

  if (totalRuns === 0) {
    trendChart.data.labels = [];
    trendChart.data.datasets[0].data = [];
    trendChart.update();
    return;
  }

  const recent = runs.slice(-20);
  trendChart.data.labels = recent.map((r, i) => r.departure && r.destination ? `${r.departure}→${r.destination}` : `R${i + 1}`);
  trendChart.data.datasets[0].data = recent.map(r => r.totalFuel);
  trendChart.update();

  const acTypes = ['A320','B737','B777','ATR72','C172','C130','B2','F16'];
  const avgScores = acTypes.map(t => {
    const typeRuns = runs.filter(r => r.aircraft === t);
    if (!typeRuns.length) return 0;
    const avg = typeRuns.reduce((s,r) => s + r.score, 0) / typeRuns.length;
    return parseFloat(avg.toFixed(1));
  });
  scoreChart.data.datasets[0].data = avgScores;
  scoreChart.data.datasets[0].backgroundColor = avgScores.map(s =>
    s >= 70 ? 'rgba(54,255,140,0.65)' : s >= 45 ? 'rgba(232,240,50,0.65)' : 'rgba(255,75,54,0.65)'
  );
  scoreChart.update();

  weightChart.data.datasets[0].data = runs.map(r => ({ x: r.distance, y: r.totalFuel }));
  weightChart.update();

  const avgWind = runs.reduce((s,r) => s + ((r.windFactor - 1) * 100), 0) / runs.length;
  const avgWeight = runs.reduce((s,r) => s + ((r.weightFactor - 1) * 100), 0) / runs.length;
  const avgAlt = runs.reduce((s,r) => s + ((r.altFactor - 1) * 100), 0) / runs.length;
  factorChart.data.datasets[0].data = [
    parseFloat(avgWind.toFixed(1)),
    parseFloat(avgWeight.toFixed(1)),
    parseFloat(avgAlt.toFixed(1))
  ];
  factorChart.update();
}

refreshDashboard();

/* ══════════════════════════════════════════
   ENVIRONMENTAL & SUSTAINABILITY MODULE
══════════════════════════════════════════ */
const CO2_MULTIPLIER = 3.16;
const FUEL_DENSITY = 0.8;
const PASSENGERS_PER_AIRCRAFT = { A320: 150, B737: 160, B777: 300, ATR72: 48, C172: 4, C130: 92, B2: 2, F16: 1 };

let lastCalculatedFuel = 0;
let lastCalculatedAircraft = 'A320';

function updateCO2Emissions(totalFuelLiters) {
  lastCalculatedFuel = totalFuelLiters;
  lastCalculatedAircraft = document.getElementById('aircraft').value;

  const fuelKg = totalFuelLiters * FUEL_DENSITY;
  const co2Total = fuelKg * CO2_MULTIPLIER;
  const passengers = PASSENGERS_PER_AIRCRAFT[lastCalculatedAircraft] || 100;
  const co2PerPassenger = co2Total / passengers;

  document.getElementById('co2-total').textContent = Math.round(co2Total).toLocaleString();
  document.getElementById('co2-fuel').textContent = totalFuelLiters.toFixed(0) + ' L';
  document.getElementById('co2-perpass').textContent = co2PerPassenger.toFixed(1) + ' kg';

  let equivalent = '';
  if (co2Total < 100) {
    equivalent = `Equivalent to planting ${Math.round(co2Total / 0.02)} tree seedlings for a year`;
  } else if (co2Total < 1000) {
    equivalent = `Equivalent to driving ${Math.round(co2Total / 0.2)} km in a car`;
  } else {
    equivalent = `Equivalent to ${Math.round(co2Total / 1000)} metric tons of CO₂`;
  }
  document.getElementById('co2-equivalent').textContent = equivalent;

  updateSAFCalculations(totalFuelLiters, co2Total);
}

document.getElementById('saf-blend').addEventListener('input', function() {
  const safPercent = parseFloat(this.value);
  document.getElementById('saf-percent').textContent = Math.round(safPercent) + '%';
  if (lastCalculatedFuel > 0) {
    updateSAFCalculations(lastCalculatedFuel, lastCalculatedFuel * FUEL_DENSITY * CO2_MULTIPLIER);
  }
});

function updateSAFCalculations(totalFuelLiters, baselineCO2) {
  const safPercent = parseFloat(document.getElementById('saf-blend').value) / 100;
  const fuelPrice = parseFloat(document.getElementById('price').value) || 0.70;

  const jetACost = totalFuelLiters * fuelPrice;
  const safCostMultiplier = 1.7;
  const safCost = totalFuelLiters * fuelPrice * safCostMultiplier;
  const blendedCost = jetACost * (1 - safPercent) + safCost * safPercent;

  const co2ReductionPerSAF = 0.80;
  const co2Reduction = baselineCO2 * safPercent * co2ReductionPerSAF;
  const blendedCO2 = baselineCO2 - co2Reduction;

  document.getElementById('saf-jetA-cost').textContent = '$' + Math.round(jetACost).toLocaleString();
  document.getElementById('saf-saf-cost').textContent = '$' + Math.round(safCost).toLocaleString();
  document.getElementById('saf-final-cost').textContent = '$' + Math.round(blendedCost).toLocaleString();
  document.getElementById('saf-cost-increase').textContent = '+' + ((blendedCost / jetACost - 1) * 100).toFixed(1) + '%';

  document.getElementById('saf-baseline-co2').textContent = Math.round(baselineCO2).toLocaleString() + ' kg';
  document.getElementById('saf-blended-co2').textContent = Math.round(blendedCO2).toLocaleString() + ' kg';
  document.getElementById('saf-co2-reduction').textContent = (safPercent * 100).toFixed(0) + '%';
  document.getElementById('saf-co2-saved').textContent = Math.round(co2Reduction).toLocaleString() + ' kg saved';
}

function checkContrailRisk() {
  const altFt = parseFloat(document.getElementById('contrail-alt').value);
  const tempC = parseFloat(document.getElementById('contrail-temp').value);

  const minContrailAlt = 26000;
  const maxContrailAlt = 42000;
  const contrailTempThreshold = -38;

  let riskLevel = 'low';
  let riskScore = 0;
  let riskDescription = '';

  if (altFt >= minContrailAlt && altFt <= maxContrailAlt) {
    if (tempC < contrailTempThreshold) {
      riskLevel = 'high';
      riskScore = 85;
      riskDescription = 'HIGH CONTRAIL RISK — Conditions are highly favorable for persistent contrails';
    } else if (tempC < -35) {
      riskLevel = 'medium';
      riskScore = 55;
      riskDescription = 'MEDIUM CONTRAIL RISK — Conditions may support contrail formation';
    } else {
      riskLevel = 'low';
      riskScore = 30;
      riskDescription = 'LOW CONTRAIL RISK — Temperature too warm for persistent contrails';
    }
  } else {
    riskLevel = 'low';
    riskScore = 15;
    riskDescription = 'VERY LOW CONTRAIL RISK — Altitude outside typical contrail formation zone';
  }

  const riskCard = document.getElementById('contrail-risk-card');
  riskCard.className = `contrail-risk-card ${riskLevel}`;
  riskCard.innerHTML = `
    <div class="contrail-risk-label">Contrail Formation Risk</div>
    <div class="contrail-risk-value" style="color:${riskLevel === 'high' ? 'var(--danger)' : riskLevel === 'medium' ? 'var(--accent)' : 'var(--success)'};">${riskScore}%</div>
    <div class="contrail-risk-desc">${riskDescription}</div>
  `;

  const recommendations = [];
  if (riskLevel === 'high' || riskLevel === 'medium') {
    recommendations.push({ alt: '15,000–24,000 ft', status: 'good', reason: 'Below contrail formation zone' });
    recommendations.push({ alt: '43,000+ ft', status: 'good', reason: 'Above typical contrail zone' });
    if (riskLevel === 'high') {
      recommendations.push({ alt: `${Math.round(altFt / 100)}00 ft (Current)`, status: 'bad', reason: 'High contrail risk at this altitude' });
    }
  } else {
    recommendations.push({ alt: `${Math.round(altFt / 100)}00 ft (Current)`, status: 'good', reason: 'Good choice to minimize contrails' });
  }

  const recContainer = document.getElementById('contrail-recommendations');
  recContainer.innerHTML = recommendations.map(rec => `
    <div class="contrail-rec-item ${rec.status}">
      <div>
        <div class="contrail-rec-alt">${rec.alt}</div>
        <div style="font-size:11px; color:var(--muted); margin-top:4px;">${rec.reason}</div>
      </div>
      <div class="contrail-rec-status ${rec.status}">${rec.status === 'good' ? '✓ RECOMMENDED' : '✗ AVOID'}</div>
    </div>
  `).join('');

  document.getElementById('contrail-results').style.display = 'block';
}

document.getElementById('saf-percent').textContent = '0%';

/* ══════════════════════════════════════════
   WEATHER IMPACT & GO/NO-GO TOOL
   Uses backend API, falls back to wttr.in
══════════════════════════════════════════ */

const AIRPORT_ELEVATION = {
  DEN: 5280, ABQ: 5312, PHX: 1085, LAS: 2181, MSY: -6,
  LAX: 285, SFO: 13, ORD: 668, ATL: 1010, JFK: 13,
  DXB: 62, KUL: 108, BKK: 7, SYD: 21, NRT: 141,
  LHR: 83, CDG: 392, AMS: 7, FRA: 364, IST: 163,
  KHI: 100, LHE: 213, ISB: 508, PEW: 359, MUX: 122,
  DEL: 237, BOM: 11, MAA: 16, BLR: 920
};

let lastWeatherData = null;

async function fetchWeatherData() {
  const destInput = (document.getElementById('weather-dest').dataset.resolved || document.getElementById('weather-dest').value).toUpperCase().trim();

  if (!destInput) {
    alert('Please enter a destination airport');
    return;
  }

  globalDestCode = destInput;

  const resultsDiv = document.getElementById('weather-results');
  resultsDiv.classList.add('visible');

  try {
    const resp = await fetch(`${API_BASE}/api/weather/${destInput}`);
    if (resp.ok) {
      const data = await resp.json();
      displayWeatherResults(data);
      return;
    }
  } catch (e) {}

  try {
    const response = await fetch(`https://wttr.in/${destInput}?format=j1&_`);
    if (!response.ok) throw new Error('Airport not found');
    const data = await response.json();
    const currentConditions = data.current_condition[0];
    const temp = currentConditions.temp_C;
    const humidity = currentConditions.humidity;
    displayWeatherResultsManual(destInput, temp, humidity);
  } catch (error) {
    displayWeatherResultsManual(destInput, null, null);
  }
}

function displayWeatherResults(data) {
  const { airport, elevation, weather, densityAltitude, fuelImpactPercent, verdict, issues } = data;
  const temp = weather.tempC;
  const humid = weather.humidity;
  const wind = weather.windSpeedKmph;
  const vis = weather.visibility;
  const cloud = weather.cloudCover;
  const cond = weather.condition;
  const source = weather.source;

  let statusColor = verdict;
  let statusText = verdict === 'go' ? 'GO' : verdict === 'caution' ? 'CAUTION' : 'NO-GO';

  let decision = '';
  if (issues && issues.length) {
    decision = `<strong>FLAGS:</strong> ${issues.join(' · ')} | Density altitude ${Math.round(densityAltitude).toLocaleString()} ft. Expect +${fuelImpactPercent}% fuel burn.`;
  } else {
    decision = `Favorable conditions. Density altitude ${Math.round(densityAltitude).toLocaleString()} ft. Standard operations approved.`;
  }

  const statusDiv = document.getElementById('weather-status');
  statusDiv.className = `weather-status ${statusColor}`;
  statusDiv.innerHTML = `
    <div class="weather-status-value">${statusText}</div>
    <div class="weather-status-label">Flight Decision</div>
    <div class="weather-status-desc">${decision}</div>
  `;

  document.getElementById('weather-temp').textContent = `${Math.round(temp)}°C`;
  document.getElementById('weather-temp-note').textContent = `Current at ${airport} (${source})`;
  document.getElementById('weather-da').textContent = Math.round(densityAltitude).toLocaleString() + ' ft';
  document.getElementById('weather-da-note').textContent = `vs ${elevation} ft field elevation`;
  document.getElementById('weather-fuel-impact').textContent = `+${fuelImpactPercent}%`;
  document.getElementById('weather-fuel-note').textContent = `Estimated burn increase`;
  document.getElementById('weather-humid').textContent = `${humid}%`;

  const warning = document.getElementById('weather-warning');
  if (temp >= 35 || vis <= 5 || wind >= 35) {
    const reasons = [];
    if (temp >= 35) reasons.push('HIGH TEMP');
    if (vis <= 5) reasons.push('LOW VISIBILITY');
    if (wind >= 35) reasons.push('HIGH WINDS');
    warning.innerHTML = `<strong>⚠ WEATHER ADVISORY:</strong> ${reasons.join(' · ')}. Verify performance requirements and alternate availability.`;
    warning.classList.add('visible');
  } else {
    warning.classList.remove('visible');
  }

  lastWeatherData = data;
}

function displayWeatherResultsManual(airport, tempC, humidity) {
  let temp = tempC;
  if (temp === null || temp === undefined) {
    const typicalTemps = { LAS: 35, PHX: 40, DXB: 42, BKK: 32, DEN: 15 };
    temp = typicalTemps[airport] || 25;
  }
  let humid = humidity;
  if (humid === null || humid === undefined) humid = 45;

  const elevation = AIRPORT_ELEVATION[airport] || 500;
  const da = Math.round(elevation + (120 * (temp - 15)));

  let fuelImpact = 0;
  if (da > 5000) fuelImpact = Math.round(((da - 5000) / 1000) * 2);

  let statusColor = 'go';
  let statusText = 'GO';
  let decision = '';
  const issues = [];

  if (temp >= 40) { issues.push('EXTREME HEAT'); statusColor = 'nogo'; statusText = 'NO-GO'; }
  else if (temp >= 35) { issues.push('HIGH DENSITY ALTITUDE'); statusColor = 'caution'; statusText = 'CAUTION'; }

  if (issues.length) {
    decision = `<strong>FLAGS:</strong> ${issues.join(' · ')} | DA ${Math.round(da).toLocaleString()} ft. Expect +${fuelImpact}% fuel burn.`;
  } else {
    decision = `Favorable conditions. Density altitude ${Math.round(da).toLocaleString()} ft. Standard operations approved.`;
  }

  const statusDiv = document.getElementById('weather-status');
  statusDiv.className = `weather-status ${statusColor}`;
  statusDiv.innerHTML = `
    <div class="weather-status-value">${statusText}</div>
    <div class="weather-status-label">Flight Decision</div>
    <div class="weather-status-desc">${decision}</div>
  `;

  document.getElementById('weather-temp').textContent = `${Math.round(temp)}°C`;
  document.getElementById('weather-temp-note').textContent = `Current at ${airport}`;
  document.getElementById('weather-da').textContent = Math.round(da).toLocaleString() + ' ft';
  document.getElementById('weather-da-note').textContent = `vs ${elevation} ft field elevation`;
  document.getElementById('weather-fuel-impact').textContent = `+${fuelImpact}%`;
  document.getElementById('weather-fuel-note').textContent = `Estimated burn increase`;
  document.getElementById('weather-humid').textContent = `${humid}%`;

  const warning = document.getElementById('weather-warning');
  if (temp >= 35) warning.classList.add('visible');
  else warning.classList.remove('visible');
}

document.getElementById('weather-dest').addEventListener('keypress', function(e) {
  if (e.key === 'Enter') fetchWeatherData();
});

/* ══════════════════════════════════════════
   IN-FLIGHT DIVERSION PLANNER
══════════════════════════════════════════ */
const ALTERNATES_DB = {
  KHI: [{ code:'MUX', name:'Multan', dist:950, wx:'CAVOK', runways:'36L/18R' },
         { code:'SKZ', name:'Sukkur', dist:445, wx:'CAVOK', runways:'27/09' },
         { code:'HDD', name:'Hyderabad (PK)', dist:165, wx:'CAVOK', runways:'27/09' }],
  LHE: [{ code:'ISB', name:'Islamabad', dist:375, wx:'CAVOK', runways:'30L/12R' },
         { code:'MUX', name:'Multan', dist:582, wx:'CAVOK', runways:'36L/18R' },
         { code:'ATQ', name:'Amritsar', dist:210, wx:'CAVOK', runways:'11/29' }],
  ISB: [{ code:'LHE', name:'Lahore', dist:375, wx:'CAVOK', runways:'36R/18L' },
         { code:'PEW', name:'Peshawar', dist:175, wx:'CAVOK', runways:'35/17' },
         { code:'MUX', name:'Multan', dist:682, wx:'CAVOK', runways:'36L/18R' }],
  PEW: [{ code:'ISB', name:'Islamabad', dist:175, wx:'CAVOK', runways:'30L/12R' },
         { code:'LHE', name:'Lahore', dist:530, wx:'CAVOK', runways:'36R/18L' },
         { code:'KBL', name:'Kabul', dist:218, wx:'SCT', runways:'29/11' }],
  DXB: [{ code:'AUH', name:'Abu Dhabi', dist:140, wx:'CAVOK', runways:'31L/13R' },
         { code:'SHJ', name:'Sharjah', dist:24, wx:'CAVOK', runways:'30/12' },
         { code:'MCT', name:'Muscat', dist:380, wx:'CAVOK', runways:'26/08' }],
  DOH: [{ code:'BAH', name:'Bahrain', dist:390, wx:'CAVOK', runways:'12L/30R' },
         { code:'DXB', name:'Dubai', dist:370, wx:'CAVOK', runways:'30L/12R' },
         { code:'RUH', name:'Riyadh', dist:1050, wx:'CAVOK', runways:'33L/15R' }],
  DEL: [{ code:'AMD', name:'Ahmedabad', dist:946, wx:'CAVOK', runways:'23/05' },
         { code:'LKO', name:'Lucknow', dist:500, wx:'CAVOK', runways:'27/09' },
         { code:'ATQ', name:'Amritsar', dist:448, wx:'CAVOK', runways:'11/29' }],
  BOM: [{ code:'PNQ', name:'Pune', dist:150, wx:'CAVOK', runways:'09/27' },
         { code:'GOI', name:'Goa', dist:600, wx:'CAVOK', runways:'12/30' },
         { code:'HYD', name:'Hyderabad', dist:710, wx:'CAVOK', runways:'09L/27R' }],
  LHR: [{ code:'LGW', name:'Gatwick', dist:45, wx:'CAVOK', runways:'26L/08R' },
         { code:'STN', name:'Stansted', dist:55, wx:'CAVOK', runways:'22/04' },
         { code:'BHX', name:'Birmingham', dist:170, wx:'CAVOK', runways:'33/15' }],
  CDG: [{ code:'ORY', name:'Paris Orly', dist:30, wx:'CAVOK', runways:'24/06' },
         { code:'BVA', name:'Beauvais', dist:85, wx:'CAVOK', runways:'24/06' },
         { code:'AMS', name:'Amsterdam', dist:430, wx:'CAVOK', runways:'18R/36L' }],
  SIN: [{ code:'KUL', name:'Kuala Lumpur', dist:350, wx:'CAVOK', runways:'32R/14L' },
         { code:'BTH', name:'Batam', dist:20, wx:'CAVOK', runways:'10/28' },
         { code:'PLM', name:'Palembang', dist:300, wx:'SCT', runways:'11/29' }],
};

const TRIGGER_LABELS = {
  weather: 'Destination weather has dropped below approach minima',
  storm: 'Severe CB activity detected over destination area',
  fog: 'Fog reported — RVR below Cat I minima (550m)',
  crosswind: 'Crosswind component exceeds aircraft limit',
  runway: 'Runway closed or NOTAM preventing landing',
  mechanical: 'Technical issue requires precautionary diversion',
};

async function runDiversionAnalysis() {
  const posCode = (document.getElementById('div-position').dataset.resolved || document.getElementById('div-position').value).trim();
  const destCode = (document.getElementById('div-destination').dataset.resolved || document.getElementById('div-destination').value).trim();
  const acType = document.getElementById('div-aircraft').value;
  const fuelLeft = parseFloat(document.getElementById('div-fuel-remaining').value) || 0;
  const trigger = document.getElementById('div-trigger').value;

  const finalPos = resolveCity(posCode) || posCode.toUpperCase().slice(0, 3);
  const finalDest = resolveCity(destCode) || destCode.toUpperCase().slice(0, 3);

  if (!finalPos || !finalDest) {
    alert('Enter your current position and original destination.');
    return;
  }

  const ac = aircraftData[acType];

  let alternates = ALTERNATES_DB[finalPos] || ALTERNATES_DB[finalDest];
  if (!alternates) {
    alternates = Object.entries(cityDB)
      .filter(([code]) => code !== finalDest && code !== finalPos)
      .slice(0, 3)
      .map(([code, city]) => ({
        code, name: city.name,
        dist: 300 + Math.floor(Math.random() * 400),
        wx: 'CAVOK', runways: '—', dbNote: true
      }));
  }

  // Fetch live weather for all alternates via bulk endpoint
  const altCodes = alternates.map(a => a.code).join(',');
  let weatherMap = {};
  try {
    const resp = await fetch(`${API_BASE}/api/weather/bulk?codes=${encodeURIComponent(altCodes)}`);
    if (resp.ok) {
      const wxResults = await resp.json();
      wxResults.forEach(w => { weatherMap[w.airport] = w; });
    }
  } catch (e) {
    console.log('[diversion] Could not fetch live weather, using hardcoded data');
  }

  const fuelBurnRate = ac.baseFuel;
  const altResults = alternates.map(alt => {
    const fuelNeeded = Math.round(fuelBurnRate * alt.dist * 1.15);
    const canDivert = fuelLeft >= fuelNeeded;
    const fuelMargin = fuelLeft - fuelNeeded;
    const wx = weatherMap[alt.code] || null;
    const wxViable = wx ? wx.verdict === 'go' : true;
    const wxLabel = wx ? (wx.verdict === 'go' ? `GO · ${Math.round(wx.weather.tempC)}°C` : wx.verdict === 'caution' ? `CAUTION · ${Math.round(wx.weather.tempC)}°C` : `NO-GO · ${Math.round(wx.weather.tempC)}°C`) : (alt.wx || '—');
    return { ...alt, fuelNeeded, canDivert, fuelMargin, wxData: wx, wxViable, wxLabel };
  }).sort((a, b) => {
    // Priority: weather viable + fuel viable > just fuel viable > distance
    const aScore = (a.wxViable ? 2 : 0) + (a.canDivert ? 1 : 0);
    const bScore = (b.wxViable ? 2 : 0) + (b.canDivert ? 1 : 0);
    if (aScore !== bScore) return bScore - aScore;
    return a.dist - b.dist;
  });

  const best = altResults[0];
  const viableCount = altResults.filter(a => a.canDivert && a.wxViable).length;

  document.getElementById('div-alert-title').textContent = '⚠ DIVERSION RECOMMENDED';
  document.getElementById('div-alert-body').textContent =
    `${TRIGGER_LABELS[trigger]}. ${finalDest} is no longer viable. ` +
    `${viableCount} viable alternate(s) identified from ${finalPos}.`;

  const grid = document.getElementById('div-airports-grid');
  grid.innerHTML = altResults.map((alt, i) => `
    <div class="diversion-airport-card ${i === 0 && alt.canDivert && alt.wxViable ? 'best' : ''}" onclick="selectAlternate(${JSON.stringify(alt).replace(/"/g,"'")}, ${fuelLeft}, '${acType}')">
      <div class="div-ap-code">${alt.code}</div>
      <div class="div-ap-name">${alt.name}${alt.dbNote ? ' <span style="font-size:9px;color:var(--very-muted)">(proximity estimate)</span>' : ''}</div>
      <div class="div-ap-stats">
        <div class="div-ap-stat"><span class="div-ap-stat-label">Dist</span><span class="div-ap-stat-val">${alt.dist.toLocaleString()} km</span></div>
        <div class="div-ap-stat"><span class="div-ap-stat-label">Fuel req</span><span class="div-ap-stat-val ${alt.canDivert ? 'success' : 'danger'}">${alt.fuelNeeded.toLocaleString()} L</span></div>
        <div class="div-ap-stat"><span class="div-ap-stat-label">WX</span><span class="div-ap-stat-val ${alt.wxViable ? 'success' : 'danger'}">${alt.wxLabel}</span></div>
        <div class="div-ap-stat"><span class="div-ap-stat-label">Margin</span><span class="div-ap-stat-val ${alt.fuelMargin > 0 ? 'success' : 'danger'}">${alt.fuelMargin > 0 ? '+' : ''}${alt.fuelMargin.toLocaleString()} L</span></div>
        <div class="div-ap-stat"><span class="div-ap-stat-label">Status</span><span class="div-ap-stat-val ${(alt.canDivert && alt.wxViable) ? 'success' : 'danger'}">${alt.canDivert && alt.wxViable ? '✓ VIABLE' : '✗ NO-GO'}</span></div>
      </div>
    </div>
  `).join('');

  if (best) selectAlternate(best, fuelLeft, acType);
  document.getElementById('diversion-results').classList.add('visible');
}

function selectAlternate(alt, fuelLeft, acType) {
  const ac = aircraftData[acType];
  const fuelBurnRate = ac.baseFuel;
  const tripFuel = Math.round(fuelBurnRate * alt.dist);
  const contingency = Math.round(tripFuel * 0.05);
  const finalRes = Math.round(fuelBurnRate * ac.cruiseSpeed * 0.4 * 0.5);
  const minBlock = tripFuel + contingency + finalRes;
  const margin = fuelLeft - minBlock;

  const wxDetail = alt.wxData ? `<div class="div-fuel-row"><span class="div-fuel-row-label">WX at ${alt.code}</span><span class="div-fuel-row-val ${alt.wxViable ? 'ok' : 'danger'}">${alt.wxData.weather.condition} · ${Math.round(alt.wxData.weather.tempC)}°C · Wind ${alt.wxData.weather.windSpeedKmph}kt · Vis ${alt.wxData.weather.visibility}km</span></div>` : '';

  const rows = [
    { label: 'Fuel on board now', val: fuelLeft.toLocaleString() + ' L', cls: '' },
    { label: `Burn to ${alt.code}`, val: tripFuel.toLocaleString() + ' L', cls: '' },
    { label: 'Contingency (5%)', val: contingency.toLocaleString() + ' L', cls: '' },
    { label: 'Final reserve (30 min)', val: finalRes.toLocaleString() + ' L', cls: '' },
    { label: 'Min block required', val: minBlock.toLocaleString() + ' L', cls: margin >= 0 ? 'ok' : 'danger' },
    { label: 'Fuel margin', val: (margin >= 0 ? '+' : '') + margin.toLocaleString() + ' L', cls: margin >= 500 ? 'ok' : margin >= 0 ? 'warn' : 'danger' },
    wxDetail,
    { label: 'Diversion decision', val: margin >= 0 && alt.wxViable ? '✓ PROCEED TO ' + alt.code : '✗ DECLARE EMERGENCY — FUEL CRITICAL OR WX NO-GO', cls: margin >= 0 && alt.wxViable ? 'ok' : 'danger' },
  ].filter(Boolean);

  document.getElementById('div-fuel-rows').innerHTML = rows.map(r => `
    <div class="div-fuel-row">
      <span class="div-fuel-row-label">${r.label}</span>
      <span class="div-fuel-row-val ${r.cls}">${r.val}</span>
    </div>
  `).join('');
}

(function wireDiversionInputs() {
  const posEl = document.getElementById('div-position');
  const destEl = document.getElementById('div-destination');
  const wxEl = document.getElementById('weather-dest');

  if (posEl) attachCityAutocomplete(posEl, (code) => { globalDepCode = code; });
  if (destEl) attachCityAutocomplete(destEl, (code) => { globalDestCode = code; });
  if (wxEl) attachCityAutocomplete(wxEl, (code) => { globalDestCode = code; });
})();

const divAcEl = document.getElementById('div-aircraft');
if (divAcEl) divAcEl.addEventListener('change', function() { syncAircraftGlobal(this.value); });

syncAircraftGlobal('A320');

/* ══════════════════════════════════════════
   TACTICAL FLIGHT PLANNING
══════════════════════════════════════════ */
let legs = [];
let legCounter = 0;

function addLeg(from = '', to = '', dist = '', price = '', weight = '') {
  if (legs.length >= 5) return;
  const id = legCounter++;
  legs.push(id);

  if (legs.length > 1 && !from) {
    const prevId = legs[legs.length - 2];
    const prevTo = document.getElementById('leg-to-' + prevId);
    if (prevTo && prevTo.value) from = prevTo.value;
  }

  const acType = document.getElementById('ml-aircraft').value;
  const ac = aircraftData[acType];
  const defaultWeight = weight || ac.stdWeight;
  const fromCode = resolveCity(from);
  const defaultPrice = price || (fromCode ? getCityFuelPrice(fromCode) : ac.fuelPrice) || ac.fuelPrice;
  const toCode = resolveCity(to);
  const autoDistFromDB = (fromCode && toCode) ? lookupDist(fromCode, toCode) : null;
  const defaultDist = dist || autoDistFromDB || '';

  const row = document.createElement('div');
  row.className = 'leg-row';
  row.id = 'leg-' + id;
  row.style.position = 'relative';
  row.innerHTML = `
    <div class="leg-num">L${legs.length}</div>
    <div style="position:relative">
      <input class="leg-input" placeholder="KHI" value="${from}" id="leg-from-${id}" autocomplete="off">
    </div>
    <div style="position:relative">
      <input class="leg-input" placeholder="LHE" value="${to}" id="leg-to-${id}" autocomplete="off">
    </div>
    <input class="leg-input" type="number" placeholder="km" value="${defaultDist}" id="leg-dist-${id}" min="50" max="15000">
    <input class="leg-input" type="number" placeholder="$/L" value="${parseFloat(defaultPrice).toFixed(2)}" id="leg-price-${id}" min="0.1" max="3.0" step="0.01">
    <input class="leg-input" type="number" placeholder="kg" value="${defaultWeight}" id="leg-weight-${id}" min="1000" max="350000">
    <button class="leg-delete" onclick="deleteLeg(${id})" title="Remove leg">×</button>
  `;
  document.getElementById('leg-list').appendChild(row);

  const fromEl = document.getElementById('leg-from-' + id);
  attachCityAutocomplete(fromEl, (code, city) => {
    const priceEl = document.getElementById('leg-price-' + id);
    priceEl.value = city.fuelPrice.toFixed(2);
    const toEl = document.getElementById('leg-to-' + id);
    const toCode2 = resolveCity(toEl.value);
    if (toCode2) {
      const d = lookupDist(code, toCode2);
      if (d) document.getElementById('leg-dist-' + id).value = d;
    }
  });

  const toEl = document.getElementById('leg-to-' + id);
  attachCityAutocomplete(toEl, (code, city) => {
    const fromCode2 = resolveCity(fromEl.value);
    if (fromCode2) {
      const d = lookupDist(fromCode2, code);
      if (d) document.getElementById('leg-dist-' + id).value = d;
    }
    const currentLegIdx = legs.indexOf(id);
    if (currentLegIdx >= 0 && currentLegIdx < legs.length - 1) {
      const nextLegId = legs[currentLegIdx + 1];
      const nextFromEl = document.getElementById('leg-from-' + nextLegId);
      if (nextFromEl && (!nextFromEl.value || nextFromEl.dataset.autoChained === '1')) {
        nextFromEl.value = code;
        nextFromEl.dataset.autoChained = '1';
        const nextPriceEl = document.getElementById('leg-price-' + nextLegId);
        const destCityPrice = getCityFuelPrice(code);
        if (nextPriceEl && destCityPrice) nextPriceEl.value = destCityPrice.toFixed(2);
      }
    }
    chainNextLeg(id, code);
  });

  if (legs.length > 1 && from) fromEl.dataset.autoChained = '1';
  refreshLegNumbers();
}

function chainNextLeg(fromLegId, destCode) {
  const legIdx = legs.indexOf(fromLegId);
  if (legIdx < 0 || legIdx >= legs.length - 1) return;
  const nextId = legs[legIdx + 1];
  const nextFrom = document.getElementById('leg-from-' + nextId);
  if (nextFrom && (!nextFrom.value || nextFrom.dataset.autoChained === '1')) {
    nextFrom.value = destCode;
    nextFrom.dataset.autoChained = '1';
    const nextPrice = document.getElementById('leg-price-' + nextId);
    const fp = getCityFuelPrice(destCode);
    if (nextPrice && fp) nextPrice.value = fp.toFixed(2);
    const nextTo = document.getElementById('leg-to-' + nextId);
    if (nextTo && nextTo.value) chainNextLeg(nextId, resolveCity(nextTo.value));
  }
}

function deleteLeg(id) {
  if (legs.length <= 2) return;
  legs = legs.filter(l => l !== id);
  document.getElementById('leg-' + id).remove();
  refreshLegNumbers();
}

function refreshLegNumbers() {
  legs.forEach((id, i) => {
    const row = document.getElementById('leg-' + id);
    if (row) row.querySelector('.leg-num').textContent = 'L' + (i + 1);
  });
}

document.getElementById('ml-aircraft').addEventListener('change', () => {
  const acType = document.getElementById('ml-aircraft').value;
  const ac = aircraftData[acType];
  document.getElementById('ml-speed').value = ac.cruiseSpeed;
  document.getElementById('ml-altitude').value = ac.optAlt;
  legs.forEach((id, i) => {
    const wEl = document.getElementById('leg-weight-' + id);
    if (wEl && (!wEl.value || wEl.value == wEl.defaultValue)) {
      wEl.value = Math.round(ac.stdWeight * (1 - i * 0.015));
    }
  });
});

addLeg('KHI', 'LHE');
addLeg('LHE', 'ISB');

function runMultiLeg() {
  const type = document.getElementById('ml-aircraft').value;
  const speed = parseFloat(document.getElementById('ml-speed').value) || aircraftData[type].cruiseSpeed;
  const altitude = parseFloat(document.getElementById('ml-altitude').value) || aircraftData[type].optAlt;
  const ac = aircraftData[type];

  if (!legs || legs.length === 0) {
    alert('Please add at least one leg to analyze');
    return;
  }

  const legData = legs.map((id, legIndex) => {
    const fromEl = document.getElementById('leg-from-' + id);
    const toEl = document.getElementById('leg-to-' + id);
    const distEl = document.getElementById('leg-dist-' + id);
    const priceEl = document.getElementById('leg-price-' + id);
    const weightEl = document.getElementById('leg-weight-' + id);

    if (!fromEl || !toEl || !distEl || !priceEl || !weightEl) return null;

    const fromRaw = fromEl.value;
    const toRaw = toEl.value;
    const fromCode = resolveCity(fromRaw);
    const toCode = resolveCity(toRaw);

    let dist = parseFloat(distEl.value);
    if (!dist && fromCode && toCode) dist = lookupDist(fromCode, toCode) || 0;
    if (!dist) dist = 0;

    let price = parseFloat(priceEl.value);
    if (!price && fromCode) price = getCityFuelPrice(fromCode) || ac.fuelPrice;
    if (!price) price = ac.fuelPrice;

    let weight = parseFloat(weightEl.value) || ac.stdWeight;

    return {
      from: fromCode || fromRaw || '—',
      to: toCode || toRaw || '—',
      fromName: fromCode ? cityDB[fromCode].name : fromRaw,
      toName: toCode ? cityDB[toCode].name : toRaw,
      dist, price, weight,
    };
  }).filter(l => l !== null);

  if (legData.length !== legs.length) {
    console.warn(`Only ${legData.length} of ${legs.length} legs processed`);
  }

  const results = [];
  let totalNormalCost = 0;
  let totalTankerCost = 0;
  let totalFuel = 0;
  const minPrice = Math.min(...legData.map(l => l.price));

  legData.forEach((leg, legIndex) => {
    const wf = leg.weight / ac.stdWeight;
    const altDiff = Math.abs(altitude - ac.optAlt);
    const af = 1 + (altDiff / ac.optAlt) * 0.15;
    const burn = ac.baseFuel * leg.dist * wf * af;

    const localCost = burn * leg.price;
    const extraFuelWeight = (legIndex > 0) ? (burn * 0.5) : 0;
    const penaltyFactor = 1 + (extraFuelWeight / leg.weight) * 0.005;
    const tankerBurn = burn * penaltyFactor;
    const tankerActualCost = tankerBurn * minPrice;

    totalNormalCost += localCost;
    totalTankerCost += (legIndex === 0) ? localCost : tankerActualCost;
    totalFuel += burn;

    results.push({ leg, burn, localCost, tankerActualCost, minPrice, legIndex });
  });

  const tbody = document.getElementById('ml-tbody');
  tbody.innerHTML = '';

  if (results.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--muted);">No valid leg data to display</td></tr>';
  } else {
    results.forEach(({ leg, burn, localCost, tankerActualCost, minPrice, legIndex }) => {
      const isCheapest = Math.abs(leg.price - minPrice) < 0.001;
      const saving = localCost - tankerActualCost;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${leg.from} → ${leg.to}<br><span style="font-size:10px;color:var(--very-muted);font-family:var(--font-body)">${leg.fromName} → ${leg.toName}</span></td>
        <td>${leg.dist.toLocaleString()} km</td>
        <td class="accent">${Math.round(burn).toLocaleString()} L</td>
        <td>$${Math.round(localCost).toLocaleString()}</td>
        <td class="${isCheapest ? 'success' : 'danger'}">$${leg.price.toFixed(2)}/L${isCheapest ? ' ★' : ''}</td>
        <td class="${saving > 0 ? 'success' : 'danger'}">${legIndex === 0 ? 'Base leg' : (saving > 0 ? '−$' + Math.round(saving).toLocaleString() : '+$' + Math.round(Math.abs(saving)).toLocaleString())}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  const savings = totalNormalCost - totalTankerCost;
  const verdict = document.getElementById('ml-verdict');
  const vIcon = document.getElementById('ml-verdict-icon');
  const vLabel = document.getElementById('ml-verdict-label');
  const vSub = document.getElementById('ml-verdict-sub');

  verdict.className = 'tankering-verdict ' + (savings > 50 ? 'good' : 'bad');
  vIcon.textContent = savings > 50 ? '✓' : '✗';
  vLabel.className = 'verdict-label ' + (savings > 50 ? 'good' : 'bad');
  vLabel.textContent = savings > 50 ? 'TANKER FUEL' : 'REFUEL EN ROUTE';
  vSub.textContent = savings > 50
    ? `Tankering from cheapest leg saves ~$${Math.round(savings).toLocaleString()} over the full route (total trip fuel: ${Math.round(totalFuel).toLocaleString()} L)`
    : `The weight penalty of carrying extra fuel outweighs any price differential. Refuel locally on each leg (total trip: $${Math.round(totalNormalCost).toLocaleString()})`;

  document.getElementById('ml-results').classList.add('visible');
}

function runStepClimb() {
  const type = document.getElementById('sc-aircraft').value;
  const dist = parseFloat(document.getElementById('sc-dist').value) || 3000;
  const price = parseFloat(document.getElementById('sc-price').value) || 0.70;
  const ac = aircraftData[type];

  const stdFuelBurn = ac.baseFuel * dist;
  const steps = [];
  const isJet = type !== 'C172';
  const isWidebody = type === 'B777';

  const altSteps = isWidebody
    ? [33000, 35000, 37000, 39000]
    : isJet ? [31000, 33000, 35000, 37000]
    : type === 'ATR72' ? [18000, 22000, 25000, 27000]
    : [6500, 7500, 8500, 9500];

  const climbAltitudes = altSteps.slice(0, 3);
  const fuelBurnAtSteps = [0, 0.12, 0.28];

  let totalSaving = 0;
  let totalSavingUSD = 0;

  climbAltitudes.forEach((alt, i) => {
    const fuelBurned = stdFuelBurn * fuelBurnAtSteps[i];
    const weightAtStep = ac.stdWeight - fuelBurned * 0.8;
    const altDiff = Math.abs(alt - ac.optAlt);
    const altFactor = 1 + (altDiff / ac.optAlt) * 0.15;

    const nextAlt = climbAltitudes[i + 1] || ac.optAlt;
    const nextAltDiff = Math.abs(nextAlt - ac.optAlt);
    const nextAltFactor = 1 + (nextAltDiff / ac.optAlt) * 0.15;

    const segDist = i < 2 ? dist * (fuelBurnAtSteps[i + 1] - fuelBurnAtSteps[i]) : dist * (1 - fuelBurnAtSteps[i]);
    const burnAtAlt = ac.baseFuel * segDist * (weightAtStep / ac.stdWeight) * altFactor;
    const burnAtNext = ac.baseFuel * segDist * (weightAtStep / ac.stdWeight) * nextAltFactor;
    const segSaving = burnAtAlt - burnAtNext;
    const segSavingUSD = segSaving * price;

    totalSaving += Math.max(0, segSaving);
    totalSavingUSD += Math.max(0, segSavingUSD);

    const timeHrs = (segDist / (type === 'C172' ? 225 : type === 'ATR72' ? 510 : type === 'C130' ? 592 : type === 'B2' ? 1010 : type === 'F16' ? 2124 : 870)).toFixed(1);
    const distSoFar = Math.round(dist * fuelBurnAtSteps[i]);

    steps.push({
      alt, distSoFar, timeHrs,
      segSaving: Math.max(0, segSaving),
      segSavingUSD: Math.max(0, segSavingUSD),
      isLast: i === climbAltitudes.length - 1,
    });
  });

  steps.push({ alt: ac.optAlt, distSoFar: dist, timeHrs: null, segSaving: 0, segSavingUSD: 0, isLast: true, isDestination: true });

  const timeline = document.getElementById('sc-timeline');
  timeline.innerHTML = '';
  steps.forEach((s, i) => {
    const el = document.createElement('div');
    el.className = 'climb-event' + (s.isDestination ? 'dim' : '');
    let html = `<div class="climb-event-alt">FL${Math.round(s.alt / 100)}</div>`;
    if (s.isDestination) {
      html += `<div class="climb-event-meta">Destination — Top of descent at ${s.distSoFar.toLocaleString()} km</div>`;
    } else {
      html += `<div class="climb-event-meta">${i === 0 ? 'Initial cruise altitude at departure' : `Step climb at ~${s.distSoFar.toLocaleString()} km (~${s.timeHrs} hrs in)`}</div>`;
      if (s.segSaving > 5) {
        html += `<div class="climb-event-saving">Saves ~${Math.round(s.segSaving).toLocaleString()} L / $${Math.round(s.segSavingUSD).toLocaleString()} on next segment</div>`;
      }
    }
    el.innerHTML = html;
    timeline.appendChild(el);
  });

  document.getElementById('sc-totals').innerHTML = `
    <div class="climb-total-item">
      <div class="climb-total-label">Total Fuel Saved</div>
      <div class="climb-total-val">${Math.round(totalSaving).toLocaleString()} L</div>
    </div>
    <div class="climb-total-item">
      <div class="climb-total-label">Cost Saving (USD)</div>
      <div class="climb-total-val">$${Math.round(totalSavingUSD).toLocaleString()}</div>
    </div>
    <div class="climb-total-item">
      <div class="climb-total-label">Vs. Fixed Altitude</div>
      <div class="climb-total-val">${((totalSaving / stdFuelBurn) * 100).toFixed(1)}%</div>
    </div>
    <div class="climb-total-item">
      <div class="climb-total-label">Optimal Cruise Alt</div>
      <div class="climb-total-val">FL${Math.round(ac.optAlt / 100)}</div>
    </div>
  `;

  document.getElementById('sc-results').classList.add('visible');
}

function runReserve() {
  const type = document.getElementById('rv-aircraft').value;
  const tripDist = parseFloat(document.getElementById('rv-dist').value) || 1500;
  const altDist = parseFloat(document.getElementById('rv-alt-dist').value) || 150;
  const authority = document.getElementById('rv-authority').value;
  const weight = parseFloat(document.getElementById('rv-weight').value) || 60000;
  const price = parseFloat(document.getElementById('rv-price').value) || 0.70;
  const ac = aircraftData[type];

  const wf = weight / ac.stdWeight;
  const cruiseBurnRate = ac.baseFuel * wf;
  const speeds = { A320: 870, B737: 870, B777: 905, ATR72: 510, C172: 225, C130: 592, B2: 1010, F16: 2124 };
  const cruiseSpeed = speeds[type];

  const tripFuel = cruiseBurnRate * tripDist;
  const contingency = tripFuel * 0.05;
  const alternateMins = authority === 'FAA' ? 30 : 45;
  const alternateFuel = (alternateMins / 60) * cruiseSpeed * cruiseBurnRate + cruiseBurnRate * altDist;
  const isJet = type !== 'C172' && type !== 'ATR72';
  const finalReserveMins = isJet ? 30 : 45;
  const holdSpeed = cruiseSpeed * 0.4;
  const finalReserve = (finalReserveMins / 60) * holdSpeed * (ac.baseFuel * wf * 0.85);
  const totalBlock = tripFuel + contingency + alternateFuel + finalReserve;
  const totalCost = totalBlock * price;

  const cards = [
    { label: 'Trip Fuel', val: Math.round(tripFuel), note: `${tripDist.toLocaleString()} km route` },
    { label: `Alt Reserve (${alternateMins}min ${authority})`, val: Math.round(alternateFuel), note: `${altDist} km to alternate` },
    { label: `Final Reserve (${finalReserveMins}min)`, val: Math.round(finalReserve), note: 'Low-altitude holding' },
    { label: 'Contingency (5%)', val: Math.round(contingency), note: 'Regulatory buffer' },
  ];

  document.getElementById('rv-breakdown').innerHTML = cards.map(c => `
    <div class="reserve-card">
      <div class="reserve-card-label">${c.label}</div>
      <div class="reserve-card-val">${c.val.toLocaleString()}</div>
      <div class="reserve-card-unit">liters · ${c.note}</div>
    </div>
  `).join('');

  const totalBar = document.getElementById('rv-total');
  totalBar.className = 'reserve-total-bar ok';
  totalBar.innerHTML = `
    <div>
      <div class="reserve-total-label">Minimum Block Fuel Required (${authority})</div>
      <div class="reserve-total-val">${Math.round(totalBlock).toLocaleString()} L</div>
      <div style="font-size:12px;color:var(--muted);margin-top:4px;">${(totalBlock / tripFuel * 100).toFixed(1)}% above trip fuel · Estimated cost: <strong style="color:var(--accent)">$${Math.round(totalCost).toLocaleString()}</strong></div>
    </div>
    <div>
      <div class="reserve-status ok">✓ COMPLIANT</div>
      <div style="font-size:11px;color:var(--muted);margin-top:6px;">${authority} Part ${authority === 'FAA' ? '91/121' : 'OPS'} reserves met</div>
    </div>
  `;

  document.getElementById('rv-results').classList.add('visible');
}
