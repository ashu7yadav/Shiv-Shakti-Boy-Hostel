import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_FACILITIES,
  DEFAULT_FAQS,
  DEFAULT_GALLERY,
  DEFAULT_LANDMARKS,
  DEFAULT_MESS_MENU,
  DEFAULT_NOTICES,
  DEFAULT_ROOMS,
  DEFAULT_SETTINGS,
  DEFAULT_TESTIMONIALS,
  SAMPLE_CONTACT_SETTINGS,
} from '../data/defaults';
import {
  AdminUserRecord,
  BookingRequestRecord,
  BookingStatus,
  DayOfWeekId,
  EnquiryRecord,
  EnquiryStatus,
  FacilityRecord,
  FaqRecord,
  GalleryItemRecord,
  LandmarkRecord,
  MaintenanceCategory,
  MaintenanceRequestRecord,
  MaintenanceStatus,
  MessMenuDayRecord,
  NoticeRecord,
  PaymentMethod,
  PaymentStatus,
  RentPaymentRecord,
  ResidentRecord,
  RoomRecord,
  SiteSettingsRecord,
  TestimonialRecord,
  VisitRequestRecord,
  VisitStatus,
} from '../types/hostel';
import {
  calculateAvailableBeds,
  canApproveBooking,
  generateBookingReference,
  generateReceiptNumber,
  generateVisitReference,
} from '../utils/validation';

function mergeSettingsWithDefaults(raw: Partial<SiteSettingsRecord>): SiteSettingsRecord {
  const merged: SiteSettingsRecord = { ...DEFAULT_SETTINGS, ...raw };
  const allContactBlank =
    !merged.phone?.trim() &&
    !merged.whatsapp?.trim() &&
    !merged.email?.trim() &&
    !merged.address?.trim() &&
    !merged.visitingHours?.trim();

  const hasOldSampleAddress =
    !merged.address?.trim() || merged.address.includes('Jaipur, Rajasthan 302017');
  const hasOldSamplePhone =
    !merged.phone?.trim() || merged.phone.trim() === '+91 98765 43210';
  const hasOldSampleMap =
    !merged.googleMapsUrl?.trim() || merged.googleMapsUrl.includes('Jaipur+Rajasthan+302017');

  if (allContactBlank) {
    return {
      ...merged,
      ...SAMPLE_CONTACT_SETTINGS,
      googleMapsUrl: hasOldSampleMap
        ? SAMPLE_CONTACT_SETTINGS.googleMapsUrl
        : merged.googleMapsUrl,
      instagramUrl: merged.instagramUrl?.trim() || SAMPLE_CONTACT_SETTINGS.instagramUrl,
      facebookUrl: merged.facebookUrl?.trim() || SAMPLE_CONTACT_SETTINGS.facebookUrl,
      youtubeUrl: merged.youtubeUrl?.trim() || SAMPLE_CONTACT_SETTINGS.youtubeUrl,
    };
  }
  return {
    ...merged,
    phone: hasOldSamplePhone ? SAMPLE_CONTACT_SETTINGS.phone : merged.phone,
    whatsapp: hasOldSamplePhone ? SAMPLE_CONTACT_SETTINGS.whatsapp : merged.whatsapp,
    address: hasOldSampleAddress ? SAMPLE_CONTACT_SETTINGS.address : merged.address,
    googleMapsUrl: hasOldSampleMap
      ? SAMPLE_CONTACT_SETTINGS.googleMapsUrl
      : merged.googleMapsUrl,
  };
}

export interface PublicSiteData {
  settings: SiteSettingsRecord;
  rooms: RoomRecord[];
  facilities: FacilityRecord[];
  gallery: GalleryItemRecord[];
  messMenu: MessMenuDayRecord[];
  landmarks: LandmarkRecord[];
  testimonials: TestimonialRecord[];
  faqs: FaqRecord[];
  hasLiveData: boolean;
}

