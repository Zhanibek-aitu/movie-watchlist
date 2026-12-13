# Movie Watchlist

Simple backend and web interface built with pure Node.js built-in modules (`node:http`, `node:fs/promises`, `node:path`, `node:url`, `node:crypto`).

## How to Run
- Production start: `npm start`
- Development mode (auto-restart): `npm run dev`
- Open in browser: `http://localhost:3000`

## API Endpoints
- `GET /api/movies` — get all movies
- `GET /api/movies?genre=Sci-Fi` — filter movies by genre
- `GET /api/movies/:id` — get one movie by id
- `POST /api/movies` — add a new movie