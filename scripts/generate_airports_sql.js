// scripts/generate_airports_sql.js
// Downloads the global airports dataset and converts it to Supabase-compatible SQL.
// Corrected column indices for OurAirports data format.

const fs = require('fs');
const path = require('path');

const CSV_URL = 'https://ourairports.com/data/airports.csv';
const OUTPUT_PATH = path.join(__dirname, '..', 'supabase', 'airports_global.sql');

// Simple CSV parser to handle commas inside quotes
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

async function main() {
  console.log('⬇ Downloading airports.csv from OurAirports...');
  const res = await fetch(CSV_URL);
  if (!res.ok) throw new Error(`Failed to download CSV: ${res.status}`);
  
  const csv = await res.text();
  const lines = csv.split(/\r?\n/).slice(1); // skip header
  console.log(`✅ Downloaded CSV with ${lines.length} rows`);

  let sql = `-- Global Airports Data (Generated from OurAirports)
-- Run this in Supabase SQL Editor after running airports.sql
-- This populates the 'airports' table with airports worldwide that have IATA codes.

`;

  let count = 0;
  const batchSize = 500;
  let batch = [];

  for (const line of lines) {
    if (!line.trim()) continue;
    const parts = parseCSVLine(line);
    
    // OurAirports CSV Structure:
    // 0:id, 1:ident, 2:type, 3:name, 4:lat, 5:lon, 6:elevation_ft, 
    // 7:continent, 8:iso_country, 9:iso_region, 10:municipality, 
    // 11:scheduled_service, 12:gps_code, 13:iata_code, ...
    
    const iata = parts[13]?.trim();
    const name = parts[3]?.trim();
    const lat = parts[4]?.trim();
    const lon = parts[5]?.trim();
    const elevation = parts[6]?.trim();
    const city = parts[10]?.trim();
    const country = parts[8]?.trim();

    // Filter: Must have a valid 3-letter IATA code and coordinates
    if (iata && iata.length === 3 && lat && lon && country) {
      const cleanName = name.replace(/'/g, "''");
      const cleanCity = city.replace(/'/g, "''");
      const el = elevation ? parseFloat(elevation) : 0;
      
      batch.push(`('${iata}', '${cleanName}', '${cleanCity}', '${country}', ${parseFloat(lat)}, ${parseFloat(lon)}, ${el}, '${country}')`);
      count++;

      if (batch.length >= batchSize) {
        sql += `INSERT INTO airports (iata, name, city, country, lat, lon, elevation_ft, timezone) VALUES\n`;
        sql += batch.join(',\n') + '\nON CONFLICT (iata) DO NOTHING;\n\n';
        batch = [];
      }
    }
  }

  if (batch.length > 0) {
    sql += `INSERT INTO airports (iata, name, city, country, lat, lon, elevation_ft, timezone) VALUES\n`;
    sql += batch.join(',\n') + '\nON CONFLICT (iata) DO NOTHING;\n\n';
  }

  fs.writeFileSync(OUTPUT_PATH, sql, 'utf-8');
  console.log(`✅ Done! Generated ${count} airports → ${OUTPUT_PATH}`);
}

main().catch(err => { console.error(err); process.exit(1); });
