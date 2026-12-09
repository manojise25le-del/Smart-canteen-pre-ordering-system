# Arsh Foods — Public Pre-Ordering & QR Menu System

A full-stack food pre-ordering platform built with **Next.js 16 (App Router, TypeScript, Tailwind CSS v4)** and a **relational SQLite database (`node:sqlite`, Node 24+)** for instant zero-config setup.

## Features
- **Public Storefront (`/`, `/menu`, `/food/[id]`):** Browse categories (`Breakfast`, `Lunch`, `Snacks`, `Beverages`, `Shakes`, `Fast Food`, `Combos`), search dishes, inspect restaurant-style food photography, and manage your cart.
- **Scan-to-Order Menu QR (`/qr`, `/admin/qr`):** Generate printable table & counter QR standees (`?table=TBL-04`, `?category=...`) that open the menu directly and automatically pre-fill the table code at checkout.
- **Time-Slot Pre-Ordering & Checkout (`/cart`, `/checkout`):** Select pickup slots (8:00 AM – 10:00 PM), pay via interactive UPI QR or at the pickup counter, and automatically enforce unpaid no-show penalties.
- **Live Order Tracking & Pickup Pass (`/orders`, `/orders/[id]`, `/order-confirmation/[id]`):** View ordered dish photos, scannable counter pickup passes (`PICKUP-#`), real-time kitchen status progression, and pre-prep cancellations/refunds.
- **Kitchen & Admin Portal (`/admin`, `/admin/orders`, `/admin/payments`, `/admin/penalties`, `/admin/food`, `/admin/categories`, `/admin/qr`):** Split-screen staff auth, live KPIs, order workflow transitions, counter payment verification, penalty settlement/waiving, and full menu/photo/category CRUD.

## Database
- Schema DDL: `db/schema.sql` (`users`, `categories`, `foods`, `orders`, `order_items`, `penalties` with foreign keys and constraints).
- Runtime database file: `data/canteen.db` locally (falls back to OS temp storage on ephemeral serverless runtimes, auto-seeded on first request).

## Getting Started (Node 24+)

```bash
npm install
npm run build
npm run start
```

Open `http://localhost:3000`.

## Demo Credentials
- **Customer:** `aarav@example.com` / `Customer@123` (or `Student@123`)
- **Customer (Unpaid Penalty Flow):** `rohan@example.com` / `Customer@123`
- **Arsh Foods Admin / Staff:** `admin@canteen.com` / `Admin@123`
