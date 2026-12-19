import { useEffect, useId, useRef, useState } from 'react';
import { CreditCard, LogIn, LogOut, Settings, UserRound } from 'lucide-react';

export function AccountAvatar({ user, size = 'size-9' }) {
  const [failedPicture, setFailedPicture] = useState('');
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full p-[2px] ${size} ${user?.plan === 'pro'
      ? 'bg-gradient-to-br from-[#00D2FF] via-[#0052FF] to-[#15399A]' : 'bg-[#DCE5F4]'}`}>
      <span className="grid size-full place-items-center overflow-hidden rounded-full bg-white text-[#0052FF]">
        {user?.picture && user.picture !== failedPicture
          ? <img src={user.picture} alt="" className="size-full object-cover" onError={() => setFailedPicture(user.picture)} />
          : <UserRound size={17} aria-hidden="true" />}
      </span>
    </span>
  );
}

const profileLinks = [
  { label: 'Akun Saya', href: '/akun', Icon: UserRound },
  { label: 'Kelola Langganan', href: '/akun/langganan', Icon: CreditCard },
  { label: 'Pengaturan Akun', href: '/akun/pengaturan', Icon: Settings },
];
const signIn = { label: 'Masuk Akun', href: '/kelas/server', Icon: LogIn };

export default function AccountMenu({ user, onNavigate, onLogout, inClass = false }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const dialog = useRef(null);
  const panelId = useId();
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    function escape(event) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div ref={root} className="relative shrink-0 text-left text-[#121824]" onPointerDown={event => event.stopPropagation()}>
      <button type="button" ref={trigger} aria-label="Menu akun" aria-controls={panelId} aria-expanded={open}
        className="grid rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052FF]"
        onClick={() => setOpen(value => !value)}>
        <AccountAvatar user={user} />
      </button>
      {open && (
        <div id={panelId} className="absolute right-0 top-[calc(100%+8px)] z-[60] w-[264px] max-w-[calc(100vw-32px)] rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-xl">
          <div className="flex items-center gap-2.5 border-b border-[#EEF2F7] px-2.5 py-3">
            <AccountAvatar user={user} />
            <div className="min-w-0 flex-1">
              <p className="break-words text-[13px] font-extrabold">{user ? user.name || 'Akun Saya' : 'Selamat datang'}</p>
              {user?.email && <p className="break-all text-[11.5px] text-[#526075]">{user.email}</p>}
            </div>
            {user?.plan === 'pro' && <span className="rounded-md bg-[#EAF1FF] px-2 py-1 text-[10px] font-extrabold text-[#0043D1]">PRO</span>}
          </div>
          <div className="pt-1">
            {(user ? profileLinks : [signIn]).map(({ label, href, Icon }) => (
              <a key={href} href={href} target={inClass ? '_blank' : undefined} rel={inClass ? 'noopener' : undefined}
                onClick={event => {
                  setOpen(false);
                  if (!inClass && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                    event.preventDefault();
                    onNavigate(href);
                  }
                }}
                className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-[13px] font-semibold hover:bg-[#F4F7FA] focus-visible:bg-[#EEF4FF]">
                <Icon size={16} className="text-[#0052FF]" aria-hidden="true" />{label}
              </a>
            ))}
            {user && (
              <button type="button" onClick={() => { dialog.current?.showModal(); setOpen(false); }}
                className="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[13px] font-semibold hover:bg-[#F4F7FA] focus-visible:bg-[#EEF4FF]">
                <LogOut size={16} className="text-[#0052FF]" aria-hidden="true" /> Keluar Akun
              </button>
            )}
          </div>
        </div>
      )}
      <dialog ref={dialog} aria-labelledby={titleId} onClose={() => trigger.current?.focus()}
        className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-2xl bg-white p-6 text-left text-[#121824] shadow-xl backdrop:bg-[#121824]/45">
        <h2 id={titleId} className="text-lg font-extrabold">Keluar dari akun?</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#526075]">
          {inClass ? 'Kamu juga akan meninggalkan sesi kelas ini.' : 'Kamu bisa masuk lagi dengan akun yang sama.'}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="bb-btn-primary min-h-10 px-4 text-sm"
            onClick={() => { dialog.current?.close(); onLogout(); }}>Keluar Akun</button>
          <button type="button" autoFocus className="min-h-10 cursor-pointer rounded-xl bg-[#F4F7FA] px-4 text-sm font-bold"
            onClick={() => dialog.current?.close()}>Batal</button>
        </div>
      </dialog>
    </div>
  );
}
