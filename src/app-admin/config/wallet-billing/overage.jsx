import moment from 'moment-timezone';

export const OVERAGE_MODE = { SEPARATE: 1, WITH_TERM: 2 };
export const OVERAGE_FREQUENCY = { MONTHLY: 1, QUARTERLY: 3, HALF_YEARLY: 6 };
export const TRUE_UP_WAIT = { COUNT_MISSING: 1, COUNT_ZERO: 2, COUNT_OVER_MAX: 3, NO_ESS: 4 };

export const OVERAGE_MODE_OPTIONS = [
    { value: OVERAGE_MODE.SEPARATE, label: "Separate invoice" },
    { value: OVERAGE_MODE.WITH_TERM, label: "With term invoice" },
];

export const OVERAGE_FREQUENCY_OPTIONS = [
    { value: OVERAGE_FREQUENCY.MONTHLY, label: "Monthly", name: "Monthly" },
    { value: OVERAGE_FREQUENCY.QUARTERLY, label: "Quarterly (every 3 months)", name: "Quarterly" },
    { value: OVERAGE_FREQUENCY.HALF_YEARLY, label: "Half-yearly (every 6 months)", name: "Half-yearly" },
];

export const effectiveOverageMode = (value) => (Number(value) === OVERAGE_MODE.WITH_TERM ? OVERAGE_MODE.WITH_TERM : OVERAGE_MODE.SEPARATE);
export const effectiveOverageFrequency = (value) => (OVERAGE_FREQUENCY_OPTIONS.some(o => o.value === Number(value)) ? Number(value) : OVERAGE_FREQUENCY.MONTHLY);
export const formatOverageMode = (value) => OVERAGE_MODE_OPTIONS.find(o => o.value === effectiveOverageMode(value)).label;
export const formatOverageFrequency = (value) => OVERAGE_FREQUENCY_OPTIONS.find(o => o.value === effectiveOverageFrequency(value)).label;
export const overageFrequencyName = (value) => OVERAGE_FREQUENCY_OPTIONS.find(o => o.value === effectiveOverageFrequency(value)).name;

export const BILLING_TIMEZONE = 'Asia/Kolkata';

export const isIstFirstOfMonth = (value) => !!value && moment(value).isValid() && moment(value).tz(BILLING_TIMEZONE).date() === 1;

export const istMonthStartToPicker = (value) => {
    if (!value || !moment(value).isValid()) return null;
    const ist = moment(value).tz(BILLING_TIMEZONE);
    return new Date(ist.year(), ist.month(), 1);
};

export const pickerToIstMonthStart = (value) => {
    if (!value || !moment(value).isValid()) return null;
    const picked = moment(value);
    return moment.tz([picked.year(), picked.month(), 1], BILLING_TIMEZONE).toDate();
};

export const overageMonthsLabel = (months) => {
    const list = (months || []).map(m => (moment.isMoment(m) ? m : moment(m))).filter(m => m.isValid());
    if (!list.length) return '-';
    const first = list[0];
    const last = list[list.length - 1];
    if (list.length === 1) return first.format('MMM YYYY');
    return first.year() === last.year() ? `${first.format('MMM')}-${last.format('MMM YYYY')}` : `${first.format('MMM YYYY')}-${last.format('MMM YYYY')}`;
};

export const nextOverageBlock = (startDate, frequency, now = new Date()) => {
    if (!startDate || !moment(startDate).isValid()) return null;
    const start = moment(startDate).tz(BILLING_TIMEZONE);
    const size = effectiveOverageFrequency(frequency);
    const firstMonth = start.clone().startOf('month');
    const elapsed = Math.max(0, moment(now).tz(BILLING_TIMEZONE).startOf('month').diff(firstMonth, 'months'));
    const blockStart = firstMonth.clone().add(Math.floor(elapsed / size) * size, 'months');
    const months = Array.from({ length: size }, (_, i) => blockStart.clone().add(i, 'months'));
    return { runDate: blockStart.clone().add(size, 'months'), months, label: overageMonthsLabel(months) };
};

export const istDayToPicker = (value) => {
    if (!value || !moment(value).isValid()) return null;
    const ist = moment(value).tz(BILLING_TIMEZONE);
    return new Date(ist.year(), ist.month(), ist.date());
};

export const pickerToIstDay = (value) => {
    if (!value || !moment(value).isValid()) return null;
    const picked = moment(value);
    return moment.tz([picked.year(), picked.month(), picked.date()], BILLING_TIMEZONE).toDate();
};

export const planBillingFieldsOf = (plan) => ({
    lastBillingFrom: plan?.lastBillingFrom ? moment(plan.lastBillingFrom).toISOString() : null,
    lastBillingDate: plan?.lastBillingDate ? moment(plan.lastBillingDate).toISOString() : null,
    lastBilledEmployees: plan?.lastBilledEmployees === null || plan?.lastBilledEmployees === undefined || plan?.lastBilledEmployees === '' ? null : Number(plan.lastBilledEmployees),
});

export const planBillingPayloadOf = (details) => ({
    ...planBillingFieldsOf(details),
    billingFieldsOriginal: details?.billingFieldsOriginal || planBillingFieldsOf(null),
});
