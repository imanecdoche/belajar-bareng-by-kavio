import BeaverState from './BeaverState';
import { usePageLoading } from './PageTransition';
import { useState, useEffect, useRef } from 'react';
import { Search, X, ListFilter, ArrowUpDown, ChevronDown } from 'lucide-react';
import {
  CopyIcon,
  CheckIcon,
  HomeIcon,
  PlusIcon,
  TrashIcon,
  UsersIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
} from './icons';
import {
  fetchTeacherSchedules,
  fetchPublicSchedules,
  enableScheduleAlerts,
  updateScheduledClass,
  deleteScheduledClass,
  formatScheduleDateTime,
} from '../lib/scheduleClient';

const periods = { all: 'Semua waktu', today: 'Hari ini', future: 'Mendatang', past: 'Sudah lewat' };
const orders = { nearest: 'Terdekat', newest: 'Terbaru dibuat' };

function SchedulePicker({ label, icon: Icon, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const panel = useRef(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = event => {
      if (!panel.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  return (
    <div ref={panel} className="relative min-w-0"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={event => { if (event.key === 'Escape') close(); }}>
      <button type="button" ref={trigger} aria-expanded={open} aria-label={label + ': ' + options[value]}
        onClick={() => setOpen(!open)}
        className="schedule-control cursor-pointer hover:border-[#ABC3F9] motion-safe:active:scale-[0.98]">
        <Icon size={16} className="shrink-0" />
        <span className="truncate">{options[value]}</span>
        <ChevronDown size={15} className={`ml-auto shrink-0 motion-safe:transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="schedule-options absolute top-full mt-2 right-0 w-full z-20 rounded-xl bg-white border border-[var(--bb-border)] shadow-lg p-1">
          {Object.entries(options).map(([key, text]) => (
            <button key={key} type="button" aria-pressed={key === value}
              onClick={() => { onChange(key); close(); }}
              className="w-full min-h-10 px-2 text-left text-xs font-semibold flex items-center justify-between gap-1 rounded-lg cursor-pointer hover:bg-[#F4F7FA] aria-pressed:text-[#0052FF] aria-pressed:bg-[#EEF4FF]">
              {text}{key === value && <CheckIcon size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function selectSchedules(items, search, period, order, now) {
  const query = search.trim().toLowerCase();
  const today = new Date(now).toDateString();
  return items.filter(item => {
    if (period === 'today' && new Date(item.scheduledAt).toDateString() !== today) return false;
    if (period === 'future' && item.scheduledAt < now) return false;
    if (period === 'past' && item.scheduledAt >= now) return false;
    return !query || [item.className, item.material, item.roomCode, item.teacherName]
      .some(field => field?.toLowerCase().includes(query));
  }).sort((a, b) => {
    if (order === 'newest') return (b.createdAt || 0) - (a.createdAt || 0);
    const pastA = a.scheduledAt < now;
    const pastB = b.scheduledAt < now;
    if (pastA !== pastB) return pastA ? 1 : -1;
    return pastA ? b.scheduledAt - a.scheduledAt : a.scheduledAt - b.scheduledAt;
  });
}

const alertKey = 'bb_new_schedule_alerts';

function ScheduleAlertOffer() {
  const [open, setOpen] = useState(() => {
    if (!window.Notification || !navigator.serviceWorker || !window.PushManager ||
        Notification.permission === 'denied') return false;
    try {
      return !sessionStorage.getItem(alertKey) &&
        !(Notification.permission === 'granted' && localStorage.getItem(alertKey));
    } catch { return true; }
  });
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const dialog = useRef(null);

  useEffect(() => {
    if (!open) return;
    const el = dialog.current;
    // The navigation overlay makes the page inert until the initial load completes.
    const show = () => {
      if (!el.closest('[inert]')) el.showModal();
    };
    const observer = new MutationObserver(show);
    const parent = el.closest('[inert]');
    if (parent) observer.observe(parent, { attributes: true, attributeFilter: ['inert'] });
    else show();
    return () => { observer.disconnect(); el.close(); };
  }, [open]);

  function dismiss() {
    try { sessionStorage.setItem(alertKey, 'later'); } catch {}
    setOpen(false);
  }

  async function enable() {
    setPending(true);
    try {
      if (await enableScheduleAlerts()) {
        try { localStorage.setItem(alertKey, 'active'); } catch {}
        setOpen(false);
      } else {
        setMessage(Notification.permission === 'denied'
          ? 'Notifikasi diblokir. Izinkan notifikasi di pengaturan situs untuk mengaktifkannya.'
          : 'Izin belum diberikan. Kamu bisa mencoba lagi nanti.');
      }
    } catch {
      setMessage('Notifikasi belum aktif. Periksa koneksi dan coba lagi.');
    } finally {
      setPending(false);
    }
  }

  if (!open) return null;
  return (
    <dialog ref={dialog} aria-labelledby="schedule-offer-title"
      className="m-auto w-[min(380px,calc(100%-32px))] rounded-3xl bg-white text-left backdrop:bg-black/35 backdrop:backdrop-blur-[2px]"
      onCancel={dismiss} onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
      <div className="p-6">
        <h2 id="schedule-offer-title" className="text-lg font-extrabold text-[#121824]">Mau dikabari saat ada kelas baru?</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#526075]">
          Kami akan mengirim notifikasi ke browser ini setiap kali ada jadwal baru. Ketuk notifikasinya untuk melihat detail kelas.
        </p>
        {message && <p role="alert" className="mt-3 text-sm text-[#B42318]">{message}</p>}
        <button type="button" disabled={pending || Notification.permission === 'denied'}
          onClick={enable} className="bb-btn-primary mt-5 w-full h-11 text-sm font-bold">
          {pending ? 'Mengaktifkan…' : 'Ya, ingatkan saya'}
        </button>
        <button type="button" onClick={dismiss} className="w-full mt-2 h-10 text-sm font-semibold text-[#526075] cursor-pointer">
          Nanti saja
        </button>
      </div>
    </dialog>
  );
}

export default function ScheduledClassesPage({
  authUser,
  onNavigate,
  onStartScheduledClass,
  accountMenu,
}) {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  usePageLoading(loading);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [actionError, setActionError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [expandedInterestId, setExpandedInterestId] = useState('');
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState('all');
  const [order, setOrder] = useState('nearest');
  const [now, setNow] = useState(Date.now);
  const searchRef = useRef(null);
  const results = selectSchedules(schedules, search, period, order, now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const signedIn = authUser?.role === 'admin' || authUser?.role === 'teacher';
  const canManage = signedIn;
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    (signedIn ? fetchTeacherSchedules() : fetchPublicSchedules())
      .then(list => { if (active) setSchedules(list); })
      .catch(() => { if (active) setLoadFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [signedIn, authUser?.email, authUser?.role, attempt]);

  const handleCopyLink = async (id) => {
    const url = `${window.location.origin}/jadwal/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1600);
    } catch {
      // ignore
    }
  };

  const handleStartNow = async (item) => {
    try {
      await updateScheduledClass(item.id, { status: 'live' });
    } catch {
      setActionError('Kelas belum bisa dimulai. Coba buka detail jadwal.');
      return;
    }
    onStartScheduledClass?.({
      name: item.teacherName || authUser?.name || 'Kak Fatih',
      roomCode: item.roomCode,
      className: item.className,
      templateSnapshot: item.templateSnapshot || null,
      settings: item.settings || {},
      allStudentsMuted: Boolean(item.allStudentsMuted),
    });
  };

  const handleDelete = async (id) => {
    setActionError('');
    try {
      await deleteScheduledClass(id);
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setActionError('Jadwal belum terhapus. Coba lagi.');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bb-bg-app)] px-5 py-5 sm:px-8 sm:py-7">
      <header className="w-full max-w-[960px] mx-auto flex items-center justify-between gap-3 pb-6 sm:pb-8">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logomark.svg"
            alt="Belajar Bareng"
            className="w-8 h-8 object-contain shrink-0 select-none"
          />
          <span className="text-[14px] sm:text-[15px] font-extrabold tracking-[0.04em] text-[#121824] truncate">
            BELAJAR BARENG
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canManage && <button
            type="button"
            onClick={() => onNavigate?.('/kelas/server')}
            aria-label="Buat Jadwal"
            className="group h-9 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[12.5px] font-bold inline-grid grid-cols-[0fr_36px] hover:grid-cols-[1fr_36px] focus-visible:grid-cols-[1fr_36px] items-center cursor-pointer motion-safe:transition-[grid-template-columns,background-color] motion-safe:duration-300 ease-out"
          >
            <span className="overflow-hidden whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:transition-opacity">
              <span className="pl-3.5">Buat Jadwal</span>
            </span>
            <span className="grid place-items-center"><PlusIcon size={17} /></span>
          </button>}
          <button
            type="button"
            onClick={() => onNavigate?.('/kelas/server')}
            title="Kembali ke Buat Kelas"
            aria-label="Kembali ke Buat Kelas"
            className="w-9 h-9 rounded-xl bg-white border border-[var(--bb-border)] text-[#121824] hover:bg-[#F1F5F9] inline-flex items-center justify-center cursor-pointer transition"
          >
            <HomeIcon size={16} />
          </button>
          {accountMenu}
        </div>
      </header>

      <main className="w-full max-w-[720px] mx-auto space-y-5 text-left">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[22px] sm:text-[24px] font-extrabold tracking-[-0.02em] text-[#121824]">
            Kelas Terjadwal
          </h1>
          {!loading && !loadFailed && (
            <span aria-live="polite" className="text-[12px] tabular-nums font-semibold text-[#64748B]">
              {results.length} jadwal
            </span>
          )}
        </div>

        {!loading && !loadFailed && schedules.length > 0 && (
          <div className="schedule-tools grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_160px_174px] gap-2">
            <div className="schedule-control col-span-2 sm:col-span-1">
              <Search size={17} className="shrink-0 motion-safe:transition-transform" />
              <input ref={searchRef} aria-label="Cari jadwal" placeholder="Cari kelas, kode, pengajar, atau materi"
                className="min-w-0 flex-1 h-full outline-none font-normal text-[#121824] placeholder:text-[#7C8AA0]"
                value={search} onChange={event => setSearch(event.target.value)}
                onKeyDown={event => { if (event.key === 'Escape') setSearch(''); }} />
              <button type="button" aria-label="Hapus pencarian" disabled={!search}
                className="size-7 grid place-items-center shrink-0 cursor-pointer rounded-lg hover:bg-[#F4F7FA] disabled:invisible motion-safe:active:scale-90"
                onClick={() => { setSearch(''); searchRef.current?.focus(); }}>
                <X size={15} />
              </button>
            </div>
            <SchedulePicker label="Filter waktu" icon={ListFilter} options={periods} value={period} onChange={setPeriod} />
            <SchedulePicker label="Urutkan" icon={ArrowUpDown} options={orders} value={order} onChange={setOrder} />
          </div>
        )}

        {actionError && <p role="alert" className="text-sm text-[#B42318]">{actionError}</p>}
        {loading ? (
          <div className="bg-white rounded-2xl p-6 border border-[var(--bb-border)] text-[13px] text-[#64748B]">
            Memuat kelas terjadwal...
          </div>
        ) : loadFailed ? (
          <BeaverState title="Jadwal belum bisa dimuat" action="Coba lagi" retry
            onAction={() => setAttempt(value => value + 1)} />
        ) : schedules.length === 0 ? (
          <BeaverState title="Belum ada kelas terjadwal"
            action={canManage ? 'Buat jadwal' : 'Ke beranda'}
            onAction={() => onNavigate?.(canManage ? '/kelas/server' : '/')} />
        ) : results.length === 0 ? (
          <BeaverState title="Tidak ada jadwal yang cocok" action="Reset filter"
            onAction={() => { setSearch(''); setPeriod('all'); searchRef.current?.focus(); }} />
        ) : (
          <div className="space-y-3">
            {results.map((item) => {
              const isExpanded = expandedInterestId === item.id;
              const interestedList = item.interested || [];
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-4 sm:p-5 border border-[var(--bb-border)] space-y-3.5 text-left"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-[16px] font-bold text-[#121824] truncate">
                        {item.className || 'Kelas Belajar Bareng'}
                      </h2>
                      <p className="text-[12.5px] text-[#475569]">
                        {formatScheduleDateTime(item.scheduledAt)}
                      </p>
                      {item.material && (
                        <p className="text-[12.5px] text-[#64748B] line-clamp-2">
                          Materi: {item.material}
                        </p>
                      )}
                    </div>
                    <span className="text-[13px] font-bold text-[#121824] shrink-0">
                      {item.roomCode}
                    </span>
                  </div>

                  <div className="schedule-card-actions flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      aria-label={`${canManage ? interestedList.length : (item.interestedCount || 0)} tertarik`}
                      title={`${canManage ? interestedList.length : (item.interestedCount || 0)} tertarik`}
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedInterestId(isExpanded ? '' : item.id)
                      }
                      className="h-9 px-3 rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <UsersIcon size={14} />
                      <span>{canManage ? interestedList.length : (item.interestedCount || 0)} tertarik</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {canManage && <>
                      <button
                        type="button"
                        onClick={() => onNavigate?.(`/jadwal/${item.id}`)}
                        title="Buka Halaman Detail"
                        aria-label="Buka Halaman Detail"
                        className="w-9 h-9 rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#526075] inline-flex items-center justify-center cursor-pointer transition"
                      >
                        <ArrowUpRightIcon size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyLink(item.id)}
                        aria-label={copiedId === item.id ? 'Tersalin' : 'Salin tautan'}
                        title={copiedId === item.id ? 'Tersalin' : 'Salin tautan'}
                        className="h-9 px-3 rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                      >
                        {copiedId === item.id ? (
                          <CheckIcon size={14} className="text-[#059669]" />
                        ) : (
                          <CopyIcon size={14} />
                        )}
                        <span>{copiedId === item.id ? 'Tersalin' : 'Copy Link'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Hapus Jadwal"
                        aria-label="Hapus Jadwal"
                        className="w-9 h-9 rounded-xl bg-[#F4F7FA] hover:bg-red-50 text-[#64748B] hover:text-[#EF4444] inline-flex items-center justify-center cursor-pointer transition"
                      >
                        <TrashIcon size={15} />
                      </button></>}
                      {!canManage && <button type="button" onClick={() => onNavigate?.(`/jadwal/${item.id}`)} className="bb-btn-primary h-9 px-4 text-[12.5px] font-bold whitespace-nowrap">
                        Lihat Detail <ArrowRightIcon size={14} />
                      </button>}
                      {canManage && item.status !== 'closed' && <button
                        type="button"
                        onClick={() => handleStartNow(item)}
                        className="bb-btn-primary h-9 px-4 text-[12.5px] font-bold whitespace-nowrap"
                      >
                        <span>Mulai Sekarang</span>
                        <ArrowRightIcon size={14} />
                      </button>}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-[var(--bb-border)] space-y-2">
                      <p className="text-[12px] font-bold text-[#475569]">
                        Daftar Orang yang Tertarik ({interestedList.length})
                      </p>
                      {interestedList.length === 0 ? (
                        <p className="text-[12px] text-[#64748B]">
                          Belum ada yang menekan Tertarik.
                        </p>
                      ) : (
                        <div className="space-y-1.5 max-h-52 overflow-y-auto">
                          {interestedList.map((p) => (
                            <div
                              key={p.id}
                              className="rounded-xl bg-[#F8FAFC] px-3 py-2 text-[12px] flex flex-col gap-0.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#121824]">{p.name}</span>
                                <span className="text-[11px] font-semibold text-[#526075]">
                                  {p.hasAccount ? 'Akun Sementara' : 'Tanpa Akun'}
                                  {p.phone ? ` • ${p.phone}` : ''}
                                </span>
                              </div>
                              {p.source && (
                                <p className="text-[11.5px] text-[#0052FF] font-medium">
                                  Tahu dari: {p.source}
                                </p>
                              )}
                              {p.comment && (
                                <p className="text-[#475569]">{p.comment}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
      {!loading && !loadFailed && <ScheduleAlertOffer />}
    </div>
  );
}
