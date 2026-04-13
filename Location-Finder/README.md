<img width="1911" height="991" alt="image" src="https://github.com/user-attachments/assets/72c9eed3-4c18-44ed-a6fa-cd3a9655dc78" />

<img width="1915" height="939" alt="image" src="https://github.com/user-attachments/assets/704f1686-6ac6-4eea-a052-4169501d14bd" />

<img width="1911" height="938" alt="image" src="https://github.com/user-attachments/assets/46ff3e85-a8f5-4f49-a96a-4945f30c11e0" />

<img width="1915" height="943" alt="image" src="https://github.com/user-attachments/assets/c41dc5c4-ae1c-4de4-a852-fe506fe18efe" />

# Location Finder

Location Finder is a full-stack web application for managing and visualizing location and geofence data, supporting CSV and Parquet GPS imports, geofence creation, updates, and location lookup.

## Project Architecture

- **Frontend**: Next.js (App Router), TypeScript, React, Tailwind CSS
- **Backend**: FastAPI + Python (in `api/lib/server.py`) for file upload, filtering, and cleanup endpoints
- **Database**: Supabase/PostgreSQL table `locations` via REST endpoints under `src/app/api`
- **State/hooks**: custom React hooks in `src/hooks` for device, location and geofence handling

## Key Features

1. CSV + Parquet File Upload
   - Frontend accepts `.csv` and `.parquet`
   - Backend reads via pandas `pd.read_csv` or `pd.read_parquet`
   - Stored data includes GPS coordinates, timestamp, and optional speed

2. Date filtering with auto-focus calendar
   - Filters month/year using uploaded dataset values
   - `Start Date` and `End Date` date pickers open to relevant dataset month by default

3. Geofence Management
   - Create and update geofences with fields: `location`, `location_type` (formerly category), `country`
   - Removed old fields: `risk`, `value_category`, `rfa_weights`, `location_group`
   - Country selection is now a text input (code value) and geofence name string appends `_{country_code}`
   - Only `Parking Space` remains in location type dropdown

4. Location CRUD
   - List locations, add/edit/remove supported through API routes:
     - `src/app/api/locations/route.ts`
     - `src/app/api/locations/location/route.ts`

5. Map and trace plotting
   - Map components in `src/plots` render GPS traces and start/end pins with clean popup text
   - Removed trailer label from start/end popup

6. Config & helpers
   - Initial country code dictionary removed, now direct code handling
   - Centralized in `src/services/location/LocationService.ts` and `src/utils/location/locationUtils.ts`

## Setup

### Requirements

- Node.js (18+ recommended)
- Python 3.11+ (same as `env` virtual env in repository)
- Supabase project (or equivalent PostgreSQL)

### Install dependencies

```bash
# Python backend dependencies
pip install -r requirements.txt

# Frontend dependencies
npm install
```

### Environment

Create `.env` and `.env.local` (not committed) with keys:

- `DATABASE_URL` or Supabase vars as your setup requires
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- other secrets  per your deployment config

### Run development

```bash
# API (from repo root)
cd api/lib
python server.py

# Frontend (from repo root)
npm run dev
```

Open http://localhost:3000 for frontend and http://localhost:8000 for API docs (if configured).

## Data Flow

1. Upload `.csv` or `.parquet` in UI 
2. Backend endpoint `POST /upload` saves file temporarily, reads into pandas DataFrame.
3. Filter call `POST /get_filtered_data` picks rows by date/device and returns GPS trace.
4. Geofence create/edit calls Supabase location endpoint. The app resolves on conflict by querying existing `location` row first and using `insert/update`.

## Database Notes

- `locations` table schema should include at least:
  - `id` (uuid or serial, primary key)
  - `location` (text)
  - `coordinates` (geo point or text)
  - `location_type` (text)
  - `country` (text)
- If using native Supabase `upsert`, add unique constraint if desired:
  - `ALTER TABLE locations ADD CONSTRAINT locations_location_unique UNIQUE(location);
`

## Data Attribution & Input Format

This project uses GPS tracking data from:

**1Hz GPS Tracking Data** (Version 3, Published: May 2, 2024)
- **Authors**: Christopher Hull, Johan Giliomee, Katherine Collett, Malcolm McCulloch, MJ Booysen
- **Institutions**: University of Oxford, Stellenbosch University
- **License**: CC BY 4.0
- **DOI**: 10.17632/xt69cnwh56.3
- **Source**: https://data.mendeley.com/datasets/xt69cnwh56/3

The dataset contains high-resolution (1Hz) GPS tracking data for minibus taxi vehicles in South Africa, captured to study aggressive driving behavior and its effect on vehicle energy consumption for electric vehicle transition planning.

### Input Dataset Requirements

The dataset has been **preprocessed to suit the application's input requirements**. When uploading CSV or Parquet files, ensure they contain the following columns:

- **Timestamp** - Date and time of the GPS reading (parsed to ISO 8601 format)
- **Latitude** - Geographic latitude coordinate (decimal degrees)
- **Longitude** - Geographic longitude coordinate (decimal degrees)
- **Speed** (optional) - Velocity in km/h or m/s

The application's backend will automatically process and validate these columns during file upload and make them available for filtering, visualization, and geofence operations.

## Troubleshooting

- `Error upserting location: no unique or exclusion constraint matching ON CONFLICT` => now handled by application logic; if you want `upsert` path use unique constraint on `location`.

## Project structure

- `api/lib/server.py` - Python backend file upload + filter + cleanup
- `src/app` - Next.js app routes and API handlers
- `src/components` - shared UI components
- `src/hooks` - custom React hooks for data fetching
- `src/services` - API wrappers and business logic
- `src/plots` - map and trace plotting UI
- `types` - TypeScript type definitions

## Contributing

1. Create a branch: `git checkout -b feature/<name>`
2. Add tests if applicable
3. Run lint & format
   - `npm run lint`
   - `npm run format`
4. Commit and open PR


