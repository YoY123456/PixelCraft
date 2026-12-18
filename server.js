const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000;
const root = __dirname;
const rooms = new Map();
const clients = new Map();
const publicRoom = { code: 'PUBLIC', players: new Map(), world: {}, duels: new Map() };
rooms.set('PUBLIC', publicRoom);

const server = http.createServer((req, res) => {
  const file = req.url === '/' ? 'index.html' : path.basename(req.url);
  const p = path.join(root, file);
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end('Not found'); }
  const ext = path.extname(p);
  res.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.css' ? 'text/css' : 'text/html' });
  fs.createReadStream(p).pipe(res);
});
const wss = new WebSocketServer({ server });
function send(ws, data) { if (ws.readyState === 1) ws.send(JSON.stringify(data)); }
function broadcast(room, data, except) { for (const p of room.players.values()) if (p.ws !== except) send(p.ws, data); }
function publicPlayers(room) { return [...room.players.values()].map(({id,name,skin,x,y,duelId}) => ({id,name,skin,x,y,duelId})); }
function snapshot(ws, room) { send(ws, {type:'state', room:room.code, players:publicPlayers(room), world:room.world}); }
function makeCode() { let c; do { c = String(Math.floor(100000 + Math.random()*900000)); } while (rooms.has(c)); return c; }
function leave(ws) {
  const c = clients.get(ws); if (!c) return;
  const room = rooms.get(c.room); if (room) {
    room.players.delete(c.id);
    broadcast(room, {type:'left', id:c.id});
    if (room.code !== 'PUBLIC' && room.players.size === 0) rooms.delete(room.code);
  }
  clients.delete(ws);
}
wss.on('connection', ws => {
  const id = Math.random().toString(36).slice(2,10);
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.type === 'join') {
      let room;
      if (m.mode === 'public') room = publicRoom;
      else if (m.mode === 'create') { const code = makeCode(); room = {code,players:new Map(),world:{},duels:new Map()}; rooms.set(code,room); }
      else if (m.mode === 'code') room = rooms.get(String(m.code || '').trim());
      if (!room) return send(ws,{type:'error',message:'Diese Lobby wurde nicht gefunden.'});
      const player = {id,ws,name:String(m.name || 'PixelKing00').slice(0,16),skin:m.skin === 'alex'?'alex':'steve',x:120+Math.random()*100,y:260,duelId:null};
      room.players.set(id,player); clients.set(ws,{id,room:room.code});
      send(ws,{type:'joined',id,room:room.code,created:m.mode==='create'});
      snapshot(ws,room); broadcast(room,{type:'joinedPlayer',player:{id,name:player.name,skin:player.skin,x:player.x,y:player.y}},ws);
    }
    const c = clients.get(ws); if (!c) return;
    const room = rooms.get(c.room); if (!room) return;
    const me = room.players.get(c.id); if (!me) return;
    if (m.type === 'move') { me.x = Math.max(0,Math.min(5000,Number(m.x)||0)); me.y = Math.max(0,Math.min(1200,Number(m.y)||0)); broadcast(room,{type:'move',id,x:me.x,y:me.y,skin:me.skin},ws); }
    if (m.type === 'skin') { me.skin = m.skin==='alex'?'alex':'steve'; broadcast(room,{type:'skin',id,skin:me.skin}); }
    if (m.type === 'chat') { const text = String(m.text||'').slice(0,140); if(text) broadcast(room,{type:'chat',id,name:me.name,text},null); }
    if (m.type === 'block') { const key = `${Math.floor(m.x)},${Math.floor(m.y)}`; if(m.action==='remove') delete room.world[key]; else room.world[key] = String(m.block||'grass'); broadcast(room,{type:'block',key,value:room.world[key]||null}); }
    if (m.type === 'challenge') { const target = room.players.get(m.target); if(target && target.id!==id && !me.duelId && !target.duelId) send(target.ws,{type:'challenge',from:id,name:me.name}); }
    if (m.type === 'challengeReply') {
      const challenger = room.players.get(m.from); if (!challenger || !m.accept || me.duelId || challenger.duelId) return;
      const duelId = Math.random().toString(36).slice(2,9);
      const duel = {id:duelId, players:[id,challenger.id], roomCode:room.code, scores:{[id]:0,[challenger.id]:0}, started:Date.now()};
      room.duels.set(duelId,duel); me.duelId=duelId; challenger.duelId=duelId;
      for(const pid of duel.players) { const p=room.players.get(pid); send(p.ws,{type:'duelStart',duelId,opponent:pid===id?challenger.name:me.name,loadout:['Steinschwert','Eisenrüstung','Essen','Goldapfel ×5']}); }
    }
    if (m.type === 'duelEnd') {
      const duel=room.duels.get(me.duelId); if(!duel) return;
      for(const pid of duel.players){const p=room.players.get(pid); if(p){p.duelId=null; send(p.ws,{type:'duelEnd',winner:m.winner===pid,reason:'Das Duell ist beendet.'});}}
      room.duels.delete(duel.id);
    }
  });
  ws.on('close',()=>leave(ws));
});
server.listen(PORT,()=>console.log(`PixelCraft running on ${PORT}`));
