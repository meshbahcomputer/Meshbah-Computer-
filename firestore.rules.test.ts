/**
 * Payload-First Security TDD Test Suite for RetailPulse Firestore Rules
 * Verifies that all Dirty Dozen attack payloads are denied by firestore.rules.
 * Intended to run against the Firebase Firestore Rules Emulator (@firebase/rules-unit-testing).
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  auth: { uid: string; emailVerified: boolean } | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated workspace write',
    auth: null,
    operation: 'create',
    path: 'shops/user-a',
    payload: { ownerUid: 'user-a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email spoofing on shop creation',
    auth: { uid: 'user-a', emailVerified: false },
    operation: 'create',
    path: 'shops/user-a',
    payload: { ownerUid: 'user-a', ownerEmail: 'fake@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-tenant customer PII read (IDOR)',
    auth: { uid: 'user-b', emailVerified: true },
    operation: 'get',
    path: 'shops/user-a/customers/cust-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Owner UID spoofing inside sale payload',
    auth: { uid: 'user-a', emailVerified: true },
    operation: 'create',
    path: 'shops/user-a/sales/sale-1',
    payload: { id: 'sale-1', ownerUid: 'user-b', invoiceNo: 'INV-1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow ghost field injection on product update',
    auth: { uid: 'user-a', emailVerified: true },
    operation: 'update',
    path: 'shops/user-a/products/prod-1',
    payload: { stock: 10, isSuperAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Orphaned subcollection write without parent workspace',
    auth: { uid: 'user-no-shop', emailVerified: true },
    operation: 'create',
    path: 'shops/user-no-shop/products/prod-1',
    payload: { id: 'prod-1', ownerUid: 'user-no-shop', name: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Document ID poisoning with invalid characters',
    auth: { uid: 'user-a', emailVerified: true },
    operation: 'create',
    path: 'shops/user-a/products/bad$id with spaces',
    payload: { id: 'bad$id with spaces', ownerUid: 'user-a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Type poisoning on numeric product sellingPrice',
    auth: { uid: 'user-a', emailVerified: true },
    operation: 'update',
    path: 'shops/user-a/products/prod-1',
    payload: { sellingPrice: 'not-a-number' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized string Denial-of-Wallet attack on quotation title',
    auth: { uid: 'user-a', emailVerified: true },
    operation: 'create',
    path: 'shops/user-a/quotations/qtn-1',
    payload: { id: 'qtn-1', ownerUid: 'user-a', title: 'X'.repeat(400) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unbounded branches array exceeding 50 limit',
    auth: { uid: 'user-a', emailVerified: true },
    operation: 'update',
    path: 'shops/user-a',
    payload: { branches: Array.from({ length: 55 }, (_, i) => ({ id: `b-${i}` })) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Forged client timestamp bypassing request.time',
    auth: { uid: 'user-a', emailVerified: true },
    operation: 'create',
    path: 'shops/user-a/expenses/exp-1',
    payload: {
      id: 'exp-1',
      ownerUid: 'user-a',
      cloudCreatedAt: '2020-01-01T00:00:00Z',
      cloudUpdatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-tenant list scraping on customer subcollection',
    auth: { uid: 'user-b', emailVerified: true },
    operation: 'list',
    path: 'shops/user-a/customers',
    expected: 'PERMISSION_DENIED',
  },
];
