# Verified identity and account-standard rollout

This is an additive source stage under the owner's current account-standard rollout, not a claim that the historical release attestation reviewed these new bytes. The existing attestation remains evidence of the prior deployed baseline. No real mail, secret, provider configuration or SQL is changed by this source work.

## Ordered compatibility release

1. Merge and publish the frontend opaque-ticket decoder expansion first (maximum sealed ciphertext8192bytes; response32KiB and request16KiB limits remain).
2. Root reviews/deploys the exact five product-local Edge files, preserving current provider mode, keys, worker proof and baseline schema.
3. Finish the identity-aware native workspace/save UI, account-state isolation and actual two-account acceptance. This stage alone does not make the Studio private or complete that UI.

Do not deploy the identity Edge ahead of the decoder: the previous public decoder accepts only1024ciphertextbytes, which may reject a legitimate server-sealed provider JWT envelope. The expanded decoder accepts existing entitlement tickets; no new API call, authority or guessed identity is introduced by this compatibility change.

## Server identity

Fresh sign-in verifies the provider-confirmed UUID and product password/session RPC, then stores that UUID and provider access JWT inside the existing server-encrypted opaque session. It returns UUID/capability flags, never a plaintext provider JWT or refresh token. Restoring private identity checks Auth/user and the already-installed public.adigunmachinelearning_has_verified_product_session helper. An8-hour entitlement is distinct from provider JWT validity: an expired/revoked provider session cannot identify a private-data owner. Legacy entitlement-only tickets remain compatible but return no verified private identity.

No new SQL is needed for this identity-only stage. The existing account baseline20261213000300 and its verified-session helper are prerequisites. No cloud-project/profile API is offered; privateStorageReady is false. A future real private store requires separate product-owned authorization code and reviewed migration, not a decorative form.

Registration activates and verifies the account but returns registered, without granting an8-hour product session. The user must then sign in with a fresh OTP. Recovery returns password-reset and clears the old product session; it also requires a fresh sign-in. Existing product-password proof/duplicate-registration guards are retained. The existing public UI already handles registered/password-reset outcomes. Sign-out of a new identity session calls provider local-session logout before clearing server authority; old entitlement tickets remain compatible. The next frontend isolation stage must clear client authority before fallible network cleanup.

## Evidence and limits

The source suite uses the real local opaque transport, account crypto, product adapter and lifecycle with synthetic upstream Auth/PostgREST responses. Registration/fresh-sign-in/recovery/duplicate-password/cross-UID failures are exercised; additional identity tests deny anonymous, mismatched, expired and non-product sessions. Core and transport hashes are repinned transparently to the candidate; original migration and original-source fixtures remain unchanged.

Real hosted identity, logout/revocation, two controlled accounts, native dataset/model/LLM isolation, named project saves, profile and cloud projects are not certified by these synthetic tests. They remain explicit rollout gates. Nothing imports hallo or another product at runtime.

The compatibility frontend versions the complete bootstrap → production-controller → runtime → transport import chain, plus the standalone account page. Current server authority module remains a single unversioned module to avoid splitting native access state. This updates newly loaded pages; an already running legacy tab must reload to use a newer client. Existing session data is never guessed from an email or local flag.

103 Node checks and the public asset build pass locally. The source publisher keeps its serial per-ref group and rejects stale main immediately before Pages deployment; this is not an atomic lock against another agent merging. Backend source checks include the new identity cases. The new server source is not installed merely by merging this static frontend compatibility stage.

## Revocation, transient failure and legacy negotiation

New-format sessions with invalid/expired/revoked UUID authority return401 and clear the product session. Provider429/5xx failures preserve the sealed ticket and fail503 so work can remain concealed behind the lock for retry; they do not falsely report a revoked user as signed in. Legacy entitlement-only sessions have no private owner. The client clears current session/challenge in its atomic IDB store before the fallible logout request while retaining only the outgoing sealed token in memory for that request. A failed provider logout never reports successful revocation.

The CORS-safelisted Accept value `application/json;hb-account-identity=1, application/json;q=0.9` explicitly negotiates the larger envelope. New Edge forwards only that ordinary Accept field into its fixed internal route. Legacy v4 clients without this capability receive a small legacy entitlement envelope and no private UUID; capable clients receive the UUID/JWT server-sealed envelope. This format negotiation grants no account authority: both versions still require the same product password and fresh provider OTP/session proof. Publishing the new decoder first remains the preferred order, and existing running tabs must reload to use a newer client. Functional tests cover both formats, new-session revocation versus provider outage, and local sign-out cleanup before failure.
