# Completing the final PerStyle AI system

Your fixed FYP document requires React, Node.js, MySQL, EfficientNet, FAISS and Gemini API. This repository now contains the MySQL schema and Python AI-service source needed to build that stack.

## 1. Install MySQL

Install MySQL Community Server 8.0 and MySQL Workbench. Keep the server port as `3306`. Create a `.env` file by copying `.env.example`, then enter your MySQL root password in `DB_PASSWORD`.

Run this from the project folder:

```powershell
npm run db:setup
```

This creates the `perstyle_ai` database and all tables specified by your FYP modules.

## 2. Install Python for EfficientNet and FAISS

Install Python 3.11 (64-bit) and select **Add Python to PATH** during installation. Then:

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app:app --port 8001
```

Keep that terminal open. Visit `http://127.0.0.1:8001/health` to confirm that EfficientNet and FAISS loaded.

## 3. Configure Gemini

Add your real Gemini API key to `.env`:

```text
GEMINI_API_KEY="your-key"
```

The key stays on the Node.js server; do not place it in React code.

## 4. Run the React + Node.js application

Open another terminal in the project root and run:

```powershell
npm run dev
```

For local development, HTTP is acceptable: `http://localhost:3000`. Enable HTTPS when deploying externally, for example through Render, Railway, Vercel, Nginx, or a cloud load balancer.

## Current system status

The Node.js API uses MySQL for account data, wardrobe, outfits, calendar entries, marketplace products, cart, orders, wishlist, posts, social activity, moderation, AI-use records and reports. The React views call these APIs while retaining the provided UI design.

The EfficientNet + FAISS service is implemented in `ai-service`. Once it is started, the visual-search endpoint indexes locally uploaded images and returns FAISS similarity matches. Without the Python service, the web application remains usable and transparently returns a local fallback ranking.

Gemini chat and outfit recommendations work with a real `GEMINI_API_KEY`; until then they deliberately use safe fallback suggestions. This lets you complete MySQL and the user interface before creating an external API key.
