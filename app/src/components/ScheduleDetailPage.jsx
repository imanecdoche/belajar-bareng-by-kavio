import BeaverState from './BeaverState';
import { whatsappLinks } from '../lib/whatsappLinks';
import { usePageLoading } from './PageTransition';
import { ChevronLeft, Heart, MessageCircle, UserRound } from 'lucide-react';
import { useRef, useState, useEffect, useCallback } from 'react';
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
  PencilIcon,
} from './icons';
import {
  fetchScheduleDetail,
  updateScheduledClass,
  registerScheduleInterest,
  postScheduleComment,
  setCommentLike,
  deleteScheduleComment,
  subscribeToPushNotifications,
  registerScheduleReminder,
  sendScheduleDiscordAnnouncement,
  formatScheduleDateTime,
} from '../lib/scheduleClient';

function CommentForm({ scheduleId, parentId = null, name, setName, onPost }) {
  const [cmtText, setCmtText] = useState('');
  const [cmtSubmitting, setCmtSubmitting] = useState(false);
  const [cmtError, setCmtError] = useState('');

  const formRef = useRef(null);
  useEffect(() => {
    if (parentId) {
      formRef.current.querySelector('input[required]').focus({ preventScroll: true });
      formRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [parentId]);

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (cmtSubmitting || !cmtText.trim()) return;
    setCmtError('');
    setCmtSubmitting(true);
    try {
      const comment = await postScheduleComment(scheduleId, {
        parentId,
        authorName: name.trim() || 'Anonim',
        text: cmtText.trim(),
      });
      onPost(comment);
      setCmtText('');
    } catch {
      setCmtError('Gagal mengirim komentar.');
    } finally {
      setCmtSubmitting(false);
    }
  };

  return (
    <form onSubmit={handlePostComment} className="comment-form scroll-mb-36" ref={formRef}>
      <input
        type="text"
        maxLength={50}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nama (opsional, default: Anonim)"
        aria-label="Nama (opsional)"
        className="w-full h-8 text-[13px] font-semibold outline-none"
      />
      <div className="flex items-center gap-2">
        <input
          type="text"
          required
          maxLength={500}
          value={cmtText}
          onChange={(e) => setCmtText(e.target.value)}
          placeholder={parentId ? "Tulis balasan..." : "Tulis pertanyaan atau komentar..."}
          className="h-10 text-[14px] text-left flex-1 min-w-0 outline-none"
        />
        <button
          type="submit"
          disabled={cmtSubmitting || !cmtText.trim()}
          aria-label={parentId ? "Kirim balasan" : "Kirim komentar"}
          className="size-9 rounded-full bg-[#0052FF] hover:bg-[#0043D1] text-white inline-flex items-center justify-center shrink-0 cursor-pointer transition disabled:opacity-40"
        >
          <SendIcon size={15} />
        </button>
      </div>
      {cmtError && (
        <p className="text-[12px] text-[#EF4444]">{cmtError}</p>
      )}
    </form>
  );
}

const commentTime = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

function CommentThread({ scheduleId, comments, isOwner, disabled, onDelete, onPost, onLike, name, setName }) {
  const [replyId, setReplyId] = useState(null);
  const [pending, setPending] = useState({});
  const [likeError, setLikeError] = useState(null);
  async function toggleLike(c) {
    if (pending[c.id]) return;
    setLikeError(null);
    setPending(prev => ({ ...prev, [c.id]: { liked: !c.liked, likeCount: (c.likeCount || 0) + (c.liked ? -1 : 1) } }));
    try {
      const result = await setCommentLike(scheduleId, c.id, !c.liked);
      onLike(c.id, result);
    } catch {
      setLikeError(c.id);
    } finally {
      setPending(prev => ({ ...prev, [c.id]: null }));
    }
  }
  const children = new Map();
  const byId = new Map(comments.map(c => [c.id, c]));
  for (const c of comments) {
    const parent = byId.has(c.parentId) ? c.parentId : null;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(c);
  }

  function renderComment(c, depth = 0) {
    const parent = byId.get(c.parentId);
    const replies = children.get(c.id);
    const replying = replyId === c.id;
    const { liked = false, likeCount = 0 } = pending[c.id] || c;
    return (
      <li key={c.id} className="relative pt-4">
        <div id={c.id} className="comment-body relative text-[14px] text-[#121824] [overflow-wrap:anywhere]">
          <span className="comment-avatar" aria-hidden="true">
            {c.authorName && c.authorName !== 'Anonim' ? Array.from(c.authorName)[0].toUpperCase() : <UserRound size={18} />}
          </span>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <strong className="text-[13px]">{c.authorName || 'Anonim'}</strong>
              <time className="text-[11px] text-[#64748B]" dateTime={new Date(c.createdAt).toISOString()}>
                {commentTime.format(c.createdAt)}
              </time>
            </div>
            {isOwner && (
              <button type="button" onClick={() => onDelete(c.id)} aria-label="Hapus komentar"
                className="shrink-0 p-1 -m-1 text-[#64748B] hover:text-[#EF4444] cursor-pointer">
                <TrashIcon size={14} />
              </button>
            )}
          </div>
          {c.parentId && !parent && <p className="text-xs text-[#64748B]">Komentar asal tidak tersedia.</p>}
          {depth > 3 && parent && (
            <button type="button" className="text-xs text-[#526075] text-left cursor-pointer hover:underline"
              onClick={() => document.getElementById(parent.id)?.scrollIntoView({ block: 'center' })}>
              Membalas {parent.authorName} · {parent.text.slice(0, 36)}{parent.text.length > 36 ? '…' : ''}
            </button>
          )}
          <p className="mt-0.5">{c.text}</p>
          <div className="flex items-center gap-4 mt-1 text-xs text-[#445167]">
            <button type="button" aria-label={liked ? 'Batal suka' : 'Suka'} aria-pressed={liked}
              className="comment-like" disabled={disabled || !!pending[c.id]} onClick={() => toggleLike(c)}>
              <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
              {likeCount > 0 && <span>{likeCount}</span>}
            </button>
            {!disabled && (
              <button type="button" aria-label={replying ? 'Batal' : 'Balas'} aria-expanded={replying}
                className="inline-flex gap-1.5 items-center min-h-8 min-w-8 hover:text-[#0052FF] cursor-pointer"
                onClick={() => setReplyId(replying ? null : c.id)}>
                <MessageCircle size={18} />
                {replying ? 'Batal' : replies?.length}
              </button>
            )}
          </div>
          {likeError === c.id && <p role="alert" className="text-xs text-red-600">Gagal menyimpan suka. Coba lagi.</p>}
        </div>
        {!disabled && replying && (
          <CommentForm scheduleId={scheduleId} parentId={c.id} name={name} setName={setName}
            onPost={comment => { onPost(comment); setReplyId(null); }} />
        )}
        {replies && (
          <ol className={depth < 3 ? 'comment-replies' : ''}>
            {replies.map(child => renderComment(child, depth + 1))}
          </ol>
        )}
      </li>
    );
  }
  return <ol className="comment-feed">{(children.get(null) || []).map(c => renderComment(c))}</ol>;
}

function formatCountdownParts(targetMs, nowMs) {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(days)}:${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

function formatDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return hours ? `${hours}j ${minutes}m` : `${minutes}m`;
}

export default function ScheduleDetailPage({ scheduleId, onNavigate, accountMenu }) {
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  usePageLoading(loading);
  const [loadIssue, setLoadIssue] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [copiedLink, setCopiedLink] = useState(false);
  const [joining, setJoining] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState('');
  const closed = schedule?.status === 'closed';
  const ended = schedule?.status === 'ended';
  useEffect(() => {
    if (!joining) return;
    if (schedule?.status !== 'live') {
      setJoining(false);
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => {
      onNavigate?.(`/kelas/client?room=${encodeURIComponent(schedule.roomCode)}`);
    }, reduced ? 120 : 480);
    return () => clearTimeout(timer);
  }, [joining, schedule?.status, schedule?.roomCode, onNavigate]);
  const [reminder, setReminder] = useState('');
  const [reminderError, setReminderError] = useState('');

  // Interest modal state
  const [interestOpen, setInterestOpen] = useState(false);
  const [createAccount, setCreateAccount] = useState(true);
  const [intName, setIntName] = useState('');
  const [intPhone, setIntPhone] = useState('');
  const [intPin, setIntPin] = useState('');
  const [intComment, setIntComment] = useState('');
  const [intSource, setIntSource] = useState('');
  const [intSubmitting, setIntSubmitting] = useState(false);
  const [intError, setIntError] = useState('');
  const [intDone, setIntDone] = useState(false);
  const [alreadyJoinedName, setAlreadyJoinedName] = useState(() => {
    try {
      return localStorage.getItem(`bb_interest_${scheduleId}`) || '';
    } catch {
      return '';
    }
  });
  const [alreadyJoinedModalOpen, setAlreadyJoinedModalOpen] = useState(false);
  const [interestSuccessModalOpen, setInterestSuccessModalOpen] = useState(false);

  // Public comment state
  const [cmtName, setCmtName] = useState('');
  // Owner edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [editClassName, setEditClassName] = useState('');
  const [editTeacherName, setEditTeacherName] = useState('');
  const [editMaterial, setEditMaterial] = useState('');
  const [editMaxParticipants, setEditMaxParticipants] = useState('0');
  const [editDate, setEditDate] = useState('');
  const [editHour, setEditHour] = useState('07');
  const [editMinute, setEditMinute] = useState('00');
  const [editAmPm, setEditAmPm] = useState('PM');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');
  const [discordSending, setDiscordSending] = useState(false);
  const [discordStatus, setDiscordStatus] = useState('');

  const loadDetail = useCallback(async () => {
    if (!scheduleId) return;
    setLoading(true);
    setLoadIssue(null);
    try {
      const data = await fetchScheduleDetail(scheduleId);
      setSchedule(data);
      if (data?.myInterestName) {
        setAlreadyJoinedName(data.myInterestName);
        setIntDone(true);
        try {
          localStorage.setItem(`bb_interest_${scheduleId}`, data.myInterestName);
        } catch {
          // ignore
        }
      }
    } catch (err) {
      setLoadIssue(err.status === 404 ? 'missing' : 'unavailable');
    } finally {
      setLoading(false);
    }
  }, [scheduleId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hasSchedule = Boolean(schedule);
  useEffect(() => {
    if (!scheduleId || !hasSchedule || loadIssue) return;
    const poller = setInterval(() => {
      fetchScheduleDetail(scheduleId)
        .then((data) => {
          if (data) setSchedule(prev => prev?.id === data.id && prev.status === 'closed' && data.status !== 'closed' ? prev : data);
        })
        .catch(() => {});
    }, 3_000);
    return () => clearInterval(poller);
  }, [scheduleId, hasSchedule, loadIssue]);

  const handleReminder = async () => {
    setReminder('pending');
    setReminderError('');
    try {
      const subscription = await subscribeToPushNotifications();
      if (!subscription) {
        throw new Error(window.Notification?.permission === 'denied'
          ? 'Notifikasi diblokir. Izinkan notifikasi di pengaturan situs, lalu coba lagi.'
          : 'Izin notifikasi belum diberikan atau browser ini belum mendukung notifikasi.');
      }
      await registerScheduleReminder(scheduleId, subscription);
      setReminder('active');
    } catch {
      setReminder('');
      setReminderError('Pengingat gagal diaktifkan. Silakan coba lagi.');
    }
  };

  const handleCloseClass = async () => {
    if (!schedule?.canClose || closed || closing) return;
    setCloseError('');
    setClosing(true);
    try {
      const result = await updateScheduledClass(scheduleId, { status: 'closed' });
      if (result?.status !== 'closed') throw new Error('Status penutupan belum tersimpan.');
      setSchedule(prev => ({
        ...prev, status: result.status, canClose: false, commentsDisabled: true,
      }));
      setCloseOpen(false);
    } catch {
      setCloseError('Kelas belum berhasil ditutup. Coba lagi.');
    } finally {
      setClosing(false);
    }
  };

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
        source: intSource.trim(),
        hasAccount: createAccount,
        pushSubscription,
      });
      setSchedule((prev) =>
        prev ? { ...prev, interestedCount: res.interestedCount } : prev
      );
      const registeredName = res.existingName || intName.trim();
      setAlreadyJoinedName(registeredName);
      try {
        localStorage.setItem(`bb_interest_${scheduleId}`, registeredName);
      } catch {
        // ignore
      }
      setIntDone(true);
      setInterestOpen(false);
      if (res.alreadyRegistered) {
        setAlreadyJoinedModalOpen(true);
      } else {
        setInterestSuccessModalOpen(true);
      }
    } catch {
      setIntError('Gagal mengirim.');
    } finally {
      setIntSubmitting(false);
    }
  };

  const handleCommentPosted = (comment) => {
    setSchedule(prev => {
      if (!prev || prev.comments?.some(c => c.id === comment.id)) return prev;
      return { ...prev, comments: [...(prev.comments || []), comment].slice(-200) };
    });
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

  const openEditModal = () => {
    if (!schedule) return;
    setEditClassName(schedule.className || '');
    setEditTeacherName(schedule.teacherName || '');
    setEditMaterial(schedule.material || '');
    setEditMaxParticipants(String(schedule.maxParticipants || 0));
    const d = new Date(schedule.scheduledAt || Date.now());
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setEditDate(`${y}-${m}-${day}`);
    const h24 = d.getHours();
    const ap = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;
    setEditHour(String(h12).padStart(2, '0'));
    setEditMinute(String(Math.floor(d.getMinutes() / 15) * 15).padStart(2, '0'));
    setEditAmPm(ap);
    setEditError('');
    setEditOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (editSubmitting) return;
    setEditError('');
    let h24 = Number(editHour) % 12;
    if (editAmPm === 'PM') h24 += 12;
    const [yr, mo, dy] = String(editDate || '').split('-').map(Number);
    const targetDate = new Date(yr, (mo || 1) - 1, dy || 1, h24, Number(editMinute) || 0, 0, 0);
    if (Number.isNaN(targetDate.getTime()) || targetDate.getTime() < Date.now()) {
      setEditError('Waktu jadwal baru tidak boleh di masa lalu.');
      return;
    }
    setEditSubmitting(true);
    try {
      await updateScheduledClass(scheduleId, {
        className: editClassName.trim(),
        teacherName: editTeacherName.trim(),
        material: editMaterial.trim(),
        maxParticipants: Math.max(0, Math.floor(Number(editMaxParticipants) || 0)),
        scheduledAt: targetDate.getTime(),
      });
      await loadDetail();
      setEditOpen(false);
    } catch {
      setEditError('Gagal menyimpan perubahan jadwal.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDiscordAnnouncement = async () => {
    if (discordSending || !schedule?.isOwner) return;
    setDiscordSending(true);
    setDiscordStatus('');
    try {
      await sendScheduleDiscordAnnouncement(scheduleId);
      setDiscordStatus('Pengumuman terkirim ke Discord.');
    } catch {
      setDiscordStatus('Gagal mengirim pengumuman Discord.');
    } finally {
      setDiscordSending(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bb-bg-app)] pb-5 sm:pb-7">
      <header className="schedule-band flex items-center justify-between gap-3 pt-5 pb-3 sm:pt-7 sm:pb-4">
        <button
          type="button"
          onClick={() => onNavigate?.('/')}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          <img
            src="/logomark.svg"
            alt="Belajar Bareng"
            className="size-11 sm:size-12 object-contain shrink-0 select-none"
          />
          <span className="flex flex-col items-start gap-1 leading-tight text-[#121824]">
            <span className="text-[14px] sm:text-[19px] font-extrabold tracking-[0.02em]">BELAJAR BARENG</span>
            <span className="text-xs sm:text-[13px] font-semibold text-[#526075]">by Kavio Academy</span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigate?.('/kelas')}
          title="Portal Kelas"
          aria-label="Portal Kelas"
          className="size-11 sm:size-12 shrink-0 rounded-xl bg-white border border-[var(--bb-border)] text-[#121824] hover:bg-[#F1F5F9] inline-flex items-center justify-center cursor-pointer transition"
        >
          <HomeIcon size={22} />
        </button>
        {accountMenu}
        </div>
      </header>
      <nav className="schedule-band pb-4" aria-label="Navigasi jadwal">
        <a href="/jadwal"
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            onNavigate('/jadwal');
          }}
          className="schedule-back group relative inline-flex items-center gap-1 overflow-hidden rounded-full bg-[#0052FF] pl-3 pr-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0043D1] focus-visible:outline-offset-2">
          <ChevronLeft size={17} strokeWidth={2.4} className="motion-safe:transition-transform group-hover:-translate-x-0.5" />
          Lihat Jadwal Lainnya
        </a>
      </nav>

      <main className="w-full space-y-5 text-left schedule-detail">
        {loading ? (
          <div className="bg-white rounded-2xl p-6 border border-[var(--bb-border)] text-[13px] text-[#64748B]">
            Memuat detail kelas...
          </div>
        ) : loadIssue || !schedule ? (
          <section className="schedule-band pb-5">
            {loadIssue === 'unavailable' ? (
              <BeaverState title="Detail kelas belum bisa dimuat" action="Coba lagi" onAction={loadDetail} retry />
            ) : (
              <BeaverState title="Jadwal tidak ditemukan" action="Lihat jadwal"
                onAction={() => onNavigate?.('/jadwal')} />
            )}
          </section>
        ) : (
          <>
            <section className="schedule-band pb-5 sm:pb-7 space-y-4 text-left [overflow-wrap:anywhere]">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#0052FF]">
                    {closed ? 'Kelas Ditutup' : schedule.status === 'live' ? 'Sedang Berlangsung' : 'Kelas Terjadwal'}
                  </p>
                  <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-[-0.02em] text-[#121824]">
                    {schedule.className}
                  </h1>
                </div>
                <div className="shrink-0 space-y-1">
                  <p className="text-[11.5px] font-semibold text-[#526075]">Kode Kelas:</p>
                  <p className="text-[21px] sm:text-[24px] font-extrabold tracking-wide text-[#121824]">{schedule.roomCode}</p>
                </div>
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
                <div className="flex items-center gap-2.5">
                  <UsersIcon size={16} className="text-[#526075] shrink-0" />
                  <span>
                    Kapasitas:{' '}
                    <strong className="text-[#121824]">
                      {schedule.maxParticipants > 0
                        ? `${schedule.maxParticipants} Partisipan`
                        : 'Tidak terbatas'}
                    </strong>
                  </span>
                </div>
              </div>

              {Array.isArray(schedule.scheduleHistory) && schedule.scheduleHistory.length > 0 && (
                <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-[12px] text-[#92400E] space-y-1">
                  {schedule.scheduleHistory.slice(-2).map((h, idx) => (
                    <p key={idx}>
                      Jadwal diubah dari <strong>{formatScheduleDateTime(h.from)}</strong> ke{' '}
                      <strong>{formatScheduleDateTime(h.to)}</strong>
                    </p>
                  ))}
                </div>
              )}

              {!closed && <div className="schedule-actions grid grid-cols-4 gap-2.5 pt-2">
                {!schedule.isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      if (alreadyJoinedName) {
                        setAlreadyJoinedModalOpen(true);
                        return;
                      }
                      setIntError('');
                      setInterestOpen(true);
                    }}
                    className={`min-h-10 px-1 justify-center rounded-xl text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer transition ${
                      intDone || alreadyJoinedName
                        ? 'bg-[#ECFDF5] text-[#059669]'
                        : 'bg-[#0052FF] hover:bg-[#0043D1] text-white'
                    }`}
                  >
                    <BellIcon size={15} />
                    <span>Tertarik ({schedule.interestedCount || 0})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="min-h-10 px-1 justify-center rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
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
                  onClick={handleReminder}
                  disabled={!!reminder || schedule.status !== 'scheduled' || schedule.scheduledAt <= now}
                  className="min-h-10 px-1 justify-center rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  {reminder === 'active' ? <CheckIcon size={15} /> : <BellIcon size={15} />}
                  <span>{reminder === 'active' ? 'Pengingat Aktif' : reminder === 'pending' ? 'Mengaktifkan…' : 'Ingatkan Saya'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setParticipantsOpen(true)}
                  className="min-h-10 px-1 justify-center rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <UsersIcon size={15} />
                  <span>Lihat Partisipan</span>
                </button>

                {schedule.isOwner && (
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="min-h-10 px-1 justify-center rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <PencilIcon size={14} />
                    <span>Edit Jadwal</span>
                  </button>
                )}
                {schedule.isOwner && (
                  <button
                    type="button"
                    onClick={handleDiscordAnnouncement}
                    disabled={discordSending}
                    title="Kirim pengumuman ke Discord"
                    aria-label="Kirim pengumuman ke Discord"
                    className="min-h-10 px-1 justify-center rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#3949AB] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50 disabled:cursor-wait"
                  >
                    <img src="/discord.png" alt="" className="size-4 rounded-full object-cover" />
                    <span>{discordSending ? 'Mengirim…' : 'Discord'}</span>
                  </button>
                )}
                {schedule.canClose && (
                  <button type="button" onClick={() => { setCloseError(''); setCloseOpen(true); }}
                    className="min-h-10 px-3 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 text-[13px] font-bold cursor-pointer">
                    Tutup Kelas
                  </button>
                )}
              </div>}
              {!closed && reminderError && <p role="alert" className="text-xs text-[#DC2626]">{reminderError}</p>}
              {!closed && discordStatus && (
                <p role="status" className={`text-xs ${discordStatus.startsWith('Pengumuman') ? 'text-[#059669]' : 'text-[#DC2626]'}`}>
                  {discordStatus}
                </p>
              )}
            </section>

            {schedule.isOwner && (ended || closed) && schedule.analytics && (
              <section className="schedule-band space-y-3 text-left">
                <div>
                  <h2 className="text-[15px] font-bold text-[#121824]">Analitik Kelas</h2>
                  <p className="text-[12px] text-[#64748B]">Ringkasan sesi dan tanggapan peserta.</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ['Total peserta', schedule.analytics.participantCount || 0],
                    ['Puncak hadir', schedule.analytics.peakParticipants || 0],
                    ['Rating', schedule.analytics.ratingCount ? `${schedule.analytics.averageRating}/5` : 'Belum ada'],
                    ['Durasi', formatDuration(schedule.analytics.durationSec)],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-[#F4F7FA] px-3 py-3">
                      <p className="text-[11px] text-[#64748B]">{label}</p>
                      <p className="mt-1 text-[16px] font-extrabold text-[#121824]">{value}</p>
                    </div>
                  ))}
                </div>
                {schedule.analytics.feedback?.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-[12px] font-bold text-[#475569]">Feedback peserta</p>
                    {schedule.analytics.feedback.slice().reverse().map((entry, index) => (
                      <div key={`${entry.createdAt || 'feedback'}-${index}`} className="rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <strong className="text-[#121824]">{entry.rating ? `${entry.rating}/5` : 'Tanpa rating'}</strong>
                          <time className="text-[#64748B]">{entry.createdAt ? commentTime.format(entry.createdAt) : ''}</time>
                        </div>
                        {entry.feedback && <p className="mt-1 text-[13px] text-[#334155]">{entry.feedback}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Primary Join CTA & Live Countdown */}
            <div className="schedule-join space-y-2 text-center">
              <button
                type="button"
                disabled={schedule.status !== 'live'}
                aria-busy={joining}
                onClick={() => setJoining(true)}
                className={`w-full h-12 rounded-2xl text-white text-[15px] font-extrabold tracking-wide inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed shadow-[0_10px_26px_rgba(0,82,255,0.22)] ${
                  ended || closed
                    ? 'bg-[#94A3B8] disabled:opacity-100 shadow-none'
                    : 'bg-[#0052FF] hover:bg-[#0043D1] disabled:opacity-45'
                }`}
              >
                <span>{closed ? 'KELAS DITUTUP' : ended ? 'KELAS BERAKHIR' : joining ? 'MEMBUKA KELAS…' : 'MASUK KELAS'}</span>
                {!ended && !closed && <ArrowRightIcon size={17} />}
              </button>
              <p className="text-[13px] font-semibold text-[#475569] font-sans">
                {schedule.status === 'live'
                  ? 'Kelas sudah dimulai! Klik tombol di atas untuk langsung masuk.'
                  : closed
                    ? 'Pemilik jadwal telah menutup kelas ini.'
                    : ended
                      ? 'Kelas ini sudah berakhir.'
                      : `Kelas dimulai dalam: ${formatCountdownParts(schedule.scheduledAt, now)}`}
              </p>
            </div>

            {/* Public Anonymous Comments */}
            {!closed && <section className="schedule-band py-5 sm:py-6 space-y-4 text-left">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-bold text-[#121824]">
                  Komentar Publik ({(schedule.comments || []).length})
                </h2>
              </div>

              {!schedule.commentsDisabled ? (
                <CommentForm scheduleId={scheduleId} name={cmtName} setName={setCmtName} onPost={handleCommentPosted} />
              ) : (
                <p className="text-[12.5px] text-[#64748B]">
                  Komentar dinonaktifkan oleh pengajar.
                </p>
              )}

              <div className="space-y-2 pt-1">
                {(schedule.comments || []).length === 0 ? (
                  <BeaverState compact title="Belum ada komentar"
                    description={schedule.commentsDisabled ? undefined : 'Jadilah yang pertama bertanya.'} />
                ) : (
                  <CommentThread scheduleId={scheduleId} comments={schedule.comments} isOwner={schedule.isOwner}
                    onLike={(id, result) => setSchedule(prev => prev && ({
                      ...prev, comments: prev.comments.map(c => c.id === id ? { ...c, ...result } : c),
                    }))}
                    disabled={schedule.commentsDisabled} onDelete={handleDeleteComment}
                    name={cmtName} setName={setCmtName} onPost={handleCommentPosted} />
                )}
              </div>
            </section>}
          </>
        )}
      </main>

      {closeOpen && !closed && schedule?.canClose && (
        <dialog ref={node => { if (node && !node.open) node.showModal(); }}
          aria-labelledby="close-class-title" onCancel={event => {
            if (closing) event.preventDefault();
            else setCloseOpen(false);
          }}
          className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-2xl bg-white p-6 text-left text-[#121824] shadow-xl backdrop:bg-black/40">
          <h2 id="close-class-title" className="text-lg font-extrabold">Tutup kelas terjadwal?</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#526075]">
            Peserta tidak bisa masuk lagi. Jika kelas sedang berjalan, sesi akan ditutup untuk semua.
          </p>
          {closeError && <p role="alert" className="mt-3 text-sm text-red-700">{closeError}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={handleCloseClass} disabled={closing}
              className="min-h-10 rounded-xl bg-red-700 px-4 text-sm font-bold text-white disabled:opacity-60">
              {closing ? 'Menutup…' : 'Tutup Kelas'}
            </button>
            <button type="button" autoFocus onClick={() => setCloseOpen(false)} disabled={closing}
              className="min-h-10 rounded-xl bg-[#F4F7FA] px-4 text-sm font-bold disabled:opacity-60">
              Batal
            </button>
          </div>
        </dialog>
      )}

      {/* Lihat Partisipan Large Dialog */}
      {!closed && participantsOpen && schedule && (
        <div
          onClick={() => setParticipantsOpen(false)}
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-[600px] max-h-[82vh] flex flex-col overflow-hidden shadow-[0_24px_64px_rgba(18,24,36,0.24)] text-left"
          >
            <div className="px-6 py-4 border-b border-[var(--bb-border)] flex items-center justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-[17px] font-bold text-[#121824]">
                  Daftar Peserta Tertarik ({(schedule.interested || []).length})
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  {schedule.className} • Kode {schedule.roomCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setParticipantsOpen(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-lg text-[#526075] hover:bg-[#F3F5F8] inline-flex items-center justify-center cursor-pointer"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-2.5">
              {(schedule.interested || []).length === 0 ? (
                <p className="text-[13px] text-[#64748B] py-6 text-center">
                  Belum ada yang menekan Tertarik.
                </p>
              ) : (
                (schedule.interested || []).map((p, idx) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-[#F8FAFC] border border-[var(--bb-border)] px-4 py-3 text-[13px] flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#121824]">
                        {schedule.isOwner
                          ? `${idx + 1}. ${p.name}`
                          : `Peserta #${idx + 1}`}
                      </span>
                      {schedule.isOwner && (
                        <span className="text-[11.5px] font-semibold text-[#526075]">
                          {p.hasAccount ? 'Akun Sementara' : 'Tanpa Akun'}
                          {p.phone ? ` • ${p.phone}` : ''}
                        </span>
                      )}
                    </div>
                    {schedule.isOwner && p.source && (
                      <p className="text-[12px] text-[#0052FF] font-medium">
                        Tahu dari: {p.source}
                      </p>
                    )}
                    {p.comment && (
                      <p className="text-[12.5px] text-[#475569]">{p.comment}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Owner Edit Modal */}
      {!closed && editOpen && (
        <div
          onClick={() => setEditOpen(false)}
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-[420px] p-5 space-y-4 shadow-[0_20px_60px_rgba(18,24,36,0.22)] text-left max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold text-[#121824]">Edit Jadwal Kelas</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-lg text-[#526075] hover:bg-[#F3F5F8] inline-flex items-center justify-center cursor-pointer"
              >
                <XIcon size={15} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3 text-left">
              <div>
                <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                  Kode Kelas (Tidak dapat diubah)
                </label>
                <input
                  type="text"
                  disabled
                  value={schedule?.roomCode || ''}
                  className="bb-input h-10 px-3 font-mono font-bold text-[13px] text-left opacity-60 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                  Nama Kelas / Room
                </label>
                <input
                  type="text"
                  required
                  value={editClassName}
                  onChange={(e) => setEditClassName(e.target.value)}
                  className="bb-input h-10 px-3 text-[13px] text-left"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                  Nama Pengajar
                </label>
                <input
                  type="text"
                  required
                  value={editTeacherName}
                  onChange={(e) => setEditTeacherName(e.target.value)}
                  className="bb-input h-10 px-3 text-[13px] text-left"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                  Materi
                </label>
                <input
                  type="text"
                  value={editMaterial}
                  onChange={(e) => setEditMaterial(e.target.value)}
                  className="bb-input h-10 px-3 text-[13px] text-left"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                  Kapasitas Maksimal (0 = Tidak terbatas)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editMaxParticipants}
                  onChange={(e) => setEditMaxParticipants(e.target.value)}
                  className="bb-input h-10 px-3 text-[13px] text-left"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                  Tanggal
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="bb-input h-10 px-3 text-[13px] text-left"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#526075] mb-1 text-left">
                  Jam (AM / PM)
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={editHour}
                    onChange={(e) => setEditHour(e.target.value)}
                    className="bb-input h-10 px-2.5 text-[13px] font-mono font-semibold flex-1 min-w-0"
                  >
                    {['01','02','03','04','05','06','07','08','09','10','11','12'].map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                  <span className="font-mono font-bold text-[#526075]">:</span>
                  <select
                    value={editMinute}
                    onChange={(e) => setEditMinute(e.target.value)}
                    className="bb-input h-10 px-2.5 text-[13px] font-mono font-semibold flex-1 min-w-0"
                  >
                    {['00','15','30','45'].map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <div className="flex rounded-xl bg-[#F4F7FA] p-0.5 shrink-0">
                    {['AM', 'PM'].map((ap) => (
                      <button
                        key={ap}
                        type="button"
                        onClick={() => setEditAmPm(ap)}
                        className={`h-8 px-2.5 rounded-lg text-[12px] font-bold cursor-pointer transition ${
                          editAmPm === ap ? 'bg-[#121824] text-white' : 'text-[#526075]'
                        }`}
                      >
                        {ap}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {editError && <p className="text-[12px] text-[#EF4444]">{editError}</p>}
              <button
                type="submit"
                disabled={editSubmitting}
                className="bb-btn-primary w-full h-10 text-[13px] font-bold"
              >
                {editSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </form>
          </div>
        </div>
      )}

      {!closed && interestSuccessModalOpen && (
        <dialog
          ref={node => { if (node && !node.open) node.showModal(); }}
          aria-labelledby="interest-success-title"
          onClose={() => setInterestSuccessModalOpen(false)}
          onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
          className="m-auto w-[calc(100%-2rem)] max-w-[380px] rounded-2xl bg-white shadow-xl backdrop:bg-black/35 backdrop:backdrop-blur-sm"
        >
          <div className="p-5 space-y-4 text-left">
            <div className="space-y-2">
              <h2 id="interest-success-title" className="text-[17px] font-extrabold text-[#121824]">
                Minatmu sudah tercatat!
              </h2>
              <p className="text-[13px] text-[#475569] leading-relaxed">
                Yuk, gabung komunitas belajar untuk diskusi bareng teman-teman. Ikuti juga saluran WhatsApp resmi Kavio Academy untuk info kelas terbaru.
              </p>
            </div>
            <div className="grid gap-2">
              {whatsappLinks.map(({ title, action, url }) => (
                <a key={title} href={url} target="_blank" rel="noopener noreferrer"
                  aria-label={action + ' WhatsApp'}
                  className="flex items-center gap-3 min-h-12 px-3 rounded-xl bg-[#F4F7FA] hover:bg-[#E5EEFF] text-[#121824] text-sm font-bold transition-colors">
                  <img src="/whatsapp.svg" alt="" className="size-6" />
                  <span className="flex-1">{action}</span>
                  <ArrowRightIcon size={15} />
                </a>
              ))}
            </div>
            <form method="dialog">
              <button type="submit" className="bb-btn-primary w-full h-11 text-sm font-bold">Selesai</button>
            </form>
          </div>
        </dialog>
      )}

      {/* Already Joined Dialog */}
      {!closed && alreadyJoinedModalOpen && (
        <div
          onClick={() => setAlreadyJoinedModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-[360px] p-5 space-y-4 shadow-[0_20px_60px_rgba(18,24,36,0.22)] text-left"
          >
            <div className="space-y-1.5">
              <h2 className="text-[16px] font-bold text-[#121824]">Sudah Terdaftar</h2>
              <p className="text-[13.5px] text-[#334155]">
                Kamu sudah bergabung sebagai <strong className="text-[#121824]">{alreadyJoinedName}</strong>.
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setAlreadyJoinedModalOpen(false)}
                className="bb-btn-primary h-9 px-4 text-[13px] font-bold"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tertarik Modal */}
      {!closed && interestOpen && (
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
                  Dari mana kamu tahu soal kelas ini? (Opsional)
                </label>
                <input
                  type="text"
                  value={intSource}
                  onChange={(e) => setIntSource(e.target.value)}
                  placeholder="Contoh: Threads, Instagram, Teman, Grup WA"
                  className="bb-input h-10 px-3 text-[13px] text-left"
                />
              </div>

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
