# Security Specification & Payload-First TDD (`RetailPulse POS`)

## 1. Data Invariants
1. **Owner-Scoped Isolation**: Every shop workspace (`/shops/{shopId}`) and all nested subcollections (`/suppliers`, `/customers`, `/products`, `/purchases`, `/sales`, `/payments`, `/expenses`, `/transfers`, `/salesReturns`, `/quotations`) belong strictly to a single verified Firebase Auth user (`shopId == request.auth.uid` and `request.auth.token.email_verified == true`).
2. **Master Gate Continuity**: No subcollection document can be read individually, created, updated, or deleted unless its parent workspace `/shops/{shopId}` exists and verifies `ownerUid == request.auth.uid`.
3. **Strict Schema Enforcement**: Every write (`create` and `update`) passes through a dedicated `isValid<Entity>(data, docId)` function enforcing exact `hasAll()` required keys, exact `hasOnly()` allowed keys, scalar types, numeric bounds, bounded array sizes, and explicit string `.size()` limits.
4. **Immutable Ownership & Temporal Integrity**: `id`, `ownerUid`, and `cloudCreatedAt` cannot be modified after creation. `cloudCreatedAt` and `cloudUpdatedAt` must match `request.time`.
5. **Query Enforcer**: All `list` operations forbid `get()`/`exists()` lookups and require `shopId == request.auth.uid && resource.data.ownerUid == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Write**: Writing `/shops/uid1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoofing**: Writing `/shops/uid1` with `email_verified == false` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Read/Write (IDOR)**: User `uid2` reading/writing `/shops/uid1/customers/cust-1` -> `PERMISSION_DENIED`.
4. **Owner UID Spoofing**: User `uid1` creating `/shops/uid1/sales/sale-1` with `ownerUid: "uid2"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Updating a product with `{ stock: 5, isAdmin: true, cloudUpdatedAt: request.time }` -> `PERMISSION_DENIED` (`hasOnly` rejects ghost key `isAdmin`).
6. **Orphaned Subcollection Write**: Creating `/shops/uid1/products/prod-1` when `/shops/uid1` does not exist -> `PERMISSION_DENIED` (Master Gate `exists`/`get` fails).
7. **ID Poisoning**: Creating `/shops/uid1/products/bad id with spaces!` -> `PERMISSION_DENIED` (`isValidId` regex guard rejects).
8. **Type Poisoning on Allowed Update Key**: Updating product `sellingPrice` to a boolean `true` or negative string -> `PERMISSION_DENIED` (`isValidProduct` blocks).
9. **Resource Exhaustion / Oversized String**: Creating a quotation with a `title` exceeding 300 characters -> `PERMISSION_DENIED` (`.size()` check rejects).
10. **Unbounded Array / List Poisoning**: Updating `branches` on `/shops/uid1` with 51+ entries -> `PERMISSION_DENIED` (`branches.size() <= 50` rejects).
11. **Timestamp Forgery / Backdating `cloudCreatedAt`**: Creating or updating a sale with a client-supplied past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
12. **Blanket List Query Scraping**: Listing `/shops/uid1/customers` as `uid2` without owning `uid1` -> `PERMISSION_DENIED`.
