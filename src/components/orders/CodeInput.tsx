import { useState, type FormEvent } from 'react';

/**
 * A six-letter code typed at the counter — the buyer's on a pickup, the rider's on a
 * delivery. Uppercased as typed, because that is how the codes are read out.
 */
export function CodeInput({
  label,
  submitLabel,
  busyLabel,
  busy,
  onSubmit,
  onEdit,
}: {
  /** The input's accessible name. */
  label: string;
  submitLabel: string;
  busyLabel: string;
  busy: boolean;
  onSubmit: (code: string) => void;
  /** Typing again clears the last answer. */
  onEdit?: () => void;
}) {
  const [code, setCode] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim()) onSubmit(code.trim());
  };

  return (
    <form onSubmit={submit} className="mt-3 flex gap-2">
      <input
        value={code}
        onChange={(event) => {
          setCode(event.target.value.toUpperCase());
          onEdit?.();
        }}
        placeholder="ABCDEF"
        aria-label={label}
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={12}
        className="min-h-12 min-w-0 flex-1 rounded-xl border border-hairline bg-canvas px-3 font-mono text-[18px] font-bold tracking-[0.25em] text-ink outline-none focus:border-brand"
      />
      <button
        type="submit"
        disabled={!code.trim() || busy}
        className="min-h-12 shrink-0 rounded-xl bg-brand px-4 text-[14px] font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
      >
        {busy ? busyLabel : submitLabel}
      </button>
    </form>
  );
}
