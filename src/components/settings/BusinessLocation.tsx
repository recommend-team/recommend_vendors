import { useCallback, useState } from 'react';
import { Field } from '../ui/Field';
import { AddressPicker } from './AddressPicker';
import { canLocate, MAX_ACCURACY_M, readPosition } from '../../lib/geolocation';
import type {
  LocationDraft,
  LocationProblems,
} from '../../lib/business-location';

/**
 * Where riders collect from. Two ways to set the pin, the phone's GPS first: it works
 * for a shop Google has never heard of, as long as the vendor is standing in it. Then
 * the shop number and the vendor's own directions, which the rider is told with the
 * address.
 *
 * `saved` is the pin already on the account, if any — shown with a way to change it.
 */
export function BusinessLocation({
  draft,
  onChange,
  saved,
  errors,
}: {
  draft: LocationDraft;
  onChange: (patch: Partial<LocationDraft>) => void;
  saved?: { address: string; source: 'SEARCH' | 'GPS' | null } | null;
  errors: Partial<LocationProblems>;
}) {
  const [locating, setLocating] = useState(false);
  const [gpsProblem, setGpsProblem] = useState<string | null>(null);
  const fallBackToTyping = useCallback(
    () => onChange({ typing: true }),
    [onChange],
  );

  const locate = async () => {
    setLocating(true);
    setGpsProblem(null);
    try {
      const pin = await readPosition();
      if (pin.accuracy > MAX_ACCURACY_M) {
        setGpsProblem(
          `Your phone could only place you within ${Math.round(pin.accuracy)} m. ` +
            'Step outside or near a window, turn on location, and try again.',
        );
        return;
      }
      onChange({
        choice: { kind: 'GPS', pin },
        changing: false,
        typing: false,
      });
    } catch (cause) {
      setGpsProblem(
        cause instanceof Error ? cause.message : "Couldn't get your location.",
      );
    } finally {
      setLocating(false);
    }
  };

  const change = () => {
    setGpsProblem(null);
    onChange({ choice: null, changing: true });
  };

  const choice = draft.choice;
  const showSaved = !!saved && !choice && !draft.changing && !draft.typing;

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-[13px] font-bold text-ink-soft">
          Where riders collect from
        </p>

        {choice?.kind === 'SEARCH' && (
          <Chosen
            address={choice.picked.place.address}
            note="Picked from the map — save to keep it"
            onChange={change}
          />
        )}
        {choice?.kind === 'GPS' && (
          <Chosen
            address="Your current location"
            note={`Pinned with your phone, within ${Math.round(choice.pin.accuracy)} m ✓`}
            onChange={change}
          />
        )}
        {showSaved && (
          <Chosen
            address={saved.address}
            note={
              saved.source === 'GPS'
                ? 'Pinned with your phone ✓'
                : 'On the map ✓'
            }
            onChange={change}
          />
        )}

        {!choice && !showSaved && (
          <div className="space-y-3">
            {canLocate() && (
              <div>
                <button
                  type="button"
                  onClick={() => void locate()}
                  disabled={locating}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-mint px-5 text-[15px] font-bold text-brand disabled:opacity-60"
                >
                  <PinIcon />
                  {locating ? 'Finding you…' : 'Use my current location'}
                </button>
                <p className="mt-1.5 text-[12px] leading-snug text-ink-soft">
                  Tap this while you are at your shop.
                </p>
                {gpsProblem && (
                  <p role="alert" className="mt-1.5 text-[12px] text-accent">
                    {gpsProblem}
                  </p>
                )}
              </div>
            )}

            {draft.typing ? (
              <p className="text-[12px] leading-snug text-ink-soft">
                We couldn&apos;t reach the map just now. Use your current
                location, or type your address below — a typed address
                won&apos;t show riders where you are, so come back and set it
                when you can.
              </p>
            ) : (
              <div>
                <p className="mb-1.5 text-[12px] text-ink-soft">
                  {canLocate() ? 'Or find it on the map' : 'Find it on the map'}{' '}
                  — your street, or the nearest landmark
                </p>
                <AddressPicker
                  onPick={(picked) =>
                    onChange({
                      choice: { kind: 'SEARCH', picked },
                      changing: false,
                    })
                  }
                  onUnavailable={fallBackToTyping}
                  onCancel={
                    saved ? () => onChange({ changing: false }) : undefined
                  }
                />
              </div>
            )}
          </div>
        )}

        {errors.location && (
          <p role="alert" className="mt-1.5 text-[12px] text-accent">
            {errors.location}
          </p>
        )}
      </div>

      {(choice?.kind === 'GPS' || (draft.typing && !choice)) && (
        <Field
          label="Your address, in words"
          placeholder="4 Allen Avenue, Ikeja"
          value={draft.address}
          onChange={(event) => onChange({ address: event.target.value })}
          error={errors.address}
          maxLength={255}
        />
      )}

      <Field
        label="Shop number or building"
        placeholder="Shop 12, first floor"
        value={draft.shopNumber}
        onChange={(event) => onChange({ shopNumber: event.target.value })}
        error={errors.shopNumber}
        maxLength={200}
      />

      <Field
        label="Directions for the rider"
        hint={<span className="text-[12px] text-ink-faint">Optional</span>}
        placeholder="Behind the filling station, blue gate"
        value={draft.directions}
        onChange={(event) => onChange({ directions: event.target.value })}
        maxLength={200}
      />
    </div>
  );
}

function Chosen({
  address,
  note,
  onChange,
}: {
  address: string;
  note: string;
  onChange: () => void;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-hairline bg-surface px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] text-ink">{address}</p>
        <p className="mt-0.5 text-[12px] font-bold text-brand">{note}</p>
      </div>
      <button
        type="button"
        onClick={onChange}
        className="shrink-0 text-[13px] font-bold text-accent"
      >
        Change
      </button>
    </div>
  );
}

function PinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.5" r="2.5" fill="currentColor" />
    </svg>
  );
}
