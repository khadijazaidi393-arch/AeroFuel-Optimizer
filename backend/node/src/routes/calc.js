const express = require('express');
const router = express.Router();

const PYTHON_URL = process.env.PYTHON_SERVICE_URL || 'http://localhost:5000';

router.post('/fuel', async (req, res) => {
  try {
    const { aircraft, distance, weight, altitude, speed, headwind, fuelPrice } = req.body;

    try {
      const resp = await fetch(`${PYTHON_URL}/calc/fuel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body)
      });
      if (resp.ok) {
        const data = await resp.json();
        return res.json(data);
      }
    } catch (e) {
      console.log('Python service unavailable, using JS fallback');
    }

    const aircraftData = {
      A320:  { baseFuel: 3.50, stdWeight: 73500, optAlt: 35000, cruiseSpeed: 840 },
      B737:  { baseFuel: 3.30, stdWeight: 72000, optAlt: 35000, cruiseSpeed: 840 },
      B777:  { baseFuel: 7.80, stdWeight: 248000, optAlt: 37000, cruiseSpeed: 905 },
      ATR72: { baseFuel: 1.20, stdWeight: 20700, optAlt: 25000, cruiseSpeed: 510 },
      C172:  { baseFuel: 0.15, stdWeight: 1040, optAlt: 8500, cruiseSpeed: 225 },
      C130:  { baseFuel: 5.50, stdWeight: 55000, optAlt: 25000, cruiseSpeed: 592 },
      B2:    { baseFuel: 12.50, stdWeight: 152200, optAlt: 40000, cruiseSpeed: 1010 },
      F16:   { baseFuel: 3.80, stdWeight: 8570, optAlt: 30000, cruiseSpeed: 2124 }
    };

    const ac = aircraftData[aircraft] || aircraftData.A320;
    const weightFactor = weight / ac.stdWeight;
    const windFactor = 1 + (headwind / speed);
    const altDiff = Math.abs(altitude - ac.optAlt);
    const altFactor = 1 + (altDiff / ac.optAlt) * 0.15;
    const totalFuel = ac.baseFuel * distance * weightFactor * windFactor * altFactor;
    const score = Math.min(100, Math.max(0, 100 * (1 / windFactor) * (1 / weightFactor) * (1 / altFactor)));

    res.json({
      totalFuel: Math.round(totalFuel),
      fuelPer100km: ((totalFuel / distance) * 100).toFixed(1),
      cost: Math.round(totalFuel * fuelPrice),
      weightFactor: weightFactor.toFixed(3),
      windFactor: windFactor.toFixed(3),
      altFactor: altFactor.toFixed(3),
      optimalAltitude: ac.optAlt,
      score: score.toFixed(1),
      source: 'node-fallback'
    });
  } catch (err) {
    console.error('Calc error:', err);
    res.status(500).json({ error: 'Calculation failed' });
  }
});

router.post('/step-climb', async (req, res) => {
  try {
    try {
      const resp = await fetch(`${PYTHON_URL}/calc/step-climb`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body)
      });
      if (resp.ok) return res.json(await resp.json());
    } catch (e) {}

    const { aircraft, distance, price } = req.body;
    const aircraftData = {
      A320:  { baseFuel: 3.50, stdWeight: 73500, optAlt: 35000 },
      B737:  { baseFuel: 3.30, stdWeight: 72000, optAlt: 35000 },
      B777:  { baseFuel: 7.80, stdWeight: 248000, optAlt: 37000 },
      ATR72: { baseFuel: 1.20, stdWeight: 20700, optAlt: 25000 },
      C172:  { baseFuel: 0.15, stdWeight: 1040, optAlt: 8500 },
      C130:  { baseFuel: 5.50, stdWeight: 55000, optAlt: 25000 },
      B2:    { baseFuel: 12.50, stdWeight: 152200, optAlt: 40000 },
      F16:   { baseFuel: 3.80, stdWeight: 8570, optAlt: 30000 }
    };
    const ac = aircraftData[aircraft] || aircraftData.A320;
    const stdFuelBurn = ac.baseFuel * distance;

    res.json({
      totalSaving: Math.round(stdFuelBurn * 0.02),
      totalSavingUSD: Math.round(stdFuelBurn * 0.02 * (price || 0.7)),
      percentSaving: 2.0,
      optimalAltitude: ac.optAlt,
      source: 'node-fallback'
    });
  } catch (err) {
    res.status(500).json({ error: 'Step climb calc failed' });
  }
});

router.post('/reserve', async (req, res) => {
  try {
    try {
      const resp = await fetch(`${PYTHON_URL}/calc/reserve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body)
      });
      if (resp.ok) return res.json(await resp.json());
    } catch (e) {}

    const { aircraft, tripDist, altDist, authority, weight, price } = req.body;
    const aircraftData = {
      A320:  { baseFuel: 3.50, stdWeight: 73500 },
      B737:  { baseFuel: 3.30, stdWeight: 72000 },
      B777:  { baseFuel: 7.80, stdWeight: 248000 },
      ATR72: { baseFuel: 1.20, stdWeight: 20700 },
      C172:  { baseFuel: 0.15, stdWeight: 1040 },
      C130:  { baseFuel: 5.50, stdWeight: 55000 },
      B2:    { baseFuel: 12.50, stdWeight: 152200 },
      F16:   { baseFuel: 3.80, stdWeight: 8570 }
    };
    const speeds = { A320: 870, B737: 870, B777: 905, ATR72: 510, C172: 225, C130: 592, B2: 1010, F16: 2124 };
    const ac = aircraftData[aircraft] || aircraftData.A320;
    const wf = weight / ac.stdWeight;
    const cruiseBurnRate = ac.baseFuel * wf;
    const cruiseSpeed = speeds[aircraft] || 870;
    const tripFuel = cruiseBurnRate * tripDist;
    const contingency = tripFuel * 0.05;
    const alternateMins = authority === 'FAA' ? 30 : 45;
    const alternateFuel = (alternateMins / 60) * cruiseSpeed * cruiseBurnRate + cruiseBurnRate * (altDist || 150);
    const finalReserveMins = (aircraft !== 'C172' && aircraft !== 'ATR72') ? 30 : 45;
    const holdSpeed = cruiseSpeed * 0.4;
    const finalReserve = (finalReserveMins / 60) * holdSpeed * (ac.baseFuel * wf * 0.85);
    const totalBlock = tripFuel + contingency + alternateFuel + finalReserve;

    res.json({
      tripFuel: Math.round(tripFuel),
      contingency: Math.round(contingency),
      alternateFuel: Math.round(alternateFuel),
      finalReserve: Math.round(finalReserve),
      totalBlock: Math.round(totalBlock),
      totalCost: Math.round(totalBlock * (price || 0.7)),
      source: 'node-fallback'
    });
  } catch (err) {
    res.status(500).json({ error: 'Reserve calc failed' });
  }
});

module.exports = router;
