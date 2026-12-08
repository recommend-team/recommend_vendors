import { request } from '../api';
import type { CategoryOption } from '../contract';

/** The categories a vendor can choose. Public: sign-up uses it before there is a session. */
export async function listCategories(): Promise<CategoryOption[]> {
  return request<CategoryOption[]>('/categories', { anonymous: true });
}
import type {
  Earnings,
  State,
  Area,
  OperatingHours,
  VendorProfile,
} from '../contract';

export function fetchVendorProfile(): Promise<VendorProfile> {
  return request<VendorProfile>('/sellers/profile');
}

export interface ProfileChanges {
  businessName?: string;
  /**
   * A typed address. Clears the map pin unless it is the same address, so a vendor who
   * moves cannot leave riders going to the old one.
   */
  businessAddress?: string;
  /** The address picked from Google: sets the address and the pin together. */
  businessPlace?: { token: string };
  /**
   * The phone's GPS at the shop, for a place Google does not list. The backend refuses
   * one less sure than 100 m, or outside the countries we deliver in. Send the address
   * in words with it.
   */
  businessPin?: { latitude: number; longitude: number; accuracy: number };
  /** "Shop 12, first floor". */
  businessShopNumber?: string;
  /** Null clears them. */
  businessDirections?: string | null;
  businessDescription?: string;
  businessCategory?: string;
  /**
   * **Area ids, not names.**
   *
   * Areas became admin-created rows in B1; the old free-text `businessAreas` field is
   * gone. `recommend-fe` still sends the string form and therefore cannot save areas at
   * all (`BACKLOG.md` §2.1) — this is the bug not to port.
   */
  areaIds?: string[];
  businessLogoUrl?: string;
  businessBannerUrl?: string;
  whatsappNumber?: string;
  isOpen?: boolean;
  /** The whole week — the backend refuses part of one. Null clears the schedule. */
  operatingHours?: OperatingHours | null;
}

/** At least one field, or the backend refuses it. */
export function updateVendorProfile(
  changes: ProfileChanges,
): Promise<VendorProfile> {
  return request<VendorProfile>('/sellers/profile', {
    method: 'PATCH',
    body: JSON.stringify(changes),
  });
}

// Payout details are no longer part of the profile. `PATCH /sellers/profile/payout` now
// answers 410 — bank accounts are verified rows of their own, in `wallet.service.ts`.

/** Renamed from `/sellers/earnings`, which still works but is deprecated. */
export function fetchEarnings(): Promise<Earnings> {
  return request<Earnings>('/sellers/sales');
}

// ─── Coverage ─────────────────────────────────────────────────────────────────

/** Public — a vendor needs these before they have an account, let alone approval. */
export function listStates(): Promise<State[]> {
  return request<State[]>('/locations/states', { anonymous: true });
}

export function listAreas(stateId: string): Promise<Area[]> {
  return request<Area[]>(
    `/locations/states/${encodeURIComponent(stateId)}/areas`,
    { anonymous: true },
  );
}
