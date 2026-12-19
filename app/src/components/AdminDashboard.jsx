import BeaverState from './BeaverState';
import { usePageLoading } from './PageTransition';
import { useCallback, useEffect, useState } from 'react';
import { fetchAdminOverview, updateAdminUser } from '../lib/authClient';
import TeacherLoginForm from './TeacherLoginForm';
import { ArrowRightIcon, LogOutIcon, PlusIcon, UsersIcon } from './icons';

function formatDateId(ts) {
  if (!ts) return 'Selamanya';
  try {
    return new Date(ts).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
}

export default function AdminDashboard({
  authUser,
  onAuthChange,
  onLogout,
  onNavigate,
}) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  usePageLoading(loading && authUser?.role === 'admin');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [manualEmail, setManualEmail] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualPassword, setManualPassword] = useState('');
  const [manualPlanChoice, setManualPlanChoice] = useState('pro-30');
  const [resetEmail, setResetEmail] = useState(null);
  const [resetPasswordDraft, setResetPasswordDraft] = useState('');
  const [busyEmail, setBusyEmail] = useState('');

  const loadOverview = useCallback(async () => {
    if (!authUser || authUser.role !== 'admin') return;
    setLoading(true);
    setLoadFailed(false);
    try {
      const data = await fetchAdminOverview();
      setStats(data.stats || null);
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [authUser]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleAction = async (payload) => {
    setBusyEmail(payload.email);
    setError('');
    try {
      await updateAdminUser(payload);
      await loadOverview();
    } catch {
      setError('Perubahan akun belum tersimpan. Coba lagi.');
    } finally {
      setBusyEmail('');
    }
  };

  const handleManualAdd = async (e) => {
    e.preventDefault();
    const raw = manualEmail.trim().toLowerCase();
    if (!raw || manualPassword.trim().length < 6) return;
    const fullEmail = raw.includes('@') ? raw : `${raw}@kavio.id`;
    const isFree = manualPlanChoice === 'free';
    const addDays =
      manualPlanChoice === 'pro-7'
        ? 7
        : manualPlanChoice === 'pro-30'
        ? 30
        : manualPlanChoice === 'pro-365'
        ? 365
        : undefined;
    await handleAction({
      email: fullEmail,
      name: manualName.trim() || fullEmail.split('@')[0],
      password: manualPassword.trim(),
      plan: isFree ? 'free' : 'pro',
      status: 'active',
      ...(addDays ? { addDays } : { expiresAt: null }),
    });
    setManualEmail('');
    setManualName('');
    setManualPassword('');
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!resetEmail || resetPasswordDraft.trim().length < 6) return;
    await handleAction({
      email: resetEmail,
      password: resetPasswordDraft.trim(),
    });
    setResetEmail(null);
    setResetPasswordDraft('');
  };

  if (!authUser) {
    return (
      <div className="min-h-screen w-full bg-[#F4F7FA] flex items-center justify-center p-6">
        <div className="w-full max-w-[380px] space-y-6 text-center">
          <div className="flex flex-col items-center space-y-2">
            <img src="/logo-full.svg" alt="Belajar Bareng" className="h-24 w-auto object-contain" />
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#526075]">
              Admin — Manajemen Langganan
            </p>
          </div>
          {error && (
            <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-[#DC2626]">
              {error}
            </div>
          )}
          <div className="bg-white rounded-3xl p-5 shadow-[0_10px_30px_rgba(18,24,36,0.06)]">
            <TeacherLoginForm onSuccess={onAuthChange} onError={setError} />
          </div>
          <button
            type="button"
            onClick={() => onNavigate?.('/')}
            className="text-[12.5px] font-semibold text-[#526075] hover:text-[#121824] cursor-pointer"
          >
            ← Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  if (authUser.role !== 'admin') {
    return (
      <div className="min-h-screen w-full bg-[#F4F7FA] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl p-6 max-w-[380px] w-full text-center space-y-4 shadow-[0_14px_40px_rgba(18,24,36,0.10)]">
          <h1 className="text-[18px] font-bold text-[#121824]">Akses Khusus Admin</h1>
          <p className="text-[13px] text-[#64748B] leading-relaxed">
            Akun <strong className="text-[#121824]">{authUser.email}</strong> terdaftar sebagai pengajar biasa.
          </p>
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas/server')}
              className="bb-btn-primary h-10 text-[13px]"
            >
              <span>Buka Halaman Guru</span>
              <ArrowRightIcon size={15} />
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="h-10 rounded-xl bg-[#F3F5F8] text-[13px] font-semibold text-[#526075] hover:text-[#121824] cursor-pointer"
            >
              Keluar Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (filter === 'pro' && !(u.plan === 'pro' && u.status === 'active')) return false;
    if (filter === 'free' && !(u.plan === 'free' && u.status === 'active')) return false;
    if (filter === 'suspended' && u.status !== 'suspended') return false;
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      (u.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen w-full bg-[#F4F7FA] text-[#121824]">
      {/* Top Bar */}
      <header className="h-14 px-4 sm:px-6 bg-white flex items-center justify-between gap-3 sticky top-0 z-20 shadow-[0_1px_0_rgba(18,24,36,0.06)]">
        <div className="flex items-center gap-3 min-w-0">
          <img src="/logomark.svg" alt="Belajar Bareng" className="w-8 h-8 object-contain" />
          <div className="min-w-0">
            <p className="text-[14px] font-extrabold leading-none truncate">
              Kavio <span className="text-[#0052FF]">Admin</span>
            </p>
            <p className="text-[11px] text-[#64748B] truncate mt-0.5">{authUser.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate?.('/kelas/server')}
            className="h-9 px-3 rounded-xl bg-[#EEF4FF] text-[#0052FF] text-[12px] font-semibold cursor-pointer hover:bg-[#DCE8FF] transition"
          >
            Buka Kelas
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="Keluar Akun"
            className="w-9 h-9 rounded-xl bg-[#F3F5F8] text-[#526075] hover:text-[#121824] flex items-center justify-center cursor-pointer transition"
          >
            <LogOutIcon size={16} />
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        {error && (
          <div className="rounded-2xl bg-red-50 px-4 py-3 text-[13px] font-medium text-[#DC2626]">
            {error}
          </div>
        )}

        {loading && !stats ? (
          <p role="status" className="text-sm text-[#475569]">Memuat data pengajar…</p>
        ) : loadFailed ? (
          <BeaverState title="Data pengajar belum bisa dimuat" action="Coba lagi" onAction={loadOverview} retry />
        ) : (<>
        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total Pengajar', value: stats?.totalUsers ?? 0 },
            { label: 'Pro Aktif', value: stats?.proUsers ?? 0, accent: 'text-[#0052FF]' },
            { label: 'Paket Free', value: stats?.freeUsers ?? 0 },
            { label: 'Kelas Live', value: stats?.activeRooms ?? 0, accent: 'text-[#059669]' },
            { label: 'Siswa Online', value: stats?.totalStudents ?? 0 },
          ].map((c) => (
            <div
              key={c.label}
              className="bg-white rounded-2xl p-4 shadow-[0_4px_16px_rgba(18,24,36,0.04)]"
            >
              <p className="text-[11.5px] font-semibold text-[#64748B]">{c.label}</p>
              <p className={`text-[24px] font-extrabold mt-1 tabular-nums ${c.accent || 'text-[#121824]'}`}>
                {c.value}
              </p>
            </div>
          ))}
        </div>

        {/* Create @kavio.id Teacher Account Form */}
        <form
          onSubmit={handleManualAdd}
          className="bg-white rounded-2xl p-4 shadow-[0_4px_16px_rgba(18,24,36,0.04)] space-y-3"
        >
          <p className="text-[13px] font-bold text-[#121824]">
            Buat Akun Pengajar (@kavio.id)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={manualEmail}
              onChange={(e) => setManualEmail(e.target.value)}
              placeholder="Username / email (cth: aldi → aldi@kavio.id)"
              className="bb-input h-10 px-3 text-[13px]"
            />
            <input
              type="text"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Nama pengajar (cth: Kak Aldi)"
              className="bb-input h-10 px-3 text-[13px]"
            />
            <input
              type="text"
              required
              minLength={6}
              value={manualPassword}
              onChange={(e) => setManualPassword(e.target.value)}
              placeholder="Password (min. 6 karakter)"
              className="bb-input h-10 px-3 text-[13px]"
            />
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 bg-[#F3F5F8] p-1 rounded-xl flex-wrap">
              {[
                { id: 'free', label: 'Free' },
                { id: 'pro-7', label: 'Pro 7 Hari' },
                { id: 'pro-30', label: 'Pro 30 Hari' },
                { id: 'pro-365', label: 'Pro 1 Tahun' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setManualPlanChoice(opt.id)}
                  className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold cursor-pointer transition ${
                    manualPlanChoice === opt.id
                      ? 'bg-white text-[#121824] shadow-sm'
                      : 'text-[#526075]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={!manualEmail.trim() || manualPassword.trim().length < 6 || Boolean(busyEmail)}
              className="bb-btn-primary h-10 px-4 text-[13px] shrink-0"
            >
              <PlusIcon size={15} />
              <span>Buat Akun</span>
            </button>
          </div>
        </form>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email pengajar..."
            className="bb-input h-10 px-3.5 text-[13px] sm:max-w-[320px] bg-white"
          />
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl shadow-[0_2px_8px_rgba(18,24,36,0.04)]">
            {[
              { id: 'all', label: 'Semua' },
              { id: 'pro', label: 'Pro' },
              { id: 'free', label: 'Free' },
              { id: 'suspended', label: 'Suspended' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`h-8 px-3 rounded-lg text-[12px] font-semibold cursor-pointer transition ${
                  filter === tab.id
                    ? 'bg-[#0052FF] text-white'
                    : 'text-[#526075] hover:text-[#121824]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Users List */}
        <div className="bg-white rounded-2xl shadow-[0_4px_16px_rgba(18,24,36,0.04)] overflow-hidden divide-y divide-black/5">
          {loading && users.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-[#64748B]">Memuat data...</div>
          ) : filteredUsers.length === 0 ? (
            <BeaverState compact title={users.length ? 'Tidak ada pengajar yang cocok' : 'Belum ada akun pengajar'}
              action={users.length ? 'Reset filter' : undefined}
              onAction={() => { setSearch(''); setFilter('all'); }} />
          ) : (
            filteredUsers.map((u) => {
              const isBusy = busyEmail === u.email;
              const isPro = u.plan === 'pro';
              const isSuspended = u.status === 'suspended';
              return (
                <div
                  key={u.email}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {u.picture ? (
                      <img
                        src={u.picture}
                        alt={u.name}
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#EEF4FF] text-[#0052FF] flex items-center justify-center font-bold text-[14px] shrink-0">
                        {(u.name || u.email)[0]?.toUpperCase() || <UsersIcon size={16} />}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-[13.5px] font-bold text-[#121824] truncate">
                          {u.name}
                        </p>
                        <span
                          className={`text-[10.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            isSuspended
                              ? 'bg-red-100 text-[#DC2626]'
                              : isPro
                              ? 'bg-[#EEF4FF] text-[#0052FF]'
                              : 'bg-[#F1F5F9] text-[#475569]'
                          }`}
                        >
                          {isSuspended ? 'Suspended' : isPro ? 'PRO' : 'FREE'}
                        </span>
                        {u.role === 'admin' && (
                          <span className="text-[10.5px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669]">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-[#64748B] truncate">{u.email}</p>
                      {isPro && (
                        <p className="text-[11px] text-[#0052FF] font-medium mt-0.5">
                          Aktif hingga: {formatDateId(u.expiresAt)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleAction({ email: u.email, plan: 'pro', status: 'active', addDays: 30 })
                      }
                      className="h-8 px-2.5 rounded-lg bg-[#EEF4FF] text-[#0052FF] text-[11.5px] font-semibold hover:bg-[#DCE8FF] cursor-pointer disabled:opacity-50"
                    >
                      +30 Hari
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleAction({ email: u.email, plan: 'pro', status: 'active', addDays: 365 })
                      }
                      className="h-8 px-2.5 rounded-lg bg-[#EEF4FF] text-[#0052FF] text-[11.5px] font-semibold hover:bg-[#DCE8FF] cursor-pointer disabled:opacity-50"
                    >
                      +1 Tahun
                    </button>
                    {isPro && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleAction({ email: u.email, plan: 'free', expiresAt: null })
                        }
                        className="h-8 px-2.5 rounded-lg bg-[#F3F5F8] text-[#475569] text-[11.5px] font-semibold hover:bg-[#E2E8F0] cursor-pointer disabled:opacity-50"
                      >
                        Set Free
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setResetEmail(u.email);
                        setResetPasswordDraft('');
                      }}
                      className="h-8 px-2.5 rounded-lg bg-[#F3F5F8] text-[#121824] text-[11.5px] font-semibold hover:bg-[#E2E8F0] cursor-pointer disabled:opacity-50"
                    >
                      Reset PW
                    </button>
                    {u.email !== authUser.email && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleAction({
                            email: u.email,
                            status: isSuspended ? 'active' : 'suspended',
                          })
                        }
                        className={`h-8 px-2.5 rounded-lg text-[11.5px] font-semibold cursor-pointer disabled:opacity-50 ${
                          isSuspended
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : 'bg-red-50 text-[#DC2626] hover:bg-red-100'
                        }`}
                      >
                        {isSuspended ? 'Aktifkan' : 'Suspend'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
        </>)}
      </main>

      {/* Reset Password Dialog */}
      {resetEmail && (
        <div
          onClick={() => setResetEmail(null)}
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleResetPasswordSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-[360px] p-6 space-y-4 shadow-[0_20px_60px_rgba(18,24,36,0.22)]"
          >
            <div>
              <h2 className="text-[16px] font-bold text-[#121824]">Reset Password</h2>
              <p className="text-[12.5px] text-[#64748B] mt-0.5 truncate">{resetEmail}</p>
            </div>
            <input
              type="text"
              required
              minLength={6}
              autoFocus
              value={resetPasswordDraft}
              onChange={(e) => setResetPasswordDraft(e.target.value)}
              placeholder="Password baru (min. 6 karakter)"
              className="bb-input h-10 px-3 text-[13px]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetEmail(null)}
                className="h-9 px-4 rounded-xl bg-[#F3F5F8] text-[12.5px] font-semibold text-[#526075] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={resetPasswordDraft.trim().length < 6 || Boolean(busyEmail)}
                className="bb-btn-primary h-9 px-4 text-[12.5px]"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
