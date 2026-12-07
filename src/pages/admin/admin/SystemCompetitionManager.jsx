// src/pages/admin/admin/SystemCompetitionManager.jsx
// Trang ADMIN: quan ly "giai gan tren he thong" (them / sua ten + logo / xoa / doi thu tu).
// Thiet ke uu tien dien thoai: the (card) 1 cot, nut >= 40px, hop thoai dang "bottom sheet".
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus, Pencil, Trash2, ChevronUp, ChevronDown, X, Loader2, Trophy, Upload, AlertTriangle, Search,
} from 'lucide-react';
import { competitionApi } from '../../../services/api';
import { getCompetitionLogo, loadCompetitions } from '../../../components/ChampionCompetitions';

const MAX_SIDE = 256;   // logo thu nho toi da 256px -> nhe, hien thi nhanh

// Doc anh nguoi dung chon -> thu nho -> data URL (PNG, neu qua nang thi JPEG nen trang)
async function fileToLogoDataUrl(file) {
  if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) throw new Error('Chỉ nhận ảnh PNG, JPG hoặc WebP.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Ảnh quá lớn (tối đa 5MB).');

  const img = await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => { URL.revokeObjectURL(url); resolve(el); };
    el.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Không đọc được ảnh này.')); };
    el.src = url;
  });

  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  let out = canvas.toDataURL('image/png');
  if (out.length > 300000) {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    out = canvas.toDataURL('image/jpeg', 0.85);
  }
  canvas.width = canvas.height = 0;
  if (out.length > 380000) throw new Error('Logo quá nặng, hãy chọn ảnh nhỏ hơn.');
  return out;
}

function isSystemAdminLocal() {
  try { return String(JSON.parse(localStorage.getItem('user') || 'null')?.role || '').toLowerCase() === 'admin'; }
  catch { return false; }
}

