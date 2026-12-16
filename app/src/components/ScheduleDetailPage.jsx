import { useState, useEffect, useCallback } from 'react';
import {
  CalendarIcon,
  ClockIcon,
  CopyIcon,
  CheckIcon,
  BellIcon,
  HomeIcon,
  SendIcon,
  TrashIcon,
  ArrowRightIcon,
  XIcon,
  UsersIcon,
} from './icons';
import {
  fetchScheduleDetail,
  registerScheduleInterest,
  postScheduleComment,
  deleteScheduleComment,
  subscribeToPushNotifications,
  downloadScheduleIcs,
  formatScheduleDateTime,
} from '../lib/scheduleClient';

function formatCountdown(targetMs, nowMs) {
  const diff = targetMs - nowMs;
  if (diff <= 0) return 'Waktunya dimulai';
  const totalMin = Math.floor(diff / 60_000);
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;
  if (days > 0) return `Dimulai dalam ${days} hari ${hours} jam`;
  if (hours > 0) return `Dimulai dalam ${hours} jam ${mins} menit`;
  return `Dimulai dalam ${Math.max(1, mins)} menit`;
}

export default function ScheduleDetailPage({ scheduleId, onNavigate }) {
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [copiedLink, setCopiedLink] = useState(false);

  // Interest modal state
  const [interestOpen, setInterestOpen] = useState(false);
  const [createAccount, setCreateAccount] = useState(true);
  const [intName, setIntName] = useState('');
  const [intPhone, setIntPhone] = useState('');
  const [intPin, setIntPin] = useState('');
  const [intComment, setIntComment] = useState('');
  const [intSubmitting, setIntSubmitting] = useState(false);
  const [intError, setIntError] = useState('');
  const [intDone, setIntDone] = useState(false);

  // Public comment state
  const [cmtName, setCmtName] = useState('');
  const [cmtText, setCmtText] = useState('');
  const [cmtSubmitting, setCmtSubmitting] = useState(false);
  const [cmtError, setCmtError] = useState('');

  const loadDetail = useCallback(async () => {
    if (!scheduleId) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchScheduleDetail(scheduleId);
      setSchedule(data);
    } catch (err) {
      setError(err?.message || 'Jadwal kelas tidak ditemukan.');
    } finally {
      setLoading(false);
    }
  }, [scheduleId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleInterestSubmit = async (e) => {
    e.preventDefault();
    if (intSubmitting) return;
    setIntError('');
    setIntSubmitting(true);
    try {
      let pushSubscription = null;
      if (createAccount) {
        try {
          pushSubscription = await subscribeToPushNotifications();
        } catch {
          // ignore if user declines or browser unsupported
        }
      }
      const res = await registerScheduleInterest(scheduleId, {
        name: intName.trim(),
        phone: createAccount ? intPhone.trim() : '',
        pin: createAccount ? intPin.trim() : '',
        comment: intComment.trim(),
        hasAccount: createAccount,
        pushSubscription,
      });
      setSchedule((prev) =>
        prev ? { ...prev, interestedCount: res.interestedCount } : prev
      );
      setIntDone(true);
      setInterestOpen(false);
    } catch (err) {
      setIntError(err?.message || 'Gagal mengirim.');
    } finally {
      setIntSubmitting(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (cmtSubmitting || !cmtText.trim()) return;
    setCmtError('');
    setCmtSubmitting(true);
    try {
      const comment = await postScheduleComment(scheduleId, {
        authorName: cmtName.trim() || 'Anonim',
        text: cmtText.trim(),
      });
      setSchedule((prev) =>
        prev ? { ...prev, comments: [...(prev.comments || []), comment] } : prev
      );
      setCmtText('');
    } catch (err) {
      setCmtError(err?.message || 'Gagal mengirim komentar.');
    } finally {
      setCmtSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await deleteScheduleComment(scheduleId, commentId);
      setSchedule((prev) =>
        prev
          ? {
              ...prev,
              comments: (prev.comments || []).filter((c) => c.id !== commentId),
            }
          : prev
      );
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bb-bg-app)] px-5 py-5 sm:px-8 sm:py-7">
      <header className="w-full max-w-[960px] mx-auto flex items-center justify-between gap-3 pb-6 sm:pb-8">
        <button
          type="button"
          onClick={() => onNavigate?.('/')}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          <img
            src="/logomark.svg"
            alt="Belajar Bareng"
            className="w-8 h-8 object-contain shrink-0 select-none"
          />
          <span className="text-[14px] sm:text-[15px] font-extrabold tracking-[0.04em] text-[#121824] whitespace-nowrap">
            BELAJAR BARENG
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.('/kelas')}
          title="Portal Kelas"
          aria-label="Portal Kelas"
          className="w-9 h-9 rounded-xl bg-white border border-[var(--bb-border)] text-[#121824] hover:bg-[#F1F5F9] inline-flex items-center justify-center cursor-pointer transition"
        >
          <HomeIcon size={16} />
        </button>
      </header>

      <main className="w-full max-w-[680px] mx-auto space-y-5 text-left">
        {loading ? (
          <div className="bg-white rounded-2xl p-6 border border-[var(--bb-border)] text-[13px] text-[#64748B]">
            Memuat detail kelas...
          </div>
        ) : error || !schedule ? (
          <div className="bg-white rounded-2xl p-6 border border-[var(--bb-border)] space-y-3 text-left">
            <p className="text-[15px] font-bold text-[#121824]">
              {error || 'Jadwal kelas tidak ditemukan.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas')}
              className="bb-btn-primary h-10 px-4 text-[13px]"
            >
              Ke Portal Kelas
            </button>
          </div>
        ) : (
          <>
            {/* Class Detail Card */}
            <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[var(--bb-border)] space-y-4 text-left">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#0052FF]">
                    {schedule.status === 'live'
                      ? 'Sedang Berlangsung'
                      : formatCountdown(schedule.scheduledAt, now)}
                  </p>
                  <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-[-0.02em] text-[#121824]">
                    {schedule.className}
                  </h1>
                </div>
                <span className="font-mono text-[14px] font-bold px-3 py-1.5 rounded-xl bg-[#F4F7FA] text-[#121824] shrink-0">
                  {schedule.roomCode}
                </span>
              </div>

              <div className="space-y-2 text-[13.5px] text-[#334155] pt-1">
                <div className="flex items-center gap-2.5">
                  <CalendarIcon size={16} className="text-[#526075] shrink-0" />
                  <span>{formatScheduleDateTime(schedule.scheduledAt)}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <UsersIcon size={16} className="text-[#526075] shrink-0" />
                  <span>
                    Pengajar: <strong className="text-[#121824]">{schedule.teacherName}</strong>
                  </span>
                </div>
                {schedule.material && (
                  <div className="flex items-start gap-2.5">
                    <ClockIcon size={16} className="text-[#526075] shrink-0 mt-0.5" />
                    <span>
                      Materi: <strong className="text-[#121824]">{schedule.material}</strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {schedule.status === 'live' && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate?.(`/kelas/client?room=${encodeURIComponent(schedule.roomCode)}`)
                    }
                    className="bb-btn-primary h-10 px-5 text-[13px] font-bold"
                  >
                    <span>Masuk Kelas</span>
                    <ArrowRightIcon size={15} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIntError('');
                    setInterestOpen(true);
                  }}
                  className={`h-10 px-4 rounded-xl text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer transition ${
                    intDone
                      ? 'bg-[#ECFDF5] text-[#059669]'
                      : 'bg-[#0052FF] hover:bg-[#0043D1] text-white'
                  }`}
                >
                  <BellIcon size={15} />
                  <span>
                    {intDone
                      ? `Tertarik (${schedule.interestedCount || 0})`
                      : `Tertarik (${schedule.interestedCount || 0})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="h-10 px-3.5 rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  {copiedLink ? (
                    <CheckIcon size={15} className="text-[#059669]" />
                  ) : (
                    <CopyIcon size={15} />
                  )}
                  <span>{copiedLink ? 'Link Tersimpan' : 'Simpan Link'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadScheduleIcs(schedule)}
                  className="h-10 px-3.5 rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <CalendarIcon size={15} />
                  <span>Kalender (.ics)</span>
                </button>
              </div>
            </section>

            {/* Public Anonymous Comments */}
            <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[var(--bb-border)] space-y-4 text-left">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-bold text-[#121824]">
                  Komentar Publik ({(schedule.comments || []).length})
                </h2>
              </div>

              {!schedule.commentsDisabled ? (
                <form onSubmit={handlePostComment} className="space-y-2.5">
                  <input
                    type="text"
                    value={cmtName}
                    onChange={(e) => setCmtName(e.target.value)}
                    placeholder="Nama (opsional, default: Anonim)"
                    className="bb-input h-10 px-3.5 text-[13px] text-left"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={cmtText}
                      onChange={(e) => setCmtText(e.target.value)}
                      placeholder="Tulis pertanyaan atau komentar..."
                      className="bb-input h-10 px-3.5 text-[13px] text-left flex-1 min-w-0"
                    />
                    <button
                      type="submit"
                      disabled={cmtSubmitting || !cmtText.trim()}
                      aria-label="Kirim komentar"
                      className="w-10 h-10 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white inline-flex items-center justify-center shrink-0 cursor-pointer transition disabled:opacity-40"
                    >
                      <SendIcon size={15} />
                    </button>
                  </div>
                  {cmtError && (
                    <p className="text-[12px] text-[#EF4444]">{cmtError}</p>
                  )}
                </form>
              ) : (
                <p className="text-[12.5px] text-[#64748B]">
                  Komentar dinonaktifkan oleh pengajar.
                </p>
              )}

              <div className="space-y-2 pt-1">
                {(schedule.comments || []).length === 0 ? (
                  <p className="text-[12.5px] text-[#64748B]">
                    Belum ada komentar. Jadilah yang pertama bertanya!
                  </p>
                ) : (
                  (schedule.comments || []).map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[12px] font-bold text-[#121824]">
                          {c.authorName || 'Anonim'}
                        </p>
                        <p className="text-[13px] text-[#334155] break-words">{c.text}</p>
                      </div>
                      {schedule.isOwner && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          title="Hapus komentar"
                          aria-label="Hapus komentar"
                          className="w-7 h-7 rounded-lg text-[#64748B] hover:text-[#EF4444] inline-flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <TrashIcon size={13} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Tertarik Modal */}
      {interestOpen && (
        <div
          onClick={() => setInterestOpen(false)}
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-[400px] p-5 space-y-4 shadow-[0_20px_60px_rgba(18,24,36,0.22)] text-left"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold text-[#121824]">Tertarik Ikut Kelas</h2>
              <button
                type="button"
                onClick={() => setInterestOpen(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-lg text-[#526075] hover:bg-[#F3F5F8] inline-flex items-center justify-center cursor-pointer"
              >
                <XIcon size={15} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F4F7FA]">
              <button
                type="button"
                onClick={() => setCreateAccount(true)}
                className={`h-9 rounded-lg text-[12px] font-bold cursor-pointer transition ${
                  createAccount ? 'bg-white text-[#121824] shadow-xs' : 'text-[#526075]'
                }`}
              >
                Buat Akun Sementara
              </button>
              <button
                type="button"
                onClick={() => setCreateAccount(false)}
                className={`h-9 rounded-lg text-[12px] font-bold cursor-pointer transition ${
                  !createAccount ? 'bg-white text-[#121824] shadow-xs' : 'text-[#526075]'
                }`}
              >
                Tanpa Akun
              </button>
            </div>

            <form onSubmit={handleInterestSubmit} className="space-y-3 text-left">
              <div>
                <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                  Nama
                </label>
                <input
                  type="text"
                  required
                  value={intName}
                  onChange={(e) => setIntName(e.target.value)}
                  placeholder="Nama lengkap / panggilan"
                  className="bb-input h-10 px-3 text-[13px] text-left"
                />
              </div>

              {createAccount && (
                <>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                      Nomor HP
                    </label>
                    <input
                      type="tel"
                      required
                      value={intPhone}
                      onChange={(e) => setIntPhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="bb-input h-10 px-3 text-[13px] text-left"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                      PIN 4 Digit
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={intPin}
                      onChange={(e) => setIntPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="bb-input h-10 px-3 font-mono text-[14px] tracking-widest text-left"
                    />
                  </div>
                  <p className="text-[11.5px] text-[#64748B]">
                    Saat mengirim, browser akan meminta izin notifikasi untuk pengingat 1 jam sebelum kelas dimulai.
                  </p>
                </>
              )}

              <div>
                <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                  Komentar Singkat (Opsional)
                </label>
                <input
                  type="text"
                  value={intComment}
                  onChange={(e) => setIntComment(e.target.value)}
                  placeholder="Catatan atau pertanyaan singkat"
                  className="bb-input h-10 px-3 text-[13px] text-left"
                />
              </div>

              {intError && (
                <p className="text-[12px] text-[#EF4444]">{intError}</p>
              )}

              <button
                type="submit"
                disabled={intSubmitting}
                className="bb-btn-primary w-full h-10 text-[13px] font-bold"
              >
                {intSubmitting ? 'Menyimpan...' : 'Kirim & Tandai Tertarik'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
