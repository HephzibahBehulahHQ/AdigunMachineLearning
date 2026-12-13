# MachineLearning account backend: local review candidate

Base: `4324ae942b4fa40cae62b790f6d5475bef34dff7`. No frontend activation, database installation, function deployment, secret/user changes or account requests have occurred. The current public Data Lab, native models/CSV privacy, resources, films, four languages and sole Pages publisher remain unchanged.

This is an independently owned copy of the reviewed Oscilloscope opaque bearer-ticket adapter and the established provider-managed OTP/product-account/session/proof contract. Core, transport and SQL normalize byte-for-byte to the recorded canonical hashes after reversing only the product namespace. The runtime provider adapter is pinned to **https://fqcbfnktdvqojyezxeis.supabase.co**; the wrong older `vncko` pin and its Admin helpers are not used. No new custom password system is introduced: existing reviewed HMAC product-proof/OTP and private credential-hash operations are retained as the owner-directed contract.

- Private schema: `adigunmachinelearning_private`.
- Function: `adigunmachinelearning-accounts`; exact browser Origin: `https://adigunmachinelearning.hephzibahbehulah.com`.
- Server-only secret names: `ADIGUNMACHINELEARNING_ACCOUNT_SECRET`, `ADIGUNMACHINELEARNING_ACCOUNT_RPC_PROOF`; provider built-ins: `SUPABASE_URL`, `SUPABASE_ANON_KEY`. No values are included or generated.
- Seven public RPC names, all with the `adigunmachinelearning_` prefix: `has_verified_product_session`, `check_product_password`, `activate_product_account`, `verify_product_session`, `reset_product_password`, `guest_trial_status`, `account_rate_limit`. Private helper functions/rows remain in this product namespace. No caller-supplied schema/provider selection.
- Distinct cookie-envelope names are `__Host-adigunmachinelearning-{account,trial,session}`. They exist only inside this Edge process; browser requests use bounded JSON `tickets:{trial,challenge,session}` and responses use `ticketUpdates`. No third-party cookie dependency or credentialed wildcard CORS.

The Edge adapter accepts only the fixed function path and exact Origin, POST/OPTIONS, content-type preflight, known body/ticket fields and at most16KiB. Tickets use the established AES-GCM format and ML-specific crypto purpose; invalid/tampered/foreign-product or wrong-secret trials cannot mint new entitlement. Provider/proof/JWT/refresh material is not returned in browser JSON. Tickets themselves are JavaScript-accessible bearer credentials; later client integration needs strict CSP, no logging/URL transport and bounded origin-private storage.

The guest ledger uses a primary-keyed HMAC installation identifier. Only explicit `allowStart:true` plus a valid installation UUID can claim first entry. SQL inserts with `ON CONFLICT DO NOTHING`, exposes no update/delete lease RPC, revokes direct private-table access from public/anon/authenticated and enables RLS. `expires_ms` is generated from `started_ms + 240000`. Every restore consults that product's DB row/clock; an expired ticket remains expired, including reentry or another tab. There is no local fallback lease. Clearing every browser identifier/changing device is not a universal anonymous identity boundary. A valid member UI ticket takes precedence over an expired guest.

The original opaque member ticket is bounded to8h; the reviewed SQL verified provider-session row is bounded to12h. This is the existing contract, not universal live revocation. Any future private-data API still needs provider JWT plus this product's verified-session RLS. No CSV/model data enters these account endpoints.

## Review/install boundaries

`supabase/migrations/REVIEW_PENDING_adigunmachinelearning_product_accounts.sql` is deliberately not a timestamped installable migration. Root must inspect actual shared fqcb migration history and assign a unique reviewed version before any install; six-name absence preflight does not establish version uniqueness. The SQL creates only this product's private namespace and seven prefixed public wrappers. Its proof-key table is empty, so proof-gated RPCs fail closed until a separately approved product proof hash is installed. No keys/secrets/global Auth objects are seeded by this candidate.

`supabase/config.toml` identifies fqcb and disables the provider gateway JWT check for this anonymous guest/OTP function; application Origin/ticket/proof/rate checks remain mandatory. Config is not deployment permission. Only the root-reviewed credential channel may install/deploy; do not dispatch old Admin helpers, repair shared history, alter global Auth, create a new project, change DNS/routes or activate the public frontend.

## Local evidence and remaining gates

Node contract tests cover actual encrypted ticket restoration/tamper/expiry, foreign product Origins/crypto purposes, independent secrets, eight concurrent fixture claims, DB-clock precedence, member precedence, provider configuration/RPC pinning and private-response redaction. Source guards pin the canonical SQL and its ACL/generated-deadline boundaries. Existing numerical/CSV/resource/publication tests and an exact unchanged public-build digest comparison are recorded in the handoff.

**Not claimed:** live PostgreSQL execution/ACL/clock/concurrency, persistent fqcb installation, real Deno `getSetCookie()` acceptance, live provider OTP email, browser cross-origin transport or frontend authorization. There is no local Postgres/Deno runtime installed for these checks and no dependency was installed. Root review and separately authorised provider/browser acceptance must precede every activation claim. Preserve mounted model/CSV work when a later frontend account controller is approved.
