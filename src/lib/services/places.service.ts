import { request } from '../api';
import type { PickedPlace, PlaceSuggestion } from '../contract';

/**
 * Addresses from Google, so the business has a pin riders can be sent to.
 *
 * One session runs from the first letter typed to the pick, so Google bills the search
 * as one. Public on the server, but sent with the token anyway: nothing is lost by it.
 */
export function suggestPlaces(
  q: string,
  session: string,
): Promise<PlaceSuggestion[]> {
  const query = new URLSearchParams({ q, session });
  return request<PlaceSuggestion[]>(`/places/suggest?${query.toString()}`);
}

/** The picked suggestion: its full address and pin, and the token the profile takes. */
export function resolvePlace(
  placeId: string,
  session: string,
): Promise<PickedPlace> {
  const query = new URLSearchParams({ placeId, session });
  return request<PickedPlace>(`/places/resolve?${query.toString()}`);
}
