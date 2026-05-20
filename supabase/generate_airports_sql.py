"""
Downloads the OurAirports database and generates a SQL script for Supabase.
Output: global_airports.sql (ready to paste into Supabase SQL Editor)
"""
import csv
import urllib.request
import os

# URL for OurAirports CSV (updated weekly, ~75k airports worldwide)
CSV_URL = "https://davidmegginson.github.io/ourairports-csv/airports.csv"
CSV_FILE = "airports_raw.csv"
OUTPUT_SQL = "global_airports.sql"

# ISO Country to Full Name mapping (common countries + major ones)
COUNTRY_NAMES = {
    'AF': 'Afghanistan', 'AL': 'Albania', 'DZ': 'Algeria', 'AO': 'Angola',
    'AR': 'Argentina', 'AU': 'Australia', 'AT': 'Austria', 'AZ': 'Azerbaijan',
    'BH': 'Bahrain', 'BD': 'Bangladesh', 'BY': 'Belarus', 'BE': 'Belgium',
    'BO': 'Bolivia', 'BA': 'Bosnia and Herzegovina', 'BR': 'Brazil', 'BN': 'Brunei',
    'BG': 'Bulgaria', 'BF': 'Burkina Faso', 'BI': 'Burundi', 'KH': 'Cambodia',
    'CM': 'Cameroon', 'CA': 'Canada', 'CF': 'Central African Republic', 'TD': 'Chad',
    'CL': 'Chile', 'CN': 'China', 'CO': 'Colombia', 'CG': 'Congo', 'CD': 'Congo (DR)',
    'CR': 'Costa Rica', 'CI': 'Ivory Coast', 'HR': 'Croatia', 'CU': 'Cuba',
    'CY': 'Cyprus', 'CZ': 'Czech Republic', 'DK': 'Denmark', 'DJ': 'Djibouti',
    'DO': 'Dominican Republic', 'EC': 'Ecuador', 'EG': 'Egypt', 'SV': 'El Salvador',
    'GQ': 'Equatorial Guinea', 'ER': 'Eritrea', 'EE': 'Estonia', 'ET': 'Ethiopia',
    'FJ': 'Fiji', 'FI': 'Finland', 'FR': 'France', 'GA': 'Gabon', 'GM': 'Gambia',
    'GE': 'Georgia', 'DE': 'Germany', 'GH': 'Ghana', 'GR': 'Greece', 'GT': 'Guatemala',
    'GN': 'Guinea', 'GY': 'Guyana', 'HT': 'Haiti', 'HN': 'Honduras', 'HK': 'Hong Kong',
    'HU': 'Hungary', 'IS': 'Iceland', 'IN': 'India', 'ID': 'Indonesia', 'IR': 'Iran',
    'IQ': 'Iraq', 'IE': 'Ireland', 'IL': 'Israel', 'IT': 'Italy', 'JM': 'Jamaica',
    'JP': 'Japan', 'JO': 'Jordan', 'KZ': 'Kazakhstan', 'KE': 'Kenya', 'KP': 'North Korea',
    'KR': 'South Korea', 'KW': 'Kuwait', 'KG': 'Kyrgyzstan', 'LA': 'Laos', 'LV': 'Latvia',
    'LB': 'Lebanon', 'LS': 'Lesotho', 'LR': 'Liberia', 'LY': 'Libya', 'LT': 'Lithuania',
    'LU': 'Luxembourg', 'MG': 'Madagascar', 'MW': 'Malawi', 'MY': 'Malaysia', 'MV': 'Maldives',
    'ML': 'Mali', 'MT': 'Malta', 'MR': 'Mauritania', 'MU': 'Mauritius', 'MX': 'Mexico',
    'MD': 'Moldova', 'MC': 'Monaco', 'MN': 'Mongolia', 'ME': 'Montenegro', 'MA': 'Morocco',
    'MZ': 'Mozambique', 'MM': 'Myanmar', 'NA': 'Namibia', 'NP': 'Nepal', 'NL': 'Netherlands',
    'NZ': 'New Zealand', 'NI': 'Nicaragua', 'NE': 'Niger', 'NG': 'Nigeria', 'NO': 'Norway',
    'OM': 'Oman', 'PK': 'Pakistan', 'PA': 'Panama', 'PG': 'Papua New Guinea', 'PY': 'Paraguay',
    'PE': 'Peru', 'PH': 'Philippines', 'PL': 'Poland', 'PT': 'Portugal', 'PR': 'Puerto Rico',
    'QA': 'Qatar', 'RO': 'Romania', 'RU': 'Russia', 'RW': 'Rwanda', 'SA': 'Saudi Arabia',
    'SN': 'Senegal', 'RS': 'Serbia', 'SC': 'Seychelles', 'SL': 'Sierra Leone',
    'SG': 'Singapore', 'SK': 'Slovakia', 'SI': 'Slovenia', 'SO': 'Somalia',
    'ZA': 'South Africa', 'SS': 'South Sudan', 'ES': 'Spain', 'LK': 'Sri Lanka',
    'SD': 'Sudan', 'SR': 'Suriname', 'SZ': 'Eswatini', 'SE': 'Sweden', 'CH': 'Switzerland',
    'SY': 'Syria', 'TW': 'Taiwan', 'TZ': 'Tanzania', 'TH': 'Thailand', 'TG': 'Togo',
    'TN': 'Tunisia', 'TR': 'Turkey', 'TM': 'Turkmenistan', 'UG': 'Uganda', 'UA': 'Ukraine',
    'AE': 'UAE', 'GB': 'UK', 'US': 'USA', 'UY': 'Uruguay', 'UZ': 'Uzbekistan',
    'VE': 'Venezuela', 'VN': 'Vietnam', 'YE': 'Yemen', 'ZM': 'Zambia', 'ZW': 'Zimbabwe',
    'PS': 'Palestine', 'XK': 'Kosovo', 'MK': 'North Macedonia'
}

