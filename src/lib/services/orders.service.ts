import { request } from '../api';
import type {
  HandOverResult,
  OrderStatus,
  Paginated,
  VendorOrder,
} from '../contract';

/**
 * A vendor's own orders.
 *
 * The backend already scopes these to whoever the token belongs to, so there is no
 * vendor id to pass and no way to ask for someone else's.
 */
export function listOrders(
  query: {
    status?: OrderStatus;
    page?: number;
    limit?: number;
  } = {},
): Promise<Paginated<VendorOrder>> {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));

  const qs = params.toString();
  return request<Paginated<VendorOrder>>(
    `/sellers/orders${qs ? `?${qs}` : ''}`,
  );
}

/**
 * "I have the goods, a rider can collect."
 *
 * The vendor's only transition, and the reason this app exists. Always labelled
 * **Ready for pickup**, never *Accept*: a button marked Accept gets tapped the moment an
 * order appears — that is what accepting means everywhere else — and dispatch then sends
 * a rider for food that is not cooked.
 *
 * Once every vendor on a basket is ready the whole order becomes ready, which on a
 * pickup order is what tells the buyer to come.
 */
export function markOrderReady(orderId: string): Promise<null> {
  return request<null>(`/sellers/orders/${encodeURIComponent(orderId)}/ready`, {
    method: 'PATCH',
  });
}

export interface CollectionCheck {
  matches: boolean;
  /** Who should be at the counter — so the vendor can see it is them. */
  buyerName: string;
  attemptsLeft: number;
}

/**
 * The counter check on a pickup: is the code the buyer is showing this order's?
 *
 * Only answers — it marks nothing collected. Confirming receipt stays with the buyer, so
 * checking a code cannot release a vendor's own pay.
 */
export function checkCollectionCode(
  orderId: string,
  code: string,
): Promise<CollectionCheck> {
  return request<CollectionCheck>(
    `/sellers/orders/${encodeURIComponent(orderId)}/check-code`,
    { method: 'POST', body: JSON.stringify({ code }) },
  );
}

/**
 * "Handed to rider": the vendor's word that the rider has their part of a delivery.
 *
 * Gokada's rider needs no code — the vendor gives them Gokada's pickup code instead.
 * One of Recommend's riders tells the vendor their collection code, which goes here; a
 * wrong one is refused (`WRONG_COLLECTION_CODE`, with `attemptsLeft`) and nothing moves.
 * Once every vendor on the order has handed over, it is on its way and the buyer is told.
 */
export function handOverOrder(
  orderId: string,
  code?: string,
): Promise<HandOverResult> {
  return request<HandOverResult>(
    `/sellers/orders/${encodeURIComponent(orderId)}/handed-over`,
    { method: 'PATCH', body: JSON.stringify(code ? { code } : {}) },
  );
}
