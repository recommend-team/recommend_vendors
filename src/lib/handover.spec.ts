import { describe, expect, it } from 'vitest';
import { handOverStage } from './handover';
import type { VendorOrder } from './contract';

const order = (over: Partial<VendorOrder> = {}): VendorOrder => ({
  id: 'o1',
  buyerName: 'Chinwe Obi',
  totalAmount: '7900.00',
  platformFee: '1580.00',
  vendorAmount: '6320.00',
  fulfillmentType: 'DELIVERY',
  status: 'READY',
  deliveryAddress: '67 Akowonjo, Egbeda',
  notes: null,
  paidAt: null,
  createdAt: '2026-08-09T11:58:00.000Z',
  items: [],
  checkout: { id: 'ck1', reference: 'REC-1', rider: null },
  ...over,
});

const gokadaRider = {
  name: 'Musa Ibrahim',
  phone: '+2348099999999',
  carrier: 'GOKADA' as const,
  photoUrl: null,
};

describe('handOverStage', () => {
  it('a pickup waits for the buyer', () => {
    expect(handOverStage(order({ fulfillmentType: 'PICKUP' })).kind).toBe(
      'pickup',
    );
  });

  it('a delivery nobody carries yet is being assigned', () => {
    expect(handOverStage(order()).kind).toBe('assigning');
  });

  it('a Gokada delivery with no rider yet is finding one', () => {
    expect(
      handOverStage(
        order({
          checkout: {
            id: 'ck1',
            reference: 'REC-1',
            carrier: 'GOKADA',
            carrierState: 'BOOKED',
            rider: null,
          },
        }),
      ).kind,
    ).toBe('finding');
  });

  it('Gokada’s rider is coming, with the code to give them', () => {
    const stage = handOverStage(
      order({
        awaitingHandover: true,
        checkout: {
          id: 'ck1',
          reference: 'REC-1',
          carrier: 'GOKADA',
          carrierState: 'ASSIGNED',
          rider: gokadaRider,
          pickupCode: '4821',
        },
      }),
    );

    expect(stage).toMatchObject({
      kind: 'coming',
      gokada: true,
      arrived: false,
      pickupCode: '4821',
      canHandOver: true,
    });
  });

  it('says when Gokada’s rider has arrived', () => {
    const stage = handOverStage(
      order({
        checkout: {
          id: 'ck1',
          reference: 'REC-1',
          carrier: 'GOKADA',
          carrierState: 'AT_PICKUP',
          rider: gokadaRider,
        },
      }),
    );

    expect(stage).toMatchObject({ kind: 'coming', arrived: true });
  });

  it('our rider brings a code instead, so none is shown', () => {
    const stage = handOverStage(
      order({
        awaitingHandover: true,
        checkout: {
          id: 'ck1',
          reference: 'REC-1',
          carrier: 'OWN',
          rider: { name: 'Tunde Bakare', phone: null, carrier: 'OWN' },
          pickupCode: null,
        },
      }),
    );

    expect(stage).toMatchObject({
      kind: 'coming',
      gokada: false,
      pickupCode: null,
      canHandOver: true,
    });
  });

  it('is done once this vendor has handed over', () => {
    const stage = handOverStage(
      order({
        handedOverAt: '2026-08-09T12:30:00.000Z',
        checkout: {
          id: 'ck1',
          reference: 'REC-1',
          rider: { name: 'Tunde Bakare', phone: null },
        },
      }),
    );

    expect(stage.kind).toBe('handed');
  });

  it('offers no hand-over on an older server that does not say', () => {
    const stage = handOverStage(
      order({
        checkout: {
          id: 'ck1',
          reference: 'REC-1',
          rider: { name: 'Tunde Bakare', phone: null },
        },
      }),
    );

    expect(stage).toMatchObject({ kind: 'coming', canHandOver: false });
  });
});
