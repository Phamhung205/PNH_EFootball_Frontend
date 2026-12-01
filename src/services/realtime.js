// src/services/realtime.js
// Realtime qua SignalR: 1 ket noi dung chung cho ca web.
// - useTournamentRealtime(id, cb): goi cb khi ti so / lich / knockout cua giai thay doi
// - useChatRealtime(id, opts):     nhan tin nhan chat moi ngay lap tuc
import { useEffect, useRef } from 'react';
import * as signalR from '@microsoft/signalr';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

let connection = null;
let startPromise = null;
let connectedToken = null;

const tourRefs = new Map(); // tournamentId -> so component dang xem
const chatRefs = new Map(); // tournamentId -> so component dang mo chat
const listeners = {
  tournament: new Set(),
  message: new Set(),
  deleted: new Set(),
  reconnect: new Set(),
};

const getToken = () => localStorage.getItem('token') || '';

async function rejoinAll(c) {
  for (const id of tourRefs.keys()) await c.invoke('JoinTournament', id).catch(() => {});
  for (const id of chatRefs.keys()) await c.invoke('JoinChat', id).catch(() => {});
}

function getConnection() {
  if (connection) return connection;
  connection = new signalR.HubConnectionBuilder()
    .withUrl(`${API_BASE}/hubs/realtime`, { accessTokenFactory: () => getToken() })
    .withAutomaticReconnect([0, 1000, 3000, 5000, 10000, 20000])
    .configureLogging(signalR.LogLevel.Warning)
    .build();

  connection.on('TournamentUpdated', (e) => listeners.tournament.forEach((fn) => fn(e)));
  connection.on('ReceiveMessage', (m) => listeners.message.forEach((fn) => fn(m)));
  connection.on('MessageDeleted', (m) => listeners.deleted.forEach((fn) => fn(m)));

  connection.onreconnected(async () => {
    await rejoinAll(connection);
    listeners.reconnect.forEach((fn) => fn()); // tai lai du lieu bi lo trong luc mat ket noi
  });
  connection.onclose(() => { startPromise = null; });
  return connection;
}

async function ensureStarted() {
  const c = getConnection();
  const token = getToken();

  // Dang nhap / dang xuat sau khi da ket noi -> ket noi lai de server nhan dung nguoi dung
  if (c.state === signalR.HubConnectionState.Connected && connectedToken !== token) {
    await c.stop();
    startPromise = null;
  }
  if (c.state === signalR.HubConnectionState.Connected) return c;

  // Dang Connecting / Reconnecting: de SignalR tu xu ly
  if (c.state !== signalR.HubConnectionState.Disconnected) {
    if (startPromise) await startPromise.catch(() => {});
    return c;
  }

  if (!startPromise) {
    connectedToken = token;
    startPromise = c.start().then(() => rejoinAll(c)).catch((e) => { startPromise = null; throw e; });
  }
  await startPromise;
  return c;
}

export function isRealtimeConnected() {
  return !!connection && connection.state === signalR.HubConnectionState.Connected;
}

// ─── Giai dau (cong khai) ────────────────────────────────────
async function joinTournament(id) {
  tourRefs.set(id, (tourRefs.get(id) || 0) + 1);
  const c = await ensureStarted();
  await c.invoke('JoinTournament', id);
}
function leaveTournament(id) {
  const n = (tourRefs.get(id) || 1) - 1;
  if (n > 0) { tourRefs.set(id, n); return; }
  tourRefs.delete(id);
  if (isRealtimeConnected()) connection.invoke('LeaveTournament', id).catch(() => {});
}

export function useTournamentRealtime(tournamentId, onChange) {
  const cb = useRef(onChange);
  useEffect(() => { cb.current = onChange; });

  useEffect(() => {
    if (!tournamentId) return undefined;
    const id = Number(tournamentId);
    if (!Number.isFinite(id)) return undefined;

    let timer = null;
    const fire = (e) => {
      // Gop nhieu su kien lien tiep (nhap ti so lien tuc) thanh 1 lan tai
      clearTimeout(timer);
      timer = setTimeout(() => cb.current?.(e), 250);
    };
    const onEvent = (e) => { if (Number(e?.tournamentId) === id) fire(e); };
    const onRe = () => fire({ tournamentId: id, kind: 'reconnect' });

    listeners.tournament.add(onEvent);
    listeners.reconnect.add(onRe);
    joinTournament(id).catch(() => { /* mat mang: se tu thu lai */ });

    return () => {
      clearTimeout(timer);
      listeners.tournament.delete(onEvent);
      listeners.reconnect.delete(onRe);
      leaveTournament(id);
    };
  }, [tournamentId]);
}

// ─── Chat (can dang nhap + co quyen) ─────────────────────────
export function useChatRealtime(tournamentId, { enabled = true, onMessage, onDeleted, onReconnect } = {}) {
  const cbs = useRef({});
  useEffect(() => { cbs.current = { onMessage, onDeleted, onReconnect }; });

  useEffect(() => {
    if (!enabled || !tournamentId) return undefined;
    const id = Number(tournamentId);
    if (!Number.isFinite(id)) return undefined;

    const onMsg = (m) => cbs.current.onMessage?.(m);
    const onDel = (m) => cbs.current.onDeleted?.(m);
    const onRe = () => cbs.current.onReconnect?.();

    listeners.message.add(onMsg);
    listeners.deleted.add(onDel);
    listeners.reconnect.add(onRe);

    chatRefs.set(id, (chatRefs.get(id) || 0) + 1);
    ensureStarted()
      .then((c) => c.invoke('JoinChat', id))
      .catch(() => { /* khong ket noi duoc -> chat tu dung polling du phong */ });

    return () => {
      listeners.message.delete(onMsg);
      listeners.deleted.delete(onDel);
      listeners.reconnect.delete(onRe);
      const n = (chatRefs.get(id) || 1) - 1;
      if (n > 0) chatRefs.set(id, n);
      else {
        chatRefs.delete(id);
        if (isRealtimeConnected()) connection.invoke('LeaveChat', id).catch(() => {});
      }
    };
  }, [tournamentId, enabled]);
}