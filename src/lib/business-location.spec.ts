import { describe, expect, it } from 'vitest';
import {
  emptyLocation,
  locationFields,
  locationProblems,
  type LocationDraft,
} from './business-location';

const PICKED = {
  token: 'signed.token',
  place: {
    placeId: 'ChIJ1',
    address: '4 Allen Avenue, Ikeja',
    latitude: 6.6,
    longitude: 3.35,
    areaId: null,
    areaName: null,
  },
};
const PIN = { latitude: 6.4474, longitude: 3.4723, accuracy: 18 };

const draft = (over: Partial<LocationDraft> = {}): LocationDraft => ({
  ...emptyLocation(),
  ...over,
});

const signUp = { pinRequired: true, shopNumberRequired: true };

describe('locationProblems', () => {
  it('asks a new vendor for a pin and a shop number', () => {
    expect(locationProblems(draft(), signUp)).toEqual({
      location: expect.stringMatching(/current location/),
      address: null,
      shopNumber: expect.stringMatching(/shop number/),
    });
  });

  it('wants the address in words with a GPS pin', () => {
    const problems = locationProblems(
      draft({ choice: { kind: 'GPS', pin: PIN }, shopNumber: 'Shop 4' }),
      signUp,
    );
    expect(problems.location).toBeNull();
    expect(problems.address).toMatch(/street and area/);
  });

  it('needs no words with a searched place — it brings its own', () => {
    expect(
      locationProblems(
        draft({
          choice: { kind: 'SEARCH', picked: PICKED },
          shopNumber: 'Shop 4',
        }),
        signUp,
      ),
    ).toEqual({ location: null, address: null, shopNumber: null });
  });

  it('takes a typed address when the map cannot be reached', () => {
    expect(
      locationProblems(
        draft({
          typing: true,
          address: '4 Allen Avenue',
          shopNumber: 'Shop 4',
        }),
        signUp,
      ),
    ).toEqual({ location: null, address: null, shopNumber: null });
  });

  it('lets an existing vendor save the rest of their store without a pin', () => {
    expect(
      locationProblems(draft(), {
        pinRequired: false,
        shopNumberRequired: false,
      }),
    ).toEqual({ location: null, address: null, shopNumber: null });
  });

  it('wants a new pin once they asked to change theirs', () => {
    expect(
      locationProblems(draft({ changing: true }), {
        pinRequired: false,
        shopNumberRequired: false,
      }).location,
    ).not.toBeNull();
  });
});

describe('locationFields', () => {
  it('sends a searched place alone — its words would clear the pin', () => {
    const fields = locationFields(
      draft({
        choice: { kind: 'SEARCH', picked: PICKED },
        address: 'old words',
        shopNumber: ' Shop 4 ',
      }),
    );
    expect(fields).toEqual({
      businessPlace: { token: 'signed.token' },
      businessShopNumber: 'Shop 4',
      businessDirections: null,
    });
  });

  it('sends a GPS pin with the words', () => {
    expect(
      locationFields(
        draft({
          choice: { kind: 'GPS', pin: PIN },
          address: ' Behind Iya Basira market ',
          shopNumber: 'Shop 4',
          directions: 'Blue gate',
        }),
      ),
    ).toEqual({
      businessPin: PIN,
      businessAddress: 'Behind Iya Basira market',
      businessShopNumber: 'Shop 4',
      businessDirections: 'Blue gate',
    });
  });
});
