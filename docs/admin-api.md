# Admin API auth contract

Applies to `GET /api/admin/usage`, `GET /api/admin/referrals` and
`POST /api/admin/referrals/import`. The usage view is the owner's: API keys and their
usage, agent metering, quota limits and the question backlog. It holds
personal data (key holders' emails) and salted caller hashes, so it is
owner-only. `src/lib/admin-auth.ts` enforces this contract, and
`src/lib/admin-auth.test.ts` and `src/app/api/admin/usage/route.test.ts` test it.

| | |
|---|---|
| Credential | `Authorization: Bearer <secret>`. Nothing else is read: no query-string token, cookie or other header. |
| Secret | `ADMIN_SECRET` only. `CRON_SECRET` never unlocks admin routes: it is shared with Vercel Cron, and cron routes (`/api/jobs/*`) accept only it, under the same rules. Use a random value of at least 32 characters for each. |
| Comparison | Constant time, over SHA-256 digests (no timing signal on content or length). |
| Wrong or missing credential | `401 {"error":"Unauthorized","code":"unauthorized"}` with `WWW-Authenticate: Bearer realm="admin"`. |
| No secret configured | Production (`NODE_ENV=production`, which includes Vercel previews): `503`, code `unavailable`. Local development only: open. |
| Caching | Every response has `Cache-Control: no-store`. |
| Methods | `GET` only; anything else is `405`. |

```bash
curl -H "Authorization: Bearer $ADMIN_SECRET" "https://americanpeptide.com/api/admin/usage?days=7"
```

`?days=N` (1–30, default 7) sets how many UTC days of agent metering are returned.
