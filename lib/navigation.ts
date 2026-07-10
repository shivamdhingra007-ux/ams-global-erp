import type { PermissionKey } from '@/lib/rbac/permissions';

export interface NavItem {
  label: string;
  href: string;
  icon: string;             // lucide-react icon name
  permission: PermissionKey;
  children?: NavItem[];
}

export interface NavSection {
  heading: string | null;
  items: NavItem[];
}

/**
 * A nav item is rendered only when the user holds its permission in the ACTIVE
 * entity. Sections with no visible items disappear along with their heading —
 * an empty "PAYROLL" label with nothing under it looks broken.
 */
export const NAVIGATION: NavSection[] = [
  {
    heading: null,
    items: [{ label: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard', permission: 'dashboard:read' }],
  },
  {
    heading: 'HRMS',
    items: [
      { label: 'Employees', href: '/employees', icon: 'Users', permission: 'employee:read' },
      { label: 'Departments', href: '/departments', icon: 'Network', permission: 'department:read' },
      { label: 'Designations', href: '/designations', icon: 'BadgeCheck', permission: 'designation:read' },
      { label: 'Attendance', href: '/attendance', icon: 'Clock', permission: 'attendance:read' },
      { label: 'Leave Management', href: '/leave', icon: 'CalendarDays', permission: 'leave:read' },
      { label: 'Holiday Calendar', href: '/holidays', icon: 'CalendarHeart', permission: 'settings:read' },
      { label: 'Documents', href: '/documents', icon: 'FileText', permission: 'employee:read' },
    ],
  },
  {
    heading: 'Payroll',
    items: [
      { label: 'Payroll Dashboard', href: '/payroll', icon: 'CircleDollarSign', permission: 'payroll:read' },
      { label: 'Salary Processing', href: '/payroll/processing', icon: 'Calculator', permission: 'payroll:create' },
      { label: 'Payslips', href: '/payroll/payslips', icon: 'ReceiptIndianRupee', permission: 'payslip:read' },
      { label: 'Salary Reports', href: '/payroll/reports', icon: 'FileSpreadsheet', permission: 'payroll:export' },
    ],
  },
  {
    heading: 'Finance',
    items: [
      { label: 'Finance Dashboard', href: '/finance', icon: 'TrendingUp', permission: 'finance:read' },
      { label: 'Vendors', href: '/finance/vendors', icon: 'Store', permission: 'finance:read' },
      { label: 'Expenses', href: '/finance/expenses', icon: 'Wallet', permission: 'finance:read' },
      { label: 'Invoices', href: '/finance/invoices', icon: 'FileCheck', permission: 'finance:read' },
      { label: 'Payments', href: '/finance/payments', icon: 'Banknote', permission: 'finance:read' },
      { label: 'TDS & Statutory', href: '/compliance', icon: 'Landmark', permission: 'compliance:read' },
      { label: 'Tally Export', href: '/finance/tally', icon: 'Upload', permission: 'finance:export' },
    ],
  },
  {
    heading: 'Operations',
    items: [
      { label: 'Asset Management', href: '/assets', icon: 'Laptop', permission: 'asset:read' },
      { label: 'Bulk Upload', href: '/bulk-upload', icon: 'UploadCloud', permission: 'bulkupload:create' },
    ],
  },
  {
    heading: 'Reports',
    items: [{ label: 'All Reports', href: '/reports', icon: 'BarChart3', permission: 'report:read' }],
  },
  {
    heading: 'Settings',
    items: [
      { label: 'Companies', href: '/settings/companies', icon: 'Building2', permission: 'entity:read' },
      { label: 'Compliance Settings', href: '/settings/compliance', icon: 'ShieldCheck', permission: 'compliance:update' },
      { label: 'Roles & Permissions', href: '/settings/roles', icon: 'KeyRound', permission: 'role:read' },
      { label: 'Audit Log', href: '/settings/audit', icon: 'ScrollText', permission: 'audit:read' },
      { label: 'System Settings', href: '/settings', icon: 'Settings', permission: 'settings:read' },
    ],
  },
];

export function visibleNavigation(perms: string[], isSuperAdmin: boolean): NavSection[] {
  const allowed = (p: PermissionKey) => isSuperAdmin || perms.includes(p);
  return NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter((i) => allowed(i.permission)),
  })).filter((section) => section.items.length > 0);
}
