# Multiplayer Tic-Tac-Toe with Nakama

Production-ready, server-authoritative multiplayer Tic-Tac-Toe game built with [Nakama](https://heroiclabs.com/) game server and React.

## Features

- Real-time multiplayer gameplay via WebSocket
- Server-authoritative game logic (anti-cheat)
- Automatic matchmaking
- Classic and Timed game modes (30s per turn)
- Global leaderboard
- Concurrent game sessions with room isolation
- Responsive mobile-friendly UI

## Tech Stack

| Layer          | Technology                        |
| -------------- | --------------------------------- |
| Backend        | Nakama (TypeScript runtime)       |
| Frontend       | React + Vite + Tailwind CSS       |
| Database       | PostgreSQL                        |
| Infrastructure | Docker Compose                    |
| Deployment     | DigitalOcean (backend) + Vercel (frontend) |

## Architecture

This project uses a **server-authoritative** design. All game logic runs on the Nakama server -- the client sends moves and the server validates them, updates game state, and broadcasts the result to all players in the match. This prevents cheating and ensures consistency.

**Match handler lifecycle:**

1. `matchInit` -- Initialize match state (empty board, assign marks)
2. `matchJoinAttempt` -- Validate the joining player (max 2 players)
3. `matchJoin` -- Notify existing players, start game when 2 players present
4. `matchLoop` -- Process incoming moves each tick, check win/draw conditions, enforce turn timers
5. `matchLeave` -- Handle disconnections, forfeit if match is in progress
6. `matchTerminate` -- Clean up match resources

**Matchmaking** uses a "list-or-create" RPC pattern: the `find_match` RPC lists open matches with available slots. If one exists, it returns the match ID for the client to join. Otherwise, it creates a new match and returns that ID.

## Prerequisites

- Node.js 18+
- Docker & Docker Compose
- npm

## Quick Start (Local Development)

```bash
# Clone the repo
git clone <repo-url>
cd tictactoe

# Build server
cd server
npm install
npm run build
cd ..

# Start Nakama + PostgreSQL
docker compose up -d

# In another terminal, start the client
cd client
npm install
npm run dev
```

Then open http://localhost:5173 in two browser tabs to play.

Nakama admin console: http://localhost:7351 (admin/password)

## Project Structure

```
tictactoe/
├── client/                    # React frontend
│   ├── src/
│   │   ├── components/        # UI components (Board, Lobby, Leaderboard)
│   │   ├── hooks/             # Custom hooks (useNakama, useMatch)
│   │   ├── lib/               # Nakama client setup
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
├── server/                    # Nakama server runtime
│   ├── src/
│   │   ├── match_handler.ts   # Core game logic
│   │   ├── match_rpc.ts       # RPC endpoints (find_match, get_leaderboard)
│   │   └── main.ts            # Module entrypoint
│   ├── build/                 # Compiled JS (mounted into Nakama)
│   ├── package.json
│   └── tsconfig.json
├── docs/
│   └── DEPLOYMENT.md          # Detailed deployment guide
├── docker-compose.yml         # Local development
├── docker-compose.prod.yml    # Production with Caddy TLS
├── Caddyfile                  # Caddy reverse proxy config
├── .env.example               # Environment variable template
├── .gitignore
└── README.md
```

## Design Decisions

| Decision                  | Rationale                                                                 |
| ------------------------- | ------------------------------------------------------------------------- |
| Device auth               | Zero-friction onboarding; no signup required for casual play              |
| RPC list-or-create        | Simple matchmaking without dedicated matchmaker; works well for 1v1 games |
| outFile bundle            | Single JS file output avoids Nakama module resolution issues              |
| Tick rate 5               | 5 ticks/sec balances responsiveness with server load for a turn-based game |
| INCREMENTAL leaderboard   | Running win count that persists across resets; simple and effective        |
| PostgreSQL                | Required by Nakama; handles user accounts, leaderboards, and match state  |
| Caddy for TLS             | Automatic HTTPS with Let's Encrypt; minimal configuration                 |

## Game Modes

- **Classic**: No time limit. Players take turns at their own pace.
- **Timed**: 30 seconds per turn. If a player does not move within the time limit, they automatically forfeit the match.

## Deployment

### Backend (DigitalOcean)

1. Create a droplet (Ubuntu 24.04, $6/month)
2. Install Docker: `curl -fsSL https://get.docker.com | sh`
3. Clone the repo and build the server:
   ```bash
   cd server && npm install && npm run build && cd ..
   ```
4. Copy `.env.example` to `.env` and set production values
5. Set `DOMAIN` to your domain (e.g., `api.yourdomain.com`)
6. Start services:
   ```bash
   docker compose -f docker-compose.prod.yml up -d
   ```

### Frontend (Vercel)

1. Connect your GitHub repo to Vercel
2. Set root directory to `client/`
3. Add environment variables:
   - `VITE_NAKAMA_HOST` -- your backend domain (e.g., `api.yourdomain.com`)
   - `VITE_NAKAMA_PORT` -- `443`
   - `VITE_NAKAMA_SSL` -- `true`
   - `VITE_NAKAMA_KEY` -- your Nakama server key
4. Deploy

## Testing Multiplayer

1. Open the game URL in two different browser tabs/windows
2. Both players click "Find Classic Game" or "Find Timed Game"
3. Players will be automatically matched
4. Take turns clicking cells on the board
5. Check the leaderboard after games complete

## API / Server Configuration

| Port | Service             |
| ---- | ------------------- |
| 7349 | gRPC API            |
| 7350 | HTTP/WebSocket API  |
| 7351 | Admin Console       |

### RPCs

- `find_match` -- Find or create a match. Payload: `{ timed: boolean }`
- `get_leaderboard` -- Get top 20 players from the global leaderboard

## License

MIT
