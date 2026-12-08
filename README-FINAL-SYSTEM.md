# PerStyle AI final-system setup

This version keeps the existing React UI while adding a protected Express API.

## What is implemented

- Real registration and sign-in with bcrypt password hashes.
- JWT session in an HttpOnly cookie; no token is placed in localStorage.
- Customer, seller and administrator roles enforced by API middleware.
- Persistent MySQL data using the `perstyle_ai` schema.
- Protected JPEG, PNG and WEBP uploads (maximum 5 MB) with random filenames outside the public source tree.
- Server-side validation, Helmet security headers, CORS and rate limits for sign-in and AI endpoints.
- API-backed wardrobe, outfits, calendar, seller listings, cart, checkout/orders, wishlist, social posts, likes, comments and follows.
- Administrator moderation, user management, and the three PDF-downloadable date-range reports required by the FYP.
- Gemini-backed chat/recommendations when a key is configured, with safe local fallbacks; EfficientNet + FAISS visual-search integration when the Python service is running.

## Demo accounts

All seeded accounts use password `Password123!`.

- Customer: `elena.vance@example.com`
- Seller: `julian.vintage@example.com`
- Administrator: `admin@perstyle.ai`

## Run locally

1. Copy `.env.example` to `.env`, and enter `DB_PASSWORD` and a long `JWT_SECRET`.
2. For a new database, run `npm run db:setup`, `npm run db:align`, `npm run db:pdf-names`, `npm run db:product-columns`, `npm run db:outfit-items`, then `npm run db:seed`.
3. Run `npm run dev`.
4. Open `http://localhost:3000` and sign in with a demo account.

## Before final deployment

Use HTTPS for public deployment. Local development may use `http://localhost:3000`. Keep the same API rules: bcrypt passwords, HttpOnly JWT cookie, backend RBAC, server-side validation and upload checking.

## Visual similarity search

- Without the Python service the app uses a built-in local engine (colour + silhouette + edge features, computed with `sharp`). It really compares the uploaded photo with your wardrobe photos and active marketplace listings.
- For the FYP technology (EfficientNet-B0 + FAISS) run the Python service, then keep `AI_SERVICE_URL="http://127.0.0.1:8001"` in `.env`:
  `cd ai-service && pip install -r requirements.txt && uvicorn app:app --port 8001`
  The page shows which engine answered ("Search engine: ..."). Gemini is not needed for visual search.
- Items must have an uploaded photo (JPEG/PNG/WEBP) to be searchable.

## Upgrading to a new version folder (important)

Uploaded photos are files in `data/uploads` inside the project folder, while the database only stores their names. When you unzip a new version into a new folder, copy the old `data/uploads` folder into the new project first (and copy `.env`), otherwise item photos show as missing. To avoid this permanently, set `UPLOADS_DIR` in `.env` to a fixed folder.

## Notifications, order chat, addresses and payments (v21)

- New tables (`notifications`, `user_addresses`, `order_messages`) are created automatically when the server starts. No manual migration.
- Bell icon in the header: likes, comments, new followers, new orders (for sellers) and chat messages. It refreshes every 10 seconds.
- Messages page: one chat per order and seller. Open it from Order History ("Message Seller") or from a notification.
- Posts and comments show "just now", "12 seconds ago", "5 minutes ago", "3 hours ago"...
- Profile > Saved Addresses: add several addresses and choose a default. Checkout pre-selects the default and fills the phone number from the profile.
- Payment (demo only, nothing is charged or stored): card, online banking, e-wallet or cash on delivery. Each needs its own details; card, bank and wallet payments also ask for a 6-digit code (any 6 digits). Card numbers, passwords and PINs are never sent to the server.

## v22 changes

- **Become a Seller (FR-06):** Profile page now has a "Become a Seller" card for customers (terms checkbox, then `POST /api/profile/upgrade-to-seller`). The login token is re-issued with the new role, so Seller Listings appears immediately. Sellers see a "Seller account active" card instead.
- **Personalised Fashion Assistant:** replies are built from your own wardrobe (colour, season, occasion, wear count), saved outfits, calendar plans, profile style preferences, active marketplace listings, your latest order and what you told the assistant earlier ("I like navy", "I avoid red", "my size is M", "my budget is 80"). Ask "what do you know about me" to see what it remembers. Works without any Gemini key (`stylist-context.ts`, `local-stylist.ts`).
- **Outfit Recommendation:** scores real combinations (occasion/dress level, season, colour harmony, your liked/avoided colours, unworn pieces first), explains each choice, offers "Try Another", and suggests matching pre-loved marketplace pieces for anything your wardrobe lacks.
- **Report PDF names:** the suggested file name is `PerStyle_<Report-Type>_<start>_to_<end>`, e.g. `PerStyle_Marketplace-Activity-Report_2026-12-02_to_2026-12-05`.
- **Order details:** click any order to see progress, items, totals, delivery address and payment. Orders store their own copy of the delivery address, so deleting or editing a saved address never affects an order. While an order is still Processing the buyer can switch its address to another saved one (the seller is notified).

