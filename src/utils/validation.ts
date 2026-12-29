/**
 * Pure validation, formatting, inventory, and WhatsApp helpers.
 */

export const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface EnquiryInput {
  fullName: string;
  phone: string;
  email: string;
  roomPreference: string;
  moveInDate: string;
  message: string;
}

export interface BookingInput {
  fullName: string;
  phone: string;
  email: string;
  roomType: string;
  bedsRequired: number;
  moveInDate: string;
  duration: string;
  message: string;
}

export function validateEnquiryInput(input: EnquiryInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = input.fullName.trim();
  const phone = input.phone.trim();
  const email = input.email.trim();

  if (name.length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  } else if (name.length > 100) {
    errors.fullName = 'Name must be 100 characters or fewer.';
  }

  if (!PHONE_REGEX.test(phone)) {
    errors.phone = 'Please enter a valid mobile number (7–20 digits).';
  }

  if (email && !EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address or leave it blank.';
  }

  if (input.message.trim().length > 1500) {
    errors.message = 'Message must be 1,500 characters or fewer.';
  }

  return errors;
}

export function validateBookingInput(input: BookingInput): Record<string, string> {
  const errors = validateEnquiryInput({
    fullName: input.fullName,
    phone: input.phone,
    email: input.email,
    roomPreference: input.roomType,
    moveInDate: input.moveInDate,
    message: input.message,
  });

  if (!input.roomType.trim()) {
    errors.roomType = 'Please choose a preferred room type.';
  }

  if (!Number.isInteger(input.bedsRequired) || input.bedsRequired < 1 || input.bedsRequired > 10) {
    errors.bedsRequired = 'Please select between 1 and 10 beds.';
  }

  if (!input.moveInDate.trim()) {
    errors.moveInDate = 'Please select your expected move-in date.';
  }

  return errors;
}

export function generateBookingReference(seed?: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let value = '';
  const randomBytes =
    typeof seed === 'number'
      ? Array.from({ length: 6 }, (_, i) => (seed + i * 31) % chars.length)
      : Array.from({ length: 6 }, () => Math.floor(Math.random() * chars.length));
  for (const idx of randomBytes) {
    value += chars[idx];
  }
  return `SSBH-${value}`;
}

export function calculateAvailableBeds(totalBeds: number, occupiedBeds: number): number {
  const safeTotal = Math.max(0, Math.floor(Number.isFinite(totalBeds) ? totalBeds : 0));
  const safeOccupied = Math.min(
    safeTotal,
    Math.max(0, Math.floor(Number.isFinite(occupiedBeds) ? occupiedBeds : 0))
  );
  return safeTotal - safeOccupied;
}

export function canApproveBooking(
  totalBeds: number,
  occupiedBeds: number,
  bedsRequired: number
): { allowed: boolean; reason?: string } {
  if (bedsRequired <= 0) {
    return { allowed: false, reason: 'Beds required must be at least 1.' };
  }
  const available = calculateAvailableBeds(totalBeds, occupiedBeds);
  if (totalBeds > 0 && bedsRequired > available) {
    return {
      allowed: false,
      reason: `Cannot approve: only ${available} bed${available === 1 ? '' : 's'} available in this room category.`,
    };
  }
  return { allowed: true };
}

export function formatRoomPrice(price: number, priceLabel?: string): string {
  if (priceLabel && priceLabel.trim()) return priceLabel.trim();
  if (!price || price <= 0) return 'Contact us';
  return `₹${price.toLocaleString('en-IN')}/mo`;
}

