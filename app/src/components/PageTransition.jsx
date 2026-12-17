import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';

const LoadingContext = createContext(null);

export function usePageLoading(loading) {
  const report = useContext(LoadingContext);
  useLayoutEffect(() => {
    report?.(loading);
  }, [loading, report]);
}

export default function PageTransition({ mode, children }) {
  const [loading, setLoading] = useState(false);
  const [minimumElapsed, setMinimumElapsed] = useState(false);
  const [phase, setPhase] = useState('loading');

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minimum = setTimeout(() => setMinimumElapsed(true), reduced ? 120 : 440);
    // Never trap visitors behind the overlay if a data request hangs.
    const limit = setTimeout(() => setPhase('done'), 8000);
    return () => {
      clearTimeout(minimum);
      clearTimeout(limit);
    };
  }, []);

  useEffect(() => {
    if (phase === 'loading' && minimumElapsed && !loading) setPhase('leaving');
    if (phase !== 'leaving') return;
    const timer = setTimeout(() => setPhase('done'), 150);
    return () => clearTimeout(timer);
  }, [phase, minimumElapsed, loading]);

  return (
    <LoadingContext.Provider value={setLoading}>
      <div className="contents" inert={phase !== 'done'}>
        {children}
      </div>
      {phase !== 'done' && (
        <div className="page-skeleton" data-phase={phase} role="status" aria-label="Memuat halaman">
          <div aria-hidden="true"><SkeletonLayout mode={mode} /></div>
        </div>
      )}
    </LoadingContext.Provider>
  );
}

function Header() {
  return (
    <div className="flex items-center gap-3 py-5">
      <i className="size-10" />
      <i className="h-4 w-32" />
      <i className="ml-auto size-10" />
    </div>
  );
}

function SkeletonLayout({ mode }) {
  if (mode === 'workspace') {
    return (
      <div className="px-4">
        <Header />
        <div className="flex gap-4">
          <i className="w-12 h-[65vh]" />
          <div className="flex-1 rounded-xl bg-white p-8 space-y-5">
            <i className="w-2/5 h-8" /><i className="w-2/3 h-4" /><i className="w-1/2 h-4" />
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'schedule-detail') {
    return (
      <>
        <div className="schedule-band pb-6">
          <Header />
          <i className="h-4 w-36 mb-4" />
          <div className="space-y-4 pt-3">
            <i className="h-3 w-28" /><i className="h-7 w-1/2" />
            <i className="h-3 w-2/3" /><i className="h-3 w-1/3" /><i className="h-3 w-2/5" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 pt-2">
              {[1, 2, 3, 4].map(n => <i key={n} className="h-10" />)}
            </div>
          </div>
        </div>
        <i className="hidden md:block h-12 max-w-[680px] mx-auto mt-5" />
        <div className="schedule-band mt-5 py-5 space-y-4">
          <i className="h-4 w-36" /><i className="h-20" />
          <div className="flex gap-3"><i className="size-9" /><i className="w-2/5 h-4" /></div>
        </div>
      </>
    );
  }

  if (mode === 'schedules' || mode === 'admin') {
    return (
      <div className="max-w-[1000px] mx-auto px-5">
        <Header />
        <div className={mode === 'schedules' ? 'max-w-[720px] mx-auto' : ''}>
          <i className="w-44 h-6 mt-3 mb-6" />
          {mode === 'schedules' && (
            <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_160px_174px] gap-2 mb-5">
              <i className="h-11 col-span-2 sm:col-span-1" /><i className="h-11" /><i className="h-11" />
            </div>
          )}
          {[1, 2, 3].map(n => (
            <div key={n} className="p-5 mb-3 bg-white rounded-2xl space-y-3">
              <i className="h-4 w-2/5" /><i className="h-3 w-3/5" />
              <div className="flex gap-2 pt-2">
                {[1, 2, 3, 4].map(k => <i key={k} className="flex-1 h-10" />)}
              </div>
              {mode === 'schedules' && <i className="md:hidden h-10" />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'home' || mode === 'download') {
    return (
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <Header />
        <div className={mode === 'home' ? 'grid lg:grid-cols-2 gap-10 pt-16' : 'max-w-2xl mx-auto pt-12 space-y-8'}>
          <div className="space-y-5">
            <i className="w-36 h-4" /><i className="w-full h-10" /><i className="w-3/4 h-10" />
            <i className="h-4" /><i className="h-4 w-5/6" /><i className="h-12 w-44" />
          </div>
          <i className="aspect-video" />
        </div>
      </div>
    );
  }

  if (mode === 'endclassprom') {
    return (
      <div className="h-dvh bg-white px-5 sm:px-8">
        <div className="w-full max-w-[520px] mx-auto h-full flex flex-col py-5 gap-6">
          <i className="h-9 w-44 mb-[5dvh] shrink-0" />
          <i className="h-7 w-4/5" />
          <i className="h-4 w-3/5" />
          <div className="flex gap-3">
            {[1, 2, 3, 4, 5].map(n => <i key={n} className="size-9" />)}
          </div>
          <i className="h-32" /><i className="mt-auto h-[52px] shrink-0" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh grid place-items-center p-5">
      <div className="w-full max-w-[400px] space-y-4">
        <i className="size-16 mx-auto" /><i className="w-44 h-5 mx-auto mb-8" />
        {mode === 'portal' ? (
          <><i className="h-20" /><i className="h-20" /></>
        ) : (
          <div className="rounded-3xl bg-white p-6 space-y-4">
            <i className="h-5 w-1/2" /><i className="h-3 w-3/4" />
            <i className="h-11" /><i className="h-11" /><i className="h-11" />
          </div>
        )}
      </div>
    </div>
  );
}
