# Security Specification — ENGLISH MASTER

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. Every subcollection document under `/users/{userId}/...` MUST carry `ownerId == request.auth.uid` and match the path `{userId}`.
3. Document IDs (`userId`, `vocabId`, `verbId`, `noteId`, `assessmentId`, `logId`) MUST match `^[a-zA-Z0-9_-]+$` and be <= 128 chars.
4. All strings MUST have strict `.size()` upper bounds, and all arrays MUST be bounded (`.size() <= 20` or `<= 15`).
5. `createdAt` and `ownerId` are immutable on updates. `updatedAt` and `createdAt` are validated against `request.time`.
6. Assessment results (`assessments`) are append-only historical records (no client mutation after creation).

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/userA`.
2. Authenticated `userB` attempting `get` or `list` on `/users/userA/vocabulary`.
3. `userA` with `email_verified == false` attempting to create `/users/userA`.
4. `userA` attempting to create `/users/userA/vocabulary/v1` with `ownerId: "userB"` (identity spoofing).
5. `userA` attempting a shadow write with an extra ghost field `{ ..., isAdmin: true }` on `/users/userA`.
6. `userA` attempting to inject a 5,000-character string into `vocabId` or `english`.
7. `userA` attempting to mutate `ownerId` during `update` on `/users/userA/universityNotes/n1`.
8. `userA` attempting to mutate `createdAt` during `update` on `/users/userA/vocabulary/v1`.
9. `userA` attempting to write an unbounded array (> 20 elements) into `linkedNoteIds`.
10. `userA` attempting to update an `AssessmentResult` after creation.
11. `userA` attempting to set an invalid `cefrLevel` (e.g., `"Z9"`) on `UserProfile`.
12. `userA` attempting to write an arbitrary unmapped collection `/adminLogs/hack`.