export function buildWhatsAppHref(rawPhone?: string, customMessage?: string): string | null {
  if (!rawPhone || !rawPhone.trim()) return null;
  const digits = rawPhone.replace(/[^0-9]/g, '');
  if (digits.length < 7) return null;
  const text =
    customMessage ||
    'Hello, I am interested in staying at Shiv Shakti Boys Hostel. Please share room availability and details.';
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function formatTimestamp(value: unknown): string {
  if (!value) return 'Just now';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  if (value instanceof Date) {
    return value.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return 'Recent';
}

export const VISIT_TIME_SLOTS = [
  '9:30 AM – 10:30 AM',
  '11:00 AM – 12:00 PM',
  '2:00 PM – 3:00 PM',
  '4:00 PM – 5:00 PM',
  '6:00 PM – 7:00 PM',
] as const;

export interface VisitInput {
  fullName: string;
  phone: string;
  email: string;
  visitDate: string;
  timeSlot: string;
  visitorsCount: number;
  notes: string;
}

export function validateVisitInput(input: VisitInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = input.fullName.trim();
  const phone = input.phone.trim();
  const email = input.email.trim();

  if (name.length < 2 || name.length > 100) {
    errors.fullName = 'Please enter your full name (2–100 characters).';
  }
  if (!PHONE_REGEX.test(phone)) {
    errors.phone = 'Please enter a valid mobile number (7–20 digits).';
  }
  if (email && !EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address or leave it blank.';
  }
  if (!input.visitDate.trim()) {
    errors.visitDate = 'Please pick a visit date.';
  }
  if (!input.timeSlot.trim()) {
    errors.timeSlot = 'Please pick a preferred time slot.';
  }
  if (!Number.isInteger(input.visitorsCount) || input.visitorsCount < 1 || input.visitorsCount > 6) {
    errors.visitorsCount = 'Select between 1 and 6 visitors.';
  }
  if (input.notes.trim().length > 800) {
    errors.notes = 'Notes must be 800 characters or fewer.';
  }
  return errors;
}

export function generateVisitReference(seed?: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let value = '';
  const randomBytes =
    typeof seed === 'number'
      ? Array.from({ length: 6 }, (_, i) => (seed + i * 17) % chars.length)
      : Array.from({ length: 6 }, () => Math.floor(Math.random() * chars.length));
  for (const idx of randomBytes) {
    value += chars[idx];
  }
  return `SSV-${value}`;
}

export function validateMaintenanceInput(input: {
  title: string;
  description: string;
  category: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 3 || input.title.trim().length > 120) {
    errors.title = 'Please enter a short issue title (3–120 characters).';
  }
  if (input.description.trim().length < 5 || input.description.trim().length > 1000) {
    errors.description = 'Please describe the issue (5–1,000 characters).';
  }
  if (!input.category.trim()) {
    errors.category = 'Please select a category.';
  }
  return errors;
}

export function getTodayDayId(date = new Date()):
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday' {
  const map = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ] as const;
  return map[date.getDay()];
}

export const PAYMENT_METHODS = ['UPI', 'Cash', 'Bank Transfer', 'Card'] as const;

export function generateReceiptNumber(seed?: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let value = '';
  const randomBytes =
    typeof seed === 'number'
      ? Array.from({ length: 6 }, (_, i) => (seed + i * 23) % chars.length)
      : Array.from({ length: 6 }, () => Math.floor(Math.random() * chars.length));
  for (const idx of randomBytes) {
    value += chars[idx];
  }
  return `SSR-${value}`;
}

export function formatBillingMonth(date = new Date()): string {
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function validatePaymentSubmission(input: {
  billingMonth: string;
  amount: number;
  paymentMethod: string;
  referenceUtr: string;
  paymentDate: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.billingMonth.trim() || input.billingMonth.trim().length > 40) {
    errors.billingMonth = 'Please specify the billing month (e.g., December 2026).';
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 500000) {
    errors.amount = 'Enter a valid rent amount between ₹1 and ₹5,00,000.';
  }
  if (!PAYMENT_METHODS.includes(input.paymentMethod as (typeof PAYMENT_METHODS)[number])) {
    errors.paymentMethod = 'Select a valid payment method.';
  }
  if (!input.paymentDate.trim()) {
    errors.paymentDate = 'Please select the payment date.';
  }
  if (input.paymentMethod === 'UPI' && input.referenceUtr.trim().length < 4) {
    errors.referenceUtr = 'Please enter the UPI / UTR transaction reference (at least 4 characters).';
  } else if (input.referenceUtr.trim().length > 80) {
    errors.referenceUtr = 'Transaction reference must be 80 characters or fewer.';
  }
  return errors;
}

export function buildUpiDeepLink(
  upiId?: string,
  payeeName?: string,
  amount?: number,
  note?: string
): string | null {
  const cleanId = (upiId || '').trim();
  if (!cleanId || !/^[\w.\-]{2,}@[\w.\-]{2,}$/.test(cleanId)) return null;
  const params = new URLSearchParams();
  params.set('pa', cleanId);
  params.set('pn', (payeeName || 'Shiv Shakti Boys Hostel').trim().slice(0, 80));
  if (amount && Number.isFinite(amount) && amount > 0) {
    params.set('am', String(Math.round(amount)));
  }
  params.set('cu', 'INR');
  if (note && note.trim()) {
    params.set('tn', note.trim().slice(0, 60));
  }
  return `upi://pay?${params.toString()}`;
}
