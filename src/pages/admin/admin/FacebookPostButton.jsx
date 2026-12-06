// src/components/FacebookPostButton.jsx
// Nut "Dang Facebook" (chi ADMIN he thong thay) + hop thoai xem truoc anh / sua caption / dang bai.
// Tai su dung chinh ham xuat anh co san cua tung trang (run) -> khong phai viet lai cach chup anh.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';
import { captureViaSink } from '../utils/exportImage';
import { facebookApi } from '../services/api';

// Icon Facebook (SVG rieng, khong phu thuoc phien ban lucide-react)
function Facebook({ size = 16, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.6v3h2.7V21h3.2z" />
    </svg>
  );
}

// ─── Chi admin he thong moi thay nut (backend cung chan lai bang quyen Admin) ───
export function isSystemAdminLocal() {
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null');
    return String(u?.role || '').toLowerCase() === 'admin';
  } catch {
    return false;
  }
}

// ─── Tao caption tu dong (mau co san, khong ton AI/tien/RAM) ───
const slug = (s) =>
  String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .split(/\s+/).filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1)).join('');

const hashtags = (name) => {
  const t = slug(name);
  return `${t ? `#${t} ` : ''}#PNHFootball #eFootball`;
};

const siteLine = () =>
  typeof window !== 'undefined' ? `\n🔗 Xem trực tiếp: ${window.location.origin}` : '';

