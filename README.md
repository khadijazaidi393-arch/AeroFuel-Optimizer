# AeroFuel Optimizer

Full-stack aircraft fuel efficiency analysis system with real-time optimization, efficiency scoring, and cost modeling.

## Project Structure

```
Aero Claude/
├── frontend/               # UI 
│   ├── index.html          # Main page
│   ├── styles.css          # All styles
│   └── app.js              # Application logic + API calls
├── backend/
│   ├── node/               # Express.js API server
│   │   ├── src/
│   │   │   ├── server.js   # Main server
│   │   │   ├── db.js       # Supabase client
│   │   │   └── routes/
│   │   │       ├── runs.js # Run CRUD endpoints
│   │   │       ├── weather.js # Weather endpoints
│   │   │       └── calc.js # Calculation proxy
│   │   ├── package.json
│   │   └── .env.example
│   └── python/             # Python calculation engine
│       ├── calc_engine.py  # Math models
│       └── requirements.txt
├── supabase/
│   └── schema.sql          # Database schema
├── setup.bat               # One-click setup (Windows)
├── start.bat               # One-click start (Windows)
├── package.json            # Root scripts
└── README.md
```

## Quick Start (Windows)

### Option 1: One-Click (Recommended)

1. Double-click `setup.bat` — installs all dependencies
2. (Optional) Edit `backend\node\.env` with your Supabase credentials
3. Double-click `start.bat` — launches everything and opens the browser

### Option 2: Manual

```bash
# Install dependencies
npm run setup

# Or manually:
cd backend/node && npm install
cd ../python && pip install -r requirements.txt

# Start both services
npm run start
# Or separately:
npm run start:node    # API + frontend on port 3000
npm run start:python  # Calc engine on port 5000
```

The app opens at **http://localhost:3000**

## Supabase Setup (Optional)

The app works with **localStorage by default** — no database needed to start.

To connect Supabase for persistent data:

1. Create a project at https://supabase.com
2. Go to SQL Editor in your dashboard
3. Copy and run the contents of `supabase/schema.sql`
4. Copy `backend/node/.env.example` to `backend/node/.env`
5. Fill in your Supabase URL and anon key:
   ```
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_KEY=your-anon-key
   ```
6. Restart the server

Your data will now be saved to the cloud and survive browser clears.

## Architecture

```
Browser (frontend)
    ↓
Node.js Express (port 3000)
    ├── Serves static frontend files
    ├── API: /api/runs — CRUD for calculation history
    ├── API: /api/weather — Weather data (wttr.in + cache)
    └── API: /api/calc — Proxies to Python calc engine
         ↓
    Python Flask (port 5000)
         ├── /calc/fuel — Fuel burn calculation
         ├── /calc/step-climb — Step climb optimization
         ├── /calc/reserve — Reserve fuel calculation
         └── /calc/multi-leg — Multi-leg tankering analysis
```

### Data Flow

- **With Supabase**: Runs saved to cloud, dashboard shows live data
- **Without Supabase**: Falls back to localStorage automatically
- **Weather**: Tries backend API first, falls back to wttr.in directly
- **Calculations**: Tries Python service, falls back to JS in Node.js

## Features

| Module | Description |
|--------|-------------|
| Fuel Calculator | Core fuel burn with weight, wind, altitude factors |
| CO₂ Tracker | Emissions calculation with carbon equivalents |
| SAF Blender | Sustainable aviation fuel mix analysis |
| Contrail Prevention | Altitude recommendations to minimize contrails |
| Weather Go/No-Go | Pre-flight weather assessment |
| Diversion Planner | In-flight alternate airport finder |
| Multi-Leg Tankering | Fuel cost optimization across routes |
| Step-Climb Optimizer | Optimal climb profile generation |
| Reserve Calculator | FAA/EASA regulatory fuel reserves |
| Dashboard | Charts and analytics from run history |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| POST | `/api/runs` | Save a calculation run |
| GET | `/api/runs` | Get all runs (limit=100) |
| GET | `/api/runs/stats` | Dashboard statistics |
| DELETE | `/api/runs/:id` | Delete a run |
| GET | `/api/weather/:code` | Weather for airport code |
| POST | `/api/calc/fuel` | Calculate fuel burn |
| POST | `/api/calc/step-climb` | Step climb analysis |
| POST | `/api/calc/reserve` | Reserve fuel calculation |

## Tech Stack

- **Frontend**: Vanilla HTML/CSS/JS, Chart.js
- **Backend**: Node.js + Express
- **Calc Engine**: Python + Flask
- **Database**: Supabase (PostgreSQL) — optional
- **Weather**: wttr.in API (free, no key needed)

## Team

- Muhammad Ahmad · 24I-2548
- Syeda Khadija Zaidi · 24I-6506

**Course**: Fundamentals of Software Engineering  
**Institution**: FAST-NUCES Islamabad, Department of Data Science
