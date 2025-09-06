import Fastify from 'fastify';
import { Server } from 'socket.io';
import http from 'http';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';

const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

const app = Fastify({ logger: true });
const server = http.createServer(app as any);
const io = new Server(server, { cors: { origin: '*' } });

app.post('/auth/login', async (req, reply) => {
  return { sessionId: 'dev-session' };
});

app.get('/player/me', async (req, reply) => {
  const player = await prisma.player.findFirst({ include: { loadout: true } });
  if (!player) return reply.code(404).send({ error: 'No player' });
  const now = new Date();
  const deltaSec = Math.max(0, Math.floor((now.getTime() - player.lastActiveAt.getTime()) / 1000));
  const { goldEarned, xpEarned } = computeAfkRewards(player, deltaSec);
  const updated = await prisma.player.update({
    where: { id: player.id },
    data: {
      lastActiveAt: now,
      gold: { increment: goldEarned },
      xp: { increment: xpEarned },
    },
  });
  return { player: updated, afk: { goldEarned, xpEarned } };
});

const online = new Set<string>();

io.on('connection', (socket) => {
  socket.on('player:online', ({ sessionId }) => {
    online.add(socket.id);
    io.emit('presence:update', { onlineCount: online.size });
  });

  socket.on('raid:enter', async ({ raidId }) => {
    socket.join(`raid:${raidId}`);
    const raid = await prisma.raidInstance.findUnique({ where: { id: raidId } });
    if (raid) socket.emit('raid:state', { raidId, hp: raid.hp, endsAt: raid.endsAt });
  });

  socket.on('raid:attack', async ({ raidId }) => {
    const dmg = rollDamage();
    await applyDamage(raidId, dmg, 'playerId-dev');
    io.to(`raid:${raidId}`).emit('raid:tick', { raidId, damageEvents: [{ playerId: 'playerId-dev', dmg }] });
  });

  socket.on('disconnect', () => {
    online.delete(socket.id);
    io.emit('presence:update', { onlineCount: online.size });
  });
});

setInterval(async () => {
  const now = new Date();
  const raids = await prisma.raidInstance.findMany({ where: { state: 'ACTIVE', endsAt: { lt: now } } });
  for (const r of raids) {
    await prisma.raidInstance.update({ where: { id: r.id }, data: { state: 'EXPIRED' } });
    io.to(`raid:${r.id}`).emit('raid:state', { raidId: r.id, hp: r.hp, endsAt: r.endsAt });
  }
}, 1000);

function computeAfkRewards(player: any, deltaSec: number) {
  const goldPerSec = Math.max(1, Math.floor(player.level * 0.5 + player.str * 0.2));
  const xpPerSec = Math.max(1, Math.floor(player.level * 0.3 + player.agi * 0.1));
  const cap = 8 * 3600;
  const eff = Math.min(deltaSec, cap);
  return { goldEarned: goldPerSec * eff, xpEarned: xpPerSec * eff };
}

async function applyDamage(raidId: string, dmg: number, playerId: string) {
  return prisma.$transaction(async (tx) => {
    const raid = await tx.raidInstance.findUnique({ where: { id: raidId } });
    if (!raid || raid.state !== 'ACTIVE') return;
    const newHP = Math.max(0, raid.hp - dmg);
    await tx.raidInstance.update({ where: { id: raidId }, data: { hp: newHP, state: newHP === 0 ? 'SUCCESS' : 'ACTIVE' } });
    await tx.combatLog.create({ data: { raidId, playerId, dmg } });
  });
}

function rollDamage() {
  return 10 + Math.floor(Math.random() * 15);
}

const PORT = Number(process.env.PORT || 3001);
server.listen(PORT, () => console.log(`Server running on :${PORT}`));
