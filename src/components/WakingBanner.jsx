import { useEffect, useState } from 'react';
import { isWaking } from '../lib/api';

export default function WakingBanner() {
  const [waking, setWaking] = useState(isWaking);

  useEffect(() => {
    const onChange = (e) => setWaking(Boolean(e.detail));
    window.addEventListener('ft:waking', onChange);
    return () => window.removeEventListener('ft:waking', onChange);
  }, []);

  if (!waking) return null;
  return (
    <div className="fixed top-3 inset-x-0 z-[100] flex justify-center px-4 pointer-events-none" role="status" aria-live="polite">
      <div className="flex items-center gap-3 rounded-2xl bg-slate-900 text-white px-4 py-3 shadow-xl text-sm font-semibold max-w-sm">
        <span className="h-4 w-4 shrink-0 rounded-full border-2 border-white/30 border-t-white animate-spin" aria-hidden />
        <span>Server sedang bangun, tunggu sebentar. Biasanya kurang dari satu menit.</span>
      </div>
    </div>
  );
}
