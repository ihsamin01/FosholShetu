# 🌾 ফসলসেতু — FosholShetu

**খেত থেকে ভোক্তা, এক সেতুতে** · *Farm to Consumer, One Bridge*

A dynamic-pricing agri-transport platform for Bangladeshi farmers — an "Uber for agricultural transport" — plus a trust layer that turns every delivery into a verifiable farm-to-consumer record.

> 🔗 **Live app:** https://foshol-shetu.vercel.app
>
> Built for **TechArenaX Vibe Coding Challenge — Season 01**
> Theme 03: **Power Everyday Business** → Agriculture & Local Supply Chains

---

## 🎯 The Problem

Bangladeshi farmers lose a large share of their crop's value because:
- They don't know **where** to sell for the best profit (local market vs city).
- Transport cost is **opaque and unpredictable**; middlemen control logistics and pricing.
- Consumers can't verify a product's **origin or fairness** — no trust record exists.

## 💡 The Solution

**FosholShetu** lets a farmer pick their harvest, instantly see a **live, dynamic truck fare** to nearby cities, book a vehicle from the nearest available driver, and automatically generate a **QR trust-record** of the journey that any buyer can scan.

---

## ✨ Features

### 🚚 Dynamic Transport Marketplace (core)
- **Live dynamic pricing** — fare surges on **weather, demand÷supply, season, and weekday/haat-day** (Uber-style surge, 100% real logic)
- **Where to sell** — sale value minus truck fare for each city, compared with the local haat _(uses sample market prices, not live rates)_
- **Multi-city fares** — compare village → nearby cities side by side
- **Fare transparency** — full breakdown (base + distance + weight × every factor)
- **📅 7-day forecast** — find the cheapest day to travel
- **Driver matching** — nearest available driver by location & vehicle type
- **Advance booking** — book ahead, pay the fare of the travel day
- **In-app chat + direct call**, two-way **ratings**

### 🔄 Smart Logistics
- **Backhaul offers** — empty returning trucks carry goods back at a discount
- **Pooled booking** — farmers on the same route share one truck and split the cost

### 🏷️ Trust Layer (farm-to-consumer)
- Every completed trip generates a **QR code**
- Buyers scan → verified **origin, journey timeline, and an auto-generated farm story**
- Trace data is **encoded in the QR URL** — works cross-device, no login needed

---

## ⚡ The Pricing Engine

```
Fare = ( BaseFare + perKm·distance + weightSurcharge )
       × WeatherFactor × SeasonFactor × DayFactor × DemandFactor
```

| Factor | Driven by | Range |
|--------|-----------|-------|
| Weather | OpenWeather API (rain = bad roads) | 1.0 – 1.4× |
| Season | Harvest-peak demand | 1.0 – 1.25× |
| Day | Market (haat) day / weekend | 0.9 – 1.15× |
| Demand (surge) | active requests ÷ available drivers | 1.0 – 2.0× |

See [`lib/pricing.js`](lib/pricing.js).

---

## 🛠️ Tech Stack

- **Next.js 16** (App Router) + **React 19**
- **Tailwind CSS v4**
- **Hind Siliguri** (Bangla web font)
- **qrcode** for trust-record generation
- **OpenWeather API** (optional, with deterministic fallback)
- **Supabase** (Postgres + Realtime) backend — shared, cross-device, live; falls back to **localStorage** when unconfigured

---

## 🚀 Run Locally

```bash
npm install
npm run dev     # http://localhost:3000
```

Production build:

```bash
npm run build && npm start
```

### Connect the Supabase backend (shared, realtime, cross-device)
1. Create a free project at **https://supabase.com**.
2. Open **SQL Editor → New query**, paste [`supabase/schema.sql`](supabase/schema.sql), and **Run**.
3. From **Project Settings**: copy the **Project URL** (Data API) and the **anon / public** API key.
4. Put them in `.env.local` (and in Vercel → Project → Settings → Environment Variables):
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```
5. Restart `npm run dev`. Demo data seeds itself on first load.

With these set, accounts, trips, drivers and chats are stored in Supabase and update **live across devices** — a driver registering in one place appears for a farmer searching that route in real time. Leave the two vars blank to run on single-device localStorage.

### Optional: live weather
```
NEXT_PUBLIC_OPENWEATHER_KEY=your_openweather_api_key
```
Without a key, the app uses a realistic deterministic weather simulation (still fully functional).

### Demo accounts
One demo farmer (with a 2,000 kg tomato batch) and eight demo drivers (at least one for every vehicle type) are pre-seeded:
```
Farmer: 01710000010   Password: 1234
Driver: 01710000001   Password: 1234
```
Data lives in the browser, so use both accounts in the **same browser**: log out of one, then log in to the other.

---

## ✅ What's Functional vs Planned

**Fully functional:** dynamic pricing engine, driver matching, booking, 7-day forecast, ratings, pooled booking, backhaul offers, QR trust-record, in-app chat.

**Seeded for demo:** the driver network (no real drivers yet — one device can play both roles) and the crop market prices ([`lib/market.js`](lib/market.js)).

**Planned:** live market prices, real-time push notifications, in-app VoIP calls, Supabase/live backend, full-scale pooling & backhaul matching.

---

## 🤖 AI Tools Used

- **Claude (Anthropic)** — product design, architecture, and code generation (vibe coding).

---

## 📄 License

Built for TechArenaX Vibe Coding Challenge S01. © 2026 FosholShetu.
