Tea Farm Ledger — 2026-12-27 Build
===================================
Offline-first: data saved in IndexedDB (Dexie), syncs on /api/sync/push when online.
- PWA: Supervisor-PWA-v0.2.0 (login ID+Pass, farm isolated, daily kg + Saturday FINAL)
- Admin: Admin-Web-v0.2.0 (Create Farm + Generate ID & Pass, WhatsApp card)
- API: apps/api/dist with farm_settings fix (excluded.settings) - will auto-deploy after Vercel 00:00 UTC reset
- DB: Turso never sleeps (not Supabase)

How offline works tomorrow:
1. Supervisor logs in once (ID 6-digit + 12-char pass) - token cached in localStorage
2. Collects kg offline all day - entries queued in outbox (Dexie)
3. Taps "Done for the day" - queues day.confirmed, not half-day
4. When back online, auto-sync (or Sync now) pushes to /api/sync/push -> cloud -> SMS fires to owner (farm_settings.ownerPhone)
5. SMS is server-side after sync, not offline.

Install PWA: open https://tea.virrtechsolutions.co.ke on phone Chrome -> Add to Home Screen
