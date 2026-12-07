# Security Spec — Cloud Saves & User Accounts

## 1. Data Invariants
- Every `/users/{userId}` document can only be read, created, or updated by `request.auth.uid == userId`, with `uid == request.auth.uid` and `request.auth.token.email_verified == true` on writes.
- Every `/saves/{userId}` document belongs strictly to `request.auth.uid == userId` (`ownerId == request.auth.uid`), cannot be listed or read by other players, and enforces strict schema keys (including bounded `rankPoints`, `pvpWins`, `pvpLosses`), native maps/lists (no JSON strings), bounded sizes, and server `request.time` timestamps.
- `createdAt`, `uid`, and `ownerId` are immutable after creation; deletes and collection-wide `list` queries are denied. Client-side Admin Sandbox flags (`adminMode`, `adminGodMode`, `adminOneHit`) are strictly local-only and restricted to verified owner `duyquitdepzai@gmail.com`; they are never accepted as cloud save fields.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read on `/saves/userA`.
2. Authenticated `userB` attempting `get` on `/users/userA` (PII isolation).
3. Authenticated `userB` attempting `get` or `update` on `/saves/userA`.
4. Unverified email user (`email_verified: false`) attempting `create` on `/saves/userB`.
5. Identity spoofing on create: `userA` writing `/saves/userA` with `{ ownerId: "userB" }`.
6. Ghost/shadow field injection on create: `{ ..., isAdmin: true }` or `{ ..., adminMode: true }`.
7. Ghost/shadow field injection on update: updating `affectedKeys` with `ownerId` or `createdAt` or `extraFlag`.
8. Client timestamp tampering: `{ ..., createdAt: "2020-01-01T00:00:00Z" }` instead of `request.time`.
9. Oversized squad poisoning: `squad` with 6 items (`> 5`) or empty `squad: []`.
10. Negative gold/ruby/rankPoints or stage overflow: `gold: -500`, `ruby: -10`, `rankPoints: -1`, or `highestUnlockedStage: 999`.
11. Oversized `playerName` string (`> 40` chars) or invalid document ID (`userA/../bad`).
12. Collection scraping via `list` query on `/users` or `/saves`.
