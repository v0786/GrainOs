# GrainOS Setup (from zero)

## 1. Clone
```bash
git clone https://github.com/v0786/GrainOs.git
cd GrainOs
git checkout main
pnpm install
```

## 2. Env
Copy `.env.example` to `.env.local` and fill values:

- **Supabase**: create project, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- **WhatsApp Meta Cloud API**: set `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_BUSINESS_ACCOUNT_ID`.
- **NVIDIA**: set `NVIDIA_API_KEY` (used by 8-layer AI agent).

## 3. Database
Run `supabase/migrations/0001_init.sql` in Supabase SQL editor (or `supabase db push`).
This creates tables matching `src/types/database.ts` and basic org-scoped RLS.

After creating a staff user in Supabase Auth, set user metadata:
```json
{ "org_id": "<organizations.id uuid>", "role": "owner" }
```

## 4. WhatsApp webhook
Set Meta webhook callback URL to:
`https://<your-domain>/api/whatsapp/webhook`
Verify token = `WHATSAPP_VERIFY_TOKEN`. Subscribe to `messages`.

## 5. Run
```bash
pnpm dev
```
Open http://localhost:3000

## 6. What works
- Dashboard auth guard (`/dashboard`)
- WhatsApp webhook verify + signature check + idempotent inbox
- WhatsApp replies via 8-layer AI agent (`src/lib/ai/*`) when `NVIDIA_API_KEY` is set; fallback menu otherwise
- Orders/batches API routes
- Supabase schema + baseline RLS migration

## Notes
- Do not commit `.env.local`.
- Use approved WhatsApp templates for out-of-24h-window messages.
- Cashfree/payment flow is stubbed; verify server-side before enabling.
