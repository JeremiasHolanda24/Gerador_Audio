# Security Specification & Payload TDD (`security_spec.md`)

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: `/users/{userId}` contains private email/displayName PII and may ONLY be `get`, `create`, or `update` by `request.auth.uid == userId` with `request.auth.token.email_verified == true`. Blanket `list` on `/users` is denied.
2. **Subcollection Ownership Binding**: `/users/{userId}/tracks/{trackId}` and `/users/{userId}/presets/{presetId}` require `request.auth.uid == userId`, `isValidId(userId)`, `isValidId(trackId/presetId)` (`^[a-zA-Z0-9_\-]+$`, `<= 128`), and `incoming().ownerId == request.auth.uid`.
3. **Immutable Ownership & Temporal Integrity**: `ownerId` and `createdAt` (`== request.time` on `create`) must never change on `update`, and `updatedAt` must always equal `request.time`.
4. **Strict Key & Size Enforcement**: Every entity enforces `keys().hasAll(...) && keys().hasOnly(...)` and validates every string length, number range, enum value, and array bound (`.size() <= 12` for instrument arrays, `== 8` for step sequencer tracks).
5. **No Shadow Fields / No Blob Poisoning**: Client writes cannot inject unapproved properties (e.g., `role`, `isAdmin`, `rawAudioBase64`) or >1MB strings into ID/title/description fields.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Create track with `request.auth == null`.
2. **Unverified Email Spoof**: Create track when `request.auth.token.email_verified == false`.
3. **Cross-User Track Hijack**: Signed-in user `uidA` tries to create/read `/users/uidB/tracks/track-1`.
4. **Owner ID Spoofing**: Signed-in user `uidA` writes under `/users/uidA/tracks/track-1` with `ownerId: "uidB"`.
5. **Shadow Ghost Field Injection**: User writes valid track plus unexpected `isAdmin: true` or `tier: "pro"`.
6. **ID Poisoning**: Document ID `trackId` is `"../../etc/passwd"` or exceeds 128 chars.
7. **Timestamp Forgery**: Client sends hardcoded `createdAt` or `updatedAt` instead of `request.time`.
8. **Immutable Field Mutation**: `update` changes `createdAt` or `ownerId` on existing track.
9. **Duration / BPM Bounds Poisoning**: Track sets `durationSeconds: 99999` or `bpm: 5000`.
10. **String Resource Exhaustion**: Track `title` > 80 chars or `description` > 400 chars.
11. **Unbounded Array / List Poisoning**: `synthParams.mutedInstruments` has 20 items (`> 12`) or invalid first element type (`[123]`).
12. **Blanket User Directory Listing**: Signed-in user executes `list` on `/users` collection.
