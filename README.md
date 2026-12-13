# Tonight’s Film | فيلم الليلة

**CPIT-405 · Internet Applications · King Abdulaziz University**

Tonight’s Film is a bilingual web app that helps friends choose a movie together. A host creates a room and shares an invitation link, QR code, or eight-character room code. Members search for films, filter by genre, and nominate their favorites.

Once at least two films are nominated, the host can open voting and optionally set a time limit. Each member can change their vote until voting ends. Vote totals stay hidden until the host closes the ballot. If films tie for first place, the host can start a runoff or draw a winner at random. The room keeps a history of past winners.

## Live demo and documentation

[Open Tonight’s Film](https://movie-night.alwaysdata.net/)

1. Create an account, sign in and create a room. Share the invitation link or room code with another member.
2. Search for films, filter by genre and nominate at least two titles.
3. As host, open voting. Each member can vote and change their choice before the ballot closes.
4. Close voting to display the winner. If there is a tie, start a runoff or draw a winner. Refresh the room to see the saved result.

See the [Arabic user guide](docs/Guide-AR.pdf), [API documentation](docs/API.md) and [five-minute video walkthrough with Arabic captions](docs/Movie-Night-Demo.mp4).

## Team

| Name | Student ID | Contribution |
| --- | --- | --- |
| Motaz Alsayed | 2339709 | Account, catalog and voting APIs, database schema and server setup |
| Abdulaziz Bukhari | 2338742 | React routing, protected pages, account screens, build configuration and deployment |
| Abdulmalik Aldhahri | 2337862 | Movie discovery, room voting, results and end-to-end tests |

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
