from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

AIRCRAFT_DATA = {
    'A320':  {'baseFuel': 3.50, 'stdWeight': 73500,  'optAlt': 35000, 'cruiseSpeed': 840,  'minAlt': 28000, 'maxAlt': 39000},
    'B737':  {'baseFuel': 3.30, 'stdWeight': 72000,  'optAlt': 35000, 'cruiseSpeed': 840,  'minAlt': 28000, 'maxAlt': 41000},
    'B777':  {'baseFuel': 7.80, 'stdWeight': 248000, 'optAlt': 37000, 'cruiseSpeed': 905,  'minAlt': 31000, 'maxAlt': 43000},
    'ATR72': {'baseFuel': 1.20, 'stdWeight': 20700,  'optAlt': 25000, 'cruiseSpeed': 510,  'minAlt': 14000, 'maxAlt': 27000},
    'C172':  {'baseFuel': 0.15, 'stdWeight': 1040,   'optAlt': 8500,  'cruiseSpeed': 225,  'minAlt': 2000,  'maxAlt': 14000},
    'C130':  {'baseFuel': 5.50, 'stdWeight': 55000,  'optAlt': 25000, 'cruiseSpeed': 592,  'minAlt': 10000, 'maxAlt': 30000},
    'B2':    {'baseFuel': 12.50, 'stdWeight': 152200, 'optAlt': 40000, 'cruiseSpeed': 1010, 'minAlt': 20000, 'maxAlt': 50000},
    'F16':   {'baseFuel': 3.80, 'stdWeight': 8570,   'optAlt': 30000, 'cruiseSpeed': 2124, 'minAlt': 15000, 'maxAlt': 50000},
}

FUEL_DENSITY = 0.8
CO2_MULTIPLIER = 3.16

@app.route('/calc/fuel', methods=['POST'])
def calc_fuel():
    data = request.json
    ac_type = data.get('aircraft', 'A320')
    ac = AIRCRAFT_DATA.get(ac_type, AIRCRAFT_DATA['A320'])

    distance = float(data.get('distance', 2000))
    weight = float(data.get('weight', ac['stdWeight']))
    altitude = float(data.get('altitude', ac['optAlt']))
    speed = float(data.get('speed', ac['cruiseSpeed']))
    headwind = float(data.get('headwind', 0))
    fuel_price = float(data.get('fuelPrice', 0.70))

    weight_factor = weight / ac['stdWeight']
    wind_factor = 1 + (headwind / speed)
    alt_diff = abs(altitude - ac['optAlt'])
    alt_factor = 1 + (alt_diff / ac['optAlt']) * 0.15

    total_fuel = ac['baseFuel'] * distance * weight_factor * wind_factor * alt_factor
    per_100 = (total_fuel / distance) * 100
    cost = total_fuel * fuel_price
    raw_score = 100 * (1 / wind_factor) * (1 / weight_factor) * (1 / alt_factor)
    score = min(100, max(0, raw_score))

    fuel_kg = total_fuel * FUEL_DENSITY
    co2_total = fuel_kg * CO2_MULTIPLIER

    recs = []
    if alt_diff > 2000:
        recs.append(f"Adjust cruise altitude to {ac['optAlt']:,} ft to reduce fuel burn by approximately {((alt_factor - 1) * 100):.1f}%.")
    if headwind > 50:
        recs.append(f"High headwind ({headwind} km/h) is adding {((wind_factor - 1) * 100):.1f}% to fuel burn.")
    if weight_factor > 1.15:
        recs.append(f"Aircraft is {((weight_factor - 1) * 100):.0f}% above standard weight.")

    return jsonify({
        'totalFuel': round(total_fuel),
        'fuelPer100km': f"{per_100:.1f}",
        'cost': round(cost),
        'weightFactor': f"{weight_factor:.3f}",
        'windFactor': f"{wind_factor:.3f}",
        'altFactor': f"{alt_factor:.3f}",
        'optimalAltitude': ac['optAlt'],
        'altPenalty': f"{((alt_factor - 1) * 100):.1f}",
        'score': f"{score:.1f}",
        'co2Total': round(co2_total),
        'co2PerPassenger': round(co2_total / 150, 1),
        'recommendations': recs if recs else ['Flight parameters are well-optimized.'],
        'source': 'python'
    })

