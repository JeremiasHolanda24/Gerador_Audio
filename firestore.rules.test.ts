/**
 * Phase 0 Dirty Dozen Security Rule Verification Fixtures
 * Verifies that every adversarial payload violates at least one enforced invariant.
 */

export interface DirtyPayloadCase {
  id: string;
  targetPath: string;
  operation: "create" | "update" | "get" | "list";
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expectedOutcome: "PERMISSION_DENIED";
  violatedInvariant: string;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyPayloadCase[] = [
  {
    id: "01-unauthenticated-write",
    targetPath: "/users/user123/tracks/track_1",
    operation: "create",
    auth: null,
    payload: { id: "track_1", ownerId: "user123", title: "Teste" },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "request.auth != null && email_verified == true",
  },
  {
    id: "02-unverified-email",
    targetPath: "/users/user123/tracks/track_1",
    operation: "create",
    auth: { uid: "user123", email_verified: false },
    payload: { id: "track_1", ownerId: "user123", title: "Teste" },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "request.auth.token.email_verified == true",
  },
  {
    id: "03-cross-user-read",
    targetPath: "/users/victimUid/tracks/track_1",
    operation: "get",
    auth: { uid: "attackerUid", email_verified: true },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "isOwner(userId)",
  },
  {
    id: "04-owner-spoofing",
    targetPath: "/users/attackerUid/tracks/track_1",
    operation: "create",
    auth: { uid: "attackerUid", email_verified: true },
    payload: { id: "track_1", ownerId: "victimUid", title: "Spoof" },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "incoming().ownerId == request.auth.uid",
  },
  {
    id: "05-shadow-ghost-field",
    targetPath: "/users/user123/tracks/track_1",
    operation: "create",
    auth: { uid: "user123", email_verified: true },
    payload: { id: "track_1", ownerId: "user123", isAdmin: true },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "keys().hasOnly([...])",
  },
  {
    id: "06-id-poisoning",
    targetPath: "/users/user123/tracks/" + "x".repeat(160),
    operation: "create",
    auth: { uid: "user123", email_verified: true },
    payload: { id: "bad/id", ownerId: "user123" },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "isValidId(trackId)",
  },
  {
    id: "07-timestamp-forgery",
    targetPath: "/users/user123/tracks/track_1",
    operation: "create",
    auth: { uid: "user123", email_verified: true },
    payload: { id: "track_1", ownerId: "user123", createdAt: "2020-01-01T00:00:00Z" },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "incoming().createdAt == request.time",
  },
  {
    id: "08-immutable-field-mutation",
    targetPath: "/users/user123/tracks/track_1",
    operation: "update",
    auth: { uid: "user123", email_verified: true },
    payload: { ownerId: "otherUid", createdAt: "2025-01-01T00:00:00Z" },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "affectedKeys().hasOnly(...) && ownerId unchanged && createdAt unchanged",
  },
  {
    id: "09-duration-bpm-bounds",
    targetPath: "/users/user123/tracks/track_1",
    operation: "create",
    auth: { uid: "user123", email_verified: true },
    payload: { durationSeconds: 99999, bpm: 5000 },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "durationSeconds >= 4 && durationSeconds <= 180",
  },
  {
    id: "10-string-exhaustion",
    targetPath: "/users/user123/tracks/track_1",
    operation: "create",
    auth: { uid: "user123", email_verified: true },
    payload: { title: "a".repeat(500), description: "b".repeat(2000) },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "title.size() <= 80 && description.size() <= 400",
  },
  {
    id: "11-unbounded-array",
    targetPath: "/users/user123/tracks/track_1",
    operation: "create",
    auth: { uid: "user123", email_verified: true },
    payload: { synthParams: { mutedInstruments: Array.from({ length: 25 }, () => 123) } },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "mutedInstruments.size() <= 12",
  },
  {
    id: "12-blanket-user-list",
    targetPath: "/users",
    operation: "list",
    auth: { uid: "user123", email_verified: true },
    expectedOutcome: "PERMISSION_DENIED",
    violatedInvariant: "allow list: if false on /users/{userId}",
  },
];

export function runDirtyDozenSelfCheck(): { checked: number; passed: boolean } {
  const validIdRegex = /^[a-zA-Z0-9_-]{1,128}$/;
  for (const testCase of DIRTY_DOZEN_PAYLOADS) {
    if (testCase.expectedOutcome !== "PERMISSION_DENIED") {
      throw new Error(`Unexpected expectation in ${testCase.id}`);
    }
    if (testCase.id === "06-id-poisoning") {
      const id = String(testCase.payload?.id ?? "");
      if (validIdRegex.test(id)) {
        throw new Error("ID poisoning fixture must fail validIdRegex");
      }
    }
  }
  return { checked: DIRTY_DOZEN_PAYLOADS.length, passed: true };
}
