/**
 * Single source of truth for permissions.
 * Seeder writes these into the DB; the guard reads them from the user's session.
 * Format: "<module>:<action>"
 */

export const MODULES = [
  'dashboard',
  'employee',
  'department',
  'designation',
  'attendance',
  'leave',
  'payroll',
  'payslip',
  'finance',
  'compliance',
  'asset',
  'bulkupload',
  'report',
  'entity',
  'role',
  'settings',
  'audit',
] as const;

export type Module = (typeof MODULES)[number];

export const ACTIONS = ['read', 'create', 'update', 'delete', 'approve', 'export'] as const;
export type Action = (typeof ACTIONS)[number];

export type PermissionKey = `${Module}:${Action}`;

export const p = (m: Module, a: Action): PermissionKey => `${m}:${a}`;

/** Every permission that exists in the system. */
export const ALL_PERMISSIONS: PermissionKey[] = [
  'dashboard:read',
  'employee:read', 'employee:create', 'employee:update', 'employee:delete', 'employee:export',
  'department:read', 'department:create', 'department:update', 'department:delete',
  'designation:read', 'designation:create', 'designation:update', 'designation:delete',
  'attendance:read', 'attendance:create', 'attendance:update', 'attendance:approve', 'attendance:export',
  'leave:read', 'leave:create', 'leave:update', 'leave:delete', 'leave:approve',
  'payroll:read', 'payroll:create', 'payroll:update', 'payroll:approve', 'payroll:export',
  'payslip:read', 'payslip:export',
  'finance:read', 'finance:create', 'finance:update', 'finance:approve', 'finance:export',
  'compliance:read', 'compliance:update', 'compliance:export',
  'asset:read', 'asset:create', 'asset:update', 'asset:delete', 'asset:approve',
  'bulkupload:read', 'bulkupload:create',
  'report:read', 'report:export',
  'entity:read', 'entity:create', 'entity:update', 'entity:delete',
  'role:read', 'role:create', 'role:update', 'role:delete',
  'settings:read', 'settings:update',
  'audit:read', 'audit:export',
];

export const ROLE_KEYS = [
  'SUPER_ADMIN',
  'ENTITY_ADMIN',
  'HR_ADMIN',
  'PAYROLL_ADMIN',
  'FINANCE_ADMIN',
  'MANAGER',
  'EMPLOYEE',
  'AUDITOR',
] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

/**
 * Data-scope tells the query layer *which rows* a role may see, independent of
 * which permissions it holds. `all` = every employee in the active entity;
 * `team` = self + transitive direct reports; `self` = own records only.
 */
export const ROLE_SCOPE: Record<RoleKey, 'all' | 'team' | 'self'> = {
  SUPER_ADMIN: 'all',
  ENTITY_ADMIN: 'all',
  HR_ADMIN: 'all',
  PAYROLL_ADMIN: 'all',
  FINANCE_ADMIN: 'all',
  MANAGER: 'team',
  EMPLOYEE: 'self',
  AUDITOR: 'all',
};

const readOnly = (mods: Module[]): PermissionKey[] => mods.map((m) => p(m, 'read'));

export const ROLE_PERMISSIONS: Record<RoleKey, PermissionKey[]> = {
  // Cross-entity; guard short-circuits on isSuperAdmin, listed for completeness.
  SUPER_ADMIN: ALL_PERMISSIONS,

  ENTITY_ADMIN: ALL_PERMISSIONS.filter(
    (k) => !k.startsWith('entity:delete') && !k.startsWith('entity:create'),
  ),

  HR_ADMIN: [
    'dashboard:read',
    'employee:read', 'employee:create', 'employee:update', 'employee:export',
    'department:read', 'department:create', 'department:update',
    'designation:read', 'designation:create', 'designation:update',
    'attendance:read', 'attendance:create', 'attendance:update', 'attendance:approve', 'attendance:export',
    'leave:read', 'leave:create', 'leave:update', 'leave:approve',
    'asset:read', 'asset:create', 'asset:update', 'asset:approve',
    'bulkupload:read', 'bulkupload:create',
    'report:read', 'report:export',
    'payslip:read',
    'settings:read',
  ],

  PAYROLL_ADMIN: [
    'dashboard:read',
    ...readOnly(['employee', 'attendance', 'leave']),
    'payroll:read', 'payroll:create', 'payroll:update', 'payroll:export',
    'payslip:read', 'payslip:export',
    'compliance:read', 'compliance:update', 'compliance:export',
    'bulkupload:read', 'bulkupload:create',
    'report:read', 'report:export',
  ],

  FINANCE_ADMIN: [
    'dashboard:read',
    ...readOnly(['employee', 'payroll']),
    'payroll:approve',
    'finance:read', 'finance:create', 'finance:update', 'finance:approve', 'finance:export',
    'compliance:read', 'compliance:export',
    'report:read', 'report:export',
  ],

  MANAGER: [
    'dashboard:read',
    'employee:read',
    'attendance:read', 'attendance:approve',
    'leave:read', 'leave:approve',
    'asset:read', 'asset:approve',
    'report:read',
  ],

  EMPLOYEE: [
    'dashboard:read',
    'employee:read',
    'attendance:read', 'attendance:create',
    'leave:read', 'leave:create',
    'payslip:read',
    'asset:read',
  ],

  AUDITOR: [
    'dashboard:read',
    ...readOnly(['employee', 'attendance', 'leave', 'payroll', 'finance', 'compliance', 'asset', 'report', 'entity']),
    'audit:read', 'audit:export',
    'report:export',
  ],
};
