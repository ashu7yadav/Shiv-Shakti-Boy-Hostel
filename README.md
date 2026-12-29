# Shiv Shakti Boys Hostel — Website & Admin CMS

**Tagline:** STAY • STUDY • GROW

A modern, dark hospitality website and complete Admin CMS dashboard for **Shiv Shakti Boys Hostel**, backed by Firebase Firestore, Authentication (Google Sign-In), and Firebase Storage.

## Features

- **Public Website (`/`)**:
  - Sticky transparent-to-blurred navigation bar with mobile drawer and smooth scrolling.
  - Full-screen cinematic hero using the Shiv Shakti crest logo and provided interior artwork.
  - Highlights, About Us collage, and Why Choose Shiv Shakti sections.
  - Rooms & Pricing with sharing-type and availability filters, Room Details modal, and enquiry links.
  - Configurable Facilities grid and Comfort Meets Convenience spotlight card.
  - Photo & Video Gallery with category filters, masonry grid, fullscreen Photo Lightbox, and YouTube/Vimeo/MP4 Video Playback modal.
  - Contact section with configurable Phone, WhatsApp, Email, Hostel Address, Visiting Hours, Google Maps embed, and validated Enquiry Form.
  - Booking Request modal generating unique `SSBH-XXXXXX` references.
  - Floating WhatsApp button across public pages.

- **Admin CMS Dashboard (`/admin`)**:
  - Protected via Firebase Google Sign-In (`ashutosh7yadav@gmail.com` bootstrapped as owner).
  - Real-time KPI overview and one-click Starter Content loader.
  - **Photo Gallery Manager**: Drag-and-drop multi-photo upload (with progress bar), HTTPS URL support, category assignment, ordering, publish/hide toggle, and delete confirmation.
  - **Video Library Manager**: Add YouTube links (auto thumbnail + preview), Vimeo links, or upload MP4/WebM videos directly, reorder, hide, or delete anytime.
  - **Rooms & Pricing**: Full CRUD, multi-photo uploads, rent pricing, bed inventory, availability statuses, and overbooking protection on booking approval.
  - **Facilities Manager**: Full CRUD with visual Lucide icon picker and ordering.
  - **Enquiries & Booking Requests**: Search, status filters, one-click Call & WhatsApp follow-up links, private admin notes, and deletion confirmation.
  - **About Us, Contact Details, Logo & Branding Settings**: Update all text, contact info, maps link, logo, hero banner, and demo notices without writing code.

## Owner Quick Guide

1. Scroll to the footer and click **Admin Login** (or visit `/admin`).
2. Sign in with your authorized Google account.
3. On first visit, click **Load Starter Content** on the Dashboard overview to populate the database with the starter rooms, facilities, gallery items, and branding.
4. Use **Manage Photos** and **Manage Videos** to add, reorder, hide, or remove media anytime.
5. Use **Contact Details** to add your real phone number, WhatsApp number, email, address, and Google Maps link.
6. Use **Manage Rooms** to enter real monthly rent and bed availability, and clear demo notices inside **Website Settings**.

## Database & Security Notes

- Firestore collections: `admins`, `rooms`, `facilities`, `gallery`, `settings`, `enquiries`, `booking_requests`.
- Security rules (`firestore.rules`) enforce public reads only on published content, strict validation on public enquiry/booking submissions, private PII isolation for enquiries and bookings, safe URL checks, and admin-only management.
- Please review and harden `firestore.rules` before sharing the app broadly or adding additional administrator accounts.