export async function fetchPublicSiteData(): Promise<PublicSiteData> {
  try {
    const [
      settingsSnap,
      roomsSnap,
      facilitiesSnap,
      gallerySnap,
      messSnap,
      landmarksSnap,
      testimonialsSnap,
      faqsSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'settings', 'main')),
      getDocs(query(collection(db, 'rooms'), where('isPublished', '==', true), limit(50))),
      getDocs(query(collection(db, 'facilities'), where('isPublished', '==', true), limit(50))),
      getDocs(query(collection(db, 'gallery'), where('isPublished', '==', true), limit(120))),
      getDocs(query(collection(db, 'mess_menu'), limit(7))),
      getDocs(query(collection(db, 'landmarks'), where('isPublished', '==', true), limit(40))),
      getDocs(query(collection(db, 'testimonials'), where('isPublished', '==', true), limit(40))),
      getDocs(query(collection(db, 'faqs'), where('isPublished', '==', true), limit(60))),
    ]);

    const hasLiveSettings = settingsSnap.exists();
    const settings: SiteSettingsRecord = hasLiveSettings
      ? mergeSettingsWithDefaults(settingsSnap.data() as Partial<SiteSettingsRecord>)
      : DEFAULT_SETTINGS;

    const liveRooms = roomsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<RoomRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    const liveFacilities = facilitiesSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FacilityRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    const liveGallery = gallerySnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItemRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    const liveMess = messSnap.docs
      .map((d) => ({ id: d.id as DayOfWeekId, ...(d.data() as Omit<MessMenuDayRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    const liveLandmarks = landmarksSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<LandmarkRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    const liveTestimonials = testimonialsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TestimonialRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    const liveFaqs = faqsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FaqRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    return {
      settings,
      rooms: liveRooms.length > 0 ? liveRooms : DEFAULT_ROOMS,
      facilities: liveFacilities.length > 0 ? liveFacilities : DEFAULT_FACILITIES,
      gallery: liveGallery.length > 0 ? liveGallery : DEFAULT_GALLERY,
      messMenu: liveMess.length > 0 ? liveMess : DEFAULT_MESS_MENU,
      landmarks: liveLandmarks.length > 0 ? liveLandmarks : DEFAULT_LANDMARKS,
      testimonials: liveTestimonials.length > 0 ? liveTestimonials : DEFAULT_TESTIMONIALS,
      faqs: liveFaqs.length > 0 ? liveFaqs : DEFAULT_FAQS,
      hasLiveData:
        hasLiveSettings ||
        liveRooms.length > 0 ||
        liveFacilities.length > 0 ||
        liveGallery.length > 0,
    };
  } catch (error) {
    console.warn('Loading starter preview data due to Firestore read response:', error);
    return {
      settings: DEFAULT_SETTINGS,
      rooms: DEFAULT_ROOMS,
      facilities: DEFAULT_FACILITIES,
      gallery: DEFAULT_GALLERY,
      messMenu: DEFAULT_MESS_MENU,
      landmarks: DEFAULT_LANDMARKS,
      testimonials: DEFAULT_TESTIMONIALS,
      faqs: DEFAULT_FAQS,
      hasLiveData: false,
    };
  }
}

// --- Public Form Submissions (strictly validated; admin-only read) ---

export async function submitEnquiry(payload: {
  fullName: string;
  phone: string;
  email: string;
  roomPreference: string;
  moveInDate: string;
  message: string;
}): Promise<string> {
  const path = 'enquiries';
  try {
    const docRef = await addDoc(collection(db, path), {
      fullName: payload.fullName.trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      roomPreference: payload.roomPreference.trim() || 'Any Room',
      moveInDate: payload.moveInDate.trim(),
      message: payload.message.trim(),
      status: 'New' as EnquiryStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitBookingRequest(payload: {
  fullName: string;
  phone: string;
  email: string;
  roomId?: string;
  roomType: string;
  bedsRequired: number;
  moveInDate: string;
  duration: string;
  message: string;
}): Promise<{ id: string; reference: string }> {
  const path = 'booking_requests';
  const reference = generateBookingReference();
  try {
    const data: Record<string, unknown> = {
      reference,
      fullName: payload.fullName.trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      roomType: payload.roomType.trim(),
      bedsRequired: payload.bedsRequired,
      moveInDate: payload.moveInDate.trim(),
      duration: payload.duration.trim() || 'Flexible',
      message: payload.message.trim(),
      status: 'Pending' as BookingStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.roomId && payload.roomId.trim()) {
      data.roomId = payload.roomId.trim();
    }
    const docRef = await addDoc(collection(db, path), data);
    return { id: docRef.id, reference };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Admin Data Loaders ---

export async function checkIsAuthorizedAdmin(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAllAdminData() {
  const [
    settingsSnap,
    roomsSnap,
    facilitiesSnap,
    gallerySnap,
    enquiriesSnap,
    bookingsSnap,
    messSnap,
    visitsSnap,
    landmarksSnap,
    testimonialsSnap,
    faqsSnap,
    noticesSnap,
    residentsSnap,
    maintenanceSnap,
    paymentsSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'settings', 'main')),
    getDocs(query(collection(db, 'rooms'), limit(100))),
    getDocs(query(collection(db, 'facilities'), limit(100))),
    getDocs(query(collection(db, 'gallery'), limit(200))),
    getDocs(query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'), limit(200))),
    getDocs(query(collection(db, 'booking_requests'), orderBy('createdAt', 'desc'), limit(200))),
    getDocs(query(collection(db, 'mess_menu'), limit(7))),
    getDocs(query(collection(db, 'visit_requests'), orderBy('createdAt', 'desc'), limit(200))),
    getDocs(query(collection(db, 'landmarks'), limit(60))),
    getDocs(query(collection(db, 'testimonials'), limit(60))),
    getDocs(query(collection(db, 'faqs'), limit(80))),
    getDocs(query(collection(db, 'notices'), orderBy('createdAt', 'desc'), limit(80))),
    getDocs(query(collection(db, 'residents'), limit(200))),
    getDocs(query(collection(db, 'maintenance_requests'), orderBy('createdAt', 'desc'), limit(200))),
    getDocs(query(collection(db, 'rent_payments'), orderBy('createdAt', 'desc'), limit(200))),
  ]);

  const messMenu = messSnap.docs
    .map((d) => ({ id: d.id as DayOfWeekId, ...(d.data() as Omit<MessMenuDayRecord, 'id'>) }))
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  return {
    settings: settingsSnap.exists()
      ? mergeSettingsWithDefaults(settingsSnap.data() as Partial<SiteSettingsRecord>)
      : DEFAULT_SETTINGS,
    rooms: roomsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<RoomRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    facilities: facilitiesSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FacilityRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    gallery: gallerySnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItemRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    enquiries: enquiriesSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnquiryRecord, 'id'>),
    })),
    bookings: bookingsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BookingRequestRecord, 'id'>),
    })),
    messMenu: messMenu.length > 0 ? messMenu : DEFAULT_MESS_MENU,
    visits: visitsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VisitRequestRecord, 'id'>),
    })),
    landmarks: landmarksSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<LandmarkRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    testimonials: testimonialsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TestimonialRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    faqs: faqsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FaqRecord, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    notices: noticesSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NoticeRecord, 'id'>),
    })),
    residents: residentsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ResidentRecord, 'id'>),
    })),
    maintenanceRequests: maintenanceSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<MaintenanceRequestRecord, 'id'>),
    })),
    rentPayments: paymentsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<RentPaymentRecord, 'id'>),
    })),
  };
}

