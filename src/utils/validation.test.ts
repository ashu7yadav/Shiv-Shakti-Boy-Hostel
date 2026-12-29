import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAvailableBeds,
  canApproveBooking,
  validateEnquiryInput,
  validateBookingInput,
  generateBookingReference,
  formatRoomPrice,
  buildWhatsAppHref,
  validateVisitInput,
  generateVisitReference,
  validateMaintenanceInput,
  getTodayDayId,
  generateReceiptNumber,
  validatePaymentSubmission,
  formatBillingMonth,
  buildUpiDeepLink,
} from './validation';
import {
  isSafeMediaUrl,
  extractYouTubeId,
  extractVimeoId,
  getVideoEmbedInfo,
  getGoogleMapsEmbedSrc,
} from './media';

test('calculateAvailableBeds clamps occupied beds and prevents negative availability', () => {
  assert.equal(calculateAvailableBeds(10, 4), 6);
  assert.equal(calculateAvailableBeds(10, 12), 0);
  assert.equal(calculateAvailableBeds(-2, 1), 0);
});

test('canApproveBooking blocks overbooking when capacity is exceeded', () => {
  assert.equal(canApproveBooking(8, 6, 2).allowed, true);
  const blocked = canApproveBooking(8, 7, 2);
  assert.equal(blocked.allowed, false);
  assert.match(blocked.reason || '', /only 1 bed available/);
});

test('validateEnquiryInput catches missing name and bad phone/email', () => {
  const errors = validateEnquiryInput({
    fullName: 'A',
    phone: '12',
    email: 'not-an-email',
    roomPreference: 'Single Sharing',
    moveInDate: '',
    message: '',
  });
  assert.ok(errors.fullName);
  assert.ok(errors.phone);
  assert.ok(errors.email);

  const ok = validateEnquiryInput({
    fullName: 'Rohan Sharma',
    phone: '+91 9876543210',
    email: 'rohan@example.com',
    roomPreference: 'Double Sharing',
    moveInDate: '2027-01-10',
    message: 'Looking for a quiet study room.',
  });
  assert.deepEqual(ok, {});
});

test('validateBookingInput validates beds and move-in date', () => {
  const errors = validateBookingInput({
    fullName: 'Amit Kumar',
    phone: '9876543210',
    email: '',
    roomType: 'Triple Sharing',
    bedsRequired: 0,
    moveInDate: '',
    duration: '6 months',
    message: '',
  });
  assert.ok(errors.bedsRequired);
  assert.ok(errors.moveInDate);
});

test('generateBookingReference produces SSBH- prefixed uppercase code', () => {
  const ref = generateBookingReference(42);
  assert.match(ref, /^SSBH-[A-Z0-9]{6}$/);
});

test('formatRoomPrice respects zero as Contact us and formats INR otherwise', () => {
  assert.equal(formatRoomPrice(0), 'Contact us');
  assert.equal(formatRoomPrice(6500), '₹6,500/mo');
  assert.equal(formatRoomPrice(6500, 'From ₹6,500'), 'From ₹6,500');
});

test('buildWhatsAppHref builds encoded link and ignores blank numbers', () => {
  assert.equal(buildWhatsAppHref(''), null);
  assert.equal(buildWhatsAppHref('123'), null);
  const href = buildWhatsAppHref('+91 98765 43210', 'Hi Hostel');
  assert.equal(href, 'https://wa.me/919876543210?text=Hi%20Hostel');
});

test('isSafeMediaUrl blocks javascript and data schemes', () => {
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeMediaUrl('https://example.com/photo.jpg'), true);
  assert.equal(isSafeMediaUrl('/assets/hostel/room-single.png'), true);
  assert.equal(isSafeMediaUrl('/api/media/hostel-videos/12345_tour.mp4'), true);
});

test('extractYouTubeId and getVideoEmbedInfo handle watch, short, and youtu.be URLs', () => {
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractVimeoId('https://vimeo.com/123456789'), '123456789');

  const yt = getVideoEmbedInfo('https://youtu.be/dQw4w9WgXcQ');
  assert.equal(yt.kind, 'youtube');
  assert.match(yt.thumbnailUrl, /dQw4w9WgXcQ/);
});

