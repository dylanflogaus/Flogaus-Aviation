# Flogaus Aviation API

The API is a Django service for authenticated pilot workspaces. Run it through
Docker so the development and production environments use the same database
and application boundary.

## Start the stack

1. Copy `.env.example` to `.env` and set a strong `DJANGO_SECRET_KEY`.
2. Set `CAL_PUBLIC_LINK` to the public Cal.com path or URL.
3. For local pilot-dashboard testing, set `VITE_PILOT_DASHBOARD=true`. Leave it
   unset or `false` in production builds so auth and dashboard stay hidden.
4. Start the services:

```sh
docker compose up --build
```

The React site is available at `http://localhost:8080`. The API is available
at `http://localhost:8000` for development inspection, while the web
container proxies `/api` on the same origin.

## Instructor verification

Create an administrator inside the API container:

```sh
docker compose run --rm api python manage.py createsuperuser
```

Open `/admin/` on the API port. Flight records can be reviewed and selected
for verification there. A verified record is the only learner-entered flight
data that contributes to the verified requirement totals.

## Cal.com webhook

Configure a Cal.com webhook to send booking-created, booking-rescheduled, and
booking-canceled events to:

```text
https://flogausaviation.com/api/webhooks/cal
```

Set the same random value in `CAL_WEBHOOK_SECRET` and the provider's signing
configuration. The endpoint accepts an HMAC-SHA256 signature in Cal.com's
`X-Cal-Signature-256` header (and the compatibility headers
`X-Cal-Webhook-Signature`, `X-Cal-Signature`, or `X-Webhook-Signature`), with
an optional `sha256=` prefix.
Events are upserted by provider booking identifier, so retries are
idempotent.

## Data model note

The original logbook remains the source of truth. A learner can check off a
syllabus lesson without entering details. Later flight details are stored as
reported data, and the instructor must verify them before they affect the
audited requirement ledger.
