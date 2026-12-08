import { useEffect, useRef, useState } from 'react';
import { resolvePlace, suggestPlaces } from '../../lib/services/places.service';
import type { PickedPlace, PlaceSuggestion } from '../../lib/contract';

/** Wait for a pause in typing before asking: every search is a paid request. */
const PAUSE_MS = 350;

function newSession(): string {
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * The business address, picked from Google so it comes with a pin riders can be sent
 * to. The vendor types a few letters and picks their place.
 *
 * One session runs from the first letter to the pick, so Google bills it as one search.
 * If Google can't be reached, `onUnavailable` lets the screen fall back to typing.
 */
export function AddressPicker({
  onPick,
  onUnavailable,
  onCancel,
}: {
  onPick: (picked: PickedPlace) => void;
  onUnavailable: () => void;
  /** Shown when there is already an address to go back to. */
  onCancel?: () => void;
}) {
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  /** What the shown suggestions are for — so "no matches" only follows a real search. */
  const [searched, setSearched] = useState('');
  const [resolving, setResolving] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const session = useRef(newSession());

  useEffect(() => {
    const q = text.trim();
    if (q.length < 3) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const found = await suggestPlaces(q, session.current);
        if (!cancelled) {
          setSuggestions(found);
          setSearched(q);
          setFailure(null);
        }
      } catch {
        if (!cancelled) onUnavailable();
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, PAUSE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, onUnavailable]);

  const choose = async (suggestion: PlaceSuggestion) => {
    setResolving(suggestion.placeId);
    setFailure(null);
    try {
      const result = await resolvePlace(suggestion.placeId, session.current);
      onPick(result);
      setSuggestions([]);
      setText('');
      // The pick ends the session; a change of mind starts a new one.
      session.current = newSession();
    } catch {
      setFailure("Couldn't get that address. Try another one.");
    } finally {
      setResolving(null);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Start typing your street or building"
          aria-label="Search for your business address"
          autoComplete="off"
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-hairline bg-surface px-3 text-[15px] text-ink outline-none focus:border-brand"
        />
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="shrink-0 text-[13px] font-bold text-ink-soft"
          >
            Cancel
          </button>
        )}
      </div>
      {searching && (
        <p className="mt-1 text-[12px] text-ink-faint">Searching…</p>
      )}

      {suggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label="Addresses"
          className="mt-1 overflow-hidden rounded-xl border border-hairline bg-surface shadow-sm"
        >
          {suggestions.map((suggestion) => (
            <li key={suggestion.placeId}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => void choose(suggestion)}
                disabled={!!resolving}
                className="block w-full px-3 py-2.5 text-left disabled:opacity-60"
              >
                <span className="block truncate text-[14px] font-bold text-ink">
                  {suggestion.main}
                </span>
                <span className="block truncate text-[12px] text-ink-soft">
                  {resolving === suggestion.placeId
                    ? 'Getting the address…'
                    : suggestion.secondary}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {searched === text.trim() &&
        searched.length >= 3 &&
        suggestions.length === 0 &&
        !searching && (
          <p className="mt-1 text-[12px] text-ink-soft">
            No matches yet — keep typing.
          </p>
        )}
      {failure && (
        <p role="alert" className="mt-1 text-[12px] text-accent">
          {failure}
        </p>
      )}
    </div>
  );
}
