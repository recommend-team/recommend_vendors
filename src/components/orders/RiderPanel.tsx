import { useHandOver } from '../../hooks/useOrders';
import { ApiError } from '../../lib/api';
import { handOverStage } from '../../lib/handover';
import type { OrderRider, VendorOrder } from '../../lib/contract';
import { CodeInput } from './CodeInput';

/**
 * Who is coming for a delivery, and the hand-over itself.
 *
 * - Gokada's rider: their name and photo, and Gokada's pickup code for the vendor to
 *   give them. One tap — "Handed to rider" — once the food is with them.
 * - One of Recommend's riders: their name, and a box for the code the rider tells the
 *   vendor. The right code hands it over; a wrong one is refused, so food never goes
 *   to someone we didn't send.
 *
 * The rider's phone is shown, as before. The buyer's never is.
 */
export function RiderPanel({ order }: { order: VendorOrder }) {
  const stage = handOverStage(order);
  const handOver = useHandOver(order.id);

  if (stage.kind === 'pickup') return null;

  return (
    <section className="rounded-2xl bg-surface p-4 shadow-sm">
      <h2 className="text-[11px] font-extrabold tracking-widest text-ink-faint uppercase">
        Rider
      </h2>

      {stage.kind === 'assigning' && (
        <p className="mt-2 text-[14px] text-ink-soft">
          A rider is being assigned. You&apos;ll see who&apos;s coming here.
        </p>
      )}

      {stage.kind === 'finding' && (
        <p className="mt-2 text-[14px] font-bold text-ink">
          Finding a rider
          <span className="mt-0.5 block text-[13px] font-normal text-ink-soft">
            You&apos;ll see who&apos;s coming here as soon as one accepts.
          </span>
        </p>
      )}

      {stage.kind === 'handed' && (
        <>
          {stage.rider && <RiderLine rider={stage.rider} />}
          <p
            role="status"
            className="mt-3 rounded-xl bg-brand/10 px-3 py-2 text-[13px] font-bold text-brand"
          >
            ✓ Handed to {stage.rider?.name ?? 'the rider'}.
          </p>
        </>
      )}

      {stage.kind === 'coming' && (
        <>
          <RiderLine rider={stage.rider} />
          {stage.arrived && (
            <p className="mt-2 inline-block rounded-full bg-amber px-3 py-1 text-[12px] font-extrabold text-ink">
              Rider has arrived
            </p>
          )}

          {stage.canHandOver && stage.gokada && (
            <>
              {stage.pickupCode && (
                <div className="mt-3 rounded-xl bg-canvas px-3 py-2.5">
                  <p className="font-mono text-[24px] font-extrabold tracking-[0.3em] text-ink">
                    {stage.pickupCode}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-snug text-ink-soft">
                    Give this code to the rider when you hand over the food.
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => handOver.mutate(undefined)}
                disabled={handOver.isPending}
                className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-5 text-[15px] font-bold text-white transition active:scale-[0.99] disabled:opacity-50"
              >
                {handOver.isPending ? 'Saving…' : 'Handed to rider'}
              </button>
            </>
          )}

          {stage.canHandOver && !stage.gokada && (
            <>
              <p className="mt-3 text-[13px] leading-snug text-ink-soft">
                Ask the rider for their Recommend code, and type it here before
                you hand the food over.
              </p>
              <CodeInput
                label="Rider’s code"
                submitLabel="Hand over"
                busyLabel="Checking…"
                busy={handOver.isPending}
                onSubmit={(code) => handOver.mutate(code)}
                onEdit={() => handOver.reset()}
              />
            </>
          )}
        </>
      )}

      {handOver.isError && (
        <p role="alert" className="mt-3 text-[13px] leading-snug text-accent">
          {handOverProblem(handOver.error)}
        </p>
      )}
    </section>
  );
}

function RiderLine({ rider }: { rider: OrderRider }) {
  return (
    <div className="mt-2 flex items-center gap-3">
      {rider.photoUrl && (
        <img
          src={rider.photoUrl}
          alt=""
          className="h-11 w-11 shrink-0 rounded-full bg-canvas object-cover"
        />
      )}
      <div className="min-w-0">
        <p className="truncate text-[15px] font-bold text-ink">
          {rider.name}
          {rider.carrier === 'GOKADA' && (
            <span className="ml-2 text-[12px] font-bold text-ink-faint">
              Gokada
            </span>
          )}
        </p>
        {rider.phone && (
          <a
            href={`tel:${rider.phone}`}
            className="mt-0.5 inline-block text-[14px] font-bold text-accent"
          >
            {rider.phone}
          </a>
        )}
      </div>
    </div>
  );
}

/** What went wrong, in words for the counter. */
function handOverProblem(error: Error): string {
  if (!(error instanceof ApiError)) {
    return "Couldn't save that. Nothing has changed — try again.";
  }
  if (error.detail?.code === 'WRONG_COLLECTION_CODE') {
    const left = error.detail.attemptsLeft;
    return `✗ That isn't the code we gave the rider. Don't hand it over — check the code with them, or call Recommend.${
      typeof left === 'number' ? ` ${left} tries left.` : ''
    }`;
  }
  return error.message;
}