// --- One-time Starter Seed (explicit Admin action only) ---

export async function seedStarterContent(admin: AdminUserRecord): Promise<void> {
  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'admins', admin.uid), {
      uid: admin.uid,
      email: admin.email,
      displayName: admin.displayName || 'Hostel Owner',
      role: admin.role,
      createdAt: serverTimestamp(),
    });

    const settingsPayload: Record<string, unknown> = {
      ...DEFAULT_SETTINGS,
      updatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'settings', 'main'), settingsPayload);

    for (const room of DEFAULT_ROOMS) {
      const { id, ...rest } = room;
      batch.set(doc(db, 'rooms', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const fac of DEFAULT_FACILITIES) {
      const { id, ...rest } = fac;
      batch.set(doc(db, 'facilities', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of DEFAULT_GALLERY) {
      const { id, ...rest } = item;
      batch.set(doc(db, 'gallery', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const day of DEFAULT_MESS_MENU) {
      const { id, ...rest } = day;
      batch.set(doc(db, 'mess_menu', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }

    for (const lm of DEFAULT_LANDMARKS) {
      const { id, ...rest } = lm;
      batch.set(doc(db, 'landmarks', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const t of DEFAULT_TESTIMONIALS) {
      const { id, ...rest } = t;
      batch.set(doc(db, 'testimonials', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const f of DEFAULT_FAQS) {
      const { id, ...rest } = f;
      batch.set(doc(db, 'faqs', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const n of DEFAULT_NOTICES) {
      const { id, ...rest } = n;
      batch.set(doc(db, 'notices', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}

// --- Rooms CRUD ---

export async function saveRoom(room: Omit<RoomRecord, 'id' | 'createdAt' | 'updatedAt'>, id?: string): Promise<string> {
  const safeTotal = Math.max(0, Math.floor(room.totalBeds));
  const safeOccupied = Math.min(safeTotal, Math.max(0, Math.floor(room.occupiedBeds)));
  const safeAvailable = calculateAvailableBeds(safeTotal, safeOccupied);
  const cleanPayload = {
    title: room.title.trim(),
    roomType: room.roomType,
    description: room.description.trim(),
    price: Math.max(0, Number(room.price) || 0),
    priceLabel: (room.priceLabel || '').trim(),
    capacity: Math.max(1, Math.floor(room.capacity)),
    totalBeds: safeTotal,
    occupiedBeds: safeOccupied,
    availableBeds: safeAvailable,
    facilities: room.facilities.slice(0, 12).map((f) => f.trim()).filter(Boolean),
    images: room.images.slice(0, 8).map((u) => u.trim()).filter(Boolean),
    availability: room.availability,
    securityDeposit: Math.max(0, Number(room.securityDeposit) || 0),
    electricityNote: (room.electricityNote || '').trim().slice(0, 100),
    mealsIncluded: Boolean(room.mealsIncluded),
    isPublished: Boolean(room.isPublished),
    displayOrder: Math.max(0, Math.floor(room.displayOrder)),
    updatedAt: serverTimestamp(),
  };

  if (id) {
    try {
      await updateDoc(doc(db, 'rooms', id), cleanPayload);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `rooms/${id}`);
    }
  } else {
    try {
      const ref = await addDoc(collection(db, 'rooms'), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
      return ref.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'rooms');
    }
  }
}

export async function deleteRoom(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rooms/${id}`);
  }
}

// --- Facilities CRUD ---

export async function saveFacility(
  facility: Omit<FacilityRecord, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const cleanPayload = {
    title: facility.title.trim(),
    description: facility.description.trim(),
    icon: facility.icon.trim() || 'Sparkles',
    imageUrl: facility.imageUrl.trim(),
    isPublished: Boolean(facility.isPublished),
    displayOrder: Math.max(0, Math.floor(facility.displayOrder)),
    updatedAt: serverTimestamp(),
  };

  if (id) {
    try {
      await updateDoc(doc(db, 'facilities', id), cleanPayload);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `facilities/${id}`);
    }
  } else {
    try {
      const ref = await addDoc(collection(db, 'facilities'), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
      return ref.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'facilities');
    }
  }
}

export async function deleteFacility(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'facilities', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `facilities/${id}`);
  }
}

// --- Gallery (Photos & Videos) CRUD ---

export async function saveGalleryItem(
  item: Omit<GalleryItemRecord, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const cleanPayload = {
    title: item.title.trim(),
    description: item.description.trim(),
    mediaType: item.mediaType,
    mediaUrl: item.mediaUrl.trim(),
    thumbnailUrl: item.thumbnailUrl.trim(),
    category: item.category,
    size: item.size || 'standard',
    isPublished: Boolean(item.isPublished),
    displayOrder: Math.max(0, Math.floor(item.displayOrder)),
    updatedAt: serverTimestamp(),
  };

  if (id) {
    try {
      await updateDoc(doc(db, 'gallery', id), cleanPayload);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gallery/${id}`);
    }
  } else {
    try {
      const ref = await addDoc(collection(db, 'gallery'), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
      return ref.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'gallery');
    }
  }
}

export async function deleteGalleryItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

// --- Website Settings ---

export async function saveSiteSettings(settings: SiteSettingsRecord): Promise<void> {
  const allowedKeys: (keyof SiteSettingsRecord)[] = [
    'websiteTitle', 'tagline', 'logoUrl', 'faviconUrl',
    'heroBadge', 'heroHeadingLine1', 'heroHeadingLine2', 'heroHeadingPrefix3', 'heroHeadingAccent',
    'heroSubtitle', 'heroImageUrl',
    'aboutBadge', 'aboutHeading', 'aboutHeadingAccent',
    'aboutParagraph1', 'aboutParagraph2',
    'aboutImageMain', 'aboutImageInset1', 'aboutImageInset2', 'aboutChecklist',
    'facilitySpotlightHeading', 'facilitySpotlightBody', 'facilitySpotlightImage', 'facilitySpotlightList',
    'phone', 'whatsapp', 'email', 'address', 'visitingHours',
    'googleMapsUrl', 'googleMapsEmbedUrl',
    'instagramUrl', 'facebookUrl', 'youtubeUrl',
    'upiId', 'upiPayeeName', 'upiQrUrl',
    'seoDescription', 'roomsDemoNote', 'facilitiesDemoNote', 'galleryDemoNote',
  ];

  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  for (const key of allowedKeys) {
    if (settings[key] !== undefined) {
      payload[key] = settings[key];
    }
  }

  try {
    await setDoc(doc(db, 'settings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/main');
  }
}

// --- Enquiries Management ---

export async function updateEnquiryStatus(
  id: string,
  status: EnquiryStatus,
  adminNotes: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      status,
      adminNotes: adminNotes.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
  }
}

export async function deleteEnquiry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'enquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `enquiries/${id}`);
  }
}

// --- Booking Management with Transactional Overbooking Guard ---

export async function updateBookingStatus(
  booking: BookingRequestRecord,
  newStatus: BookingStatus,
  adminNotes: string
): Promise<void> {
  const bookingRef = doc(db, 'booking_requests', booking.id);
  try {
    if (newStatus === 'Approved' && booking.status !== 'Approved' && booking.roomId) {
      const roomRef = doc(db, 'rooms', booking.roomId);
      await runTransaction(db, async (tx) => {
        const roomSnap = await tx.get(roomRef);
        if (roomSnap.exists()) {
          const room = roomSnap.data() as RoomRecord;
          if (room.totalBeds > 0) {
            const check = canApproveBooking(room.totalBeds, room.occupiedBeds, booking.bedsRequired);
            if (!check.allowed) {
              throw new Error(check.reason || 'Insufficient beds available.');
            }
            const nextOccupied = room.occupiedBeds + booking.bedsRequired;
            const nextAvailable = calculateAvailableBeds(room.totalBeds, nextOccupied);
            tx.update(roomRef, {
              occupiedBeds: nextOccupied,
              availableBeds: nextAvailable,
              availability: nextAvailable === 0 ? 'Full' : nextAvailable <= 2 ? 'Limited' : 'Available',
              updatedAt: serverTimestamp(),
            });
          }
        }
        tx.update(bookingRef, {
          status: newStatus,
          adminNotes: adminNotes.trim().slice(0, 1000),
          updatedAt: serverTimestamp(),
        });
      });
    } else {
      await updateDoc(bookingRef, {
        status: newStatus,
        adminNotes: adminNotes.trim().slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Cannot approve:')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `booking_requests/${booking.id}`);
  }
}

export async function deleteBookingRequest(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'booking_requests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `booking_requests/${id}`);
  }
}

// --- Premium Feature Public & Resident Helpers ---

export async function submitVisitRequest(payload: {
  fullName: string;
  phone: string;
  email: string;
  visitDate: string;
  timeSlot: string;
  roomInterest: string;
  visitorsCount: number;
  notes: string;
}): Promise<{ id: string; reference: string }> {
  const path = 'visit_requests';
  const reference = generateVisitReference();
  try {
    const docRef = await addDoc(collection(db, path), {
      reference,
      fullName: payload.fullName.trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      visitDate: payload.visitDate.trim(),
      timeSlot: payload.timeSlot.trim(),
      roomInterest: payload.roomInterest.trim() || 'Any Room',
      visitorsCount: payload.visitorsCount,
      notes: payload.notes.trim(),
      status: 'Pending' as VisitStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docRef.id, reference };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchResidentPortalData(uid: string, email: string) {
  const lowerEmail = email.trim().toLowerCase();
  const [residentSnap, noticesSnap, ticketsSnap, paymentsSnap, settingsSnap] = await Promise.all([
    getDocs(query(collection(db, 'residents'), where('email', '==', lowerEmail), limit(5))),
    getDocs(query(collection(db, 'notices'), where('isPublished', '==', true), limit(40))),
    getDocs(query(collection(db, 'maintenance_requests'), where('residentUid', '==', uid), limit(50))),
    getDocs(query(collection(db, 'rent_payments'), where('residentEmail', '==', lowerEmail), limit(60))),
    getDoc(doc(db, 'settings', 'main')),
  ]);

  const resident = residentSnap.docs.length > 0
    ? ({ id: residentSnap.docs[0].id, ...(residentSnap.docs[0].data() as Omit<ResidentRecord, 'id'>) })
    : null;

  const notices = noticesSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<NoticeRecord, 'id'>) }))
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));

  const tickets = ticketsSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<MaintenanceRequestRecord, 'id'>) }))
    .reverse();

  const payments = paymentsSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<RentPaymentRecord, 'id'>) }))
    .sort((a, b) => (b.paymentDate || '').localeCompare(a.paymentDate || ''));

  const settings = settingsSnap.exists()
    ? mergeSettingsWithDefaults(settingsSnap.data() as Partial<SiteSettingsRecord>)
    : DEFAULT_SETTINGS;

  return { resident, notices, tickets, payments, settings };
}

export async function submitMaintenanceRequest(payload: {
  residentUid: string;
  residentEmail: string;
  residentName: string;
  roomNumber: string;
  category: MaintenanceCategory;
  priority: 'Normal' | 'Urgent';
  title: string;
  description: string;
}): Promise<string> {
  const path = 'maintenance_requests';
  try {
    const ref = await addDoc(collection(db, path), {
      residentUid: payload.residentUid,
      residentEmail: payload.residentEmail.trim().toLowerCase(),
      residentName: payload.residentName.trim().slice(0, 100),
      roomNumber: payload.roomNumber.trim().slice(0, 30),
      category: payload.category,
      priority: payload.priority,
      title: payload.title.trim().slice(0, 120),
      description: payload.description.trim().slice(0, 1000),
      status: 'Open' as MaintenanceStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Admin CRUD: Mess Menu ---

export async function saveMessMenuWeek(days: Omit<MessMenuDayRecord, 'updatedAt'>[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const day of days) {
      batch.set(doc(db, 'mess_menu', day.id), {
        day: day.day,
        breakfast: day.breakfast.trim().slice(0, 260),
        lunch: day.lunch.trim().slice(0, 260),
        snacks: day.snacks.trim().slice(0, 260),
        dinner: day.dinner.trim().slice(0, 260),
        displayOrder: day.displayOrder,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'mess_menu');
  }
}

// --- Admin CRUD: Visit Requests ---

export async function updateVisitStatus(
  id: string,
  status: VisitStatus,
  adminNotes: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'visit_requests', id), {
      status,
      adminNotes: adminNotes.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `visit_requests/${id}`);
  }
}

export async function deleteVisitRequest(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'visit_requests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `visit_requests/${id}`);
  }
}

// --- Admin CRUD: Landmarks ---

export async function saveLandmark(
  item: Omit<LandmarkRecord, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const payload = {
    name: item.name.trim().slice(0, 120),
    category: item.category,
    distance: item.distance.trim().slice(0, 40),
    commuteTime: item.commuteTime.trim().slice(0, 40),
    isPublished: Boolean(item.isPublished),
    displayOrder: Math.max(0, Math.floor(item.displayOrder)),
    updatedAt: serverTimestamp(),
  };
  if (id) {
    try {
      await updateDoc(doc(db, 'landmarks', id), payload);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `landmarks/${id}`);
    }
  }
  try {
    const ref = await addDoc(collection(db, 'landmarks'), { ...payload, createdAt: serverTimestamp() });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'landmarks');
  }
}

export async function deleteLandmark(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'landmarks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `landmarks/${id}`);
  }
}

