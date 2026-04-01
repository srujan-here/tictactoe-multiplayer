# Deployment Guide

## Local Development

### Prerequisites

- Node.js 18+
- Docker & Docker Compose
- npm

### Step-by-Step Setup

1. **Build the server module:**

   ```bash
   cd server
   npm install
   npm run build
   ```

   This compiles TypeScript into `server/build/index.js`, which Nakama loads as its runtime module.

2. **Start infrastructure:**

   ```bash
   docker compose up -d
   ```

   This starts PostgreSQL and Nakama. The `server/build/` directory is mounted read-only into the Nakama container at `/nakama/data/modules/build/`.

3. **Verify Nakama is running:**

   ```bash
   docker compose logs nakama
   ```

   Look for: `Startup done` in the logs.

4. **Access the admin console:**

   Open http://localhost:7351 and log in with `admin` / `password`.

5. **Start the client:**

   ```bash
   cd client
   npm install
   npm run dev
   ```

6. **Play:** Open http://localhost:5173 in two browser tabs.

### Rebuilding After Server Changes

If you modify server code:

```bash
cd server
npm run build
docker compose restart nakama
```

Nakama will reload the updated `build/index.js` on restart.

---

## Production Deployment

### 1. Server (DigitalOcean)

#### Create a Droplet

- Go to DigitalOcean and create a new Droplet
- Image: Ubuntu 24.04 LTS
- Plan: Basic $6/month (1 vCPU, 1 GB RAM) -- sufficient for low-to-moderate traffic
- Region: Choose one close to your target audience
- Authentication: SSH key (recommended)

#### Install Docker

```bash
ssh root@your-server-ip

# Install Docker
curl -fsSL https://get.docker.com | sh

# Verify
docker --version
docker compose version
```

#### Configure Firewall

```bash
ufw allow 22    # SSH
ufw allow 80    # HTTP (Caddy redirect)
ufw allow 443   # HTTPS (Caddy TLS)
ufw enable
```

Do NOT expose ports 7349, 7350, or 7351 directly. Caddy handles TLS termination and proxies to Nakama internally.

#### Deploy the Application

```bash
# Clone the repo
git clone <repo-url> /opt/tictactoe
cd /opt/tictactoe

# Build server
cd server
npm install
npm run build
cd ..

# Configure environment
cp .env.example .env
nano .env
```

Set the following in `.env`:

```
DB_PASSWORD=<strong-random-password>
NAKAMA_SERVER_KEY=<random-uuid-or-string>
CONSOLE_USERNAME=admin
CONSOLE_PASSWORD=<strong-admin-password>
DOMAIN=api.yourdomain.com
```

#### Configure DNS

Point your domain (e.g., `api.yourdomain.com`) to your Droplet's IP address with an A record.

#### Start Services

```bash
docker compose -f docker-compose.prod.yml up -d
```

Caddy will automatically obtain a TLS certificate from Let's Encrypt for your domain.

#### Verify Health

```bash
# Check all containers are running
docker compose -f docker-compose.prod.yml ps

# Check Nakama logs
docker compose -f docker-compose.prod.yml logs nakama

# Test the API endpoint
curl https://api.yourdomain.com/healthcheck
```

#### Updating the Server

```bash
cd /opt/tictactoe
git pull
cd server && npm install && npm run build && cd ..
docker compose -f docker-compose.prod.yml restart nakama
```

---

### 2. Frontend (Vercel)

#### Connect Repository

1. Go to https://vercel.com and sign in
2. Click "Add New Project"
3. Import your GitHub repository
4. Set the **Root Directory** to `client/`
5. Vercel will auto-detect Vite as the framework

#### Environment Variables

Add the following environment variables in Vercel's project settings:

| Variable             | Value                          |
| -------------------- | ------------------------------ |
| `VITE_NAKAMA_HOST`   | `api.yourdomain.com`           |
| `VITE_NAKAMA_PORT`   | `443`                          |
| `VITE_NAKAMA_SSL`    | `true`                         |
| `VITE_NAKAMA_KEY`    | Your `NAKAMA_SERVER_KEY` value |

#### Deploy

Click "Deploy". Vercel will build the client and deploy it to a `.vercel.app` URL. You can add a custom domain in the Vercel dashboard.

---

### 3. Connecting Frontend to Backend

The React client reads Nakama connection settings from environment variables at build time (via Vite's `import.meta.env`):

- `VITE_NAKAMA_HOST` -- The hostname of your Nakama server
- `VITE_NAKAMA_PORT` -- The port (443 for production with TLS, 7350 for local)
- `VITE_NAKAMA_SSL` -- `true` for production, `false` for local
- `VITE_NAKAMA_KEY` -- Must match `--socket.server_key` on the server (defaults to `defaultkey` locally)

For local development, these default to `localhost`, `7350`, `false`, and `defaultkey`.

---

## Troubleshooting

### Nakama won't start

```bash
docker compose logs nakama
```

**Common causes:**

- **`build/index.js` not found:** Make sure you ran `npm run build` in the `server/` directory before starting Docker. The compiled output must exist at `server/build/index.js`.
- **Database connection failed:** Ensure PostgreSQL is healthy. Check with `docker compose logs postgres`. The Nakama entrypoint runs migrations first -- if Postgres isn't ready, it will fail.
- **Port conflict:** Another service may be using port 7350 or 5432. Stop conflicting services or change the port mapping in `docker-compose.yml`.

### WebSocket connection failed

**Common causes:**

- **CORS:** Nakama allows all origins by default. If you've customized this, ensure your client's origin is allowed.
- **Wrong port/host:** Verify the client's environment variables match the server's actual host and port.
- **SSL mismatch:** If the server uses TLS (production), the client must connect with `useSSL: true` and port `443`. Mixing HTTP client with HTTPS server (or vice versa) will fail.
- **Firewall:** In production, ensure ports 80 and 443 are open. Do not expose 7350 directly -- Caddy proxies to it.

### Match not found

**Common causes:**

- **Server module not loaded:** Check Nakama logs for `Successfully loaded JavaScript modules`. If missing, verify `server/build/index.js` exists and the volume mount is correct.
- **RPC not registered:** Look for `Registered RPC function` entries in the logs. If `find_match` is not listed, there may be a compilation error in the server code.
- **No opponent:** Matchmaking requires two players. Open a second browser tab and search for a match.

### Leaderboard not updating

- Leaderboard entries are written at the end of each match. If a player disconnects before the match concludes, the result may not be recorded.
- Check Nakama admin console (port 7351) to inspect leaderboard records directly.

### Container resource usage

For the $6/month DigitalOcean droplet (1 GB RAM):

- PostgreSQL: ~50-100 MB
- Nakama: ~50-100 MB
- Caddy: ~20 MB

This leaves sufficient headroom for moderate concurrent usage. If you expect higher traffic, upgrade to a 2 GB RAM droplet.