@app.route('/calc/step-climb', methods=['POST'])
def calc_step_climb():
    data = request.json
    ac_type = data.get('aircraft', 'A320')
    ac = AIRCRAFT_DATA.get(ac_type, AIRCRAFT_DATA['A320'])
    distance = float(data.get('distance', 3000))
    price = float(data.get('price', 0.70))

    std_fuel = ac['baseFuel'] * distance

    if ac_type == 'B777':
        alt_steps = [33000, 35000, 37000, 39000]
    elif ac_type in ('A320', 'B737'):
        alt_steps = [31000, 33000, 35000, 37000]
    elif ac_type in ('ATR72', 'C130'):
        alt_steps = [18000, 22000, 25000, 27000]
    elif ac_type == 'B2':
        alt_steps = [30000, 35000, 40000, 45000]
    elif ac_type == 'F16':
        alt_steps = [20000, 25000, 30000, 35000]
    else:
        alt_steps = [6500, 7500, 8500, 9500]

    climb_alts = alt_steps[:3]
    fuel_fracs = [0, 0.12, 0.28]

    steps = []
    total_saving = 0
    total_saving_usd = 0

    for i, alt in enumerate(climb_alts):
        fuel_burned = std_fuel * fuel_fracs[i]
        weight_at = ac['stdWeight'] - fuel_burned * 0.8
        alt_diff = abs(alt - ac['optAlt'])
        af = 1 + (alt_diff / ac['optAlt']) * 0.15

        next_alt = climb_alts[i + 1] if i + 1 < len(climb_alts) else ac['optAlt']
        next_diff = abs(next_alt - ac['optAlt'])
        next_af = 1 + (next_diff / ac['optAlt']) * 0.15

        seg_dist = distance * (fuel_fracs[i + 1] - fuel_fracs[i]) if i + 1 < len(fuel_fracs) else distance * (1 - fuel_fracs[i])
        burn_at = ac['baseFuel'] * seg_dist * (weight_at / ac['stdWeight']) * af
        burn_next = ac['baseFuel'] * seg_dist * (weight_at / ac['stdWeight']) * next_af
        saving = max(0, burn_at - burn_next)
        total_saving += saving
        total_saving_usd += saving * price

        steps.append({
            'altitude': alt,
            'distSoFar': round(distance * fuel_fracs[i]),
            'segSaving': round(saving),
            'segSavingUSD': round(saving * price)
        })

    return jsonify({
        'steps': steps,
        'totalSaving': round(total_saving),
        'totalSavingUSD': round(total_saving_usd),
        'percentSaving': round((total_saving / std_fuel) * 100, 1),
        'optimalAltitude': ac['optAlt'],
        'source': 'python'
    })

@app.route('/calc/reserve', methods=['POST'])
def calc_reserve():
    data = request.json
    ac_type = data.get('aircraft', 'A320')
    ac = AIRCRAFT_DATA.get(ac_type, AIRCRAFT_DATA['A320'])

    trip_dist = float(data.get('tripDist', 1500))
    alt_dist = float(data.get('altDist', 150))
    authority = data.get('authority', 'FAA')
    weight = float(data.get('weight', ac['stdWeight']))
    price = float(data.get('price', 0.70))

    speeds = {'A320': 870, 'B737': 870, 'B777': 905, 'ATR72': 510, 'C172': 225, 'C130': 592, 'B2': 1010, 'F16': 2124}
    wf = weight / ac['stdWeight']
    burn_rate = ac['baseFuel'] * wf
    cruise_speed = speeds.get(ac_type, 870)

    trip_fuel = burn_rate * trip_dist
    contingency = trip_fuel * 0.05
    alt_mins = 30 if authority == 'FAA' else 45
    alt_fuel = (alt_mins / 60) * cruise_speed * burn_rate + burn_rate * alt_dist

    is_jet = ac_type not in ('C172', 'ATR72')
    final_mins = 30 if is_jet else 45
    hold_speed = cruise_speed * 0.4
    final_reserve = (final_mins / 60) * hold_speed * (ac['baseFuel'] * wf * 0.85)

    total_block = trip_fuel + contingency + alt_fuel + final_reserve

    return jsonify({
        'tripFuel': round(trip_fuel),
        'contingency': round(contingency),
        'alternateFuel': round(alt_fuel),
        'finalReserve': round(final_reserve),
        'totalBlock': round(total_block),
        'totalCost': round(total_block * price),
        'reserveMinutes': alt_mins,
        'finalReserveMinutes': final_mins,
        'source': 'python'
    })

@app.route('/calc/multi-leg', methods=['POST'])
def calc_multi_leg():
    data = request.json
    ac_type = data.get('aircraft', 'A320')
    ac = AIRCRAFT_DATA.get(ac_type, AIRCRAFT_DATA['A320'])
    legs = data.get('legs', [])

    results = []
    total_normal = 0
    total_tanker = 0
    total_fuel = 0
    min_price = min((l.get('price', ac['baseFuel']) for l in legs), default=ac['baseFuel'])

    for i, leg in enumerate(legs):
        dist = float(leg.get('distance', 0))
        price = float(leg.get('price', ac['baseFuel']))
        weight = float(leg.get('weight', ac['stdWeight']))

        wf = weight / ac['stdWeight']
        alt_diff = abs(float(leg.get('altitude', ac['optAlt'])) - ac['optAlt'])
        af = 1 + (alt_diff / ac['optAlt']) * 0.15
        burn = ac['baseFuel'] * dist * wf * af

        local_cost = burn * price
        extra_weight = burn * 0.5 if i > 0 else 0
        penalty = 1 + (extra_weight / weight) * 0.005
        tanker_burn = burn * penalty
        tanker_cost = tanker_burn * min_price

        total_normal += local_cost
        if i == 0:
            total_tanker += local_cost
        else:
            total_tanker += tanker_cost
        total_fuel += burn

        results.append({
            'from': leg.get('from', ''),
            'to': leg.get('to', ''),
            'distance': dist,
            'fuelBurn': round(burn),
            'localCost': round(local_cost),
            'tankerCost': round(tanker_cost),
            'price': price,
            'isCheapest': abs(price - min_price) < 0.001
        })

    savings = total_normal - total_tanker
    return jsonify({
        'legs': results,
        'totalFuel': round(total_fuel),
        'totalNormalCost': round(total_normal),
        'totalTankerCost': round(total_tanker),
        'savings': round(savings),
        'verdict': 'tanker' if savings > 50 else 'refuel',
        'source': 'python'
    })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'python-calc-engine'})

if __name__ == '__main__':
    port = 5000
    print(f"Python Calc Engine running on http://localhost:{port}")
    app.run(host='0.0.0.0', port=port, debug=False)
