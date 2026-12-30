/**
 * Security TDD Checklist / Test Spec for PadiNote Firestore Rules.
 * Run with @firebase/rules-unit-testing against the Firestore emulator when configured.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'plots' | 'activities' | 'diseases' | 'harvests';
  operation: 'create' | 'update' | 'list';
  expected: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  { id: 1, name: 'Spoofed Owner on Plot Create', collection: 'plots', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'ownerId != request.auth.uid' },
  { id: 2, name: 'Shadow Field Injection', collection: 'plots', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'keys().hasOnly() rejects unknown keys' },
  { id: 3, name: 'Invalid Document ID Poisoning', collection: 'plots', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'isValidId() rejects invalid chars or >128 length' },
  { id: 4, name: 'Orphan Activity Create', collection: 'activities', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'exists(plotId) fails' },
  { id: 5, name: 'Cross-User Activity Attach', collection: 'activities', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'get(plotId).data.ownerId != request.auth.uid' },
  { id: 6, name: 'Client Timestamp Forgery', collection: 'activities', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'createdAt != request.time' },
  { id: 7, name: 'Immutable ownerId Tamper', collection: 'plots', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'affectedKeys().hasOnly() excludes ownerId' },
  { id: 8, name: 'Immutable plotId Tamper', collection: 'diseases', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'affectedKeys().hasOnly() excludes plotId' },
  { id: 9, name: 'Terminal State Unlock', collection: 'plots', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'existing().status != selesai blocks reopening' },
  { id: 10, name: 'Value Poisoning on Update', collection: 'harvests', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'isValidHarvest() enforces numeric bounds and string sizes' },
  { id: 11, name: 'Unverified Email Write', collection: 'plots', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'request.auth.token.email_verified == true required' },
  { id: 12, name: 'Blanket List Query Scraping', collection: 'activities', operation: 'list', expected: 'PERMISSION_DENIED', reason: 'resource.data.ownerId == request.auth.uid enforced on list' },
];
