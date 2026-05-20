const express = require('express');
const router = express.Router();
const supabase = require('../db');

const CACHE_TTL_MINUTES = 15;

const AIRPORT_ELEVATION = {
  DEN: 5280, ABQ: 5312, PHX: 1085, LAS: 2181, MSY: -6,
  LAX: 285, SFO: 13, ORD: 668, ATL: 1010, JFK: 13,
  DXB: 62, KUL: 108, BKK: 7, SYD: 21, NRT: 141,
  LHR: 83, CDG: 392, AMS: 7, FRA: 364, IST: 163,
  KHI: 100, LHE: 213, ISB: 508, PEW: 359, MUX: 122,
  DEL: 237, BOM: 11, MAA: 16, BLR: 920
};

/* ── Cached weather fetch (read from DB, fall back to live, cache result) ── */
async function getWeatherCached(code) {
  // 1. Try cache first
  try {
    const { data: cached } = await supabase
      .from('weather_cache')
      .select('*')
      .eq('airport_code', code)
      .single();
    if (cached) {
      const age = (Date.now() - new Date(cached.cached_at).getTime()) / 60000;
      if (age < CACHE_TTL_MINUTES) {
        console.log(`[weather] Cache HIT for ${code} (${Math.round(age)} min old)`);
        return {
          tempC: Number(cached.temp_c),
          humidity: Number(cached.humidity),
          windSpeedKmph: Number(cached.wind_speed),
          windDir: cached.wind_dir,
          visibility: Number(cached.visibility),
          pressure: Number(cached.pressure),
          cloudCover: Number(cached.cloud_cover),
          condition: cached.condition,
          source: 'cached'
        };
      }
    }
  } catch (e) { /* cache miss or no table yet */ }

  // 2. Fetch live from wttr.in
  let liveData = null;
  try {
    const resp = await fetch(`https://wttr.in/${code}?format=j1&_`);
    if (resp.ok) {
      const data = await resp.json();
      const cc = data.current_condition[0];
      liveData = {
        tempC: parseFloat(cc.temp_C),
        humidity: parseInt(cc.humidity),
        windSpeedKmph: parseInt(cc.windspeedKmph),
        windDir: cc.winddir16Point,
        visibility: parseInt(cc.visibility),
        pressure: parseInt(cc.pressure),
        cloudCover: parseInt(cc.cloudcover),
        condition: cc.weatherDesc[0].value,
        source: 'live'
      };
    }
  } catch (e) {
    console.log(`[weather] wttr.in unavailable for ${code}`);
  }

  // 3. Fallback to estimated
  if (!liveData) {
    const typicalTemps = { LAS: 35, PHX: 40, DXB: 42, BKK: 32, DEN: 15, KHI: 30, LHE: 28, ISB: 25, DEL: 30, LHR: 15 };
    liveData = {
      tempC: typicalTemps[code] || 25,
      humidity: 45,
      windSpeedKmph: 15,
      windDir: 'NW',
      visibility: 10,
      pressure: 1013,
      cloudCover: 20,
      condition: 'Estimated',
      source: 'estimated'
    };
  }

  // 4. Save to cache
  try {
    await supabase
      .from('weather_cache')
      .upsert({
        airport_code: code,
        temp_c: liveData.tempC,
        humidity: liveData.humidity,
        wind_speed: liveData.windSpeedKmph,
        wind_dir: liveData.windDir,
        visibility: liveData.visibility,
        pressure: liveData.pressure,
        cloud_cover: liveData.cloudCover,
        condition: liveData.condition,
        cached_at: new Date().toISOString()
      }, { onConflict: 'airport_code' });
    console.log(`[weather] Cache SAVED for ${code}`);
  } catch (e) {
    console.log(`[weather] Could not cache ${code}:`, e.message);
  }

  return liveData;
}

/* ── Enhanced GO / NO-GO verdict logic ── */
function calculateVerdict(weather, elevation, code) {
  const temp = weather.tempC;
  const vis = weather.visibility;
  const wind = weather.windSpeedKmph;
  const cloud = weather.cloudCover;
  const da = Math.round(elevation + (120 * (temp - 15)));

  let fuelImpact = 0;
  if (da > 5000) fuelImpact = Math.round(((da - 5000) / 1000) * 2);
  if (wind > 40) fuelImpact += 3;
  if (cloud > 80) fuelImpact += 1;

  // Determine verdict
  const issues = [];
  let severity = 0;

  if (temp >= 40) { issues.push('EXTREME HEAT'); severity += 3; }
  else if (temp >= 35) { issues.push('HIGH DENSITY ALTITUDE'); severity += 2; }

  if (vis <= 0.8) { issues.push('LOW VISIBILITY <800m'); severity += 3; }
  else if (vis <= 5) { issues.push('REDUCED VISIBILITY'); severity += 2; }

  if (wind >= 50) { issues.push('STRONG WINDS ≥50kt'); severity += 3; }
  else if (wind >= 35) { issues.push('HIGH WINDS'); severity += 2; }

  if (cloud >= 95 && temp <= 5) { issues.push('ICING CONDITIONS'); severity += 2; }

  let verdict = 'go';
  if (severity >= 4) verdict = 'nogo';
  else if (severity >= 2) verdict = 'caution';

  return {
    elevation,
    densityAltitude: da,
    fuelImpactPercent: fuelImpact,
    verdict,
    severity,
    issues
  };
}

/* ── GET multiple airports (for diversion alternates) ── */
router.get('/bulk', async (req, res) => {
  try {
    const codes = (req.query.codes || '').split(',').filter(Boolean).map(c => c.toUpperCase().trim());
    if (!codes.length) return res.status(400).json({ error: 'Provide ?codes=ISB,DXB,LHE' });

    const results = await Promise.all(
      codes.map(async (code) => {
        const elevation = AIRPORT_ELEVATION[code] || 500;
        const weatherData = await getWeatherCached(code);
        const { verdict, severity, issues, densityAltitude, fuelImpactPercent } = calculateVerdict(weatherData, elevation, code);
        return { airport: code, elevation, weather: weatherData, densityAltitude, fuelImpactPercent, verdict, severity, issues };
      })
    );

    res.json(results);
  } catch (err) {
    console.error('Bulk weather error:', err);
    res.status(500).json({ error: 'Failed to fetch bulk weather' });
  }
});

/* ── Force refresh cache for an airport ── */
router.get('/refresh/:code', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const elevation = AIRPORT_ELEVATION[code] || 500;

    // Delete cached entry
    await supabase.from('weather_cache').delete().eq('airport_code', code);

    const weatherData = await getWeatherCached(code);
    const { verdict, severity, issues, densityAltitude, fuelImpactPercent } = calculateVerdict(weatherData, elevation, code);

    res.json({
      airport: code, elevation, weather: weatherData,
      densityAltitude, fuelImpactPercent, verdict, severity, issues
    });
  } catch (err) {
    console.error('Weather refresh error:', err);
    res.status(500).json({ error: 'Failed to refresh weather' });
  }
});

/* ── GET single airport weather ── */
router.get('/:code', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const elevation = AIRPORT_ELEVATION[code] || 500;

    const weatherData = await getWeatherCached(code);
    const { verdict, severity, issues, densityAltitude, fuelImpactPercent } = calculateVerdict(weatherData, elevation, code);

    res.json({
      airport: code,
      elevation,
      weather: weatherData,
      densityAltitude,
      fuelImpactPercent,
      verdict,
      severity,
      issues
    });
  } catch (err) {
    console.error('Weather route error:', err);
    res.status(500).json({ error: 'Failed to fetch weather' });
  }
});

module.exports = router;
