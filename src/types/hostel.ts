export type RoomType =
  | 'Single Sharing'
  | 'Double Sharing'
  | 'Triple Sharing'
  | 'Four Sharing'
  | 'Custom';

export type AvailabilityStatus =
  | 'Ask for availability'
  | 'Available'
  | 'Limited'
  | 'Full';

export type GalleryCategory =
  | 'Rooms'
  | 'Common Areas'
  | 'Dining & Food'
  | 'Facilities'
  | 'Hostel Exterior';

export type MediaType = 'image' | 'video';

export type GallerySize = 'standard' | 'tall' | 'wide';

export type EnquiryStatus = 'New' | 'Contacted' | 'Resolved';

export type BookingStatus =
  | 'Pending'
  | 'Contacted'
  | 'Approved'
  | 'Rejected'
  | 'Completed';

export interface RoomRecord {
  id: string;
  title: string;
  roomType: RoomType;
  description: string;
  price: number;
  priceLabel?: string;
  capacity: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  facilities: string[];
  images: string[];
  availability: AvailabilityStatus;
  securityDeposit?: number;
  electricityNote?: string;
  mealsIncluded?: boolean;
  isPublished: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FacilityRecord {
  id: string;
  title: string;
  description: string;
  icon: string;
  imageUrl: string;
  isPublished: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GalleryItemRecord {
  id: string;
  title: string;
  description: string;
  mediaType: MediaType;
  mediaUrl: string;
  thumbnailUrl: string;
  category: GalleryCategory;
  size?: GallerySize;
  isPublished: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettingsRecord {
  websiteTitle: string;
  tagline: string;
  logoUrl: string;
  faviconUrl?: string;
  heroBadge?: string;
  heroHeadingLine1: string;
  heroHeadingLine2?: string;
  heroHeadingPrefix3?: string;
  heroHeadingAccent?: string;
  heroSubtitle: string;
  heroImageUrl?: string;
  aboutBadge?: string;
  aboutHeading?: string;
  aboutHeadingAccent?: string;
  aboutParagraph1?: string;
  aboutParagraph2?: string;
  aboutImageMain?: string;
  aboutImageInset1?: string;
  aboutImageInset2?: string;
  aboutChecklist?: string[];
  facilitySpotlightHeading?: string;
  facilitySpotlightBody?: string;
  facilitySpotlightImage?: string;
  facilitySpotlightList?: string[];
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  visitingHours?: string;
  googleMapsUrl?: string;
  googleMapsEmbedUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  upiId?: string;
  upiPayeeName?: string;
  upiQrUrl?: string;
  seoDescription?: string;
  roomsDemoNote?: string;
  facilitiesDemoNote?: string;
  galleryDemoNote?: string;
  updatedAt?: unknown;
}

export interface EnquiryRecord {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  roomPreference: string;
  moveInDate: string;
  message: string;
  status: EnquiryStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingRequestRecord {
  id: string;
  reference: string;
  fullName: string;
  phone: string;
  email: string;
  roomId?: string;
  roomType: string;
  bedsRequired: number;
  moveInDate: string;
  duration: string;
  message: string;
  status: BookingStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: 'owner' | 'admin';
  createdAt?: unknown;
}

// --- Premium Feature Types ---

export type DayOfWeekId =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface MessMenuDayRecord {
  id: DayOfWeekId;
  day: string;
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
  displayOrder: number;
  updatedAt?: unknown;
}

export type VisitStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';

export interface VisitRequestRecord {
  id: string;
  reference: string;
  fullName: string;
  phone: string;
  email: string;
  visitDate: string;
  timeSlot: string;
  roomInterest: string;
  visitorsCount: number;
  notes: string;
  status: VisitStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type LandmarkCategory =
  | 'College'
  | 'Coaching'
  | 'Transit'
  | 'Hospital'
  | 'Market'
  | 'Other';

export interface LandmarkRecord {
  id: string;
  name: string;
  category: LandmarkCategory;
  distance: string;
  commuteTime: string;
  isPublished: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TestimonialRecord {
  id: string;
  name: string;
  role: string;
  rating: number;
  quote: string;
  roomType?: string;
  isPublished: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type FaqCategory =
  | 'Rules & Timings'
  | 'Fees & Deposit'
  | 'Food & Facilities'
  | 'Visitors & Safety'
  | 'General';

export interface FaqRecord {
  id: string;
  question: string;
  answer: string;
  category: FaqCategory;
  isPublished: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type NoticeCategory = 'General' | 'Mess' | 'Maintenance' | 'Fee Reminder' | 'Event';

export interface NoticeRecord {
  id: string;
  title: string;
  message: string;
  category: NoticeCategory;
  isPinned: boolean;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type RentStatus = 'Paid' | 'Due' | 'Overdue';

export interface ResidentRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  roomNumber: string;
  roomType: string;
  monthlyRent: number;
  dueDate: string;
  rentStatus: RentStatus;
  lastPaidDate?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type MaintenanceCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'Wi-Fi'
  | 'Cleaning'
  | 'Furniture'
  | 'Mess'
  | 'Other';

export type MaintenanceStatus = 'Open' | 'In Progress' | 'Resolved';

export interface MaintenanceRequestRecord {
  id: string;
  residentUid: string;
  residentEmail: string;
  residentName: string;
  roomNumber: string;
  category: MaintenanceCategory;
  priority: 'Normal' | 'Urgent';
  title: string;
  description: string;
  status: MaintenanceStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PaymentMethod = 'UPI' | 'Cash' | 'Bank Transfer' | 'Card';

export type PaymentStatus = 'Verified' | 'Pending Verification' | 'Rejected';

export interface RentPaymentRecord {
  id: string;
  receiptNumber: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}
