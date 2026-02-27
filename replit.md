# Easter Egg Hunt - QR Code Campaign

## Overview
A digital Easter Egg Hunt campaign platform for shopping centres. Shoppers scan QR codes placed around the centre to collect virtual Easter eggs and win prizes.

## Architecture
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui + Framer Motion
- **Backend**: Express.js with REST API
- **Database**: PostgreSQL with Drizzle ORM
- **QR Codes**: Generated server-side using `qrcode` package

## Key Features
- Shopper-facing mobile microsite with registration and egg collection
- Admin dashboard for managing campaigns, eggs, and participants  
- QR code generation for each egg location (printable)
- Progress tracking with animated egg reveals
- Completion page with reward/lucky draw entry

## Data Model
- `campaigns` - Hunt campaign configuration
- `eggs` - Individual egg locations with unique codes
- `participants` - Registered shoppers with session tokens
- `scans` - Track which participant scanned which egg

## Pages
- `/` - Landing page with campaign info and registration
- `/hunt` - Progress page showing collected eggs
- `/scan/:code` - Egg scanning page (QR codes link here)
- `/complete` - Completion/reward page
- `/admin` - Admin dashboard for campaign management

## Key Files
- `shared/schema.ts` - Database schema and types
- `server/routes.ts` - All API endpoints
- `server/storage.ts` - Database storage layer
- `server/seed.ts` - Seed data for demo campaign
- `client/src/pages/` - All page components
