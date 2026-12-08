import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RiderPanel } from './RiderPanel';
import { ApiError } from '../../lib/api';
import type { VendorOrder } from '../../lib/contract';

const handOverOrder = vi.fn();
vi.mock('../../lib/services/orders.service', () => ({
  handOverOrder: (...args: unknown[]) => handOverOrder(...args),
  listOrders: vi.fn(),
  markOrderReady: vi.fn(),
}));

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

const gokada = order({
  awaitingHandover: true,
  checkout: {
    id: 'ck1',
    reference: 'REC-1',
    carrier: 'GOKADA',
    carrierState: 'ASSIGNED',
    rider: {
      name: 'Musa Ibrahim',
      phone: '+2348099999999',
      carrier: 'GOKADA',
      photoUrl: 'https://cdn.example/musa.jpg',
    },
    pickupCode: '4821',
  },
});

const ours = order({
  awaitingHandover: true,
  checkout: {
    id: 'ck1',
    reference: 'REC-1',
    carrier: 'OWN',
    rider: { name: 'Tunde Bakare', phone: '+2348011111111', carrier: 'OWN' },
    pickupCode: null,
  },
});

function draw(value: VendorOrder) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RiderPanel order={value} />
    </QueryClientProvider>,
  );
}

describe('RiderPanel', () => {
  beforeEach(() => handOverOrder.mockReset());

  it('says Gokada is finding a rider until one accepts', () => {
    draw(
      order({
        checkout: {
          id: 'ck1',
          reference: 'REC-1',
          carrier: 'GOKADA',
          carrierState: 'BOOKED',
          rider: null,
        },
      }),
    );

    expect(screen.getByText('Finding a rider')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /handed to rider/i }),
    ).not.toBeInTheDocument();
  });

  it('shows Gokada’s rider, the code to give them, and hands over in one tap', async () => {
    handOverOrder.mockResolvedValue({
      handedOverAt: '2026-08-09T12:30:00.000Z',
      dispatched: true,
    });
    draw(gokada);

    expect(screen.getByText('Musa Ibrahim')).toBeInTheDocument();
    expect(screen.getByText('4821')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Give this code to the rider when you hand over the food.',
      ),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Handed to rider' }),
    );
    expect(handOverOrder).toHaveBeenCalledWith('o1', undefined);
  });

  it('says when Gokada’s rider has arrived', () => {
    draw({
      ...gokada,
      checkout: { ...gokada.checkout!, carrierState: 'AT_PICKUP' },
    });

    expect(screen.getByText('Rider has arrived')).toBeInTheDocument();
  });

  it('takes our rider’s code to hand over, and shows no code of its own', async () => {
    handOverOrder.mockResolvedValue({
      handedOverAt: '2026-08-09T12:30:00.000Z',
      dispatched: true,
    });
    draw(ours);

    expect(
      screen.getByText(/ask the rider for their recommend code/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Handed to rider' }),
    ).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Rider’s code'), 'kqzmwp');
    await userEvent.click(screen.getByRole('button', { name: 'Hand over' }));

    expect(handOverOrder).toHaveBeenCalledWith('o1', 'KQZMWP');
  });

  it('tells the vendor not to hand over on a wrong code', async () => {
    handOverOrder.mockRejectedValue(
      new ApiError(400, 'That is not the code we gave the rider.', {
        code: 'WRONG_COLLECTION_CODE',
        attemptsLeft: 9,
      }),
    );
    draw(ours);

    await userEvent.type(screen.getByLabelText('Rider’s code'), 'AAAAAA');
    await userEvent.click(screen.getByRole('button', { name: 'Hand over' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /don't hand it over.*9 tries left/i,
    );
  });

  it('says it is done once handed over', () => {
    draw({
      ...ours,
      awaitingHandover: false,
      handedOverAt: '2026-08-09T12:30:00.000Z',
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Handed to Tunde Bakare.',
    );
    expect(screen.queryByLabelText('Rider’s code')).not.toBeInTheDocument();
  });

  it('never shows the buyer’s phone', () => {
    draw(gokada);

    expect(document.body.textContent).not.toMatch(/Chinwe/);
  });
});
