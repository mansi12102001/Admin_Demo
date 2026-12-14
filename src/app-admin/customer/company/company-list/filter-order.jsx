export const DEFAULT_FILTER_ORDER = [
    "createdDate",
    "category",
    "companyStatus",
    "signupSource",
    "stage",
    "accountManager",
    "salesPerson",
    "partner",
    "industry",
    "businessCategory",
    "companyClassification",
    "businessModel",
    "secondaryBusinessModel",
    "entityType",
    "listed",
    "sharkTank",
    "paid",
    "invoiceType",
    "paymentBar",
    "g2Review",
    "nonEss",
    "billingType",
    "gstTreatment",
    "products",
    "planStatus",
    "employeeRange",
    "priceRange",
];

export function orderFilters(saved) {
    const known = new Set(DEFAULT_FILTER_ORDER);
    const picked = [];
    for (const key of Array.isArray(saved) ? saved : []) {
        if (known.has(key) && !picked.includes(key)) picked.push(key);
    }
    return [...picked, ...DEFAULT_FILTER_ORDER.filter(key => !picked.includes(key))];
}

export function moveFilter(order, from, to) {
    if (!Array.isArray(order) || from === to || from < 0 || to < 0 || from >= order.length || to >= order.length) return order;
    const next = [...order];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
}

export const isDefaultOrder = (order) => Array.isArray(order) && order.join("|") === DEFAULT_FILTER_ORDER.join("|");

export const toSavedOrder = (order) => (isDefaultOrder(order) ? [] : [...order]);
