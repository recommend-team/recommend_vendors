import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { BusinessLocation } from './BusinessLocation';
import { emptyLocation, type LocationDraft } from '../../lib/business-location';

// The search box is not what these tests are about.
vi.mock('../../lib/services/places.service', () => ({
  suggestPlaces: vi.fn().mockResolvedValue([]),
  resolvePlace: vi.fn(),
}));

let reading:
  | { coords: { latitude: number; longitude: number; accuracy: number } }
  | { code: number; PERMISSION_DENIED: number };

beforeEach(() => {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (
        ok: (position: unknown) => void,
        fail: (error: unknown) => void,
      ) => ('coords' in reading ? ok(reading) : fail(reading)),
    },
  });
});

afterEach(() => {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: undefined,
  });
});

let latest: LocationDraft;

function Harness({
  saved,
}: {
  saved?: { address: string; source: 'SEARCH' | 'GPS' | null };
}) {
  const [draft, setDraft] = useState(emptyLocation());
  latest = draft;
  return (
    <BusinessLocation
      draft={draft}
      onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
      saved={saved}
      errors={{}}
    />
  );
}

const useLocation = async () => {
  await act(async () => {
    fireEvent.click(
      screen.getByRole('button', { name: /use my current location/i }),
    );
  });
};

describe('BusinessLocation', () => {
  it('offers the phone’s location first, then the map search', () => {
    render(<Harness />);
    expect(
      screen.getByRole('button', { name: /use my current location/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', {
        name: /search for your business address/i,
      }),
    ).toBeInTheDocument();
  });

  it('pins a close reading, shows how close, and asks for the address in words', async () => {
    reading = {
      coords: { latitude: 6.4474, longitude: 3.4723, accuracy: 18.4 },
    };
    render(<Harness />);

    await useLocation();

    expect(screen.getByText(/within 18 m/)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/your address, in words/i),
    ).toBeInTheDocument();
    expect(latest.choice).toEqual({
      kind: 'GPS',
      pin: { latitude: 6.4474, longitude: 3.4723, accuracy: 18.4 },
    });
  });

  it('asks again when the phone is not sure where it is', async () => {
    reading = {
      coords: { latitude: 6.4474, longitude: 3.4723, accuracy: 650 },
    };
    render(<Harness />);

    await useLocation();

    expect(screen.getByRole('alert')).toHaveTextContent(/within 650 m/);
    expect(latest.choice).toBeNull();
  });

  it('says how to unblock location when it was refused', async () => {
    reading = { code: 1, PERMISSION_DENIED: 1 };
    render(<Harness />);

    await useLocation();

    expect(screen.getByRole('alert')).toHaveTextContent(/browser settings/);
  });

  it('shows a saved pin, with how it was set, and lets them change it', () => {
    render(<Harness saved={{ address: '4 Allen Avenue', source: 'GPS' }} />);

    expect(screen.getByText('Pinned with your phone ✓')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    expect(
      screen.getByRole('button', { name: /use my current location/i }),
    ).toBeInTheDocument();
  });

  it('always asks for the shop number and the rider’s directions', () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText(/shop number/i), {
      target: { value: 'Shop 12' },
    });
    fireEvent.change(screen.getByLabelText(/directions for the rider/i), {
      target: { value: 'Blue gate' },
    });
    expect(latest).toMatchObject({
      shopNumber: 'Shop 12',
      directions: 'Blue gate',
    });
  });
});
