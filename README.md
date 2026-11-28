# Taleh City

Taleh Muzaffarov's portfolio as an explorable 3D city. This repo holds the **main screen**
(from the Claude Design "Taleh City" package) as a Vue 3 app, with all CV content served by Strapi 5.

```
frontend/   Vue 3 + Vite + TypeScript + Pinia, three.js scene (<city-scene> web component)
cms/        Strapi 5 (SQLite) — districts, tours, milestones, profile + CV PDF
```

## Run it locally

Node 20 or 22.

```bash
# 1. CMS  →  http://localhost:1337/admin
cd cms
cp .env.example .env          # then replace every "tobemodified" secret
npm install
npm run develop               # first start seeds the content from cms/data/seed.json

# 2. Frontend  →  http://localhost:5173
cd ../frontend
cp .env.example .env
npm install
npm run dev
```

On first start the CMS seeds itself (10 districts, 5 tours, 15 milestones, profile, CV upload) and
gives the **Public** role read access to that content, so the frontend needs no token.
Create your admin user at `/admin` on first visit.

## Content model (Strapi)

| Type | Kind | What it drives on the main screen |
|---|---|---|
| `district` | collection | Dock, side panel, search, tour subtitles. `slug` must match the 3D scene id: `gate, park, education, business, innovation, tech, construction, research, residential, future`. `items` is a repeatable `city.item` (label + meta). |
| `tour` | collection | Guided tours; `stops` is an ordered list of districts. |
| `milestone` | collection | Text under the timeline for each year. |
| `profile` | single | Brand line, welcome text, idle status, timeline range, current year, CV file. |

Edit anything in the admin and reload the page. The 3D layout itself (roads, building shapes,
positions) stays in `frontend/src/scene/city-scene.js`.

### Seeding options (`cms/.env`)

- `SEED_DISABLED=true` skips the automatic seed.
- `SEED_FORCE=true` wipes districts, tours and milestones and seeds again from `data/seed.json`
  on the next start (set it back to `false` afterwards).

## Frontend structure

```
src/
  api/strapi.ts          REST client → CityContent
  stores/city.ts         Pinia store: content + all main-screen state (selection, tours, timeline, skins)
  scene/city-scene.js    three.js city, ported 1:1 from the design (imports now from npm)
  components/            MainScreen + TopBar, StatusPill, DistrictDock, OverviewMap,
                         SidePanel, TourBar, TimelineBar, CityCanvas
  theme/skins.ts         UI skins 1a (Blueprint Atelier) and 1b (Night Shift)
```

`VITE_STRAPI_URL` points the app at the CMS; `VITE_STRAPI_TOKEN` is optional if you lock the
Public role down and use a read-only API token instead.
