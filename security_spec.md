# WiFiWatch Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: A `UserProfile` at `/users/{userId}` (containing `email`) can only be read, created, or updated by `request.auth.uid == userId`. Cross-user `list` queries on `/users` are completely forbidden (`allow list: if false;`).
2. **Parent Gate & Identity Integrity**: Every `UserNetworkConfig` (`/users/{userId}/config/{configId}`) and `UserScanRecord` (`/users/{userId}/scans/{scanId}`) must have `ownerId == request.auth.uid == userId`, ensuring no user can read, list, create, update, or delete another user's network settings or scan logs.
3. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation (`incoming().uid == existing().uid`, `incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`). All `createdAt` / `updatedAt` fields must equal `request.time`.
4. **Verified Account Writes**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Bounded Payloads & Strict Keys**: Every collection validates required and allowed keys (`hasAll` + `hasOnly`), string sizes, regex patterns (`isValidId` and CIDR subnet pattern), and `trustedMacs.size() <= 50`.
6. **Terminal Scan Records**: Scan history entries (`/users/{userId}/scans/{scanId}`) are append-only logs; updates are forbidden (`allow update: if false;`) once written.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Profile Read/Write**: `request.auth == null` reading `/users/u1` -> `PERMISSION_DENIED`.
2. **Cross-User Profile Read (PII Leak)**: `auth.uid = 'u2'` reading `/users/u1` -> `PERMISSION_DENIED`.
3. **Users Collection List Scraping**: `auth.uid = 'u1'` listing `/users` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Profile Create**: `auth.uid = 'u1'` writing `{ uid: 'u2', ... }` to `/users/u1` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Writing `{ uid: 'u1', ..., isAdmin: true }` to `/users/u1` -> `PERMISSION_DENIED` (`hasOnly` rejects ghost key).
6. **Client Timestamp Forgery**: Writing `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED` (`createdAt == request.time`).
7. **Unverified Email Write**: `auth.token.email_verified = false` creating `/users/u1/config/network` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating `/users/u1/scans/${'a'.repeat(300)}` or `/users/u1/scans/bad$id` -> `PERMISSION_DENIED` (`isValidId` enforces `<= 128` and `^[a-zA-Z0-9_\-]+$`).
9. **Unbounded Array Exhaustion**: Writing `trustedMacs` with 51 items to `/users/u1/config/network` -> `PERMISSION_DENIED` (`trustedMacs.size() <= 50`).
10. **Non-String Array Element Poisoning**: Writing `trustedMacs: [12345]` -> `PERMISSION_DENIED` (`trustedMacs[0] is string`).
11. **Immutable Owner Mutation on Update**: Updating `ownerId` on `/users/u1/config/network` -> `PERMISSION_DENIED`.
12. **Terminal Scan Record Tampering**: Updating a completed `/users/u1/scans/scan1` document -> `PERMISSION_DENIED`.

## 3. Reference Test Runner (`firestore.rules.test.ts`)
```ts
// Reference verification harness for the Dirty Dozen payloads above:
// 1. Initialize RulesTestEnvironment with firestore.rules loaded.
// 2. Assert assertFails(...) on all 12 adversarial payloads.
// 3. Assert assertSucceeds(...) on valid owner profile, config, and scan writes.
```