export default function SystemCompetitionManager({ darkMode = true, language = 'vi' }) {
  const dm = darkMode;
  const tr = (vi, en) => (language === 'en' ? en : vi);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState(null);       // { type: 'ok' | 'err', text }
  const [form, setForm] = useState(null);         // null | { id?, name, logoNew, logoRemove, item? }
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef(null);
  const toastTimer = useRef(null);

  const say = (type, text) => {
    setToast({ type, text });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3500);
  };

  const reload = useCallback(async () => {
    try {
      setItems(await competitionApi.adminList());
    } catch (e) {
      say('err', e?.message || tr('Không tải được danh sách.', 'Could not load the list.'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { reload(); }, [reload]);

  // Cap nhat danh sach dung chung (thanh chon giai, dropdown trong cai dat giai...)
  const refreshShared = () => loadCompetitions(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
  }, [items, query]);

  // ───────── them / sua ─────────
  const openAdd = () => { setFormErr(''); setForm({ name: '', logoNew: null, logoRemove: false }); };
  const openEdit = (item) => { setFormErr(''); setForm({ id: item.id, name: item.name, logoNew: null, logoRemove: false, item }); };
  const closeForm = () => { if (!saving) setForm(null); };

  const pickFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = await fileToLogoDataUrl(file);
      setForm((f) => ({ ...f, logoNew: data, logoRemove: false }));
      setFormErr('');
    } catch (err) {
      setFormErr(err.message || tr('Không dùng được ảnh này.', 'Could not use this image.'));
    }
  };

  const previewOf = (f) => {
    if (!f) return null;
    if (f.logoNew) return f.logoNew;
    if (f.logoRemove) return getCompetitionLogo(f.name);
    return f.item?.logo || getCompetitionLogo(f.name);
  };

  const save = async () => {
    const name = form.name.trim();
    if (name.length < 2) { setFormErr(tr('Tên giải cần ít nhất 2 ký tự.', 'Name needs at least 2 characters.')); return; }
    setSaving(true); setFormErr('');
    try {
      if (form.id) {
        await competitionApi.update(form.id, {
          name,
          logo: form.logoRemove ? '' : (form.logoNew || undefined),
        });
      } else {
        await competitionApi.create({ name, logo: form.logoNew || null });
      }
      setForm(null);
      say('ok', form.id ? tr('Đã cập nhật giải.', 'Competition updated.') : tr('Đã thêm giải mới.', 'Competition added.'));
      await reload();
      refreshShared();
    } catch (e) {
      setFormErr(e?.message || tr('Lưu thất bại.', 'Save failed.'));
    } finally {
      setSaving(false);
    }
  };

  // ───────── xoa ─────────
  const doDelete = async () => {
    if (!confirmDel) return;
    setDeleting(true);
    try {
      await competitionApi.remove(confirmDel.id, confirmDel.tournamentCount > 0);
      setConfirmDel(null);
      say('ok', tr('Đã xóa giải hệ thống.', 'Competition deleted.'));
      await reload();
      refreshShared();
    } catch (e) {
      say('err', e?.message || tr('Xóa thất bại.', 'Delete failed.'));
    } finally {
      setDeleting(false);
    }
  };

  // ───────── doi thu tu ─────────
  const move = async (item, direction) => {
    setBusyId(item.id);
    try {
      await competitionApi.move(item.id, direction);
      await reload();
      refreshShared();
    } catch (e) {
      say('err', e?.message || tr('Không đổi được vị trí.', 'Could not reorder.'));
    } finally {
      setBusyId(null);
    }
  };

  if (!isSystemAdminLocal()) {
    return <div className="p-8 text-center opacity-70">{tr('Mục này chỉ dành cho ADMIN.', 'This section is for ADMIN only.')}</div>;
  }

  const card = dm ? 'bg-[#0b1220] border-slate-800' : 'bg-white border-slate-200';
  const inputCls = `w-full rounded-xl border px-4 py-3 text-base sm:text-sm outline-none transition-all focus:ring-1 ${
    dm ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500 focus:ring-emerald-500'
       : 'bg-white border-slate-300 text-slate-900 focus:border-emerald-500 focus:ring-emerald-500'}`;
  const iconBtn = `h-10 w-10 shrink-0 grid place-items-center rounded-xl border text-sm transition active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed ${
    dm ? 'border-slate-700 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-600 hover:bg-slate-100'}`;

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6">
      {/* Tieu de */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div className="min-w-0">
          <h1 className={`text-xl md:text-2xl font-black flex items-center gap-2 ${dm ? 'text-white' : 'text-slate-900'}`}>
            <Trophy size={22} className="text-amber-400 shrink-0" /> {tr('Giải Hệ Thống', 'System Leagues')}
          </h1>
          <p className={`text-xs md:text-sm mt-1 ${dm ? 'text-slate-400' : 'text-slate-500'}`}>
            {tr('Các giải được gán cho giải đấu để tính bảng vinh danh. Thêm, sửa tên, đổi logo hoặc xóa tại đây.',
                'Leagues assigned to tournaments for the honours ranking. Add, rename, change logo or delete here.')}
          </p>
        </div>
        <button onClick={openAdd}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 text-sm font-bold text-white shadow-md active:scale-[.98] transition">
          <Plus size={18} /> {tr('Thêm giải', 'Add league')}
        </button>
      </div>

      {/* Tim kiem */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder={tr('Tìm giải...', 'Search...')}
          className={`${inputCls} pl-10`} />
      </div>

      {toast && (
        <div className={`mb-4 rounded-xl border px-4 py-3 text-sm font-semibold ${
          toast.type === 'ok' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-red-500/40 bg-red-500/10 text-red-300'}`}>
          {toast.text}
        </div>
      )}

      {/* Danh sach */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm opacity-70">
          <Loader2 size={18} className="animate-spin" /> {tr('Đang tải...', 'Loading...')}
        </div>
      ) : filtered.length === 0 ? (
        <div className={`rounded-2xl border p-10 text-center text-sm ${card} ${dm ? 'text-slate-400' : 'text-slate-500'}`}>
          {items.length === 0 ? tr('Chưa có giải hệ thống nào. Bấm "Thêm giải" để tạo.', 'No leagues yet. Tap "Add league".')
                              : tr('Không tìm thấy giải phù hợp.', 'No match found.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map((item) => {
            const logo = item.logo || getCompetitionLogo(item.name);
            const full = !query.trim();          // chi cho doi thu tu khi khong dang loc
            const first = items[0]?.id === item.id;
            const last = items[items.length - 1]?.id === item.id;
            return (
              <div key={item.id} className={`rounded-2xl border p-3.5 ${card}`}>
                <div className="flex items-center gap-3">
                  <div className={`h-14 w-14 shrink-0 rounded-xl grid place-items-center overflow-hidden ${dm ? 'bg-slate-900' : 'bg-slate-100'}`}>
                    {logo
                      ? <img src={logo} alt="" loading="lazy" width="56" height="56" className="h-12 w-12 object-contain"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                      : <Trophy size={22} className="text-slate-500" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`font-extrabold leading-tight break-words ${dm ? 'text-white' : 'text-slate-900'}`}>{item.name}</div>
                    <div className={`mt-1 text-[11px] font-semibold ${item.tournamentCount > 0 ? 'text-amber-400' : (dm ? 'text-slate-500' : 'text-slate-400')}`}>
                      {item.tournamentCount > 0
                        ? tr(`${item.tournamentCount} giải đang gán`, `${item.tournamentCount} tournaments assigned`)
                        : tr('Chưa có giải nào gán', 'Not assigned yet')}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button className={iconBtn} disabled={!full || first || busyId === item.id} onClick={() => move(item, -1)}
                    aria-label={tr('Lên', 'Up')}><ChevronUp size={18} /></button>
                  <button className={iconBtn} disabled={!full || last || busyId === item.id} onClick={() => move(item, 1)}
                    aria-label={tr('Xuống', 'Down')}><ChevronDown size={18} /></button>
                  <div className="flex-1" />
                  <button onClick={() => openEdit(item)}
                    className="h-10 inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/15 px-3.5 text-sm font-bold text-cyan-300 hover:bg-cyan-500/25 active:scale-95 transition">
                    <Pencil size={15} /> {tr('Sửa', 'Edit')}
                  </button>
                  <button onClick={() => setConfirmDel(item)} className={`${iconBtn} !border-red-500/40 !text-red-400 hover:!bg-red-500/10`}
                    aria-label={tr('Xóa', 'Delete')}><Trash2 size={16} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Hop thoai them / sua */}
      {form && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4" onClick={closeForm}>
          <div className={`w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border shadow-2xl ${dm ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <h2 className="font-black text-base">{form.id ? tr('Sửa giải hệ thống', 'Edit league') : tr('Thêm giải hệ thống', 'Add league')}</h2>
              <button onClick={closeForm} disabled={saving} className="h-10 w-10 grid place-items-center rounded-xl hover:bg-white/10 disabled:opacity-40" aria-label="close"><X size={18} /></button>
            </div>
            <div className="px-5 pb-5 space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5 opacity-70">{tr('Tên giải', 'League name')}</label>
                <input value={form.name} maxLength={100} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="VD: Premier League" className={inputCls} autoFocus />
                {form.id && form.name.trim() !== form.item?.name && form.item?.tournamentCount > 0 && (
                  <p className="mt-1.5 text-[11px] text-amber-400">
                    {tr(`Đổi tên sẽ cập nhật luôn ${form.item.tournamentCount} giải đang gán và thành tích vinh danh.`,
                        `Renaming also updates the ${form.item.tournamentCount} assigned tournaments and honours.`)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 opacity-70">{tr('Logo', 'Logo')}</label>
                <div className="flex items-center gap-3">
                  <div className={`h-20 w-20 shrink-0 rounded-2xl grid place-items-center overflow-hidden ${dm ? 'bg-slate-900' : 'bg-slate-100'}`}>
                    {previewOf(form)
                      ? <img src={previewOf(form)} alt="" className="h-16 w-16 object-contain" />
                      : <Trophy size={26} className="text-slate-500" />}
                  </div>
                  <div className="flex flex-col gap-2 min-w-0">
                    <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pickFile} />
                    <button type="button" onClick={() => fileRef.current?.click()}
                      className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-slate-700/60 px-3.5 text-sm font-bold text-white hover:bg-slate-600 active:scale-95 transition">
                      <Upload size={15} /> {tr('Chọn ảnh', 'Choose image')}
                    </button>
                    {form.id && (form.item?.hasCustomLogo || form.logoNew) && !form.logoRemove && (
                      <button type="button" onClick={() => setForm((f) => ({ ...f, logoNew: null, logoRemove: true }))}
                        className="text-left text-xs text-slate-400 underline">{tr('Dùng logo mặc định', 'Use default logo')}</button>
                    )}
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] opacity-60">{tr('PNG/JPG/WebP, tự thu nhỏ còn tối đa 256px.', 'PNG/JPG/WebP, auto-resized to max 256px.')}</p>
              </div>

              {formErr && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" /> <span>{formErr}</span>
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button onClick={save} disabled={saving}
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-sm font-bold text-white disabled:opacity-60 active:scale-[.98] transition">
                  {saving ? <><Loader2 size={16} className="animate-spin" /> {tr('Đang lưu...', 'Saving...')}</> : tr('Lưu', 'Save')}
                </button>
                <button onClick={closeForm} disabled={saving}
                  className={`min-h-[46px] px-5 rounded-2xl text-sm font-bold disabled:opacity-40 ${dm ? 'bg-white/10 hover:bg-white/15' : 'bg-slate-100 hover:bg-slate-200'}`}>
                  {tr('Hủy', 'Cancel')}
                </button>
              </div>
            </div>
          </div>
        </div>, document.body)}

      {/* Xac nhan xoa */}
      {confirmDel && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4" onClick={() => !deleting && setConfirmDel(null)}>
          <div className={`w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl border p-5 shadow-2xl ${dm ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 shrink-0 grid place-items-center rounded-full bg-red-500/15 text-red-400"><Trash2 size={18} /></div>
              <div className="min-w-0">
                <h2 className="font-black">{tr('Xóa giải hệ thống?', 'Delete this league?')}</h2>
                <p className="mt-1 text-sm break-words opacity-80">“{confirmDel.name}”</p>
                {confirmDel.tournamentCount > 0 && (
                  <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300">
                    {tr(`Có ${confirmDel.tournamentCount} giải đang gán vào mục này. Xóa sẽ GỠ GÁN các giải đó (giải không bị xóa). Thành tích vinh danh cũ vẫn được giữ trong dữ liệu.`,
                        `${confirmDel.tournamentCount} tournaments are assigned. Deleting will UNASSIGN them (tournaments are kept). Past honours stay in the data.`)}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-5 flex gap-2.5">
              <button onClick={doDelete} disabled={deleting}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 hover:bg-red-500 text-sm font-bold text-white disabled:opacity-60 active:scale-[.98] transition">
                {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} {tr('Xóa', 'Delete')}
              </button>
              <button onClick={() => setConfirmDel(null)} disabled={deleting}
                className={`min-h-[46px] px-5 rounded-2xl text-sm font-bold disabled:opacity-40 ${dm ? 'bg-white/10 hover:bg-white/15' : 'bg-slate-100 hover:bg-slate-200'}`}>
                {tr('Hủy', 'Cancel')}
              </button>
            </div>
          </div>
        </div>, document.body)}
    </div>
  );
}