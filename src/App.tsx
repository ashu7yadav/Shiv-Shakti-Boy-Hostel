import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_FACILITIES,
  DEFAULT_FAQS,
  DEFAULT_GALLERY,
  DEFAULT_LANDMARKS,
  DEFAULT_MESS_MENU,
  DEFAULT_ROOMS,
  DEFAULT_SETTINGS,
  DEFAULT_TESTIMONIALS,
} from './data/defaults';
import { testFirestoreConnection } from './lib/firebase';
import { fetchPublicSiteData } from './lib/hostelService';
import {
  FacilityRecord,
  FaqRecord,
  GalleryItemRecord,
  LandmarkRecord,
  MessMenuDayRecord,
  RoomRecord,
  SiteSettingsRecord,
  TestimonialRecord,
} from './types/hostel';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastBanner, type ToastState } from './components/ui/Toast';
import { Navbar } from './components/public/Navbar';
import { HeroSection } from './components/public/HeroSection';
import { HighlightsAndAbout } from './components/public/HighlightsAndAbout';
import { RoomsSection } from './components/public/RoomsSection';
import { FacilitiesSection } from './components/public/FacilitiesSection';
import { VideoTourSection } from './components/public/VideoTourSection';
import { GallerySection } from './components/public/GallerySection';
import { MessMenuSection } from './components/public/MessMenuSection';
import { TestimonialsSection } from './components/public/TestimonialsSection';
import { RulesFaqSection } from './components/public/RulesFaqSection';
import { ContactSection } from './components/public/ContactSection';
import { BookingModal } from './components/public/BookingModal';
import { VisitModal } from './components/public/VisitModal';
import { FloatingWhatsApp, Footer } from './components/public/FooterAndWhatsApp';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ResidentPortal } from './components/resident/ResidentPortal';

type RouteView = 'public' | 'admin' | 'resident';

function detectRoute(): RouteView {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.startsWith('/admin') || hash.startsWith('#/admin')) return 'admin';
  if (path.startsWith('/resident') || hash.startsWith('#/resident')) return 'resident';
  return 'public';
}

export default function App() {
  const [route, setRoute] = useState<RouteView>(detectRoute);
  const [settings, setSettings] = useState<SiteSettingsRecord>(DEFAULT_SETTINGS);
  const [rooms, setRooms] = useState<RoomRecord[]>(DEFAULT_ROOMS);
  const [facilities, setFacilities] = useState<FacilityRecord[]>(DEFAULT_FACILITIES);
  const [gallery, setGallery] = useState<GalleryItemRecord[]>(DEFAULT_GALLERY);
  const [messMenu, setMessMenu] = useState<MessMenuDayRecord[]>(DEFAULT_MESS_MENU);
  const [landmarks, setLandmarks] = useState<LandmarkRecord[]>(DEFAULT_LANDMARKS);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>(DEFAULT_TESTIMONIALS);
  const [faqs, setFaqs] = useState<FaqRecord[]>(DEFAULT_FAQS);

  const [preferredRoom, setPreferredRoom] = useState('');
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingInitialRoom, setBookingInitialRoom] = useState<RoomRecord | null>(null);
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 4500);
  }, []);

  const loadPublicData = useCallback(async () => {
    const data = await fetchPublicSiteData();
    setSettings(data.settings);
    setRooms(data.rooms);
    setFacilities(data.facilities);
    setGallery(data.gallery);
    setMessMenu(data.messMenu);
    setLandmarks(data.landmarks);
    setTestimonials(data.testimonials);
    setFaqs(data.faqs);
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const syncRoute = () => setRoute(detectRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigateTo = (next: RouteView) => {
    const nextPath = next === 'admin' ? '/admin' : next === 'resident' ? '/resident' : '/';
    window.history.pushState({}, '', nextPath);
    setRoute(next);
    window.scrollTo({ top: 0 });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleEnquireRoom = (roomType?: string) => {
    if (roomType) setPreferredRoom(roomType);
    scrollToSection('contact');
  };

  const handleBookRoom = (room: RoomRecord | null) => {
    setBookingInitialRoom(room);
    setBookingModalOpen(true);
  };

  return (
    <ErrorBoundary>
      {route === 'admin' ? (
        <AdminDashboard
          onBackToSite={() => navigateTo('public')}
          onSiteDataChanged={loadPublicData}
          onNotify={notify}
        />
      ) : route === 'resident' ? (
        <ResidentPortal
          onBackToSite={() => navigateTo('public')}
          onNotify={notify}
        />
      ) : (
        <div className="min-h-screen bg-[#140E0C] text-white">
          <Navbar
            settings={settings}
            onBookStay={() => handleBookRoom(null)}
            onOpenResidentPortal={() => navigateTo('resident')}
          />
          <main>
            <HeroSection
              settings={settings}
              onExploreRooms={() => scrollToSection('rooms')}
              onContactUs={() => scrollToSection('contact')}
            />
            <HighlightsAndAbout
              settings={settings}
              onExploreRooms={() => scrollToSection('rooms')}
            />
            <RoomsSection
              rooms={rooms}
              settings={settings}
              onEnquire={(type) => handleEnquireRoom(type)}
              onBookRoom={(room) => handleBookRoom(room)}
            />
            <FacilitiesSection
              facilities={facilities}
              settings={settings}
              onEnquire={() => handleEnquireRoom()}
            />
            <VideoTourSection
              items={gallery}
              onScheduleVisit={() => setVisitModalOpen(true)}
            />
            <GallerySection items={gallery} settings={settings} />
            <MessMenuSection menu={messMenu} />
            <TestimonialsSection testimonials={testimonials} />
            <RulesFaqSection faqs={faqs} />
            <ContactSection
              settings={settings}
              rooms={rooms}
              landmarks={landmarks}
              preferredRoom={preferredRoom}
              onScheduleVisit={() => setVisitModalOpen(true)}
              onNotify={notify}
            />
          </main>
          <Footer
            settings={settings}
            onOpenAdmin={() => navigateTo('admin')}
            onOpenResidentPortal={() => navigateTo('resident')}
          />
          <FloatingWhatsApp settings={settings} />

          <BookingModal
            isOpen={bookingModalOpen}
            initialRoom={bookingInitialRoom}
            rooms={rooms}
            onClose={() => setBookingModalOpen(false)}
            onNotify={notify}
          />
          <VisitModal
            isOpen={visitModalOpen}
            rooms={rooms}
            onClose={() => setVisitModalOpen(false)}
            onNotify={notify}
          />
        </div>
      )}

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </ErrorBoundary>
  );
}
