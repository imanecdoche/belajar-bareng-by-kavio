import { useState, useEffect, useCallback } from 'react';
import {
  CalendarIcon,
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
  updateScheduledClass,
  deleteScheduledClass,
  formatScheduleDateTime,
} from '../lib/scheduleClient';

export default function ScheduledClassesPage({
  authUser,
  onNavigate,
  onStartScheduledClass,
}) {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [expandedInterestId, setExpandedInterestId] = useState('');

  const loadData = useCallback(async () => {
    if (!authUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const list = await fetchTeacherSchedules();
      setSchedules(list);
    } catch (err) {
      setError(err?.message || 'Gagal memuat daftar kelas terjadwal.');
    } finally {
      setLoading(false);
    }
  }, [authUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
      // continue starting room even if status update fails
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
    try {
      await deleteScheduledClass(id);
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err?.message || 'Gagal menghapus jadwal.');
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
          <span className="text-[14px] sm:text-[15px] font-extrabold tracking-[0.04em] text-[#121824] whitespace-nowrap">
            BELAJAR BARENG
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate?.('/kelas/server')}
            className="h-9 px-3.5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
          >
            <PlusIcon size={15} />
            <span>Buat Jadwal</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('/kelas/server')}
            title="Kembali ke Buat Kelas"
            aria-label="Kembali ke Buat Kelas"
            className="w-9 h-9 rounded-xl bg-white border border-[var(--bb-border)] text-[#121824] hover:bg-[#F1F5F9] inline-flex items-center justify-center cursor-pointer transition"
          >
            <HomeIcon size={16} />
          </button>
        </div>
      </header>

      <main className="w-full max-w-[720px] mx-auto space-y-5 text-left">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[22px] sm:text-[24px] font-extrabold tracking-[-0.02em] text-[#121824]">
            Kelas Terjadwal
          </h1>
          <span className="text-[12px] font-mono font-semibold text-[#64748B]">
            {schedules.length} jadwal
          </span>
        </div>

        {!authUser ? (
          <div className="bg-white rounded-2xl p-6 border border-[var(--bb-border)] space-y-3 text-left">
            <p className="text-[14px] font-semibold text-[#121824]">
              Masuk sebagai pengajar untuk melihat jadwal kelas Anda.
            </p>
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas/server')}
              className="bb-btn-primary h-10 px-4 text-[13px]"
            >
              <span>Masuk Akun Pengajar</span>
              <ArrowRightIcon size={15} />
            </button>
          </div>
        ) : loading ? (
          <div className="bg-white rounded-2xl p-6 border border-[var(--bb-border)] text-[13px] text-[#64748B]">
            Memuat kelas terjadwal...
          </div>
        ) : error ? (
          <div className="rounded-xl px-4 py-3 text-[13px] font-medium bg-red-500/10 border border-red-500/25 text-[var(--bb-danger)]">
            {error}
          </div>
        ) : schedules.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 border border-[var(--bb-border)] space-y-3 text-left">
            <div className="flex items-center gap-2.5 text-[#526075]">
              <CalendarIcon size={18} />
              <p className="text-[14px] font-semibold text-[#121824]">
                Belum ada kelas terjadwal
              </p>
            </div>
            <p className="text-[13px] text-[#64748B]">
              Jadwalkan kelas dari halaman Buat Kelas agar siswa bisa melihat detail dan mendaftar pengingat.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {schedules.map((item) => {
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
                    <span className="font-mono text-[13px] font-bold px-2.5 py-1 rounded-lg bg-[#F4F7FA] text-[#121824] shrink-0">
                      {item.roomCode}
                    </span>
                  </div>

                  <div className="schedule-card-actions flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      aria-label={`${interestedList.length} tertarik`}
                      title={`${interestedList.length} tertarik`}
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedInterestId(isExpanded ? '' : item.id)
                      }
                      className="h-9 px-3 rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <UsersIcon size={14} />
                      <span>{interestedList.length} tertarik</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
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
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartNow(item)}
                        className="bb-btn-primary h-9 px-4 text-[12.5px] font-bold whitespace-nowrap"
                      >
                        <span>Mulai Sekarang</span>
                        <ArrowRightIcon size={14} />
                      </button>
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
    </div>
  );
}
