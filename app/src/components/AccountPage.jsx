import { useState } from 'react';
import { ArrowLeft, Pencil } from 'lucide-react';
import { saveProfileName } from '../lib/authClient';
import { AccountAvatar } from './AccountMenu';

const titles = { account: 'Akun Saya', subscription: 'Kelola Langganan', settings: 'Pengaturan Akun' };
const subscriptionDate = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric',
});

export default function AccountPage({ mode, user, accountMenu, onNavigate, onUserChange }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const pro = user?.plan === 'pro';
  const expiry = Number(user?.expiresAt);
  const until = pro && expiry > 0 && Number.isFinite(expiry) ? subscriptionDate.format(expiry) : null;

  async function save(event) {
    event.preventDefault();
    const name = draft.trim();
    if (!name || saving) return;
    setSaving(true);
    setMessage('');
    try {
      const updated = await saveProfileName(name);
      onUserChange(updated);
      setEditing(false);
      setFailed(false);
      setMessage('Nama tersimpan.');
    } catch (error) {
      setFailed(true);
      setMessage(error.status === 401 ? 'Sesi berakhir. Masuk kembali untuk menyimpan nama.' : 'Nama belum tersimpan. Coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#F4F7FA] text-[#121824]">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5 sm:px-8">
        <button type="button" className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-bold text-[#0052FF]"
          onClick={() => onNavigate(mode === 'account' ? '/' : '/akun')}>
          <ArrowLeft size={17} />{mode === 'account' ? 'Beranda' : 'Akun Saya'}
        </button>
        {accountMenu}
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-12 pt-2 sm:px-8">
        <h1 className="mb-5 text-3xl font-extrabold tracking-tight">{titles[mode]}</h1>
        {!user ? (
          <section className="rounded-2xl bg-white p-5 sm:p-7">
            <p className="text-sm text-[#526075]">Masuk untuk melihat profil dan langgananmu.</p>
            <button type="button" className="bb-btn-primary mt-4 min-h-10 px-4 text-sm"
              onClick={() => onNavigate('/kelas/server')}>Masuk Akun</button>
          </section>
        ) : (
          <div className="space-y-4">
            {mode !== 'subscription' && (
              <section aria-label="Profil" className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-7">
                <AccountAvatar user={user} size="size-14" />
                <div>
                  <p className="text-xs font-semibold text-[#526075]">Nama</p>
                  {!editing ? (
                    <div className="flex items-center gap-2">
                      <p className="min-w-0 break-words text-lg font-bold">{user.name}</p>
                      <button type="button" aria-label="Edit nama"
                        className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-[#0052FF] hover:bg-[#EEF4FF]"
                        onClick={() => { setDraft(user.name || ''); setMessage(''); setEditing(true); }}>
                        <Pencil size={16} />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={save} className="mt-2 flex flex-wrap items-center gap-2">
                      <input aria-label="Nama" className="bb-input min-h-10 max-w-[290px] px-3 text-sm" autoFocus
                        required maxLength={60} value={draft} onChange={event => setDraft(event.target.value)} disabled={saving} />
                      <button type="submit" disabled={!draft.trim() || saving} className="bb-btn-primary min-h-10 px-3 text-sm disabled:opacity-50">
                        {saving ? 'Menyimpan…' : 'Simpan'}
                      </button>
                      <button type="button" disabled={saving} onClick={() => { setEditing(false); setMessage(''); }}
                        className="min-h-10 cursor-pointer px-2 text-sm font-semibold text-[#526075]">Batal</button>
                    </form>
                  )}
                  {message && <p role="status" className={`mt-2 text-sm ${failed ? 'text-red-700' : 'text-[#047857]'}`}>{message}</p>}
                </div>
                <div className="border-t border-[#EEF2F7] pt-4">
                  <p className="text-xs font-semibold text-[#526075]">Email</p>
                  <p className="mt-1 break-all font-semibold">{user.email}</p>
                </div>
              </section>
            )}
            {mode !== 'settings' && (
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-7">
                <h2 className="text-sm font-semibold text-[#526075]">Langganan Saya</h2>
                <p className="mt-1 text-lg font-extrabold">{pro ? 'Belajar Bareng Pro' : 'Belajar Bareng Free'}</p>
                <p className="mt-1 text-sm text-[#526075]">
                  {until ? `Aktif hingga ${until}` : pro ? 'Aktif tanpa tanggal berakhir' : 'Paket gratis'}
                </p>
                {mode === 'subscription' ? (
                  <a href="/#kontak" className="bb-btn-primary mt-4 inline-flex min-h-10 px-4 text-sm">Hubungi Admin</a>
                ) : (
                  <button type="button" className="mt-4 min-h-10 cursor-pointer text-sm font-bold text-[#0052FF]"
                    onClick={() => onNavigate('/akun/langganan')}>Kelola Langganan</button>
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
