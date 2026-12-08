import type { PickedPlace } from './contract';
import type { GpsPin } from './geolocation';

/** A new pin, set on this screen and not yet saved. */
export type LocationChoice =
  { kind: 'SEARCH'; picked: PickedPlace } | { kind: 'GPS'; pin: GpsPin };

/** Where riders collect from, as the vendor is filling it in. */
export interface LocationDraft {
  choice: LocationChoice | null;
  /** The address in words: for a GPS pin, or typed when Google can't be reached. */
  address: string;
  /** "Shop 12, first floor". */
  shopNumber: string;
  /** Their own directions for the rider. Optional. */
  directions: string;
  /** Google couldn't be reached: the address is typed, as it used to be. */
  typing: boolean;
  /** Choosing a new pin while one is already saved. */
  changing: boolean;
}

export const emptyLocation = (
  saved: Partial<
    Pick<LocationDraft, 'address' | 'shopNumber' | 'directions'>
  > = {},
): LocationDraft => ({
  choice: null,
  address: saved.address ?? '',
  shopNumber: saved.shopNumber ?? '',
  directions: saved.directions ?? '',
  typing: false,
  changing: false,
});

export interface LocationProblems {
  location: string | null;
  address: string | null;
  shopNumber: string | null;
}

/**
 * What stops the form going through. A new pin is needed when `pinRequired` (sign-up)
 * or when they asked to change the one they have; an existing vendor without one can
 * still save the rest of their store — the banner keeps asking.
 */
export function locationProblems(
  draft: LocationDraft,
  rules: { pinRequired: boolean; shopNumberRequired: boolean },
): LocationProblems {
  const needsWords = draft.choice?.kind === 'GPS' || draft.typing;
  const needsPin =
    !draft.typing && !draft.choice && (rules.pinRequired || draft.changing);
  return {
    location: needsPin
      ? 'Use your current location, or find your address and pick it'
      : null,
    address:
      needsWords && draft.address.trim().length < 5
        ? 'Write your street and area, as you would tell a rider'
        : null,
    shopNumber:
      draft.shopNumber.trim() || !rules.shopNumberRequired
        ? null
        : 'Add your shop number, or the building',
  };
}

export interface LocationFields {
  businessPlace?: { token: string };
  businessPin?: GpsPin;
  businessAddress?: string;
  businessShopNumber?: string;
  businessDirections?: string | null;
}

/**
 * The fields to send. A searched place brings its own address — sending the words too
 * would read as a typed change and clear the pin it just set.
 */
export function locationFields(draft: LocationDraft): LocationFields {
  const fields: LocationFields = {
    businessShopNumber: draft.shopNumber.trim(),
    businessDirections: draft.directions.trim() || null,
  };
  if (draft.choice?.kind === 'SEARCH') {
    fields.businessPlace = { token: draft.choice.picked.token };
  } else if (draft.choice?.kind === 'GPS') {
    fields.businessPin = draft.choice.pin;
    fields.businessAddress = draft.address.trim();
  } else if (draft.typing) {
    fields.businessAddress = draft.address.trim();
  }
  return fields;
}
