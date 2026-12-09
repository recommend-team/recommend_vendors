import { Link } from 'react-router-dom';
import { StatusPill } from '../ui/StatusPill';
import { formatNaira, formatOrderTime, orderLabel } from '../../lib/format';
import type { VendorOrder } from '../../lib/contract';
import { OrderLines } from './OrderLines';
import { handOverStage } from '../../lib/handover';

/**
 * One order, as the reference draws it: a coloured spine, the reference, the customer,
 * the items, the money, and — if there is anything to do — one button.
 *
 * **There is no Accept and no Reject.** The reference shows both; neither exists.
 * Accepting was collapsed into "Ready for pickup" because they describe the same event
 * — the vendor has the goods and a rider can come — and two states for one event drift
 * apart. Declining is agreed but deliberately unbuilt: the money has already been taken,
 * so it needs a refund path, and half a refund path is worse than none. Until it exists
 * a decline is a phone call, recorded by admin as an override.
 *
 * The reference also puts a courier strip on a ready order — "David K. is 2 mins away".
 * There is no live location, so the strip says what is actually known: who has been
 * assigned to collect (with their number), or that nobody has yet.
 */
export function OrderCard({
  order,
  onMarkReady,
  busy = false,
}: {
  order: VendorOrder;
  onMarkReady: (id: string) => void;
  busy?: boolean;
}) {
  // The only status that means "do something now".
  const needsAction = order.status === 'PAID';

  return (
    <article
      className={[
        'overflow-hidden rounded-2xl bg-surface shadow-sm',
        // A left spine, so a vendor scanning the list sees what needs them before
        // reading a single word.
        'border-l-4',
        needsAction ? 'border-accent' : 'border-mint',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-3.5">
        <div className="min-w-0">
          <p className="truncate font-mono text-[13px] font-extrabold text-ink">
            {orderLabel(order)}
          </p>
          <p className="mt-0.5 truncate text-[13px] text-ink-soft">
            Customer: {order.buyerName}
          </p>
        </div>
        <StatusPill status={order.status} />
      </div>

      {/* Each dish as the buyer built it — portions, choices, extras, packs. */}
      <div className="mt-3 px-4">
        <OrderLines order={order} compact />
      </div>

      {order.status === 'READY' && <ReadyStrip order={order} />}

      {order.status === 'CANCELLED' && order.cancelledBy && (
        <p className="mx-4 mt-3 rounded-xl bg-black/5 px-3 py-2 text-[13px] font-bold text-ink-soft">
          {order.cancelledBy === 'BUYER'
            ? 'Cancelled by the buyer'
            : 'Cancelled by Recommend'}
        </p>
      )}

      <div className="mt-3 flex items-baseline justify-between border-t border-hairline px-4 pt-3">
        <span className="text-[12px] text-ink-faint">
          Total amount
          {' · '}
          {order.fulfillmentType === 'PICKUP' ? 'Pickup' : 'Delivery'}
          {' · '}
          {formatOrderTime(order.createdAt)}
        </span>
        {/* This vendor's own subtotal — delivery belongs to the checkout, not to them. */}
        <span className="text-[17px] font-extrabold text-ink">
          {formatNaira(order.totalAmount)}
        </span>
      </div>

      <div className="flex gap-2 p-3">
        <Link
          to={`/orders/${order.id}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-mint px-4 text-[14px] font-bold text-brand transition active:scale-[0.99]"
        >
          View details
        </Link>

        {/* The hand-over itself is on the detail screen: Gokada's code to give, or our
            rider's code to type. */}
        {handOverStage(order).kind === 'coming' && order.awaitingHandover && (
          <Link
            to={`/orders/${order.id}`}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-accent px-4 text-[14px] font-bold text-white transition active:scale-[0.99]"
          >
            Hand to rider
          </Link>
        )}

        {needsAction && (
          <button
            onClick={() => onMarkReady(order.id)}
            disabled={busy}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-accent px-4 text-[14px] font-bold text-white transition active:scale-[0.99] disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Mark ready'}
          </button>
        )}
      </div>
    </article>
  );
}

/**
 * What a ready order is waiting for. A pickup, for the customer. A delivery, for its
 * rider — ours or Gokada's, named, a tap away — or, until there is one, for a rider to
 * be found. Once handed over, says so.
 */
function ReadyStrip({ order }: { order: VendorOrder }) {
  const stage = handOverStage(order);
  const strip =
    'mx-4 mt-3 flex items-center justify-between gap-2 rounded-xl bg-mint-soft px-3 py-2 text-[12px] leading-snug font-bold text-brand';

  if (stage.kind === 'pickup') {
    return <p className={strip}>Ready — the customer is collecting it.</p>;
  }
  if (stage.kind === 'assigning') {
    return <p className={strip}>Ready — a rider is being assigned.</p>;
  }
  if (stage.kind === 'finding') {
    return <p className={strip}>Ready — finding a rider.</p>;
  }
  if (stage.kind === 'handed') {
    return (
      <p className={strip}>✓ Handed to {stage.rider?.name ?? 'the rider'}.</p>
    );
  }
  const rider = stage.rider;
  return (
    <p className={strip}>
      <span className="min-w-0 truncate">
        {stage.arrived
          ? `Rider has arrived — ${rider.name}.`
          : `Ready — ${rider.name} is collecting it.`}
      </span>
      {rider.phone && (
        <a
          href={`tel:${rider.phone}`}
          aria-label={`Call ${rider.name}`}
          className="shrink-0 rounded-full bg-brand px-3 py-1 text-[12px] font-extrabold text-white"
        >
          Call
        </a>
      )}
    </p>
  );
}