// --- Admin CRUD: Testimonials ---

export async function saveTestimonial(
  item: Omit<TestimonialRecord, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const payload = {
    name: item.name.trim().slice(0, 100),
    role: item.role.trim().slice(0, 100),
    rating: Math.min(5, Math.max(1, Math.round(item.rating))),
    quote: item.quote.trim().slice(0, 600),
    roomType: (item.roomType || '').trim().slice(0, 60),
    isPublished: Boolean(item.isPublished),
    displayOrder: Math.max(0, Math.floor(item.displayOrder)),
    updatedAt: serverTimestamp(),
  };
  if (id) {
    try {
      await updateDoc(doc(db, 'testimonials', id), payload);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `testimonials/${id}`);
    }
  }
  try {
    const ref = await addDoc(collection(db, 'testimonials'), { ...payload, createdAt: serverTimestamp() });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'testimonials');
  }
}

export async function deleteTestimonial(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `testimonials/${id}`);
  }
}

// --- Admin CRUD: Rules & FAQs ---

export async function saveFaq(
  item: Omit<FaqRecord, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const payload = {
    question: item.question.trim().slice(0, 220),
    answer: item.answer.trim().slice(0, 1000),
    category: item.category,
    isPublished: Boolean(item.isPublished),
    displayOrder: Math.max(0, Math.floor(item.displayOrder)),
    updatedAt: serverTimestamp(),
  };
  if (id) {
    try {
      await updateDoc(doc(db, 'faqs', id), payload);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `faqs/${id}`);
    }
  }
  try {
    const ref = await addDoc(collection(db, 'faqs'), { ...payload, createdAt: serverTimestamp() });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'faqs');
  }
}