export function buildStandingsCaption(name, rows = []) {
  const medals = ['🥇', '🥈', '🥉'];
  const top = rows.slice(0, 5).map((r, i) =>
    `${medals[i] || `${i + 1}.`} ${r.name} — ${r.Pts ?? 0} điểm (${r.P ?? 0} trận)`);
  return [
    `🏆 BẢNG XẾP HẠNG — ${name}`,
    '',
    ...(top.length ? top : ['Cập nhật bảng xếp hạng mới nhất!']),
    siteLine(),
    '',
    hashtags(name),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}

export function buildScheduleCaption(name, roundLabel, matches = [], teamName = (id) => String(id)) {
  const lines = matches.slice(0, 12).map((m) => {
    const played = m.homeScore !== null && m.homeScore !== undefined
      && m.awayScore !== null && m.awayScore !== undefined;
    return played
      ? `✅ ${teamName(m.homeId)} ${m.homeScore} - ${m.awayScore} ${teamName(m.awayId)}`
      : `⏰ ${teamName(m.homeId)} vs ${teamName(m.awayId)}`;
  });
  return [
    `⚽ LỊCH THI ĐẤU ${roundLabel ? `VÒNG ${roundLabel} ` : ''}— ${name}`,
    '',
    ...(lines.length ? lines : ['Cập nhật lịch thi đấu mới nhất!']),
    siteLine(),
    '',
    hashtags(name),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}

export function buildKnockoutCaption(name, kind = 'bracket') {
  const title = kind === 'results' ? '📋 KẾT QUẢ VÒNG LOẠI TRỰC TIẾP' : '⚔️ SƠ ĐỒ NHÁNH ĐẤU';
  return [
    `${title} — ${name}`,
    '',
    kind === 'results' ? 'Cập nhật kết quả mới nhất các trận knockout!' : 'Cập nhật sơ đồ nhánh đấu mới nhất!',
    siteLine(),
    '',
    hashtags(name),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}

/**
 * Props:
 *  - run:       async () => void   goi ham xuat anh co san cua trang (no se goi captureAndSave)
 *  - caption:   string | () => string   caption mac dinh
 *  - disabled:  boolean
 *  - className: lop CSS cua nut (de hop voi giao dien tung trang)
 *  - language:  'vi' | 'en'
 *  - label:     chu tren nut (mac dinh "Dang Facebook")
 */
export default function FacebookPostButton({ run, caption = '', disabled = false, className = '', language = 'vi', label = '' }) {
  const tr = (vi, en) => (language === 'en' ? en : vi);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('capturing'); // capturing | ready | posting | done | error
  const [previewUrl, setPreviewUrl] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [link, setLink] = useState('');
  const blobRef = useRef(null);

  const allowed = isSystemAdminLocal(); // chi admin he thong thay nut (return o cuoi, SAU cac hook)

  const cleanup = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    blobRef.current = null;
  };

  const close = () => {
    if (phase === 'posting') return; // dang gui thi khong cho dong
    cleanup();
    setOpen(false);
  };

  const start = async () => {
    cleanup();
    setError(''); setLink('');
    setText(typeof caption === 'function' ? caption() : caption);
    setPhase('capturing');
    setOpen(true);

    // Kiem tra server da cau hinh Facebook chua (nhanh, khong chan viec chup anh)
    let configured = true;
    try { configured = await facebookApi.status(); } catch { configured = true; }
    if (!configured) {
      setError(tr(
        'Máy chủ chưa cấu hình Facebook. Cần đặt Facebook__PageId và Facebook__PageToken.',
        'The server is not configured for Facebook (Facebook__PageId / Facebook__PageToken).'));
      setPhase('error');
      return;
    }

    const blob = await captureViaSink(run);
    if (!blob) {
      setError(tr('Không tạo được ảnh. Thử lại nhé.', 'Could not create the image. Please try again.'));
      setPhase('error');
      return;
    }
    blobRef.current = blob;
    setPreviewUrl(URL.createObjectURL(blob));
    setPhase('ready');
  };

  const post = async () => {
    if (!blobRef.current) return;
    setPhase('posting'); setError('');
    try {
      const data = await facebookApi.postImage(blobRef.current, text);
      setLink(data?.url || '');
      setPhase('done');
    } catch (e) {
      setError(e?.message || tr('Đăng thất bại.', 'Post failed.'));
      setPhase('error');
    }
  };

  // Khoa cuon trang nen khi mo hop thoai
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  const modal = open ? createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
      onClick={close}>
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0f172a] text-white border border-white/10 shadow-2xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div className="flex items-center gap-2 font-extrabold text-base">
            <Facebook size={18} className="text-blue-400" /> {tr('Đăng lên Facebook', 'Post to Facebook')}
          </div>
          <button onClick={close} disabled={phase === 'posting'}
            className="w-10 h-10 grid place-items-center rounded-xl hover:bg-white/10 disabled:opacity-40" aria-label="close">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-4">
          {phase === 'capturing' && (
            <div className="flex flex-col items-center gap-3 py-10 text-sm text-slate-300">
              <Loader2 size={28} className="animate-spin text-cyan-400" />
              {tr('Đang tạo ảnh...', 'Creating image...')}
            </div>
          )}

          {(phase === 'ready' || phase === 'posting' || phase === 'done') && previewUrl && (
            <img src={previewUrl} alt="preview"
              className="w-full max-h-[38vh] object-contain rounded-2xl bg-black/40 border border-white/10" />
          )}

          {(phase === 'ready' || phase === 'posting') && (
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1.5">
                {tr('Nội dung bài đăng (có thể sửa)', 'Caption (editable)')}
              </label>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8}
                disabled={phase === 'posting'}
                className="w-full rounded-2xl bg-slate-900 border border-white/10 p-3 text-base sm:text-sm leading-relaxed outline-none focus:border-blue-400/60 resize-y" />
            </div>
          )}

          {phase === 'done' && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <CheckCircle2 size={34} className="text-emerald-400" />
              <div className="font-bold">{tr('Đã đăng lên Facebook!', 'Posted to Facebook!')}</div>
              {link && (
                <a href={link} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-blue-300 underline">
                  <ExternalLink size={14} /> {tr('Xem bài viết', 'View post')}
                </a>
              )}
            </div>
          )}

          {phase === 'error' && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-red-500/10 border border-red-500/30 p-3.5 text-sm text-red-200">
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            {(phase === 'ready' || phase === 'posting') && (
              <button onClick={post} disabled={phase === 'posting' || !text.trim()}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 font-bold text-sm active:scale-[.98] transition">
                {phase === 'posting'
                  ? <><Loader2 size={16} className="animate-spin" /> {tr('Đang đăng...', 'Posting...')}</>
                  : <><Facebook size={16} /> {tr('Đăng ngay', 'Post now')}</>}
              </button>
            )}
            {phase === 'error' && (
              <button onClick={start}
                className="flex-1 min-h-[46px] rounded-2xl bg-slate-700 hover:bg-slate-600 font-bold text-sm">
                {tr('Thử lại', 'Retry')}
              </button>
            )}
            <button onClick={close} disabled={phase === 'posting'}
              className="min-h-[46px] px-5 rounded-2xl bg-white/10 hover:bg-white/15 disabled:opacity-40 font-bold text-sm">
              {phase === 'done' ? tr('Đóng', 'Close') : tr('Hủy', 'Cancel')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  ) : null;

  if (!allowed) return null;

  return (
    <>
      <button type="button" onClick={start} disabled={disabled}
        className={className || 'flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md active:scale-95 disabled:opacity-50'}>
        <Facebook size={14} /> {label || tr('Đăng Facebook', 'Post to Facebook')}
      </button>
      {modal}
    </>
  );
}