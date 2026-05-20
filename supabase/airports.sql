-- ═══════════════════════════════════════════
-- Airports Database Schema
-- Run this in your Supabase SQL Editor
-- ═══════════════════════════════════════════

-- ── Airports table ──
CREATE TABLE IF NOT EXISTS airports (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  iata VARCHAR(3) UNIQUE,
  icao VARCHAR(4) UNIQUE,
  name VARCHAR(100) NOT NULL,
  city VARCHAR(60),
  country VARCHAR(60) NOT NULL,
  lat NUMERIC(8,5) NOT NULL,
  lon NUMERIC(8,5) NOT NULL,
  elevation_ft INT,
  timezone VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_airports_iata ON airports (iata);
CREATE INDEX IF NOT EXISTS idx_airports_icao ON airports (icao);
CREATE INDEX IF NOT EXISTS idx_airports_country ON airports (country);
CREATE INDEX IF NOT EXISTS idx_airports_city ON airports (city);

ALTER TABLE airports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read airports" ON airports;
CREATE POLICY "Allow public read airports" ON airports FOR SELECT USING (true);

-- ── Haversine distance function (km) ──
CREATE OR REPLACE FUNCTION airport_distance_km(lat1 NUMERIC, lon1 NUMERIC, lat2 NUMERIC, lon2 NUMERIC)
RETURNS NUMERIC AS $$
DECLARE
  R NUMERIC := 6371.0; -- Earth radius in km
  dlat NUMERIC;
  dlon NUMERIC;
  a NUMERIC;
  c NUMERIC;
  radlat1 NUMERIC;
  radlat2 NUMERIC;
BEGIN
  -- Convert degrees to radians
  radlat1 := lat1 * 3.14159265358979323846 / 180.0;
  radlat2 := lat2 * 3.14159265358979323846 / 180.0;
  dlat := (lat2 - lat1) * 3.14159265358979323846 / 180.0;
  dlon := (lon2 - lon1) * 3.14159265358979323846 / 180.0;

  a := SIN(dlat / 2) * SIN(dlat / 2) + COS(radlat1) * COS(radlat2) * SIN(dlon / 2) * SIN(dlon / 2);
  c := 2 * ATAN2(SQRT(a), SQRT(1 - a));

  RETURN ROUND(R * c, 0);
END;
$$ LANGUAGE plpgsql;

-- ── Distance lookup function by IATA codes ──
CREATE OR REPLACE FUNCTION get_airport_distance(code1 VARCHAR, code2 VARCHAR)
RETURNS TABLE (
  from_airport VARCHAR,
  to_airport VARCHAR,
  distance_km NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a1.name,
    a2.name,
    airport_distance_km(a1.lat, a1.lon, a2.lat, a2.lon)
  FROM airports a1, airports a2
  WHERE (a1.iata = code1 OR a1.icao = code1)
    AND (a2.iata = code2 OR a2.icao = code2);
END;
$$ LANGUAGE plpgsql;

-- ═══════════════════════════════════════════
-- SEED DATA
-- ═══════════════════════════════════════════

-- ── ALL AIRPORTS IN PAKISTAN ──
INSERT INTO airports (iata, icao, name, city, country, lat, lon, elevation_ft, timezone) VALUES
-- Major International
('KHI', 'OPKC', 'Jinnah International Airport', 'Karachi', 'Pakistan', 24.9065, 67.1608, 100, 'Asia/Karachi'),
('LHE', 'OPLA', 'Allama Iqbal International Airport', 'Lahore', 'Pakistan', 31.5216, 74.4036, 712, 'Asia/Karachi'),
('ISB', 'OPRN', 'Islamabad International Airport', 'Islamabad', 'Pakistan', 33.5490, 72.8258, 1650, 'Asia/Karachi'),
('PEW', 'OPPS', 'Bacha Khan International Airport', 'Peshawar', 'Pakistan', 33.9939, 71.5147, 1157, 'Asia/Karachi'),
('SKT', 'OPST', 'Sialkot International Airport', 'Sialkot', 'Pakistan', 32.5356, 74.3636, 830, 'Asia/Karachi'),

-- Other Pakistani Airports
('MUX', 'OPMT', 'Multan International Airport', 'Multan', 'Pakistan', 30.2032, 71.4186, 403, 'Asia/Karachi'),
('FSD', 'OPFA', 'Faisalabad International Airport', 'Faisalabad', 'Pakistan', 31.3650, 72.9958, 599, 'Asia/Karachi'),
('RYK', 'OPRK', 'Shaikh Zayed International Airport', 'Rahim Yar Khan', 'Pakistan', 28.3839, 70.2795, 277, 'Asia/Karachi'),
('BHV', 'OPBW', 'Bahawalpur Airport', 'Bahawalpur', 'Pakistan', 29.3478, 71.7182, 391, 'Asia/Karachi'),
('UET', 'OPQT', 'Quetta International Airport', 'Quetta', 'Pakistan', 30.2512, 66.9370, 5320, 'Asia/Karachi'),
('GWD', 'OPGD', 'Gwadar International Airport', 'Gwadar', 'Pakistan', 25.2333, 62.3294, 100, 'Asia/Karachi'),
('TUK', 'OPTU', 'Turbat International Airport', 'Turbat', 'Pakistan', 26.0036, 63.0296, 500, 'Asia/Karachi'),
('PJG', 'OPPG', 'Panjgur Airport', 'Panjgur', 'Pakistan', 26.9539, 64.1326, 3000, 'Asia/Karachi'),
('SUL', 'OPSU', 'Sui Airport', 'Sui', 'Pakistan', 28.6492, 69.2518, 300, 'Asia/Karachi'),
('DBA', 'OPDB', 'Dalbandin Airport', 'Dalbandin', 'Pakistan', 28.8758, 64.3994, 2800, 'Asia/Karachi'),
('ZHG', 'OPZG', 'Zhob Airport', 'Zhob', 'Pakistan', 31.3570, 69.4655, 4600, 'Asia/Karachi'),
('KDU', 'OPSD', 'Skardu Airport', 'Skardu', 'Pakistan', 35.3358, 75.5358, 7320, 'Asia/Karachi'),
('GIL', 'OPGT', 'Gilgit Airport', 'Gilgit', 'Pakistan', 35.9187, 74.3341, 4760, 'Asia/Karachi'),
('CJL', 'OPCL', 'Chitral Airport', 'Chitral', 'Pakistan', 35.8866, 71.8004, 4950, 'Asia/Karachi'),
('LYP', 'OPLS', 'Faisalabad Airport (Alternate)', 'Faisalabad', 'Pakistan', 31.3650, 72.9958, 599, 'Asia/Karachi'),
('SGI', 'OPSR', 'Mushaf Airbase', 'Sargodha', 'Pakistan', 32.0400, 72.6830, 612, 'Asia/Karachi'),
('WNS', 'OPNH', 'Nawabshah Airport', 'Nawabshah', 'Pakistan', 26.2194, 68.3916, 126, 'Asia/Karachi'),
('MFG', 'OPMF', 'Muzaffarabad Airport', 'Muzaffarabad', 'Pakistan', 34.3404, 73.5060, 2340, 'Asia/Karachi'),
('HDD', 'OPKD', 'Hyderabad Airport', 'Hyderabad', 'Pakistan', 25.3186, 68.3661, 90, 'Asia/Karachi'),
('KDD', 'OPKH', 'Khuzdar Airport', 'Khuzdar', 'Pakistan', 27.8008, 66.6949, 4000, 'Asia/Karachi'),
('JAG', 'OPJA', 'Shahbaz Air Base', 'Jacobabad', 'Pakistan', 28.2986, 68.4491, 178, 'Asia/Karachi'),
('PAS', 'OPPI', 'Pasni Airport', 'Pasni', 'Pakistan', 25.2856, 63.4697, 80, 'Asia/Karachi'),
('ORW', 'OPOR', 'Ormara Airport', 'Ormara', 'Pakistan', 25.2167, 64.6500, 50, 'Asia/Karachi'),
('DSK', 'OPDI', 'Dera Ismail Khan Airport', 'Dera Ismail Khan', 'Pakistan', 31.9092, 70.8970, 557, 'Asia/Karachi'),
('BNP', 'OPBN', 'Bannu Airport', 'Bannu', 'Pakistan', 32.9504, 70.5196, 662, 'Asia/Karachi'),
('ATG', 'OPAT', 'Minhas Air Base', 'Kamra', 'Pakistan', 33.7917, 72.3917, 1020, 'Asia/Karachi'),
('RAZ', 'OPRT', 'Rawalakot Airport', 'Rawalakot', 'Pakistan', 33.8564, 73.7892, 5420, 'Asia/Karachi')
ON CONFLICT (iata) DO NOTHING;

-- ── MAJOR WORLD AIRPORTS ──
INSERT INTO airports (iata, icao, name, city, country, lat, lon, elevation_ft, timezone) VALUES
-- Middle East (Major Hubs near Pakistan)
('DXB', 'OMDB', 'Dubai International Airport', 'Dubai', 'UAE', 25.2528, 55.3644, 62, 'Asia/Dubai'),
('AUH', 'OMAA', 'Abu Dhabi International Airport', 'Abu Dhabi', 'UAE', 24.4330, 54.6511, 88, 'Asia/Dubai'),
('DOH', 'OTHH', 'Hamad International Airport', 'Doha', 'Qatar', 25.2731, 51.6081, 13, 'Asia/Qatar'),
('BAH', 'OBBI', 'Bahrain International Airport', 'Manama', 'Bahrain', 26.2708, 50.6336, 6, 'Asia/Bahrain'),
('KWI', 'OKBK', 'Kuwait International Airport', 'Kuwait City', 'Kuwait', 29.2267, 47.9689, 206, 'Asia/Kuwait'),
('MCT', 'OOMS', 'Muscat International Airport', 'Muscat', 'Oman', 23.5933, 58.2844, 48, 'Asia/Muscat'),
('JED', 'OEJN', 'King Abdulaziz International Airport', 'Jeddah', 'Saudi Arabia', 21.6796, 39.1565, 48, 'Asia/Riyadh'),
('RUH', 'OERK', 'King Khalid International Airport', 'Riyadh', 'Saudi Arabia', 24.9576, 46.6988, 2049, 'Asia/Riyadh'),
('DMM', 'OEDF', 'King Fahd International Airport', 'Dammam', 'Saudi Arabia', 26.4712, 49.7979, 72, 'Asia/Riyadh'),
('MED', 'OEMA', 'Prince Mohammad bin Abdulaziz Airport', 'Medina', 'Saudi Arabia', 24.5534, 39.7051, 2149, 'Asia/Riyadh'),
('SHJ', 'OMSJ', 'Sharjah International Airport', 'Sharjah', 'UAE', 25.3286, 55.5172, 111, 'Asia/Dubai'),
('DWC', 'OMDW', 'Al Maktoum International Airport', 'Dubai', 'UAE', 24.8967, 55.1613, 114, 'Asia/Dubai'),
('IST', 'LTFM', 'Istanbul Airport', 'Istanbul', 'Turkey', 41.2608, 28.7418, 325, 'Europe/Istanbul'),

-- South Asia
('DEL', 'VIDP', 'Indira Gandhi International Airport', 'New Delhi', 'India', 28.5562, 77.1000, 777, 'Asia/Kolkata'),
('BOM', 'VABB', 'Chhatrapati Shivaji Maharaj International Airport', 'Mumbai', 'India', 19.0886, 72.8679, 39, 'Asia/Kolkata'),
('MAA', 'VOMM', 'Chennai International Airport', 'Chennai', 'India', 12.9941, 80.1709, 52, 'Asia/Kolkata'),
('BLR', 'VOBL', 'Kempegowda International Airport', 'Bengaluru', 'India', 13.1979, 77.7063, 3000, 'Asia/Kolkata'),
('HYD', 'VOHS', 'Rajiv Gandhi International Airport', 'Hyderabad', 'India', 17.2403, 78.4294, 2024, 'Asia/Kolkata'),
('CCU', 'VECC', 'Netaji Subhas Chandra Bose International Airport', 'Kolkata', 'India', 22.6546, 88.4467, 16, 'Asia/Kolkata'),
('CMB', 'VCBI', 'Bandaranaike International Airport', 'Colombo', 'Sri Lanka', 7.1808, 79.8841, 30, 'Asia/Colombo'),
('DAC', 'VGHS', 'Hazrat Shahjalal International Airport', 'Dhaka', 'Bangladesh', 23.8431, 90.3978, 30, 'Asia/Dhaka'),
('KBL', 'OAKB', 'Hamid Karzai International Airport', 'Kabul', 'Afghanistan', 34.5658, 69.2123, 5879, 'Asia/Kabul'),
('KTM', 'VNKT', 'Tribhuvan International Airport', 'Kathmandu', 'Nepal', 27.6966, 85.3591, 4390, 'Asia/Kathmandu'),

-- East Asia
('PEK', 'ZBAA', 'Beijing Capital International Airport', 'Beijing', 'China', 40.0799, 116.6031, 116, 'Asia/Shanghai'),
('PVG', 'ZSPD', 'Shanghai Pudong International Airport', 'Shanghai', 'China', 31.1434, 121.8052, 13, 'Asia/Shanghai'),
('CAN', 'ZGGG', 'Guangzhou Baiyun International Airport', 'Guangzhou', 'China', 23.3924, 113.2988, 50, 'Asia/Shanghai'),
('HKG', 'VHHH', 'Hong Kong International Airport', 'Hong Kong', 'Hong Kong', 22.3080, 113.9185, 28, 'Asia/Hong_Kong'),
('NRT', 'RJAA', 'Narita International Airport', 'Tokyo', 'Japan', 35.7647, 140.3864, 141, 'Asia/Tokyo'),
('HND', 'RJTT', 'Haneda Airport', 'Tokyo', 'Japan', 35.5494, 139.7798, 35, 'Asia/Tokyo'),
('KIX', 'RJBB', 'Kansai International Airport', 'Osaka', 'Japan', 34.4273, 135.2444, 26, 'Asia/Tokyo'),
('ICN', 'RKSI', 'Incheon International Airport', 'Seoul', 'South Korea', 37.4602, 126.4407, 23, 'Asia/Seoul'),
('SIN', 'WSSS', 'Singapore Changi Airport', 'Singapore', 'Singapore', 1.3644, 103.9915, 22, 'Asia/Singapore'),
('BKK', 'VTBS', 'Suvarnabhumi Airport', 'Bangkok', 'Thailand', 13.6811, 100.7472, 5, 'Asia/Bangkok'),
('KUL', 'WMKK', 'Kuala Lumpur International Airport', 'Kuala Lumpur', 'Malaysia', 2.7456, 101.7099, 69, 'Asia/Kuala_Lumpur'),
('MNL', 'RPLL', 'Ninoy Aquino International Airport', 'Manila', 'Philippines', 14.5086, 121.0194, 75, 'Asia/Manila'),
('TPE', 'RCTP', 'Taiwan Taoyuan International Airport', 'Taipei', 'Taiwan', 25.0777, 121.2330, 108, 'Asia/Taipei'),

-- Europe
('LHR', 'EGLL', 'Heathrow Airport', 'London', 'UK', 51.4700, -0.4543, 83, 'Europe/London'),
('LGW', 'EGKK', 'Gatwick Airport', 'London', 'UK', 51.1481, -0.1903, 202, 'Europe/London'),
('MAN', 'EGCC', 'Manchester Airport', 'Manchester', 'UK', 53.3537, -2.2750, 257, 'Europe/London'),
('CDG', 'LFPG', 'Charles de Gaulle Airport', 'Paris', 'France', 49.0097, 2.5479, 392, 'Europe/Paris'),
('FRA', 'EDDF', 'Frankfurt Airport', 'Frankfurt', 'Germany', 50.0379, 8.5622, 364, 'Europe/Berlin'),
('AMS', 'EHAM', 'Amsterdam Airport Schiphol', 'Amsterdam', 'Netherlands', 52.3086, 4.7639, -11, 'Europe/Amsterdam'),
('MUC', 'EDDM', 'Munich Airport', 'Munich', 'Germany', 48.3538, 11.7861, 1487, 'Europe/Berlin'),
('FCO', 'LIRF', 'Leonardo da Vinci-Fiumicino Airport', 'Rome', 'Italy', 41.8003, 12.2389, 13, 'Europe/Rome'),
('MAD', 'LEMD', 'Adolfo Suarez Madrid-Barajas Airport', 'Madrid', 'Spain', 40.4719, -3.5626, 2001, 'Europe/Madrid'),
('BCN', 'LEBL', 'Josep Tarradellas Barcelona-El Prat Airport', 'Barcelona', 'Spain', 41.2971, 2.0785, 12, 'Europe/Madrid'),
('ZRH', 'LSZH', 'Zurich Airport', 'Zurich', 'Switzerland', 47.4647, 8.5492, 1416, 'Europe/Zurich'),
('VIE', 'LOWW', 'Vienna International Airport', 'Vienna', 'Austria', 48.1103, 16.5697, 600, 'Europe/Vienna'),
('CPH', 'EKCH', 'Copenhagen Airport', 'Copenhagen', 'Denmark', 55.6181, 12.6561, 17, 'Europe/Copenhagen'),
('OSL', 'ENGM', 'Oslo Airport', 'Oslo', 'Norway', 60.1939, 11.1004, 681, 'Europe/Oslo'),
('ARN', 'ESSA', 'Stockholm Arlanda Airport', 'Stockholm', 'Sweden', 59.6519, 17.9186, 137, 'Europe/Stockholm'),
('SVO', 'UUEE', 'Sheremetyevo International Airport', 'Moscow', 'Russia', 55.9726, 37.4146, 622, 'Europe/Moscow'),

-- North America
('JFK', 'KJFK', 'John F. Kennedy International Airport', 'New York', 'USA', 40.6413, -73.7781, 13, 'America/New_York'),
('EWR', 'KEWR', 'Newark Liberty International Airport', 'Newark', 'USA', 40.6925, -74.1687, 18, 'America/New_York'),
('LAX', 'KLAX', 'Los Angeles International Airport', 'Los Angeles', 'USA', 33.9425, -118.4081, 125, 'America/Los_Angeles'),
('ORD', 'KORD', 'O''Hare International Airport', 'Chicago', 'USA', 41.9742, -87.9073, 672, 'America/Chicago'),
('DFW', 'KDFW', 'Dallas/Fort Worth International Airport', 'Dallas', 'USA', 32.8998, -97.0403, 607, 'America/Chicago'),
('ATL', 'KATL', 'Hartsfield-Jackson Atlanta International Airport', 'Atlanta', 'USA', 33.6367, -84.4281, 1026, 'America/New_York'),
('SFO', 'KSFO', 'San Francisco International Airport', 'San Francisco', 'USA', 37.6213, -122.3790, 13, 'America/Los_Angeles'),
('SEA', 'KSEA', 'Seattle-Tacoma International Airport', 'Seattle', 'USA', 47.4502, -122.3088, 433, 'America/Los_Angeles'),
('IAH', 'KIAH', 'George Bush Intercontinental Airport', 'Houston', 'USA', 29.9902, -95.3368, 97, 'America/Chicago'),
('MIA', 'KMIA', 'Miami International Airport', 'Miami', 'USA', 25.7959, -80.2870, 8, 'America/New_York'),
('BOS', 'KBOS', 'Logan International Airport', 'Boston', 'USA', 42.3656, -71.0096, 20, 'America/New_York'),
('IAD', 'KIAD', 'Washington Dulles International Airport', 'Washington D.C.', 'USA', 38.9445, -77.4558, 313, 'America/New_York'),
('YYZ', 'CYYZ', 'Toronto Pearson International Airport', 'Toronto', 'Canada', 43.6772, -79.6306, 569, 'America/Toronto'),
('YVR', 'CYVR', 'Vancouver International Airport', 'Vancouver', 'Canada', 49.1939, -123.1844, 14, 'America/Vancouver'),
('YUL', 'CYUL', 'Montreal-Pierre Elliott Trudeau International Airport', 'Montreal', 'Canada', 45.4706, -73.7408, 118, 'America/Toronto'),

-- South America
('GRU', 'SBGR', 'Guarulhos International Airport', 'Sao Paulo', 'Brazil', -23.4356, -46.4731, 2459, 'America/Sao_Paulo'),
('GIG', 'SBGL', 'Galeao International Airport', 'Rio de Janeiro', 'Brazil', -22.8099, -43.2505, 28, 'America/Sao_Paulo'),
('EZE', 'SAEZ', 'Ministro Pistarini International Airport', 'Buenos Aires', 'Argentina', -34.8222, -58.5358, 67, 'America/Argentina/Buenos_Aires'),
('BOG', 'SKBO', 'El Dorado International Airport', 'Bogota', 'Colombia', 4.7016, -74.1469, 8361, 'America/Bogota'),
('SCL', 'SCEL', 'Arturo Merino Benitez International Airport', 'Santiago', 'Chile', -33.3930, -70.7858, 1555, 'America/Santiago'),
('LIM', 'SPJC', 'Jorge Chavez International Airport', 'Lima', 'Peru', -12.0219, -77.1143, 113, 'America/Lima'),

-- Africa
('JNB', 'FAOR', 'O.R. Tambo International Airport', 'Johannesburg', 'South Africa', -26.1392, 28.2460, 5558, 'Africa/Johannesburg'),
('CPT', 'FACT', 'Cape Town International Airport', 'Cape Town', 'South Africa', -33.9648, 18.6017, 151, 'Africa/Johannesburg'),
('CAI', 'HECA', 'Cairo International Airport', 'Cairo', 'Egypt', 30.1219, 31.4056, 382, 'Africa/Cairo'),
('ADD', 'HAAB', 'Addis Ababa Bole International Airport', 'Addis Ababa', 'Ethiopia', 8.9778, 38.7993, 7625, 'Africa/Addis_Ababa'),
('NBO', 'HKJK', 'Jomo Kenyatta International Airport', 'Nairobi', 'Kenya', -1.3192, 36.9278, 5327, 'Africa/Nairobi'),
('CMN', 'GMMN', 'Mohammed V International Airport', 'Casablanca', 'Morocco', 33.3675, -7.5900, 656, 'Africa/Casablanca'),
('LOS', 'DNMM', 'Murtala Muhammed International Airport', 'Lagos', 'Nigeria', 6.5774, 3.3211, 135, 'Africa/Lagos')
ON CONFLICT (iata) DO NOTHING;

-- ── Nearby airports lookup function ──
CREATE OR REPLACE FUNCTION find_nearby_airports(target_lat NUMERIC, target_lon NUMERIC, radius_km NUMERIC DEFAULT 100)
RETURNS TABLE (
  iata VARCHAR,
  icao VARCHAR,
  name VARCHAR,
  city VARCHAR,
  country VARCHAR,
  distance_km NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.iata,
    a.icao,
    a.name,
    a.city,
    a.country,
    airport_distance_km(target_lat, target_lon, a.lat, a.lon) AS distance_km
  FROM airports a
  WHERE airport_distance_km(target_lat, target_lon, a.lat, a.lon) <= radius_km
  ORDER BY distance_km;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE airports IS 'Global airport database with coordinates and distance calculation functions';
COMMENT ON FUNCTION airport_distance_km IS 'Calculates great-circle distance between two points in km using Haversine formula';

-- ── Popular routes table (pre-calculated distances) ──
CREATE TABLE IF NOT EXISTS popular_routes (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  origin VARCHAR(3) NOT NULL REFERENCES airports(iata),
  destination VARCHAR(3) NOT NULL REFERENCES airports(iata),
  distance_km NUMERIC NOT NULL,
  route_name VARCHAR(100),
  region VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_routes_origin ON popular_routes (origin);
CREATE INDEX IF NOT EXISTS idx_routes_destination ON popular_routes (destination);
CREATE INDEX IF NOT EXISTS idx_routes_region ON popular_routes (region);

ALTER TABLE popular_routes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read routes" ON popular_routes;
CREATE POLICY "Allow public read routes" ON popular_routes FOR SELECT USING (true);

-- ── Pakistan to Europe Routes ──
INSERT INTO popular_routes (origin, destination, distance_km, route_name, region) VALUES
('KHI', 'LHR', 6350, 'Karachi → London Heathrow', 'Europe'),
('KHI', 'CDG', 6100, 'Karachi → Paris Charles de Gaulle', 'Europe'),
('KHI', 'FRA', 5850, 'Karachi → Frankfurt', 'Europe'),
('KHI', 'AMS', 5950, 'Karachi → Amsterdam Schiphol', 'Europe'),
('KHI', 'MAD', 6800, 'Karachi → Madrid', 'Europe'),
('KHI', 'IST', 4500, 'Karachi → Istanbul', 'Europe'),
('LHE', 'LHR', 6200, 'Lahore → London Heathrow', 'Europe'),
('LHE', 'CDG', 5950, 'Lahore → Paris Charles de Gaulle', 'Europe'),
('LHE', 'FRA', 5700, 'Lahore → Frankfurt', 'Europe'),
('LHE', 'MAN', 6050, 'Lahore → Manchester', 'Europe'),
('LHE', 'IST', 4350, 'Lahore → Istanbul', 'Europe'),
('ISB', 'LHR', 6050, 'Islamabad → London Heathrow', 'Europe'),
('ISB', 'CDG', 5800, 'Islamabad → Paris Charles de Gaulle', 'Europe'),
('ISB', 'FRA', 5550, 'Islamabad → Frankfurt', 'Europe'),
('ISB', 'IST', 4150, 'Islamabad → Istanbul', 'Europe'),
('PEW', 'LHR', 6000, 'Peshawar → London Heathrow', 'Europe'),
('PEW', 'IST', 4100, 'Peshawar → Istanbul', 'Europe'),
('MUX', 'DXB', 1900, 'Multan → Dubai', 'Middle East'),
('MUX', 'LHR', 6100, 'Multan → London Heathrow', 'Europe'),
('SKT', 'DXB', 1950, 'Sialkot → Dubai', 'Middle East'),
('SKT', 'LHR', 6150, 'Sialkot → London Heathrow', 'Europe'),

-- Pakistan to North America Routes ──
('KHI', 'JFK', 11600, 'Karachi → New York JFK', 'North America'),
('KHI', 'EWR', 11550, 'Karachi → Newark', 'North America'),
('KHI', 'ORD', 11200, 'Karachi → Chicago OHare', 'North America'),
('KHI', 'YYZ', 11100, 'Karachi → Toronto Pearson', 'North America'),
('LHE', 'JFK', 11400, 'Lahore → New York JFK', 'North America'),
('LHE', 'YYZ', 10900, 'Lahore → Toronto Pearson', 'North America'),
('ISB', 'JFK', 11200, 'Islamabad → New York JFK', 'North America'),
('ISB', 'EWR', 11150, 'Islamabad → Newark', 'North America'),
('ISB', 'YYZ', 10700, 'Islamabad → Toronto Pearson', 'North America'),
('ISB', 'IAD', 11300, 'Islamabad → Washington Dulles', 'North America');

-- ── Lookup function by IATA codes ──
CREATE OR REPLACE FUNCTION get_route_distance(from_code VARCHAR, to_code VARCHAR)
RETURNS TABLE (
  origin VARCHAR,
  destination VARCHAR,
  distance_km NUMERIC,
  route_name VARCHAR
) AS $$
BEGIN
  -- First try popular_routes table
  RETURN QUERY
  SELECT pr.origin, pr.destination, pr.distance_km, pr.route_name
  FROM popular_routes pr
  WHERE (pr.origin = from_code AND pr.destination = to_code)
     OR (pr.origin = to_code AND pr.destination = from_code)
  LIMIT 1;

  -- Fallback to haversine calculation
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT a1.iata, a2.iata, airport_distance_km(a1.lat, a1.lon, a2.lat, a2.lon), a1.name || ' → ' || a2.name
    FROM airports a1, airports a2
    WHERE (a1.iata = from_code OR a1.icao = from_code)
      AND (a2.iata = to_code OR a2.icao = to_code);
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ── Get all routes from a given airport ──
CREATE OR REPLACE FUNCTION get_routes_from(airport_code VARCHAR)
RETURNS TABLE (
  origin VARCHAR,
  destination VARCHAR,
  dest_city VARCHAR,
  dest_country VARCHAR,
  distance_km NUMERIC,
  route_name VARCHAR
) AS $$
BEGIN
  RETURN QUERY
  SELECT pr.origin, pr.destination, a.city, a.country, pr.distance_km, pr.route_name
  FROM popular_routes pr
  JOIN airports a ON a.iata = pr.destination
  WHERE pr.origin = airport_code
  ORDER BY pr.distance_km;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE popular_routes IS 'Pre-calculated distances for common routes between Pakistani airports and global hubs';
COMMENT ON FUNCTION get_route_distance IS 'Returns distance between two airports codes (uses popular_routes or falls back to Haversine)';
COMMENT ON FUNCTION get_routes_from IS 'Returns all popular routes originating from a given airport';
COMMENT ON FUNCTION get_airport_distance IS 'Returns distance between two airports by IATA or ICAO code';
COMMENT ON FUNCTION find_nearby_airports IS 'Finds all airports within a given radius of coordinates';