export async function deleteFaq(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'faqs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `faqs/${id}`);
  }
}

// --- Admin CRUD: Notices ---

export async function saveNotice(
  item: Omit<NoticeRecord, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const payload = {
    title: item.title.trim().slice(0, 140),
    message: item.message.trim().slice(0, 1200),
    category: item.category,
    isPinned: Boolean(item.isPinned),
    isPublished: Boolean(item.isPublished),
    updatedAt: serverTimestamp(),
  };
  if (id) {
    try {
      await updateDoc(doc(db, 'notices', id), payload);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notices/${id}`);
    }
  }
  try {
    const ref = await addDoc(collection(db, 'notices'), { ...payload, createdAt: serverTimestamp() });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'notices');
  }
}

export async function deleteNotice(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notices', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notices/${id}`);
  }
}

// --- Admin CRUD: Residents ---

export async function saveResident(
  item: Omit<ResidentRecord, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const payload = {
    name: item.name.trim().slice(0, 100),
    email: item.email.trim().toLowerCase().slice(0, 180),
    phone: item.phone.trim().slice(0, 20),
    roomNumber: item.roomNumber.trim().slice(0, 30),
    roomType: item.roomType.trim().slice(0, 60),
    monthlyRent: Math.max(0, Number(item.monthlyRent) || 0),
    dueDate: item.dueDate.trim().slice(0, 30),
    rentStatus: item.rentStatus,
    lastPaidDate: (item.lastPaidDate || '').trim().slice(0, 30),
    isActive: Boolean(item.isActive),
    updatedAt: serverTimestamp(),
  };
  if (id) {
    try {
      await updateDoc(doc(db, 'residents', id), payload);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `residents/${id}`);
    }
  }
  try {
    const ref = await addDoc(collection(db, 'residents'), { ...payload, createdAt: serverTimestamp() });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'residents');
  }
}

