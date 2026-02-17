<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

## ERIS — Event Reconnaissance and Intelligence System

**Beta / Improved Version** — See `IMPROVEMENTS.md` for a full list of fixes and enhancements.

## Run locally

- **Prerequisites**: Node.js

```bash
npm install
```

Create/update `.env.local` (optional; only needed for Gemini features):

```bash
GEMINI_API_KEY=your_api_key_here
```

Run:

```bash
npm run dev
```

## Use OSINT sources (no API key needed)

ERIS supports free sources like **CISA RSS**, **NVD CVEs**, and **GitHub advisories**.

- Go to **Settings → OSINT Sources**
- Enable/disable sources and save

See `OSINT_SOURCES.md` for details.

# ERIS---Beta-Version