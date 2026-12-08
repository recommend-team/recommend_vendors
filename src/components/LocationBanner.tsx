import { Link } from 'react-router-dom';
import type { VendorProfile } from '../lib/contract';

/**
 * Until the business is on the map, riders are sent to a guess — and deliveries priced
 * by distance can't be priced at all. Says so, with the way to fix it one tap away.
 */
export function LocationBanner({
  profile,
}: {
  profile: VendorProfile | undefined;
}) {
  if (!profile?.locationMissing) return null;

  return (
    <Link
      to="/store"
      className="flex items-center gap-3 rounded-2xl bg-amber p-4 shadow-sm"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-white">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="9.5" r="2.5" fill="currentColor" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-extrabold text-ink">
          Set your exact location so riders can find you.
        </span>
        <span className="mt-0.5 block text-[12px] text-ink-soft">
          At your shop? Tap “Use my current location” in Store details.
        </span>
      </span>
      <span className="shrink-0 text-[13px] font-bold text-accent">Set it</span>
    </Link>
  );
}
