# ADR: Replace Redis with Valkey

## Status

- 2026-12-18: Drafted

## Context

We use a managed Redis instance on StackIT for two things:

- encrypted user session data (see [ADR 0031](0031-redis-session-encryption.md))
- the request counters of the PDF rate limiter (see [ADR 0006](0006-express-rate-limiting.md))

StackIT has deprecated its Redis offering. **Redis will be removed from StackIT on 2027-08-01.** StackIT offers Valkey, an open-source fork of Redis that speaks the same protocol, as its replacement.

Session data must not get lost during the switch. The longest session lifetime is 30 days (720 hours, Geld-einklagen flows), so a session written shortly before a switch can still be needed a month later.

## Decision

We replace Redis with Valkey and remove Redis completely from the application.

- **Client:** we access Valkey with [`@valkey/valkey-glide`](https://github.com/valkey-io/valkey-glide). The `ioredis` dependency is removed.
- **Migration in two steps:**
  1. A dual-write bridge (#4591): Redis stayed the source of truth, and every session write was also copied to Valkey.
  2. The cutover: after the bridge had run in production for at least 30 days (the longest session lifetime), the app reads and writes Valkey only. By then every live session already existed in Valkey, so no data had to be copied.
- **Valkey is required:** the app does not start without `VALKEY_URI`, and the health check returns 503 when Valkey is unavailable, so unhealthy pods are taken out of rotation.
- **Rate limiting:** we keep [`rate-limit-redis`](https://github.com/express-rate-limit/rate-limit-redis) as the store for `express-rate-limit`. It only needs a server that speaks the Redis protocol, which Valkey does, so its commands are sent through the Valkey client.

## Consequences

- Redis is no longer used anywhere: not in the code, in local development (docker compose) or in CI.
- Rolling back to Redis after the cutover would lose data: nothing writes to Redis after the switch, so a rollback would serve outdated or missing sessions. We accept this and fix forward if problems occur.
- Infrastructure can remove the Redis instance and the `/etc/redis-credentials` secret mount before 2027-08-01.
- The package name `rate-limit-redis` stays in our dependencies, even though no Redis is involved.
