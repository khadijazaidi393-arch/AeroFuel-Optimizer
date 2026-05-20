require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_KEY || ''
);

const AIRPORTS = {
  ISB: { lat: 33.61, lon: 73.10 },
  LHE: { lat: 31.52, lon: 74.40 },
  KHI: { lat: 24.91, lon: 67.16 },
  DXB: { lat: 25.25, lon: 55.36 },
  DOH: { lat: 25.27, lon: 51.61 },
  RUH: { lat: 24.96, lon: 46.70 },
  DEL: { lat: 28.56, lon: 77.10 },
  BOM: { lat: 19.09, lon: 72.87 },
  LHR: { lat: 51.47, lon: -0.46 },
  CDG: { lat: 49.01, lon: 2.55 },
  FRA: { lat: 50.05, lon: 8.57 },
  AMS: { lat: 52.31, lon: 4.76 },
  IST: { lat: 41.28, lon: 28.75 },
  JFK: { lat: 40.64, lon: -73.78 },
  LAX: { lat: 33.94, lon: -118.41 },
  ORD: { lat: 41.98, lon: -87.91 },
  DEN: { lat: 39.85, lon: -104.67 },
  PHX: { lat: 33.43, lon: -112.01 },
  LAS: { lat: 36.08, lon: -115.15 },
  KUL: { lat: 2.75, lon: 101.71 },
  BKK: { lat: 13.69, lon: 100.75 },
  SIN: { lat: 1.36, lon: 103.99 },
  NRT: { lat: 35.77, lon: 140.39 },
  SYD: { lat: -33.95, lon: 151.18 },
};

async function fetchWeather(code, lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,cloud_cover,surface_pressure,weather_code&wind_speed_unit=kmh`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.json();
  const c = data.current;

  const WMO_CODES = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Depositing rime fog',
    51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
    80: 'Rain showers', 81: 'Moderate showers', 82: 'Violent showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Severe thunderstorm',
  };

  const condition = WMO_CODES[c.weather_code] || 'Unknown';

  return {
    tempC: c.temperature_2m,
    humidity: c.relative_humidity_2m,
    windSpeedKmph: c.wind_speed_10m,
    windDir: windDegTo16Pt(c.wind_direction_10m),
    visibility: 10,
    pressure: c.surface_pressure,
    cloudCover: c.cloud_cover,
    condition,
  };
}

function windDegTo16Pt(deg) {
  const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

async function seedWeatherCache() {
  console.log('Fetching live weather for', Object.keys(AIRPORTS).length, 'airports via Open-Meteo...\n');

  const rows = [];
  for (const [code, { lat, lon }] of Object.entries(AIRPORTS)) {
    process.stdout.write(`  ⏳ ${code}... `);
    try {
      const wx = await fetchWeather(code, lat, lon);
      rows.push({
        airport_code: code,
        temp_c: wx.tempC,
        humidity: wx.humidity,
        wind_speed: wx.windSpeedKmph,
        wind_dir: wx.windDir,
        visibility: wx.visibility,
        pressure: wx.pressure,
        cloud_cover: wx.cloudCover,
        condition: wx.condition,
        cached_at: new Date().toISOString()
      });
      const flag = wx.tempC >= 35 ? '🔥' : wx.windSpeedKmph >= 35 ? '💨' : wx.cloudCover >= 90 ? '☁' : '✓';
      console.log(`${flag} ${wx.tempC}°C · Wind ${wx.windSpeedKmph}kt · ${wx.cloudCover}% cloud · ${wx.condition}`);
    } catch (e) {
      console.log('ERR: ' + e.message);
    }
  }

  console.log(`\nSeeding ${rows.length} rows into Supabase...`);

  const batchSize = 6;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    const { error } = await supabase
      .from('weather_cache')
      .upsert(batch, { onConflict: 'airport_code' });
    if (error) {
      console.error('  ✗ Batch failed:', error.message);
    } else {
      console.log(`  ✓ Seeded ${batch.map(r => r.airport_code).join(', ')}`);
    }
  }

  console.log(`\n✅ Done. ${rows.length} airports cached.`);

  console.log('\n── Go/No-Go Assessment ──');
  rows.forEach(r => {
    let severity = 0;
    const issues = [];
    if (r.temp_c >= 40) { issues.push('EXTREME HEAT'); severity += 3; }
    else if (r.temp_c >= 35) { issues.push('HIGH DA'); severity += 2; }
    if (r.visibility <= 0.8) { issues.push('LOW VIS'); severity += 3; }
    else if (r.visibility <= 5) { issues.push('REDUCED VIS'); severity += 2; }
    if (r.wind_speed >= 50) { issues.push('STRONG WIND'); severity += 3; }
    else if (r.wind_speed >= 35) { issues.push('HIGH WIND'); severity += 2; }
    if (r.cloud_cover >= 95 && r.temp_c <= 5) { issues.push('ICING'); severity += 2; }

    const verdict = severity >= 4 ? 'NO-GO' : severity >= 2 ? 'CAUTION' : 'GO';
    const emoji = verdict === 'NO-GO' ? '🔴' : verdict === 'CAUTION' ? '🟡' : '🟢';
    if (issues.length) {
      console.log(`  ${emoji} ${r.airport_code.padEnd(4)} ${verdict.padEnd(8)} ${issues.join(' · ')} (${r.temp_c}°C)`);
    } else {
      console.log(`  ${emoji} ${r.airport_code.padEnd(4)} ${verdict}`);
    }
  });
}

seedWeatherCache().catch(console.error);
