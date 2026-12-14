// src/components/ResetPasswordDialog.jsx
// Hop thoai ADMIN cap lai mat khau cho 1 nguoi dung (thay cho OTP "quen mat khau").
// Dung chung cho trang "Quan Ly Tai Khoan". Mobile: dang bottom-sheet, nut >= 46px.
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { KeyRound, X, Copy, Check, Loader2, AlertCircle } from 'lucide-react';
import { userApi } from '../../../services/api';

export default function ResetPasswordDialog({ user, darkMode = true, language = 'vi', onClose }) {
  const dm = darkMode;
  const tr = (vi, en) => (language === 'en' ? en : vi);

  const [manual, setManual] = useState(false);   // tu dat mat khau (thay vi ngau nhien)
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);    // { newPassword, ... } sau khi cap
  const [copied, setCopied] = useState(false);

  if (!user) return null;

  const close = () => { if (!busy) onClose?.(); };

  const submit = async () => {
    if (manual && input.trim().length < 6) {
      setErr(tr('Mật khẩu cần ít nhất 6 ký tự.', 'Password needs at least 6 characters.'));
      return;
    }
    setBusy(true); setErr('');
    try {
      setResult(await userApi.resetPassword(user.id, manual ? input.trim() : ''));
    } catch (e) {
      setErr(e?.message || tr('Không cấp được mật khẩu.', 'Could not reset the password.'));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.newPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* trinh duyet chan clipboard: nguoi dung tu boi den mat khau */ }
  };

  const sub = dm ? 'text-slate-400' : 'text-slate-500';
  const soft = dm ? 'bg-white/10 hover:bg-white/15' : 'bg-slate-100 hover:bg-slate-200';

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4" onClick={close}>
      <div
        className={`w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border shadow-2xl ${dm ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="flex items-center gap-2 font-black text-base">
            <KeyRound className="w-5 h-5 text-amber-400" /> {tr('Cấp lại mật khẩu', 'Reset password')}
          </h2>
          <button onClick={close} disabled={busy} aria-label="close"
            className="h-10 w-10 grid place-items-center rounded-xl hover:bg-white/10 disabled:opacity-40">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-4">
          <div className={`rounded-xl p-3 text-sm ${dm ? 'bg-slate-900/80' : 'bg-slate-100'}`}>
            <div className="font-bold break-words">{user.fullName || '—'}</div>
            <div className={`text-xs break-all ${sub}`}>{user.email}</div>
            {(user.provider || '').toLowerCase() === 'google' && (
              <div className="mt-1.5 text-[11px] text-amber-400">
                {tr('Tài khoản này thường đăng nhập bằng Google. Mật khẩu mới cho phép đăng nhập thêm bằng email + mật khẩu.',
                    'This account usually signs in with Google. The new password also allows email + password sign-in.')}
              </div>
            )}
          </div>

          {!result ? (
            <>
              <div className="space-y-2.5">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="radio" name="pwmode" className="mt-1" checked={!manual} onChange={() => setManual(false)} />
                  <span className="text-sm">
                    <b>{tr('Tạo mật khẩu ngẫu nhiên', 'Generate a random password')}</b>
                    <span className={`block text-xs ${sub}`}>{tr('Khuyên dùng. Hệ thống tạo mật khẩu 10 ký tự dễ đọc.', 'Recommended. A readable 10-character password.')}</span>
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="radio" name="pwmode" className="mt-1" checked={manual} onChange={() => setManual(true)} />
                  <span className="text-sm"><b>{tr('Tự đặt mật khẩu', 'Set it myself')}</b></span>
                </label>
                {manual && (
                  <input
                    type="text" autoFocus maxLength={50} value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={tr('Nhập mật khẩu mới (từ 6 ký tự)', 'New password (6+ characters)')}
                    className={`w-full rounded-xl border px-4 py-3 text-base sm:text-sm outline-none focus:ring-1 focus:ring-emerald-500 ${dm ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                  />
                )}
              </div>

              {err && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> <span>{err}</span>
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button onClick={submit} disabled={busy}
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-sm font-bold text-white disabled:opacity-60 active:scale-[.98] transition">
                  {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> {tr('Đang xử lý...', 'Working...')}</> : tr('Cấp mật khẩu mới', 'Issue new password')}
                </button>
                <button onClick={close} disabled={busy} className={`min-h-[46px] px-5 rounded-2xl text-sm font-bold disabled:opacity-40 ${soft}`}>
                  {tr('Hủy', 'Cancel')}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
                <div className="text-xs font-semibold text-emerald-300 mb-2">{tr('Mật khẩu mới của người dùng', 'New password for the user')}</div>
                <div data-testid="new-password" className="font-mono text-2xl font-black tracking-wider break-all select-all">{result.newPassword}</div>
                <button onClick={copy}
                  className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-500 active:scale-95 transition">
                  {copied ? <><Check className="w-4 h-4" /> {tr('Đã sao chép', 'Copied')}</> : <><Copy className="w-4 h-4" /> {tr('Sao chép', 'Copy')}</>}
                </button>
              </div>
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-300">
                {tr('Mật khẩu chỉ hiện MỘT LẦN, đóng cửa sổ này là không xem lại được. Hãy gửi cho người dùng và nhắc họ đổi lại trong Tài khoản, Đổi mật khẩu.',
                    'The password is shown ONLY ONCE. Send it to the user and ask them to change it in Account, Change password.')}
              </p>
              <button onClick={close} className={`w-full min-h-[46px] rounded-2xl text-sm font-bold ${soft}`}>{tr('Xong', 'Done')}</button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}