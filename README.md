# Movie Night Vote
CPIT-405 · Internet Applications · King Abdulaziz University

| Team member | Student ID |
|---|---|
| Motaz Alsayed | 2339709 |
| Abdulaziz Bukhari | 2338742 |
| Abdulmalik Aldhahri | 2337862 |

## Run with Docker Compose
1. Install Docker with Compose and start the Docker engine.
2. In the project folder, copy `.env.example` to `.env`. Set `DB_PASSWORD` to a randomly generated password. The initial database uses this value when the volume is first created.
3. Optionally set `TMDB_TOKEN` to your TMDB API Read Access Token. It belongs on the server.
4. Run `docker compose up --build -d` and visit http://localhost:8080. The first build installs dependencies and initializes MariaDB. The named volume preserves accounts, rooms and votes between restarts. Use `docker compose down` to stop.

## Use the application
Register, create a room and share its eight-character invitation code. Friends register or sign in and join the room. Browse movie posters, read a synopsis, search by title or filter the collection. Nominate at least two films. The host opens voting. A member may select a new film before the host closes the ballot. Only the final selection counts. If the leaders tie, the host can open a fresh ballot containing just the tied films. Room updates are polled every 3.5 seconds. Profiles support display-name changes.

## Film sources
With a TMDB read token, the backend fetches weekly trending movies, title-search results and movie genres from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
Without the token, the catalog combines Apple's Top Movies JSON charts from Saudi Arabia, the US and the UK. Search matches titles within those charts and the genre menu filters the returned films. Each film links to its Apple listing. If every storefront is unavailable, the catalog displays a retry action.

## Run without Docker
Use Node 24, PHP 8.2+ with curl and pdo_mysql, and MariaDB 11. Create a database with the utf8mb4 character set. Import `database/schema.sql` into it and grant the application's dedicated database user SELECT, INSERT, UPDATE and DELETE on that database. Set `DB_DSN` (e.g. `mysql:host=127.0.0.1;dbname=movie_night;charset=utf8mb4`), `DB_USER` and `DB_PASSWORD` in the PHP server environment. Use a working CA certificate bundle for outgoing HTTPS. Run `npm ci`, then `npm run build`. From this folder run `php -S 127.0.0.1:8080 -t dist` for local use.

For public hosting, use HTTPS and a persistent MariaDB database. Point the web server at the built frontend directory and keep the server folder one level above the document root. Keep configuration and session storage private. The PHP built-in server is for local development.

## Code map
- `src/` — React interface, React Router navigation, protected screens, catalog and ballot.
- `public/api.php` — JSON API for accounts, rooms, nominations and ballots.
- `server/` — sessions, prepared queries, room access and external film data.
- `database/schema.sql` — normalized MariaDB schema; unique membership, nomination and per-round vote constraints.
- `Dockerfile` and `compose.yaml` — reproducible build and two-service deployment.

## Group demonstration
Use two separate browser profiles so each has its own session. Show registration and sign-in, a profile edit, room creation, joining by code, poster browsing, search, nomination, vote changes and a tie leading to a runoff. Refresh both browsers after closing the final round to show that they display the same saved winner.