## v22.1 changes

- **Chat understands situations:** "tomorrow at 6pm, Penang beach, play and take photos" is split into when, where and activities; the reply covers light/heat/mosquitoes at that hour, getting wet, photo-friendly colours, then picks from your wardrobe with a note per piece and suggests marketplace items for gaps. "Other suggestions" gives the next-best combination (or says honestly when your wardrobe only allows one).
- **Aesthetic Direction now really changes the result** (each has a one-line explanation under the dropdown) and the recommendation shows an honest fit label plus warnings (for example "too casual for business") and marketplace pieces that would fit better.
- **Wardrobe item names matter:** the assistant only knows what is saved (name, category, colour, season, occasion, material, notes). Name items descriptively, e.g. "Black drawstring shorts".
- **Report PDF file name:** `UserActivityReport_01-12-2026_to_05-12-2026` (type + start + end).

## v23 changes (requirements check against FYP Chapter 3)

- **Seller upgrade now fills the `sellers` table** (also admin role changes, and a start-up backfill for users that were missing a row in `customers` / `sellers` / `administrators`).
- **Gemini model** default is `gemini-3.6-flash` (`gemini-2.0-flash` is retired). Change it with `GEMINI_MODEL` in `.env`. Without a key the built-in local stylist is used.
- **FR-07 Password reset:** "Forgot password?" on the login page. No e-mail server exists, so the link is printed in the server console; with `DEMO_SHOW_RESET_LINK="true"` it is also shown on screen. Links last 15 minutes and work once. Set the value to `"false"` for real use.
- **FR-16 Edit outfits:** pencil icon on each saved outfit.
- **FR-32/33 Sales records and order status:** the Seller Listings page lists each sold item with the buyer and address; the seller marks it Shipped, then Delivered (no skipping). The buyer is notified and the order status updates (an order with several sellers is Shipped only when all items are shipped). The fake "Seller Rating 4.92" card was replaced with real Items Sold / revenue.
- **FR-39 Trending:** new "Trending" tab (likes + 2 x comments, top 10).
- **FR-53/54/44 Content moderation is now real:** users can report posts and comments; the admin page shows real reports with reasons, a comment list with sentiment labels (positive / neutral / negative, word-based), and Remove really deletes the content and notifies the author. Before, admin removals were only hidden on screen and disappeared after a refresh. Users can also delete their own posts and comments.
- **Listings:** admin approve/remove now saves (the status change was previously dropped). Sellers only see their own listings.
- **Validation:** passwords need 8+ characters with upper-case, lower-case and a number; phone numbers are checked; checkout validates the delivery address, rejects buying your own listing, and cannot sell the same item twice; a second-hand item can only be in a cart once.

## v24 - second audit fixes
- Suspended or deleted accounts are blocked immediately (the server re-checks the account on every request; role changes also apply without logging in again).
- Admin cannot demote/suspend their own account; admin edits validate phone numbers and return 404 for unknown users.
- Calendar only accepts outfits that belong to the signed-in user.
- Profile phone uses the same strict rule as registration; wrong upload file types now show a clear message.
- Listings: maximum price and "original price cannot be lower than price" validation.
- System Monitoring now shows real measurements (API latency, database ping, uptime, memory, counts, recent database activity, stylist engine mode) instead of hard-coded numbers.

## v25 - real password-reset e-mail
Fill SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / MAIL_FROM in `.env` (see `.env.example`, Gmail app password works). The reset link is then e-mailed; set DEMO_SHOW_RESET_LINK="false". Without SMTP the demo on-screen link is used. Run `npm install` once (adds nodemailer).

## v26
- Profile pictures: a neutral user icon is shown when a user has no photo or the photo file is missing (shared `Avatar` component).
- Account Settings: removed the non-functional preference toggles. Change Password and Deactivate Account are now real (current password checked on the server; deactivation signs out, removes the user's listings, an admin can reactivate).
- System Monitoring removed from the admin menu (admins now open User Management after login). The code and API remain in the project.

## v27
- PDF report: the daily-trend lines are drawn as a plain SVG, so they are always connected and printed.
- AI Service Usage report no longer lists "Wardrobe items available to AI" and "Saved outfits".

## v28
- The top search bar now works: it filters the Wardrobe, Marketplace, User Management and Marketplace Moderation pages (press Enter on other pages to jump to Wardrobe, or User Management for admins). It clears when you change page.
- Profile, Wardrobe, Outfit Creation and Calendar reload their data when opened, so counts (e.g. "Styled Outfits") are never stale.
