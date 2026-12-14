// src/pages/admin/admin/UserAccountManager.jsx
// Trang ADMIN "Quan Ly Tai Khoan": tim nguoi dung va CAP LAI MAT KHAU khi ho quen.
// Thiet ke cho dien thoai: the (card) 1 cot, nut lon, tim kiem + loc nhanh, tai dan 30 nguoi/lan.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound, Search, Loader2, Copy, Check, ShieldCheck, RefreshCw, Users } from 'lucide-react';
import { userApi } from '../../../services/api';
import ResetPasswordDialog from '../../../components/ResetPasswordDialog';

const PAGE = 30;
const normRole = (r) => String(r || 'user').toLowerCase();

function isSystemAdminLocal() {
  try { return String(JSON.parse(localStorage.getItem('user') || 'null')?.role || '').toLowerCase() === 'admin'; }
  catch { return false; }
}
const initials = (name, email) => {
  const s = (name || email || '?').trim();
  const parts = s.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
};
const fmtDate = (d) => { try { return d ? new Date(d).toLocaleDateString('vi-VN') : ''; } catch { return ''; } };

export default function UserAccountManager({ darkMode = true, language = 'vi' }) {
  const dm = darkMode;
  const tr = (vi, en) => (language === 'en' ? en : vi);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');   // all | admin | btc | user | google
  const [shown, setShown] = useState(PAGE);
  const [target, setTarget] = useState(null);    // nguoi dang duoc cap lai mat khau
  const [copied, setCopied] = useState(null);

  const myEmail = useMemo(() => {
    try { return String(JSON.parse(localStorage.getItem('user') || 'null')?.email || '').toLowerCase(); } catch { return ''; }
  }, []);

  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try { setUsers(await userApi.list('')); }
    catch (e) { setErr(e?.message || tr('Không tải được danh sách người dùng.', 'Could not load users.')); }
    finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => ({
    all: users.length,
    admin: users.filter((u) => normRole(u.role) === 'admin').length,
    btc: users.filter((u) => normRole(u.role) === 'btc').length,
    user: users.filter((u) => normRole(u.role) === 'user').length,
    google: users.filter((u) => String(u.provider || '').toLowerCase() === 'google').length,
  }), [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === 'google' && String(u.provider || '').toLowerCase() !== 'google') return false;
      if (['admin', 'btc', 'user'].includes(filter) && normRole(u.role) !== filter) return false;
      return !q || (u.fullName || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q);
    });
  }, [users, query, filter]);

  useEffect(() => { setShown(PAGE); }, [query, filter]);

  const copyEmail = async (u) => {
    try { await navigator.clipboard.writeText(u.email || ''); setCopied(u.id); setTimeout(() => setCopied(null), 1500); } catch { /* bo qua */ }
  };

  if (!isSystemAdminLocal()) {
    return <div className="p-8 text-center opacity-70">{tr('Mục này chỉ dành cho ADMIN.', 'This section is for ADMIN only.')}</div>;
  }

  const card = dm ? 'bg-[#0b1220] border-slate-800' : 'bg-white border-slate-200';
  const sub = dm ? 'text-slate-400' : 'text-slate-500';
  const inputCls = `w-full rounded-xl border pl-10 pr-4 py-3 text-base sm:text-sm outline-none transition-all focus:ring-1 focus:border-emerald-500 focus:ring-emerald-500 ${dm ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`;
  const roleBadge = (r) => ({
    admin: 'bg-red-500/15 text-red-300 border-red-500/30',
    btc: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    user: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  }[r] || 'bg-slate-500/15 text-slate-300 border-slate-500/30');
  const roleLabel = (r) => ({ admin: 'Admin', btc: 'BTC', user: tr('Người dùng', 'User') }[r] || r);

  const chips = [
    ['all', tr('Tất cả', 'All')], ['admin', 'Admin'], ['btc', 'BTC'], ['user', tr('Người dùng', 'User')], ['google', 'Google'],
  ];

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h1 className={`text-xl md:text-2xl font-black flex items-center gap-2 ${dm ? 'text-white' : 'text-slate-900'}`}>
            <Users size={22} className="text-emerald-400 shrink-0" /> {tr('Quản Lý Tài Khoản', 'User Accounts')}
          </h1>
          <p className={`text-xs md:text-sm mt-1 ${sub}`}>
            {tr('Người dùng quên mật khẩu: tìm tên hoặc email, bấm "Cấp lại mật khẩu" rồi gửi mật khẩu mới cho họ.',
                'User forgot their password? Find them, tap "Reset password" and send them the new one.')}
          </p>
        </div>
        <button onClick={load} disabled={loading} aria-label={tr('Tải lại', 'Reload')}
          className={`h-10 w-10 shrink-0 grid place-items-center rounded-xl border transition active:scale-95 disabled:opacity-40 ${dm ? 'border-slate-700 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Tim kiem + loc nhanh */}
      <div className="relative mb-3">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr('Tìm theo tên hoặc email...', 'Search name or email...')} className={inputCls} />
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map(([id, label]) => (
          <button key={id} onClick={() => setFilter(id)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
              filter === id ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : dm ? 'border-slate-700 text-slate-400 hover:text-white' : 'border-slate-300 text-slate-600 hover:text-slate-900'}`}>
            {label} <span className="opacity-60">{counts[id]}</span>
          </button>
        ))}
      </div>

      {err && <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">{err}</div>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm opacity-70"><Loader2 size={18} className="animate-spin" /> {tr('Đang tải...', 'Loading...')}</div>
      ) : filtered.length === 0 ? (
        <div className={`rounded-2xl border p-10 text-center text-sm ${card} ${sub}`}>{tr('Không tìm thấy người dùng phù hợp.', 'No matching users.')}</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.slice(0, shown).map((u) => {
              const r = normRole(u.role);
              const isMe = (u.email || '').toLowerCase() === myEmail;
              return (
                <div key={u.id} className={`rounded-2xl border p-3.5 ${card}`}>
                  <div className="flex items-center gap-3">
                    <div className={`h-12 w-12 shrink-0 rounded-full grid place-items-center overflow-hidden text-sm font-black ${dm ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-100 text-emerald-700'}`}>
                      {u.avatarUrl ? <img src={u.avatarUrl} alt="" loading="lazy" className="h-full w-full object-cover" /> : initials(u.fullName, u.email)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className={`font-extrabold leading-tight break-words ${dm ? 'text-white' : 'text-slate-900'}`}>
                        {u.fullName || '—'} {isMe && <span className="ml-1 text-[10px] font-bold text-cyan-400">({tr('bạn', 'you')})</span>}
                      </div>
                      <div className={`text-xs break-all ${sub}`}>{u.email}</div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${roleBadge(r)}`}>
                          {r === 'admin' && <ShieldCheck size={10} className="mr-0.5 inline -mt-0.5" />}{roleLabel(r)}
                        </span>
                        {String(u.provider || '').toLowerCase() === 'google' && (
                          <span className="rounded-md border border-blue-500/30 bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-bold text-blue-300">Google</span>
                        )}
                        {u.createdAt && <span className={`text-[10px] ${sub}`}>{fmtDate(u.createdAt)}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button onClick={() => setTarget(u)}
                      className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 text-sm font-bold text-white active:scale-[.98] transition">
                      <KeyRound size={16} /> {tr('Cấp lại mật khẩu', 'Reset password')}
                    </button>
                    <button onClick={() => copyEmail(u)} aria-label={tr('Sao chép email', 'Copy email')}
                      className={`h-11 w-11 shrink-0 grid place-items-center rounded-xl border transition active:scale-95 ${dm ? 'border-slate-700 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
                      {copied === u.id ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filtered.length > shown && (
            <button onClick={() => setShown((n) => n + PAGE)}
              className={`mt-4 w-full min-h-[46px] rounded-2xl text-sm font-bold ${dm ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'}`}>
              {tr(`Hiện thêm (${filtered.length - shown})`, `Show more (${filtered.length - shown})`)}
            </button>
          )}
        </>
      )}

      {target && <ResetPasswordDialog user={target} darkMode={dm} language={language} onClose={() => setTarget(null)} />}
    </div>
  );
}