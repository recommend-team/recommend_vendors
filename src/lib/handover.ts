import type { OrderRider, VendorOrder } from './contract';

/**
 * What a ready order is waiting for, from the vendor's side of the counter.
 *
 * - `pickup`: the buyer is coming for it.
 * - `assigning`: a delivery nobody carries yet — Recommend is sorting a rider.
 * - `finding`: Gokada has it and is finding a rider.
 * - `coming`: a named rider is on the way (`arrived`: Gokada says they are here).
 * - `handed`: this vendor has handed it over.
 */
export type HandOverStage =
  | { kind: 'pickup' }
  | { kind: 'assigning' }
  | { kind: 'finding' }
  | {
      kind: 'coming';
      rider: OrderRider;
      gokada: boolean;
      arrived: boolean;
      /** Gokada's code for the vendor to give the rider. Null for our riders. */
      pickupCode: string | null;
      /** True when the "Handed to rider" step is open to this vendor now. */
      canHandOver: boolean;
    }
  | { kind: 'handed'; rider: OrderRider | null };

export function handOverStage(order: VendorOrder): HandOverStage {
  if (order.fulfillmentType === 'PICKUP') return { kind: 'pickup' };

  const checkout = order.checkout;
  const rider = checkout?.rider ?? null;
  if (order.handedOverAt) return { kind: 'handed', rider };

  const gokada = checkout?.carrier === 'GOKADA';
  if (!rider) return { kind: gokada ? 'finding' : 'assigning' };

  return {
    kind: 'coming',
    rider,
    gokada,
    arrived: gokada && checkout?.carrierState === 'AT_PICKUP',
    pickupCode: gokada ? (checkout?.pickupCode ?? null) : null,
    // Older servers don't say; the button would only be refused there.
    canHandOver: order.awaitingHandover ?? false,
  };
}
