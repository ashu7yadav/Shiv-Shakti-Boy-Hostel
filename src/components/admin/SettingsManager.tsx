import { useEffect, useState } from 'react';
import { BookOpen, Save, Upload } from 'lucide-react';
import { SAMPLE_CONTACT_SETTINGS } from '../../data/defaults';
import { uploadMediaFile } from '../../lib/firebase';
import { saveSiteSettings } from '../../lib/hostelService';
import { SiteSettingsRecord } from '../../types/hostel';
import { isSafeMediaUrl, validateUploadFile } from '../../utils/media';
import { SafeImage } from '../ui/SafeImage';

export function SettingsManager({
  section,
  settings,
  onRefresh,
  onNotify,
}: {
  section: 'about' | 'contact' | 'settings' | 'guide';
  settings: SiteSettingsRecord;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [draft, setDraft] = useState<SiteSettingsRecord>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const updateField = (key: keyof SiteSettingsRecord, value: string | string[]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleUpload = async (
    file: File | undefined,
    field: keyof SiteSettingsRecord,
    folder: 'hostel-branding' | 'hostel-images'
  ) => {
    if (!file) return;
    const check = validateUploadFile(file, 'image');
    if (!check.valid) {
      onNotify('error', check.error || 'Invalid image file.');
      return;
    }
    setUploadingField(field);
    try {
      const url = await uploadMediaFile(file, folder);
      updateField(field, url);
      onNotify('success', 'Image uploaded! Click Save Changes to apply.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? `Upload failed: ${err.message}`
          : 'Upload failed. You can also paste an HTTPS image URL.'
      );
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async () => {
    if (!draft.websiteTitle.trim()) {
      onNotify('error', 'Website title is required.');
      return;
    }
    const urlFields: (keyof SiteSettingsRecord)[] = [
      'logoUrl',
      'heroImageUrl',
      'aboutImageMain',
      'aboutImageInset1',
      'aboutImageInset2',
      'facilitySpotlightImage',
      'googleMapsUrl',
      'googleMapsEmbedUrl',
      'instagramUrl',
      'facebookUrl',
      'youtubeUrl',
    ];
    for (const f of urlFields) {
      const val = draft[f];
      if (typeof val === 'string' && val.trim() && !isSafeMediaUrl(val)) {
        onNotify('error', `Please enter a valid http(s) URL for ${f}.`);
        return;
      }
    }

    setSaving(true);
    try {
      await saveSiteSettings(draft);
      await onRefresh();
      onNotify('success', 'Changes saved and live on the website!');
    } catch {
      onNotify('error', 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (section === 'guide') {
    const steps = [
      'Sign in securely from Footer → Admin Login using your authorized Google account.',
      'Use Photo Gallery or Video Library in the sidebar to drag & drop hostel photos, add YouTube links, or upload MP4 tour videos anytime.',
      'Use Manage Rooms to update real monthly rent, room capacities, bed counts, and switch rooms between Published and Draft.',
      'Use Manage Contact Details to enter your real phone number, WhatsApp number, email, hostel address, visiting hours, and Google Maps link.',
      'Check Manage Enquiries and Booking Requests regularly. Use the one-click Call and WhatsApp buttons to reply to students immediately.',
      'Approve bookings only after speaking with the student — room bed inventory updates automatically to prevent overbooking.',
    ];
    return (
      <div className="max-w-3xl space-y-6">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-[#D8B98B]" />
            Owner Handover Guide
          </h2>
          <p className="text-sm text-[#C9BEB3] mt-1">
            Everything you need to run and update the Shiv Shakti Boys Hostel website independently.
          </p>
        </div>
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-6 space-y-4">
          {steps.map((step, i) => (
            <div key={step} className="flex gap-4">
              <span className="w-7 h-7 rounded-full bg-[#B8512A]/15 border border-[#B8512A]/35 text-[#DE7E52] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                {i + 1}
              </span>
              <p className="text-sm text-[#EFE6DB] leading-relaxed pt-0.5">{step}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">
            {section === 'about'
              ? 'Manage About Us'
              : section === 'contact'
                ? 'Manage Contact Details'
                : 'Website Branding & Settings'}
          </h2>
          <p className="text-sm text-[#C9BEB3]">
            Updates take effect on the live public website as soon as you save.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold glow-orange-btn cursor-pointer shrink-0"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {section === 'about' && (
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Heading</label>
              <input
                type="text"
                value={draft.aboutHeading || ''}
                onChange={(e) => updateField('aboutHeading', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Highlighted Accent Line</label>
              <input
                type="text"
                value={draft.aboutHeadingAccent || ''}
                onChange={(e) => updateField('aboutHeadingAccent', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#EFE6DB] mb-1">Paragraph 1</label>
            <textarea
              rows={3}
              value={draft.aboutParagraph1 || ''}
              onChange={(e) => updateField('aboutParagraph1', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-[#EFE6DB] mb-1">Paragraph 2</label>
            <textarea
              rows={2}
              value={draft.aboutParagraph2 || ''}
              onChange={(e) => updateField('aboutParagraph2', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-[#EFE6DB] mb-1">Checklist Highlights (comma-separated)</label>
            <input
              type="text"
              value={(draft.aboutChecklist || []).join(', ')}
              onChange={(e) =>
                updateField(
                  'aboutChecklist',
                  e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                )
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
            />
          </div>

          <div className="pt-2 border-t border-white/10">
            <label className="block text-xs text-[#EFE6DB] mb-2">Main About Image</label>
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <SafeImage src={draft.aboutImageMain} alt="About preview" className="w-28 h-20 rounded-xl object-cover border border-white/15 shrink-0" />
              <div className="flex-1 w-full space-y-2">
                <input
                  type="url"
                  value={draft.aboutImageMain || ''}
                  onChange={(e) => updateField('aboutImageMain', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white"
                />
                <label className="inline-flex items-center gap-1.5 text-xs text-[#DE7E52] font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingField === 'aboutImageMain' ? 'Uploading...' : 'Upload New Image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleUpload(e.target.files?.[0], 'aboutImageMain', 'hostel-images');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'contact' && (
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/8">
            <p className="text-xs text-[#C9BEB3]">
              Enter your real hostel contact info, or load sample details to test everything right away.
            </p>
            <button
              type="button"
              onClick={() => {
                setDraft((prev) => ({ ...prev, ...SAMPLE_CONTACT_SETTINGS }));
                onNotify('success', 'Sample contact details loaded. Click Save Changes to publish.');
              }}
              className="px-4 py-1.5 rounded-full border border-[#D8B98B]/40 text-xs font-semibold text-[#D8B98B] hover:bg-[#D8B98B]/10 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fill Sample Details
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Phone Number</label>
              <input
                type="tel"
                placeholder="+91 98765 43210"
                value={draft.phone || ''}
                onChange={(e) => updateField('phone', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">WhatsApp Number (with country code)</label>
              <input
                type="tel"
                placeholder="+91 98765 43210"
                value={draft.whatsapp || ''}
                onChange={(e) => updateField('whatsapp', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Email Address</label>
              <input
                type="email"
                placeholder="contact@example.com"
                value={draft.email || ''}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Visiting Hours</label>
              <input
                type="text"
                placeholder="Mon – Sun, 9:00 AM – 8:00 PM"
                value={draft.visitingHours || ''}
                onChange={(e) => updateField('visitingHours', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#EFE6DB] mb-1">Hostel Address</label>
            <textarea
              rows={2}
              placeholder="Full street address (also enables automatic map pin)"
              value={draft.address || ''}
              onChange={(e) => updateField('address', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-[#EFE6DB] mb-1">Google Maps Directions URL (optional)</label>
            <input
              type="url"
              placeholder="https://maps.google.com/..."
              value={draft.googleMapsUrl || ''}
              onChange={(e) => updateField('googleMapsUrl', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-[#EFE6DB] mb-1">Google Maps Embed URL (optional)</label>
            <input
              type="url"
              placeholder="https://www.google.com/maps/embed?..."
              value={draft.googleMapsEmbedUrl || ''}
              onChange={(e) => updateField('googleMapsEmbedUrl', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
            />
          </div>
        </div>
      )}

      {section === 'settings' && (
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Website Title</label>
              <input
                type="text"
                value={draft.websiteTitle}
                onChange={(e) => updateField('websiteTitle', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Brand Tagline</label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => updateField('tagline', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
          </div>

          {/* Logo Replacer */}
          <div className="p-4 rounded-xl bg-[#140E0C]/70 border border-white/10 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <SafeImage src={draft.logoUrl} alt="Logo preview" className="h-20 w-auto object-contain rounded-lg" />
            <div className="flex-1 w-full space-y-2">
              <label className="block text-xs text-[#EFE6DB]">Logo Image URL (PNG/SVG)</label>
              <input
                type="url"
                value={draft.logoUrl}
                onChange={(e) => updateField('logoUrl', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#231815] border border-white/12 text-xs text-white"
              />
              <label className="inline-flex items-center gap-1.5 text-xs text-[#DE7E52] font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingField === 'logoUrl' ? 'Uploading...' : 'Upload New Logo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleUpload(e.target.files?.[0], 'logoUrl', 'hostel-branding');
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {/* Hero Text */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Hero Line 1</label>
              <input type="text" value={draft.heroHeadingLine1} onChange={(e) => updateField('heroHeadingLine1', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Hero Orange Accent Phrase</label>
              <input type="text" value={draft.heroHeadingAccent || ''} onChange={(e) => updateField('heroHeadingAccent', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#EFE6DB] mb-1">Hero Subtitle</label>
            <textarea rows={2} value={draft.heroSubtitle} onChange={(e) => updateField('heroSubtitle', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
          </div>

          {/* Demo notes cleaner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Rooms Note (blank to hide)</label>
              <input type="text" value={draft.roomsDemoNote || ''} onChange={(e) => updateField('roomsDemoNote', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Facilities Note (blank to hide)</label>
              <input type="text" value={draft.facilitiesDemoNote || ''} onChange={(e) => updateField('facilitiesDemoNote', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Gallery Note (blank to hide)</label>
              <input type="text" value={draft.galleryDemoNote || ''} onChange={(e) => updateField('galleryDemoNote', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Instagram URL</label>
              <input type="url" value={draft.instagramUrl || ''} onChange={(e) => updateField('instagramUrl', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Facebook URL</label>
              <input type="url" value={draft.facebookUrl || ''} onChange={(e) => updateField('facebookUrl', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">YouTube Channel URL</label>
              <input type="url" value={draft.youtubeUrl || ''} onChange={(e) => updateField('youtubeUrl', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