export async function deleteResident(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'residents', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `residents/${id}`);
  }
}

// --- Admin CRUD: Maintenance Tickets ---

export async function updateMaintenanceStatus(
  id: string,
  status: MaintenanceStatus,
  adminNotes: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'maintenance_requests', id), {
      status,
      adminNotes: adminNotes.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `maintenance_requests/${id}`);
  }
}

export async function deleteMaintenanceRequest(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'maintenance_requests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `maintenance_requests/${id}`);
  }
}

// --- Rent Payments & Receipts ---

export async function submitResidentPaymentProof(payload: {
  residentEmail: string;
  residentName: string;
  roomNumber: string;
  billingMonth: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceUtr?: string;
  paymentDate: string;
}): Promise<{ id: string; receiptNumber: string }> {
  const path = 'rent_payments';
  const receiptNumber = generateReceiptNumber();
  try {
    const data: Record<string, unknown> = {
      receiptNumber,
      residentEmail: payload.residentEmail.trim().toLowerCase().slice(0, 180),
      residentName: payload.residentName.trim().slice(0, 100),
      roomNumber: payload.roomNumber.trim().slice(0, 30),
      billingMonth: payload.billingMonth.trim().slice(0, 40),
      amount: Math.max(1, Math.round(Number(payload.amount))),
      paymentMethod: payload.paymentMethod,
      paymentDate: payload.paymentDate.trim().slice(0, 30),
      status: 'Pending Verification' as PaymentStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.referenceUtr && payload.referenceUtr.trim()) {
      data.referenceUtr = payload.referenceUtr.trim().slice(0, 80);
    }
    const ref = await addDoc(collection(db, path), data);
    return { id: ref.id, receiptNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createAdminRentPayment(
  payload: {
    residentEmail: string;
    residentName: string;
    roomNumber: string;
    billingMonth: string;
    amount: number;
    paymentMethod: PaymentMethod;
    referenceUtr?: string;
    paymentDate: string;
    status: PaymentStatus;
    adminNotes?: string;
  },
  markResidentPaidId?: string
): Promise<{ id: string; receiptNumber: string }> {
  const path = 'rent_payments';
  const receiptNumber = generateReceiptNumber();
  try {
    const paymentRef = doc(collection(db, path));
    const batch = writeBatch(db);
    const data: Record<string, unknown> = {
      receiptNumber,
      residentEmail: payload.residentEmail.trim().toLowerCase().slice(0, 180),
      residentName: payload.residentName.trim().slice(0, 100),
      roomNumber: payload.roomNumber.trim().slice(0, 30),
      billingMonth: payload.billingMonth.trim().slice(0, 40),
      amount: Math.max(1, Math.round(Number(payload.amount))),
      paymentMethod: payload.paymentMethod,
      paymentDate: payload.paymentDate.trim().slice(0, 30),
      status: payload.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.referenceUtr && payload.referenceUtr.trim()) {
      data.referenceUtr = payload.referenceUtr.trim().slice(0, 80);
    }
    if (payload.adminNotes && payload.adminNotes.trim()) {
      data.adminNotes = payload.adminNotes.trim().slice(0, 1000);
    }
    batch.set(paymentRef, data);

    if (markResidentPaidId && payload.status === 'Verified') {
      batch.update(doc(db, 'residents', markResidentPaidId), {
        rentStatus: 'Paid',
        lastPaidDate: payload.paymentDate.trim().slice(0, 30),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { id: paymentRef.id, receiptNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateRentPaymentStatus(
  id: string,
  status: PaymentStatus,
  adminNotes: string,
  residentToMarkPaid?: { id: string; paymentDate: string }
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'rent_payments', id), {
      status,
      adminNotes: adminNotes.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
    if (status === 'Verified' && residentToMarkPaid) {
      batch.update(doc(db, 'residents', residentToMarkPaid.id), {
        rentStatus: 'Paid',
        lastPaidDate: residentToMarkPaid.paymentDate,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rent_payments/${id}`);
  }
}

export async function deleteRentPayment(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rent_payments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rent_payments/${id}`);
  }
}
