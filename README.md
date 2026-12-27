# LocalLift AI

LocalLift AI turns a business brief and optional customer feedback into editable social media campaign drafts. It includes a searchable, source-labelled directory of 500 Karnataka shops, cafes, and restaurants.

## Features

- Create campaign drafts for Instagram, Facebook, or LinkedIn.
- Search the 500-listing directory and a separate owner-submitted public directory.
- Use business type, services, offers, audience, and area as the campaign brief.
- Optionally include review text that you have permission to reuse.
- Generate campaign text with Groq, with a built-in template when Groq is unavailable.
- Generate campaign images with Cloudflare Workers AI (FLUX.1 schnell), or upload your own.
- Save campaigns and images in the browser or in a Supabase account.

## About the directory data

The directory comes from a user-provided PDF. Listing details, short descriptions and review snippets are unverified. The snippets have no reviewer names or cited original source and must not be treated as verified testimonials. Check all details before using them in a campaign.

## Run locally

Start the backend:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

In a second terminal, start the frontend:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open the address Vite prints, normally `http://localhost:5173`.

## Configuration

Add these values to `backend/.env`:

```env
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
MAX_CAMPAIGNS_PER_USER_PER_DAY=25
MAX_IMAGES_PER_USER_PER_DAY=5
APP_MAX_CAMPAIGNS_PER_DAY=100
APP_MAX_IMAGES_PER_DAY=25
ALLOWED_ORIGINS=http://localhost:5173
```

Add these values to `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:8000
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Keep provider tokens and the Supabase service-role key in the backend environment. Never put them in frontend files, screenshots, or Git.

## Image generation and usage limits

The image prompt uses the business category, services, campaign objective, audience, area, and any stated offer. Review text is not included in image prompts. LocalLift enforces configurable application-level daily limits: 25 campaign requests and 5 image requests per signed-in user, plus app-wide defaults of 100 campaigns and 25 images. These limits are separate from provider account quotas or billing.

## Supabase setup

Campaign history works in the browser without an account. Supabase adds email and password sign-in, private campaign history, and private image storage.

For a new project, run these in the Supabase SQL Editor, in order:

1. `supabase/schema.sql`
2. `supabase/fix_campaign_generation_mode.sql`
3. `supabase/campaign_strategy_migration.sql`
4. `supabase/public_business_listings_migration.sql`
5. `supabase/public_business_listing_description_migration.sql`

Set the authentication Site URL to `http://localhost:5173` for local development. Add the production frontend URL to the authentication redirect URLs before deployment.

The `businesses` and `campaigns` tables are private to each account. Anyone can read `public_business_listings`, but only the submitting account can add, edit, or remove its rows.

## Project structure

```text
frontend/    React and Vite dashboard
backend/     FastAPI service and provider integrations
supabase/    PostgreSQL schema and migrations
```

Review drafts before publishing. Only include customer feedback you are authorised to use.
