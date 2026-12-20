# Native account and analysis boundary

Adopts the 20 December 2026 HB account-and-saving standard as a local implementation reference, with no remote build or runtime dependency.

This slice uses the deployed verified-UUID identity envelope. It does not enable cloud projects or claim full account/profile rollout. Existing release-attestation documents remain historical evidence, not approval of these edits.

The native dialog has distinct sign-in, create, verification and recovery screens, four locales, accessible password visibility and pending opaque-challenge restoration. Closing removes credential fields without silently resending an email. Signing out clears local authority before a fallible network request. Revalidation, cross-tab notifications, identity changes, expiry and persisted navigation invalidate stale operations.

Before authority loss, actual dataset/model/history/quiz/assistant state is retained in this document's memory under its verified server UUID. The visible workspace is cleared. Another user cannot preview it. Returning verified owners must explicitly reopen their own analysis. Restored advanced model reports are real cached calculations; inference remains disabled until a real worker refit. This is RAM-only recovery, not durable browser storage or a saved cloud project. Reload closes this recovery scope.

Guest analyses have no automatic owner. The dialog offers a manual JSON recovery-snapshot download before authentication. Import requires consent before the same sign-in attempt and confirmation after verification. Closing, restart, mode change, request failure or loss of the initiating continuity cancels consent. Unassigned records are quarantined in document memory without preview; they are never offered to another signed-in user. No sessionStorage token proves guest ownership, and no data are silently uploaded. The exported JSON is a recovery snapshot, not a claim that a general native project-file import/save codec exists.

Live authority is required for native editing/export on every route; leaving the Studio hash is not an authorization bypass. Source content hashes refresh the public composition without creating multiple authority-module instances. The Pages workflow preserves serialization and checks latest main immediately before deployment; that check does not create an atomic lock against other publishers.

Validation: Node authority/transport/model tests and a headless production-composition test with mocked provider responses. The browser test executes the real model worker, checks compact four-locale UI, pending-code close/reload without resend, manual guest download, abandoned guest import, same-browser A/B/A isolation, explicit owner recovery, cross-tab invalidation and persisted/back navigation. It sends no real email and is not a two-real-account provider acceptance certificate. Native chooser and durable named project/profile/cloud work remain separate incomplete scope.
