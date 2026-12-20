# Provider expiry hardening

New private identity sessions use the earlier of the provider's numeric expiry and the existing eight-hour maximum. Missing, malformed or expired provider metadata cannot issue a private identity. Existing entitlement-only clients remain compatible and never receive private ownership.

Identified restoration also applies a shortening provider deadline to older sealed envelopes, after live provider user and product-session verification. Revoked or expired identity clears its sealed ticket. Provider outages preserve the ticket for retry, retaining actual Retry-After metadata. Provider JWTs/claims remain server-only; claims never authorize membership.

Guest timing, native ML models/experiments, stored guest work, frontend assets, provider configuration, email limits and cloud activation are unchanged. No database or live provider changes were performed by this agent.

All43 account/private identity checks pass with isolated provider fixtures, including90second and eight-hour bounds, missing/string/null/expired metadata, real sealed issuance/restoration, revoked identity, retryable503/429 and legacy compatibility. The Deno loopback fixture retains its eight-hour maximum assertion while supplying valid longer provider metadata; hosted execution is still required. This is not two-real-account Supabase acceptance.
