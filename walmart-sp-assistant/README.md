# Walmart SP Assistant

An AI-powered assistant for Walmart Solution Provider onboarding, API integration, and response validation.

## Features
- 🚀 **Onboarding** – Registration, W-9, WFS, Seller Center, go-live checklist
- 🔌 **API Integration** – OAuth, feeds, orders, inventory, webhooks with code examples
- ✅ **Response Validator** – Paste any Walmart API JSON for instant diagnosis

---

## Deploy in 2 minutes (Netlify — FREE)

### Option A: Netlify Drop (No account needed)
1. Run `npm install && npm run build` in this folder
2. Go to https://app.netlify.com/drop
3. Drag and drop the `build/` folder
4. Get your live URL instantly ✅

### Option B: Netlify via GitHub
1. Push this folder to a GitHub repository
2. Go to https://app.netlify.com → "Add new site" → "Import from Git"
3. Select your repo — Netlify auto-detects the build settings
4. Click Deploy → get your `yoursite.netlify.app` URL ✅

### Option C: Vercel
1. Push to GitHub
2. Go to https://vercel.com → "New Project" → import repo
3. Vercel auto-detects React — click Deploy ✅

### Option D: Run Locally
```bash
npm install
npm start
```
Opens at http://localhost:3000

---

## Project Structure
```
walmart-sp-assistant/
├── public/
│   └── index.html
├── src/
│   ├── index.js
│   └── App.js          ← Main app (all code here)
├── package.json
├── netlify.toml        ← Netlify config
└── README.md
```

## Notes
- The app calls the Anthropic API directly from the browser
- No backend server needed
- References developer.walmart.com and marketplacelearn.walmart.com
