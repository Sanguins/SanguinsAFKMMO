# AFK MMO Game (Starter Kit)

This is a minimal starter project for a multiplayer AFK/idle MMO-style browser game with guilds, bosses, items, and stat points.

## Project Structure
```
afk_mmo_game/
├── backend/            # Node.js + Fastify + Socket.IO + Prisma
│   ├── src/server.ts
│   ├── prisma/schema.prisma
│   └── package.json
├── frontend/           # React + Socket.IO client (Vite)
│   ├── src/RaidClient.tsx
│   └── package.json
├── docker-compose.yml  # Postgres + Redis services
```

## Prerequisites
- Node.js (>=18)
- Docker + Docker Compose
- pnpm, npm, or yarn

## Setup

### 1. Start DB + Redis
```sh
docker-compose up -d
```

### 2. Backend Setup
```sh
cd backend
npm install
npx prisma migrate dev
npm run dev
```
Server runs on **http://localhost:3001**.

### 3. Frontend Setup
```sh
cd ../frontend
npm install
npm run dev
```
Frontend runs on **http://localhost:5173** (Vite default).

### 4. Test Raid
- Open frontend in your browser
- Enter `dev-raid` as raidId
- Press **Enter** then **Attack**
- Check server logs for raid events

## Next Steps
- Replace auth stub with real login/registration
- Seed database with bosses, loot tables, and items
- Expand combat formulas, stats, and guild systems

---

Happy hacking! 🚀
