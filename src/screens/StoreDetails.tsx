import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { ImageUpload } from '../components/ui/ImageUpload';
import { CategoryPicker } from '../components/CategoryPicker';
import { percentText } from '../lib/fees';
import { ScreenHeader } from '../components/layout/ScreenHeader';
import { useUpdateProfile, useVendorProfile } from '../hooks/useProfile';
import { ApiError } from '../lib/api';
import { requiredProblem, toE164 } from '../lib/validate';
import { BusinessLocation } from '../components/settings/BusinessLocation';
import type { ProfileChanges } from '../lib/services/profile.service';
import {
  emptyLocation,
  locationFields,
  locationProblems,
  type LocationDraft,
} from '../lib/business-location';

/**
 * How the business looks to a buyer.
 *
 * Only changed fields are sent. The backend accepts a partial patch and refuses an empty
 * one, so sending the whole form back would overwrite fields this screen never showed —
 * and would fail outright if nothing was edited.
 */
export function StoreDetails() {
  const navigate = useNavigate();
  const { data: profile, isLoading } = useVendorProfile();
  const update = useUpdateProfile();

  const [form, setForm] = useState({
    businessName: '',
    businessCategory: '',
    businessDescription: '',
    whatsappNumber: '',
  });
  const [logo, setLogo] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  /** Where riders collect from, as being edited. */
  const [location, setLocation] = useState<LocationDraft>(emptyLocation());
  const pinned = !!profile?.businessLocation;
  const editLocation = useCallback((patch: Partial<LocationDraft>) => {
    setLocation((current) => ({ ...current, ...patch }));
    setErrors((current) => ({
      ...current,
      ...(patch.choice !== undefined || patch.typing ? { location: null } : {}),
      ...(patch.address !== undefined ? { address: null } : {}),
      ...(patch.shopNumber !== undefined ? { shopNumber: null } : {}),
    }));
    setSaved(false);
  }, []);

  useEffect(() => {
    if (!profile) return;
    setForm({
      businessName: profile.businessName ?? '',
      businessCategory: profile.businessCategory ?? '',
      businessDescription: profile.businessDescription ?? '',
      whatsappNumber: profile.whatsappNumber ?? '',
    });
    setLogo(profile.businessLogoUrl);
    setLocation(
      emptyLocation({
        address: profile.businessAddress ?? '',
        shopNumber: profile.businessShopNumber ?? '',
        directions: profile.businessDirections ?? '',
      }),
    );
  }, [profile]);

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: null }));
    setSaved(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFailure(null);

    const problems = {
      businessName: requiredProblem(form.businessName, 'Business name'),
      // Nobody is locked out: a vendor with an address but no pin can still save the
      // rest — the banner keeps asking. One with no address at all must set it.
      ...locationProblems(location, {
        pinRequired: !pinned && !profile?.businessAddress?.trim(),
        shopNumberRequired: !!location.choice || !!profile?.businessShopNumber,
      }),
      businessCategory:
        form.businessCategory !== (profile?.businessCategory ?? '') &&
        form.businessCategory.trim().length < 2
          ? 'Pick what you sell, or tell us'
          : null,
      whatsappNumber:
        form.whatsappNumber && !toE164(form.whatsappNumber)
          ? 'Enter a valid number, like 0801 234 5678'
          : null,
    };
    if (Object.values(problems).some(Boolean)) {
      setErrors(problems);
      return;
    }

    // Only what actually changed — see the note above.
    const changes: ProfileChanges = {};
    // The pin (and, for a GPS pin, the words) only when set here; shop number and
    // directions only when they changed.
    const where = locationFields(location);
    if (where.businessPlace) changes.businessPlace = where.businessPlace;
    if (where.businessPin) changes.businessPin = where.businessPin;
    if (
      where.businessAddress !== undefined &&
      (where.businessPin ||
        where.businessAddress !== (profile?.businessAddress ?? ''))
    )
      changes.businessAddress = where.businessAddress;
    if (
      where.businessShopNumber !== (profile?.businessShopNumber ?? '') &&
      where.businessShopNumber
    )
      changes.businessShopNumber = where.businessShopNumber;
    if (
      (where.businessDirections ?? '') !== (profile?.businessDirections ?? '')
    )
      changes.businessDirections = where.businessDirections ?? null;
    if (form.businessName !== (profile?.businessName ?? ''))
      changes.businessName = form.businessName.trim();
    if (form.businessCategory !== (profile?.businessCategory ?? ''))
      changes.businessCategory = form.businessCategory.trim();
    if (form.businessDescription !== (profile?.businessDescription ?? ''))
      changes.businessDescription = form.businessDescription.trim();
    if (form.whatsappNumber !== (profile?.whatsappNumber ?? '')) {
      const e164 = toE164(form.whatsappNumber);
      if (e164) changes.whatsappNumber = e164;
    }
    if (logo && logo !== profile?.businessLogoUrl)
      changes.businessLogoUrl = logo;

    if (Object.keys(changes).length === 0) {
      navigate(-1);
      return;
    }

    try {
      await update.mutateAsync(changes);
      // Saved: the profile now carries the pin, and the form is reset from it.
      setSaved(true);
    } catch (cause) {
      setFailure(
        cause instanceof ApiError
          ? cause.message
          : 'Could not save that. Check your connection and try again.',
      );
    }
  };

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      <ScreenHeader title="Store details" />

      <form onSubmit={submit} className="flex flex-1 flex-col gap-5 px-4 pb-6">
        <div>
          <p className="mb-1.5 text-[13px] font-bold text-ink-soft">Logo</p>
          <ImageUpload value={logo} onChange={setLogo} />
        </div>

        <Field
          label="Business name"
          value={form.businessName}
          onChange={(event) => set('businessName')(event.target.value)}
          error={errors.businessName}
          maxLength={100}
        />

        <CategoryPicker
          value={form.businessCategory}
          onChange={set('businessCategory')}
          error={errors.businessCategory}
        />
        {profile?.commission?.basis === 'CUSTOM' && (
          <p className="-mt-3 text-[13px] text-ink-soft">
            You have a rate agreed with Recommend:{' '}
            <strong className="text-ink">
              {percentText(profile.commission.percent)}
            </strong>{' '}
            of each sale, whatever you sell.
          </p>
        )}

        <BusinessLocation
          draft={location}
          onChange={editLocation}
          saved={
            profile?.businessLocation
              ? {
                  address: profile.businessAddress ?? '',
                  source: profile.businessLocation.source ?? null,
                }
              : null
          }
          errors={errors}
        />
        {!pinned && profile?.businessAddress && !location.choice && (
          <p className="-mt-2 text-[12px] leading-snug text-ink-soft">
            Now: {profile.businessAddress}. Set your exact spot above so riders
            can find you.
          </p>
        )}

        <Field
          label="WhatsApp number"
          type="tel"
          inputMode="tel"
          placeholder="0801 234 5678"
          value={form.whatsappNumber}
          onChange={(event) => set('whatsappNumber')(event.target.value)}
          error={errors.whatsappNumber}
        />

        <div>
          <label
            htmlFor="about"
            className="mb-1.5 block text-[13px] font-bold text-ink-soft"
          >
            About your business
          </label>
          <textarea
            id="about"
            rows={4}
            maxLength={500}
            placeholder="Home-style Nigerian cooking, made fresh every morning."
            value={form.businessDescription}
            onChange={(event) => set('businessDescription')(event.target.value)}
            className="w-full rounded-2xl border border-hairline bg-surface px-4 py-3 text-ink outline-none placeholder:text-ink-faint"
          />
        </div>

        {failure && (
          <p
            role="alert"
            className="rounded-2xl bg-accent/10 px-4 py-3 text-[13px] leading-snug text-accent"
          >
            {failure}
          </p>
        )}

        {saved && (
          <p className="rounded-2xl bg-mint px-4 py-3 text-[13px] font-bold text-brand">
            Saved.
          </p>
        )}

        <div className="mt-auto pt-4">
          <Button type="submit" loading={isLoading || update.isPending}>
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}
