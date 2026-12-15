import { useCallback, useEffect, useState } from 'react';
import { fetchAdminOverview, updateAdminUser } from '../lib/authClient';
import GoogleSignInButton from './GoogleSignInButton';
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [manualEmail, setManualEmail] = useState('');
  const [manualDays, setManualDays] = useState(30);
  const [busyEmail, setBusyEmail] = useState('');

  const loadOverview = useCallback(async () => {
    if (!authUser || authUser.role !== 'admin') return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminOverview();
      setStats(data.stats || null);
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch (err) {
      setError(err?.message || 'Gagal memuat data admin.');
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
    } catch (err) {
      setError(err?.message || 'Gagal memperbarui akun.');
    } finally {
      setBusyEmail('');
    }
  };

  const handleManualAdd = async (e) => {
    e.preventDefault();
    const clean = manualEmail.trim().toLowerCase();
    if (!clean) return;
    await handleAction({
      email: clean,
      plan: 'pro',
      status: 'active',
      addDays: Number(manualDays) || 30,
    });
    setManualEmail('');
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
          <GoogleSignInButton onSuccess={onAuthChange} onError={setError} />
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
              onClick={() => onNavigate?.('/bbserver')}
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
            onClick={() => onNavigate?.('/bbserver')}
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

        {/* Manual Activation Form */}
        <form
          onSubmit={handleManualAdd}
          className="bg-white rounded-2xl p-4 shadow-[0_4px_16px_rgba(18,24,36,0.04)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            type="email"
            required
            value={manualEmail}
            onChange={(e) => setManualEmail(e.target.value)}
            placeholder="Aktivasi manual email pengajar (mis. tutor@gmail.com)"
            className="bb-input h-10 px-3.5 text-[13px] flex-1"
          />
          <div className="flex items-center gap-1.5 bg-[#F3F5F8] p-1 rounded-xl shrink-0">
            {[
              { d: 7, label: '7 Hari' },
              { d: 30, label: '30 Hari' },
              { d: 365, label: '1 Tahun' },
            ].map((opt) => (
              <button
                key={opt.d}
                type="button"
                onClick={() => setManualDays(opt.d)}
                className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold cursor-pointer transition ${
                  manualDays === opt.d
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
            disabled={!manualEmail.trim() || Boolean(busyEmail)}
            className="bb-btn-primary h-10 px-4 text-[13px] shrink-0"
          >
            <PlusIcon size={15} />
            <span>Aktifkan Pro</span>
          </button>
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
            <div className="p-8 text-center text-[13px] text-[#64748B]">
              Tidak ada pengajar yang cocok.
            </div>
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
      </main>
    </div>
  );
}
