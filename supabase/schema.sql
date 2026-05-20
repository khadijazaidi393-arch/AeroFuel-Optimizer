-- ═══════════════════════════════════════════
-- AeroFuel Optimizer - Supabase Schema
-- Run this in your Supabase SQL Editor
-- Safe to run multiple times
-- ═══════════════════════════════════════════

-- ── Runs table: stores every fuel calculation ──
CREATE TABLE IF NOT EXISTS runs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Aircraft & route info
  aircraft VARCHAR(10) NOT NULL,
  aircraft_label VARCHAR(50),
  departure VARCHAR(10),
  destination VARCHAR(10),

  -- Flight parameters
  distance NUMERIC NOT NULL,
  weight NUMERIC,
  altitude NUMERIC,
  headwind NUMERIC,
  fuel_price NUMERIC,

  -- Calculated results
  total_fuel NUMERIC NOT NULL,
  cost NUMERIC,
  score NUMERIC,

  -- Factors
  wind_factor NUMERIC,
  weight_factor NUMERIC,
  alt_factor NUMERIC
);

-- ── Indexes for fast dashboard queries ──
CREATE INDEX IF NOT EXISTS idx_runs_created ON runs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_runs_aircraft ON runs (aircraft);
CREATE INDEX IF NOT EXISTS idx_runs_score ON runs (score DESC);

-- ── Enable Row Level Security (optional) ──
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;

-- ── Policy: allow anyone to read/write (adjust for auth later) ──
DROP POLICY IF EXISTS "Allow public read" ON runs;
CREATE POLICY "Allow public read" ON runs FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public insert" ON runs;
CREATE POLICY "Allow public insert" ON runs FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public delete" ON runs;
CREATE POLICY "Allow public delete" ON runs FOR DELETE USING (true);

-- ── Weather cache table (optional, for caching wttr.in results) ──
CREATE TABLE IF NOT EXISTS weather_cache (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  airport_code VARCHAR(10) NOT NULL UNIQUE,
  temp_c NUMERIC,
  humidity NUMERIC,
  wind_speed NUMERIC,
  wind_dir VARCHAR(10),
  visibility NUMERIC,
  pressure NUMERIC,
  cloud_cover NUMERIC,
  condition TEXT,
  cached_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weather_airport ON weather_cache (airport_code);

ALTER TABLE weather_cache ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read weather" ON weather_cache;
CREATE POLICY "Allow public read weather" ON weather_cache FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public write weather" ON weather_cache;
CREATE POLICY "Allow public write weather" ON weather_cache FOR ALL USING (true);

-- ── Aircraft specifications table ──
CREATE TABLE IF NOT EXISTS aircraft_specs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  label VARCHAR(60) NOT NULL,
  category VARCHAR(20) NOT NULL,
  manufacturer VARCHAR(50) NOT NULL,
  base_fuel NUMERIC NOT NULL,
  std_weight NUMERIC NOT NULL,
  opt_alt NUMERIC NOT NULL,
  cruise_speed NUMERIC NOT NULL,
  min_alt NUMERIC NOT NULL,
  max_alt NUMERIC NOT NULL,
  min_weight NUMERIC NOT NULL,
  max_weight NUMERIC NOT NULL,
  min_speed NUMERIC NOT NULL,
  max_speed NUMERIC NOT NULL,
  fuel_price NUMERIC NOT NULL,
  typical_dist NUMERIC NOT NULL,
  passengers INT,
  wingspan_m NUMERIC,
  length_m NUMERIC,
  range_km NUMERIC,
  engine_type VARCHAR(30),
  engine_count INT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aircraft_code ON aircraft_specs (code);
CREATE INDEX IF NOT EXISTS idx_aircraft_category ON aircraft_specs (category);

ALTER TABLE aircraft_specs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read aircraft" ON aircraft_specs;
CREATE POLICY "Allow public read aircraft" ON aircraft_specs FOR SELECT USING (true);

-- ── Seed aircraft data (safe to run multiple times) ──
INSERT INTO aircraft_specs (code, label, category, manufacturer, base_fuel, std_weight, opt_alt, cruise_speed, min_alt, max_alt, min_weight, max_weight, min_speed, max_speed, fuel_price, typical_dist, passengers, wingspan_m, length_m, range_km, engine_type, engine_count) VALUES
  ('A320',  'Airbus A320',        'Narrow-body Jet', 'Airbus',        3.50, 73500,  35000, 840,  28000, 39000, 42000,  78000,  780,  900,  0.72, 2000, 150, 35.8,  37.6, 6150,  'Turbofan', 2),
  ('B737',  'Boeing 737-800',     'Narrow-body Jet', 'Boeing',        3.30, 72000,  35000, 840,  28000, 41000, 41000,  79000,  780,  900,  0.72, 2200, 160, 35.8,  39.5, 5665,  'Turbofan', 2),
  ('B777',  'Boeing 777-300ER',   'Wide-body Jet',   'Boeing',        7.80, 248000, 37000, 905,  31000, 43000, 145000, 299000, 850,  960,  0.68, 9000, 300, 64.8,  73.9, 14685, 'Turbofan', 2),
  ('ATR72', 'ATR 72-600',         'Turboprop',       'ATR',           1.20, 20700,  25000, 510,  14000, 27000, 13000,  23000,  420,  560,  0.78, 600,  48,  27.05, 27.17, 1528,  'Turboprop', 2),
  ('C172',  'Cessna 172',         'Piston Single',   'Cessna',        0.15, 1040,   8500,  225,  2000,  14000, 750,    1200,   160,  280,  1.10, 300,  4,   11.0,  8.28,  1289,  'Piston',   1),
  ('C130',  'Lockheed C-130 Hercules', 'Military Transport', 'Lockheed', 5.50, 55000, 25000, 592, 10000, 30000, 35000,  70300,  450,  650,  0.70, 2500, 92,  40.4,  29.79, 3800,  'Turboprop', 4),
  ('B2',    'Northrop B-2 Spirit',    'Stealth Bomber', 'Northrop Grumman', 12.50, 152200, 40000, 1010, 20000, 50000, 90000, 152200, 700,  1060,  0.75, 6000, 2,  52.4,  21.0, 11100, 'Turbofan', 4),
  ('F16',   'General Dynamics F-16',  'Fighter Jet',    'General Dynamics', 3.80, 8570,  30000, 2124, 15000, 50000, 5500,  19200,  800,  2170,  0.80, 1500, 1,  9.96,  15.06, 4220, 'Turbofan', 1)
ON CONFLICT (code) DO NOTHING;

COMMENT ON TABLE runs IS 'Stores fuel calculation runs with all parameters and results';
COMMENT ON TABLE weather_cache IS 'Cached weather data for airports to reduce API calls';
COMMENT ON TABLE aircraft_specs IS 'Aircraft specifications and performance parameters for fuel calculations';
