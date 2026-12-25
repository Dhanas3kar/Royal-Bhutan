# Royal Bhutan — Lottery Results Website (Google Sheets / Excel Driven)

Responsive, translucent **Royal Bhutan** lottery results platform powered directly by **Google Sheets** (or a local Excel workbook).

---

## Draw Schedule
- **`10 AM`** — Morning Draw (`10:00`)
- **`2 PM`** — Afternoon Draw (`14:00`)
- **`5 PM`** — Evening Draw (`17:00`)

## Prize Pool (5 Prizes per Draw)
All 5 prize allocations are derived automatically from the 5-digit winning number (preserving leading zeros at every tier):

| Rank | Allocation | Prize Amount | Example (`01234`) |
| :--- | :--- | :--- | :--- |
| 1st Prize | 5 Digit | **₹1,00,000** | `01234` |
| 2nd Prize | 4 Digit | **₹75,000** | `1234` |
| 3rd Prize | 3 Digit | **₹15,000** | `234` |
| 4th Prize | 2 Digit | **₹1,500** | `34` |
| 5th Prize | 1 Digit | **₹150** | `4` |

---

## Google Sheet Format
```text
Date        | Time  | Series | Number | Draw No | Status
2026-12-25  | 10 AM | KRX    | 01234  | RB-01   | Official Confirmed
2026-12-25  | 2 PM  | DRJ    | 48271  | RB-02   | Official Confirmed
2026-12-25  | 5 PM  | KLX    | 92736  | RB-03   | Pending Verification
```
*(Format the `Number` column as **Plain text** so leading zeros like `01234` stay intact. Changes auto-sync every 5 seconds.)*

---

## Pages
- **`Today` (`/`)**: Today's `10 AM` / `2 PM` / `5 PM` tabs, featured 5-digit winning number + full 5-tier prize breakdown, PDF download.
- **`History` (`/history`)**: Filter by date, draw slot, and exact 5-digit number, with direct PDF downloads.
- **`Charts` (`/charts`)**: Monthly date × draw matrix with CSV export.

## Running Locally
```bash
npm install
npm run build
npm run start
```
Open `http://localhost:3000`.
