# Tonight’s Film | فيلم الليلة

**CPIT-405 · Internet Applications · King Abdulaziz University**

Tonight’s Film is a bilingual web app that helps friends choose a movie together. A host creates a room and shares an invitation link, QR code, or eight-character room code. Members search for films, filter by genre, and nominate their favorites.

Once at least two films are nominated, the host can open voting and optionally set a time limit. Each member can change their vote until voting ends. Vote totals stay hidden until the host closes the ballot. If films tie for first place, the host can start a runoff or draw a winner at random. The room keeps a history of past winners.

## Team

| Name | Student ID |
| --- | --- |
| Motaz Alsayed | 2339709 |
| Abdulaziz Bukhari | 2338742 |
| Abdulmalik Aldhahri | 2337862 |

## Technologies

- **Frontend** — React, React Router, Vite, and CSS. The interface supports English and Arabic, right-to-left layouts, and light and dark themes.
- **Backend** — PHP and MariaDB handle accounts, sessions, room membership, nominations, and votes.
- **Movie data** — Cinemeta and the Studio Ghibli API provide film details. The app labels cached and local results when a service is unavailable.

## Run locally with Docker

Install Docker Desktop with Docker Compose, start Docker Desktop, and open PowerShell in the project folder containing `compose.yaml`.

1. Create the configuration file if it does not already exist.

   ```powershell
   if (!(Test-Path .env)) { Copy-Item .env.example .env }
   notepad .env
   ```

2. For a new installation, set `DB_PASSWORD` to a strong, unique password. Keep `DEMO_CATALOG=0` to use the external movie APIs and `TRUST_PROXY=0` for local access. Save and close the file. If you already have a database, keep its original password. Keep `.env` out of Git.

3. Build and start the application.

   ```powershell
   docker compose up --build -d --wait
   ```

4. Open [http://localhost:8030](http://localhost:8030), register an account, and create a room. To try voting with a second account on the same computer, open the invitation link in a private browser window.

Docker Compose initializes the database on first startup and stores data in a named volume.

### Stop and restart

To stop the application while keeping the database, run

```powershell
docker compose down
```

To start it again, run

```powershell
docker compose up -d --wait
```
