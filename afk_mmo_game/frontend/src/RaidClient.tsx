import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export default function RaidClient() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [online, setOnline] = useState(0);
  const [raidId, setRaidId] = useState('dev-raid');
  const [hp, setHp] = useState<number | null>(null);

  useEffect(() => {
    const s = io('http://localhost:3001');
    setSocket(s);
    s.emit('player:online', { sessionId: 'dev-session' });
    s.on('presence:update', (p) => setOnline(p.onlineCount));
    s.on('raid:state', (r) => setHp(r.hp));
    s.on('raid:tick', (t) => setHp((h) => (h !== null ? Math.max(0, h - t.damageEvents.reduce((a: number, e: any) => a + e.dmg, 0)) : h)));
    return () => s.disconnect();
  }, []);

  const enterRaid = () => socket?.emit('raid:enter', { raidId });
  const attack = () => socket?.emit('raid:attack', { raidId });

  return (
    <div className="p-6 max-w-md mx-auto space-y-4">
      <h1 className="text-2xl font-bold">AFK Raid (MVP)</h1>
      <p>Online: {online}</p>
      <div className="flex gap-2">
        <input className="border p-2 rounded w-full" value={raidId} onChange={e => setRaidId(e.target.value)} />
        <button className="px-3 py-2 rounded bg-black text-white" onClick={enterRaid}>Enter</button>
      </div>
      <div className="p-4 rounded border">
        <p>Raid HP: {hp ?? '—'}</p>
        <button className="mt-2 px-3 py-2 rounded bg-indigo-600 text-white" onClick={attack}>Attack</button>
      </div>
    </div>
  );
}
