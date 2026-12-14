// Keep in sync with services/admin/reports/validation.js — backend rejects 'workDiary' here.
export const BILLING_PRODUCT_ITEMS = [
    { value: 'hrms',        label: 'HRMS' },
    { value: 'payroll',     label: 'Payroll' },
    { value: 'pms',         label: 'Project' },
    { value: 'chat',        label: 'Chat' },
    { value: 'survey',      label: 'Survey' },
    { value: 'recruit',     label: 'Recruit' },
    { value: 'assets',      label: 'Assets' },
    { value: 'performance', label: 'Performance' },
    { value: 'track',       label: 'Track' },
    { value: 'vms',         label: 'VMS' },
    { value: 'compliance',  label: 'Compliance' },
];

// Add-on (byFeature) buckets. Mirrors constant.BILLING.EMPLOYEE_COUNT_ADDONS on the backend.
// `internal: true` buckets are reference figures for admin comparison, never billed and never
// shown to tenants - admin DOES see them, clearly marked.
export const BILLING_ADDON_ITEMS = [
    { value: 'reimbursement',       label: 'Reimbursement' },
    { value: 'expense',             label: 'Expense' },
    { value: 'faceScan',            label: 'Face Scan' },
    { value: 'geoTagging',          label: 'Geo Tagging' },
    { value: 'biometric',           label: 'Biometric' },
    { value: 'routeMap',            label: 'Route Map' },
    { value: 'geoFencing',          label: 'Geo Fencing' },
    { value: 'recruiter',           label: 'Recruiter' },
    { value: 'interviewer',         label: 'Interviewer' },
    { value: 'recruitProductAccess', label: 'ATS (Product Access)', internal: true },
];

export const BILLING_ADDON_LABEL_MAP = BILLING_ADDON_ITEMS.reduce((o, a) => { o[a.value] = a.label; return o; }, {});
export const INTERNAL_ADDON_KEYS = BILLING_ADDON_ITEMS.filter(a => a.internal).map(a => a.value);

export const GRANULARITY_OPTIONS = [
    { value: 'daily',   label: 'Daily' },
    { value: 'monthly', label: 'Monthly' },
];

// Legal Entity needs tenant context — only offered after a company is selected.
export const GROUP_BY_OPTIONS_DEFAULT = [
    { value: 'company', label: 'Group by Company' },
    { value: 'product', label: 'Group by Product' },
];
export const GROUP_BY_OPTIONS_COMPANY_SELECTED = [
    { value: 'company',     label: 'Daily View' },
    { value: 'legalEntity', label: 'Group by Legal Entity' },
    { value: 'product',     label: 'Group by Product' },
];

export const DAILY_STATUS_TABS = [
    { value: 'all',      label: 'All Status' },
    { value: 'active',   label: 'Active Users' },
    { value: 'inactive', label: 'Inactive Users' },
    { value: 'present',  label: 'Present Today' },
    { value: 'absent',   label: 'Absent Today' },
    { value: 'joiners',  label: 'Added Today' },
    { value: 'leavers',  label: 'Removed Today' },
];

export const MONTHLY_STATUS_TABS = [
    { value: 'active',   label: 'Active (Unique)' },
    { value: 'inactive', label: 'Inactive (Unique)' },
    { value: 'present',  label: 'Present (Unique)' },
    { value: 'absent',   label: 'Absent (Unique)' },
    { value: 'joiners',  label: 'Joiners' },
    { value: 'leavers',  label: 'Leavers' },
];

export const DRILL_PAGE_SIZE = 50;

// Last Active freshness thresholds: < fresh → title, < stale → orange, ≥ stale → gray.
export const FRESH_DAYS_THRESHOLD = 30;
export const STALE_DAYS_THRESHOLD = 180;

