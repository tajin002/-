# Security Specification — দিনলিপি (Dinlipi)

## 1. Data Invariants
1. Every document under `/users/{userId}/entries/{dateKey}` belongs strictly to `userId` (`ownerId == request.auth.uid == userId`).
2. `dateKey` must match `^\d{4}-\d{2}-\d{2}$` and equal `data.date`.
3. Every write requires an authenticated user with `request.auth.token.email_verified == true`.
4. No shadow/extra fields are allowed (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
5. `ownerId`, `date`, and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create & update) must equal `request.time`.
6. All strings are bounded in size and all arrays are strictly bounded (`<= 100` items) with first-element type validation when non-empty.
7. `/users/{userId}/settings/{settingId}` allows only `settingId == 'preferences'` and enforces the exact `UserPreferences` schema.
8. Zero blanket reads: `allow get` and `allow list` strictly require `isOwner(userId)` AND `resource.data.ownerId == request.auth.uid`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read/write**: Reading `/users/alice/entries/2027-01-01` with `auth == null`.
2. **Cross-user read**: Bob reading `/users/alice/entries/2027-01-01`.
3. **Cross-user write**: Bob writing `/users/alice/entries/2027-01-01` with `ownerId: "bob"`.
4. **Unverified email spoof**: Writing `/users/alice/entries/2027-01-01` with `email_verified: false`.
5. **Identity spoofing on create**: Alice creating `/users/alice/entries/2027-01-01` with `ownerId: "bob"`.
6. **Shadow / ghost field**: Alice creating an entry with extra key `isAdmin: true`.
7. **Invalid dateKey / ID poisoning**: Writing `/users/alice/entries/bad..id!!` or 1.5KB ID string.
8. **Mismatched date field**: Document at `2027-01-01` with `date: "2027-01-02"`.
9. **Oversized note**: `note` longer than `5000` characters.
10. **Unbounded array**: `expenses` list with `101` items (or non-map first element).
11. **Client timestamp forgery**: Setting `updatedAt` to a past client timestamp instead of `request.time`.
12. **Immutable field hijack**: Updating `ownerId` or `createdAt` or `date` on an existing document.