def get_country_name(iso_code):
    return COUNTRY_NAMES.get(iso_code, iso_code)

def clean_string(s):
    if not s: return ''
    return s.replace("'", "''").strip()

def main():
    print("Downloading airports dataset...")
    if not os.path.exists(CSV_FILE):
        urllib.request.urlretrieve(CSV_URL, CSV_FILE)
        print("Download complete.")
    else:
        print("Using cached CSV.")

    print("Processing and generating SQL...")
    count = 0
    with open(CSV_FILE, encoding='utf-8') as f_in, open(OUTPUT_SQL, 'w', encoding='utf-8') as f_out:
        f_out.write("""-- ═══════════════════════════════════════════
-- Global Airports Data (OurAirports)
-- Generated script. Run this in Supabase SQL Editor.
-- Safe to run multiple times (ON CONFLICT DO NOTHING)
-- ═══════════════════════════════════════════

INSERT INTO airports (iata, icao, name, city, country, lat, lon, elevation_ft, timezone) VALUES
""")
        reader = csv.DictReader(f_in)
        for row in reader:
            iata = row['iata_code'].strip()
            if not iata: continue  # Only airports with IATA codes
            
            icao = row['gps_code'].strip() or row['ident'].strip()
            name = clean_string(row['name'])
            city = clean_string(row['municipality'])
            iso = row['iso_country'].strip()
            country = get_country_name(iso)
            lat = row['latitude_deg']
            lon = row['longitude_deg']
            elev = row['elevation_ft'] or 'NULL'
            tz = 'UTC'  # Default timezone
            
            # Skip invalid coordinates
            try:
                if float(lat) == 0 and float(lon) == 0: continue
            except: continue
            
            line = f"('{iata}', '{clean_string(icao)}', '{name}', '{city}', '{country}', {lat}, {lon}, {elev}, '{tz}')"
            f_out.write(f"  {line},\n")
            count += 1
            
            if count % 1000 == 0:
                print(f"  Processed {count} airports...")
    
    # Fix trailing comma
    with open(OUTPUT_SQL, 'r+', encoding='utf-8') as f:
        content = f.read()
        # Remove last comma before ON CONFLICT
        if content.rstrip().endswith(','):
            f.seek(0)
            f.write(content.rstrip()[:-1])
            f.write("\nON CONFLICT (iata) DO NOTHING;\n")
        else:
            f.write("ON CONFLICT (iata) DO NOTHING;\n")

    print(f"\nDone! {count} airports written to {OUTPUT_SQL}")
    print(f"File size: {os.path.getsize(OUTPUT_SQL) / 1024 / 1024:.2f} MB")

if __name__ == '__main__':
    main()
