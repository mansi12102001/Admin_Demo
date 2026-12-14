export const SAVED_FILTER_DEFAULTS = {
    isActivated: 'active',
    signupSource: '',
    startDate: '',
    endDate: '',
    category: undefined,
    stageId: '',
    accountManager: '',
    salesManager: '',
    partner: '',
    referred: 0,
    industry: '',
    businessCategory: '',
    companyClassification: '',
    businessModel: '',
    secondaryBusinessModel: '',
    entityType: '',
    isListed: undefined,
    isSharkTank: undefined,
    isPaid: 'all',
    isAutoInvoice: 'all',
    isPaymentBar: 'all',
    isG2Review: 'all',
    isNonEssEnabled: undefined,
    visibilityType: '',
    gstTreatment: undefined,
    products: [],
    planStatus: '',
    empRange: { from: '', to: '' },
    priceRange: { from: '', to: '' },
    sort: { createdAt: -1 },
};

const isPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);

const toPlain = (v) => (v instanceof Date ? (isNaN(v.getTime()) ? undefined : v.toISOString()) : v);

const isEmpty = (v) => v === undefined || v === null || v === ''
    || (Array.isArray(v) && v.length === 0)
    || (isPlainObject(v) && Object.values(v).every(isEmpty));

const canonical = (v) => {
    if (Array.isArray(v)) return v.every(x => typeof x !== 'object' || x === null) ? [...v].sort() : v.map(canonical);
    if (isPlainObject(v)) return Object.keys(v).sort().reduce((o, k) => { o[k] = canonical(v[k]); return o; }, {});
    return v;
};

const same = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

export function pickSavedFilter(state) {
    const out = {};
    for (const key of Object.keys(SAVED_FILTER_DEFAULTS)) {
        const value = toPlain(state?.[key]);
        if (isEmpty(value) || same(value, SAVED_FILTER_DEFAULTS[key])) continue;
        out[key] = canonical(value);
    }
    return out;
}

export const isSameFilter = (state, saved) => same(pickSavedFilter(state), pickSavedFilter(saved));

export const applySavedFilter = (saved) => ({ ...SAVED_FILTER_DEFAULTS, ...pickSavedFilter(saved), currentPage: 1 });

export const hasFilter = (state) => Object.keys(pickSavedFilter(state)).length > 0;

export const findSavedFilter = (list, state) => (hasFilter(state) ? (list || []).find(item => isSameFilter(state, item?.filter)) || null : null);

export const nameKey = (name) => String(name || '').replace(/\s+/g, ' ').trim().toLowerCase();