test('getGoogleMapsEmbedSrc falls back cleanly when unconfigured', () => {
  assert.equal(getGoogleMapsEmbedSrc('', ''), '');
  assert.match(getGoogleMapsEmbedSrc('', 'Boring Road, Patna'), /maps\.google\.com\/maps/);
});

test('validateVisitInput checks required fields and visitor bounds', () => {
  const bad = validateVisitInput({
    fullName: 'A',
    phone: '123',
    email: 'bad',
    visitDate: '',
    timeSlot: '',
    visitorsCount: 9,
    notes: '',
  });
  assert.ok(bad.fullName);
  assert.ok(bad.phone);
  assert.ok(bad.email);
  assert.ok(bad.visitDate);
  assert.ok(bad.timeSlot);
  assert.ok(bad.visitorsCount);

  const ok = validateVisitInput({
    fullName: 'Karan Mehta',
    phone: '+91 9876543210',
    email: 'karan@example.com',
    visitDate: '2027-02-01',
    timeSlot: '11:00 AM – 12:00 PM',
    visitorsCount: 2,
    notes: 'Visiting with father',
  });
  assert.deepEqual(ok, {});
});

test('generateVisitReference produces SSV- prefixed uppercase code', () => {
  assert.match(generateVisitReference(19), /^SSV-[A-Z0-9]{6}$/);
});

test('validateMaintenanceInput checks title, description, and category', () => {
  const bad = validateMaintenanceInput({ title: 'Hi', description: 'no', category: '' });
  assert.ok(bad.title);
  assert.ok(bad.description);
  assert.ok(bad.category);

  const ok = validateMaintenanceInput({
    title: 'Ceiling fan slow',
    description: 'The fan in room 204 is rotating very slowly on speed 5.',
    category: 'Electrical',
  });
  assert.deepEqual(ok, {});
});

test('getTodayDayId maps JS Date weekday accurately', () => {
  assert.equal(getTodayDayId(new Date('2026-12-28T12:00:00Z')), 'monday');
  assert.equal(getTodayDayId(new Date('2026-12-27T12:00:00Z')), 'sunday');
});

test('generateReceiptNumber produces SSR- prefixed uppercase code', () => {
  assert.match(generateReceiptNumber(7), /^SSR-[A-Z0-9]{6}$/);
});

test('validatePaymentSubmission checks amount, date, and UPI UTR requirement', () => {
  const badUpi = validatePaymentSubmission({
    billingMonth: '',
    amount: 0,
    paymentMethod: 'UPI',
    referenceUtr: '12',
    paymentDate: '',
  });
  assert.ok(badUpi.billingMonth);
  assert.ok(badUpi.amount);
  assert.ok(badUpi.referenceUtr);
  assert.ok(badUpi.paymentDate);

  const okCash = validatePaymentSubmission({
    billingMonth: 'December 2026',
    amount: 8500,
    paymentMethod: 'Cash',
    referenceUtr: '',
    paymentDate: '2026-12-29',
  });
  assert.deepEqual(okCash, {});

  const okUpi = validatePaymentSubmission({
    billingMonth: 'December 2026',
    amount: 8500,
    paymentMethod: 'UPI',
    referenceUtr: '436512345678',
    paymentDate: '2026-12-29',
  });
  assert.deepEqual(okUpi, {});
});

test('formatBillingMonth and buildUpiDeepLink format cleanly', () => {
  assert.match(formatBillingMonth(new Date('2026-12-15T12:00:00Z')), /December 2026/);
  assert.equal(buildUpiDeepLink('invalid-upi'), null);
  const link = buildUpiDeepLink('shivshakti@okaxis', 'Shiv Shakti Hostel', 8500, 'Dec Rent');
  assert.ok(link);
  assert.match(link, /^upi:\/\/pay\?/);
  assert.match(link, /pa=shivshakti%40okaxis/);
  assert.match(link, /am=8500/);
});
