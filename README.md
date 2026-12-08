# PerStyle AI

A full-stack web app for sustainable fashion. Users digitise their wardrobe, get AI outfit suggestions, buy and sell pre-loved clothing, and share looks with a community.

Built as a Final Year Project (React + Node.js + MySQL + Python AI service).

## Features

| Area | What it does |
| --- | --- |
| **Accounts** | Register, sign in, profile, saved addresses, change password, "Forgot password?" reset link, upgrade a customer to a seller |
| **Wardrobe** | Upload clothing photos, search/filter, build and edit outfits, plan outfits on a calendar |
| **Marketplace** | Seller listings, search and filters, cart, wishlist, checkout (demo payment), order history and tracking, buyer-seller order chat |
| **Social feed** | Post outfits, like, comment, follow, Trending tab, report posts/comments |
| **AI services** | Visual similarity search, outfit recommendation, and a fashion chatbot that uses your own wardrobe |
| **Admin** | User management, listing and content moderation, date-range reports with PDF export |

### AI components
- **Visual search:** EfficientNet-B0 feature vectors + FAISS similarity search (Python FastAPI service). If the service is not running, the server falls back to a built-in image-feature engine (`sharp`), and the page shows which engine answered.
- **Outfit recommendation and chatbot:** a built-in rule-based stylist scores real combinations from the user's wardrobe (occasion, season, colour harmony, preferences, unworn pieces). If `GEMINI_API_KEY` is set, the chatbot also uses Google Gemini; otherwise it works fully offline.

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, Recharts
- **Backend:** Node.js, Express 4, Zod validation, JWT (HttpOnly cookie), bcrypt, Helmet, rate limiting, Multer
- **Database:** MySQL 8
- **AI service:** Python 3.11, FastAPI, PyTorch (EfficientNet-B0), FAISS
- **Optional:** Google Gemini API, SMTP (password-reset e-mail)

## Prerequisites

- Node.js 20 or later
- MySQL 8 running locally
- Python 3.11 (only for the EfficientNet + FAISS service; optional)

## Run locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
#    then edit .env: set DB_PASSWORD and a long random JWT_SECRET

# 3. Create the database, tables and demo data (first time only)
npm run db:setup
npm run db:align
npm run db:pdf-names
npm run db:product-columns
npm run db:outfit-items
npm run db:seed

# 4. Start the app (API + frontend on one port)
npm run dev
```

Open **http://localhost:3000**.

### Optional: EfficientNet + FAISS visual search

```bash
cd ai-service
pip install -r requirements.txt
uvicorn app:app --port 8001
```

Keep `AI_SERVICE_URL="http://127.0.0.1:8001"` in `.env`. The first start downloads the pre-trained weights, so internet access is needed once.

## Demo accounts

All demo accounts use the password `Password123!`.

| Role | Email |
| --- | --- |
| Customer | `elena.vance@example.com` |
| Seller | `julian.vintage@example.com` |
| Administrator | `admin@perstyle.ai` |

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `JWT_SECRET` | Signing key for the session cookie (use a long random value) |
| `PORT`, `NODE_ENV`, `CLIENT_ORIGIN` | Server settings |
| `AI_SERVICE_URL` | Python visual-search service (optional) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini chatbot replies (optional) |
| `DEMO_SHOW_RESET_LINK` | `true` shows the password-reset link on screen for demos |
| `SMTP_*`, `MAIL_FROM` | Real password-reset e-mail (optional) |
| `UPLOADS_DIR` | Fixed folder for uploaded photos (optional) |

Never commit your real `.env` file. It is ignored by `.gitignore`.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run lint` | TypeScript type check |
| `npm run build` then `npm start` | Production build and run |

## Security notes

Passwords are hashed with bcrypt; sessions use an HttpOnly cookie; every protected route checks the role on the server; inputs are validated with Zod; SQL uses parameterised queries; uploads are limited to JPEG/PNG/WEBP up to 5 MB with random file names; sign-in and AI endpoints are rate limited. Use HTTPS for any public deployment.

## Known limitations

- Payment is a demonstration only; no real payment is processed.
- Reset links appear on screen (demo mode) unless SMTP is configured.
- The built-in stylist is rule-based; Gemini is optional and not required.
