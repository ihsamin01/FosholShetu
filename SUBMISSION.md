# 📋 Submission Guide — FosholShetu

TechArenaX Vibe Coding Challenge S01 · submit between **9–12 Dec 2026** via the official Google Form.

## ✅ Submission Checklist

| # | Required | Value / where |
|---|----------|---------------|
| 1 | Team name + Team ID | _(from registration)_ |
| 2 | Team leader's email | _(registered email)_ |
| 3 | Project title + short description | **FosholShetu** — dynamic-pricing agri-transport + farm-to-consumer trust layer |
| 4 | Live web app URL | **https://foshol-shetu.vercel.app** |
| 5 | GitHub repo URL | https://github.com/ihsamin01/FosholShetu |
| 6 | Final commit URL | _(the commit you submit — copy from GitHub)_ |
| 7 | Demo video URL | _(record using the script below)_ |
| 8 | Demo login | Farmer — `01710000010` / `1234` · Driver — `01710000001` / `1234` (same browser) |
| 9 | AI tools used | Claude (Anthropic) |
| 10 | Theme & category | Theme 03: Power Everyday Business → Agriculture & Local Supply Chains |

---

## 🚀 Deploy to Vercel (get the live URL)

1. Go to **vercel.com** → New Project → Import `ihsamin01/FosholShetu`.
2. Framework preset: **Next.js** (auto-detected). No config needed.
3. (Optional) add env var `NEXT_PUBLIC_OPENWEATHER_KEY` for live weather.
4. Deploy → copy the `*.vercel.app` URL → that's submission item #4.

---

## 🎬 Demo Video Script (~3–4 min)

**1. Problem (20s)** — "বাংলাদেশের কৃষক জানে না কোথায় বেচলে লাভ, পরিবহন খরচ অস্বচ্ছ, middleman নিয়ন্ত্রণ করে।"

**2. Farmer flow (90s)**
- Log in as the demo farmer `01710000010 / 1234` → open the ready টমেটো 2,000 kg batch.
- Show **💰 কোথায় বেচলে হাতে বেশি থাকবে** → best city vs local haat (say the market prices are sample data).
- Show **live fares** to Jashore / Khulna / Dhaka.
- Change vehicle → price changes. Tap **ভাড়ার হিসাব** → show weather × season × day × demand breakdown (the innovation).
- Tap **📅 সেরা দিন** → 7-day forecast, cheapest day highlighted.
- Point out **👥 শেয়ার বুকিং** (pooling) if another request exists.
- Send a transport **request**.

**3. Driver flow (45s)**
- Log in as driver `01710000001 / 1234`.
- Show the incoming request (nearest first) with surge transparency → **accept**.
- Mark a trip **complete** → mention it creates a **backhaul return offer**.

**4. Trust layer (45s)**
- Back as farmer → completed trip → **🏷️ QR বিশ্বাস-রেকর্ড** → open the trace page.
- Scan the QR from another phone → show origin, journey timeline, **farm story**.

**5. Close (20s)** — "এক app-এ গতিশীল দাম, স্বচ্ছ পরিবহন আর খেত-থেকে-ভোক্তা বিশ্বাস। ফসলসেতু।"

> Tip: trigger surge by sending several requests / toggling drivers off, so the price visibly moves on camera.
