# Varam Life Reset — starter application

React + Vite frontend and Node/Express + MongoDB backend.

## Requirements
- Node.js 20 or newer
- MongoDB local service or MongoDB Atlas connection
- Visual Studio Code

## 1. Configure the backend
```bash
cd server
cp .env.example .env
```
Edit `.env`. Set your MongoDB connection string, a long random `JWT_SECRET`, and admin name/email/password. Use a password of at least 12 characters.

## 2. Start the backend
```bash
npm install
npm run seed:admin
npm run dev
```
The API runs at `http://localhost:5001`.

## 3. Start the frontend
Open a second terminal:
```bash
cd client
npm install
```
Create `client/.env` if needed:
```env
VITE_API_URL=http://localhost:5001/api
```
Then run:
```bash
npm run dev
```
Open the URL printed by Vite, normally `http://localhost:5173`. On the admin login page, **Continue as guest** opens a read-only sample preview if the API is unavailable; this preview does not access or modify database content.

## 4. Admin
Open `/admin/login` and sign in with the credentials configured in `server/.env`. From the dashboard:
- **Contact Form** edits contact-page copy, topic and reply choices, and contact form fields (including custom questions, ordering, field types, and required/optional status).
- **Booking Availability** sets weekly opening hours, customer-selectable session durations, registrations allowed per start time, and date-specific blocked periods.
- **Appointments & Slots** manages booking requests and existing one-off slots.
- **Edit About page** manages About-page copy and images; **Logo & Navbar** updates the logo, brand name, tagline and navigation.

The public Contact page includes separate enquiry and booking flows. Booking requests show a detail review and a success confirmation; requests remain pending until an admin confirms them. Image uploads are limited to JPEG, PNG, WebP or AVIF files up to 5 MB and are stored in `server/uploads`; include that folder in deployment backups and use persistent storage in production.

During local testing, choose **Continue as guest** for a read-only dashboard preview. Guest access is available only outside production; set `ENABLE_ADMIN_GUEST_ACCESS=false` in `server/.env` to turn it off during development.

## Included
- Responsive public website starter
- Home, About, Services, Approach, Contact and Booking pages
- MongoDB models for admin, services, booking requests and contact enquiries
- JWT admin login and protected service CRUD APIs
- Public booking and contact enquiry APIs
- Basic request validation, rate limiting, Helmet and CORS

## Important before production
This is a working foundation, not the complete 727-line specification. Booking availability and admin-managed contact forms are implemented, but a full CMS/page editor, media library, blog, testimonials, newsletter/unsubscribe, SEO management, email notifications, audit logging, stronger privacy controls and broader automated tests still need implementation. Review legal/privacy requirements and have the counselling service owner verify all public copy. Do not add invented credentials, testimonials or clinical claims.
