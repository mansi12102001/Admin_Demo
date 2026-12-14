import { GSTIN_REQUIRED_FOR, PAN_OPTIONAL_FOR, PAN_PATTERN, EMAIL_PATTERN, GST_TREATMENT, GST_TREATMENT_OPTIONS, BILLING_MODE, BILLING_MODE_SHORT, VERIFY_STATUS, VERIFY_STATUS_LABEL, LABELS, MAX_CONTACTS, MAX_LENGTH, SERVER_ERROR_FIELDS, PHONE_DIGITS, PRIMARY_FIELDS } from "./const";
import { normalize, decodeGstin, gstinError } from "./gstin";

const str = (v) => (v == null ? "" : String(v));
const idOrNull = (v) => (v ? String(v) : null);
const EMAIL_INVALID = "Enter a valid email, like name@company.com";
const sameText = (a, b) => str(a).trim().toLowerCase() === str(b).trim().toLowerCase();

export const getPath = (obj, path) => path.split(".").reduce((a, k) => (a == null ? undefined : a[k]), obj);

export function setPath(obj, path, value) {
    const [head, ...rest] = path.split(".");
    if (!rest.length) return { ...obj, [head]: value };
    return { ...obj, [head]: setPath(obj?.[head] || {}, rest.join("."), value) };
}

export function findStateByName(list, name) {
    if (!name) return null;
    return (list || []).find(s => sameText(s?.name, name)) || null;
}

export function buildProfiles(data) {
    if (!data) return [];
    const company = { subCompanyId: null, name: `Company - ${data.companyName || "-"}`, setUp: data.company?.source === "DETAIL", view: data.company };
    const entities = (data.entities || []).map(e => ({ subCompanyId: String(e.subCompanyId), name: e.name || "Unnamed legal entity", setUp: !!e.hasDetail, view: e }));
    return [company, ...entities];
}

export const phoneNumberPart = (v) => { const s = str(v).trim(); return s.includes("-") ? s.slice(s.indexOf("-") + 1) : s; };
export const cleanPhone = (v) => (/[0-9]/.test(phoneNumberPart(v)) ? str(v).trim() : "");

const toDialPhone = (v) => {
    const s = str(v).trim();
    if (!s || s.includes("-")) return s;
    const digits = s.replace(/[^0-9]/g, "");
    return digits ? `+91-${digits}` : "";
};

export function contactFromView(c, id) {
    return {
        id,
        salutation: str(c?.salutation),
        firstName: str(c?.firstName === undefined ? c?.name : c?.firstName),
        lastName: str(c?.lastName),
        email: str(c?.email).trim().toLowerCase(),
        workPhone: toDialPhone(c?.workPhone),
        mobile: toDialPhone(c?.mobile === undefined ? c?.phone : c?.mobile),
        designation: str(c?.designation),
        isPrimary: !!c?.isPrimary,
        receivesInvoice: c?.receivesInvoice !== false,
    };
}

export const contactName = (c) => [c?.salutation, c?.firstName, c?.lastName].map(v => str(v).trim()).filter(Boolean).join(" ");

export function primaryIndex(form) {
    return (form?.contacts || []).findIndex(c => c.isPrimary);
}

const isEmptyPrimary = (c) => PRIMARY_FIELDS.every(k => !(k === "workPhone" || k === "mobile" ? cleanPhone(c[k]) : str(c[k]).trim()));

export function setPrimaryField(form, field, value) {
    const list = form.contacts || [];
    const i = primaryIndex(form);
    if (i < 0) {
        const created = { ...newContact(), isPrimary: true, [field]: field === "email" ? str(value).trim().toLowerCase() : value };
        return isEmptyPrimary(created) ? form : { ...form, contacts: [created, ...list] };
    }
    const next = { ...list[i], [field]: field === "email" ? str(value).trim().toLowerCase() : value };
    if (isEmptyPrimary(next)) return { ...form, contacts: list.filter((_, j) => j !== i) };
    return { ...form, contacts: list.map((c, j) => (j === i ? next : c)) };
}

export function setPrimaryInvoice(form, checked) {
    const i = primaryIndex(form);
    if (i < 0) return form;
    return { ...form, contacts: form.contacts.map((c, j) => (j === i ? { ...c, receivesInvoice: checked } : c)) };
}

export function tabOfError(key) {
    if (key.startsWith("classification")) return "classification";
    if (key === "gstTreatment" || key === "gstin" || key === "pan" || key.startsWith("placeOfSupply")) return "tax";
    if (key.startsWith("billingAddress")) return "address";
    if (key.startsWith("contacts")) return "contacts";
    return "primary";
}

export function errorTabs(errors, form) {
    const p = primaryIndex(form);
    const tabs = new Set();
    Object.keys(errors || {}).forEach(k => {
        const m = k.match(/^contacts\.(\d+)\./);
        if (m && Number(m[1]) === p) tabs.add("primary");
        else tabs.add(tabOfError(k));
    });
    return tabs;
}

const CLASSIFICATION_MASTERS = ["industry", "businessCategory", "companyClassification", "businessModel", "secondaryBusinessModel", "entityType"];
const PROFILE_TEXT = ["stockTicker", "sharkTankDetail", "researchNotes"];
const PROFILE_CHOICE = ["isListed", "isSharkTank"];

export function classificationForm(c) {
    const p = c?.companyProfile || {};
    return {
        ...Object.fromEntries(CLASSIFICATION_MASTERS.map(k => [k, c?.[k]?._id ? String(c[k]._id) : ""])),
        ...Object.fromEntries(PROFILE_TEXT.map(k => [k, str(p[k])])),
        ...Object.fromEntries(PROFILE_CHOICE.map(k => [k, p[k] ?? null])),
    };
}

export function classificationPayload(c) {
    const text = (k) => str(c?.[k]).trim() || null;
    return {
        ...Object.fromEntries(CLASSIFICATION_MASTERS.map(k => [k, c?.[k] || null])),
        companyProfile: {
            isListed: c?.isListed ?? null,
            stockTicker: c?.isListed === true ? text("stockTicker") : null,
            isSharkTank: c?.isSharkTank ?? null,
            sharkTankDetail: c?.isSharkTank === true ? text("sharkTankDetail") : null,
            researchNotes: text("researchNotes"),
        },
    };
}

export function toForm(view, company) {
    const d = view?.detail || {};
    const a = d.billingAddress || {};
    const form = {
        legalName: str(d.legalName),
        displayName: str(d.displayName),
        gstTreatment: d.gstTreatment || GST_TREATMENT.UNREGISTERED,
        gstin: normalize(d.gstin),
        pan: str(d.pan).trim().toUpperCase(),
        placeOfSupply: { stateId: idOrNull(d.placeOfSupply?.stateId) },
        currency: { country: str(d.currency?.country), code: str(d.currency?.code) },
        billingAddress: { attention: str(a.attention), address1: str(a.address1), address2: str(a.address2), city: str(a.city), stateId: idOrNull(a.stateId), countryId: idOrNull(a.countryId), zip: str(a.zip) },
        contacts: (Array.isArray(d.contacts) ? d.contacts : []).map((c, i) => contactFromView(c, `c${i}`)),
        rounding: d.rounding !== false,
        remarks: str(d.remarks),
    };
    if (company) {
        form.billingMode = company.billingMode === BILLING_MODE.ENTITY ? BILLING_MODE.ENTITY : BILLING_MODE.COMPANY;
        form.isNonEssEnabled = company.isNonEssEnabled === true;
        form.classification = classificationForm(company.classification);
    }
    return form;
}

export function loadProfile(view, company) {
    const original = toForm(view, company);
    const decoded = decodeGstin(original.gstin);
    const form = decoded && original.pan !== decoded.pan ? { ...original, pan: decoded.pan } : original;
    return { form, original };
}

export function applyChange(state, path, value, { indiaStates } = {}) {
    let form = state.form;
    let posAutoSet = state.posAutoSet;
    if (path === "gstTreatment") {
        form = setPath(form, path, value);
        if (!GSTIN_REQUIRED_FOR.includes(value)) form = setPath(form, "gstin", "");
        if (value === GST_TREATMENT.OVERSEAS) {
            form = setPath(form, "placeOfSupply.stateId", null);
            posAutoSet = false;
        }
        return { form, posAutoSet };
    }
    if (path === "gstin") {
        const g = normalize(value).slice(0, 15);
        form = setPath(form, "gstin", g);
        const decoded = decodeGstin(g);
        if (decoded) {
            form = setPath(form, "pan", decoded.pan);
            const match = findStateByName(indiaStates, decoded.stateName);
            if (match && form.gstTreatment !== GST_TREATMENT.OVERSEAS && (!form.placeOfSupply?.stateId || posAutoSet)) {
                form = setPath(form, "placeOfSupply.stateId", String(match._id));
                posAutoSet = true;
            }
        } else if (!g) {
            posAutoSet = false;
        }
        return { form, posAutoSet };
    }
    if (path === "pan") return { form: setPath(form, path, str(value).replace(/\s+/g, "").toUpperCase().slice(0, 10)), posAutoSet };
    if (path === "placeOfSupply.stateId") return { form: setPath(form, path, idOrNull(value)), posAutoSet: false };
    if (path === "billingAddress.countryId") {
        form = setPath(form, path, idOrNull(value));
        return { form: setPath(form, "billingAddress.stateId", null), posAutoSet };
    }
    if (path === "billingAddress.stateId") return { form: setPath(form, path, idOrNull(value)), posAutoSet };
    return { form: setPath(form, path, value), posAutoSet };
}

export function emailErrors(form) {
    const e = {};
    const seen = new Set();
    (form?.contacts || []).forEach((c, i) => {
        const email = str(c.email).trim().toLowerCase();
        if (!email) return;
        if (!EMAIL_PATTERN.test(email)) e[`contacts.${i}.email`] = EMAIL_INVALID;
        else if (seen.has(email)) e[`contacts.${i}.email`] = "This email is already used by another contact";
        seen.add(email);
    });
    return e;
}

export function liveErrors(form, touchedEmails) {
    const e = {};
    if (form.gstin.length === 15) {
        const m = gstinError(form.gstin);
        if (m) e.gstin = m;
    }
    const emails = emailErrors(form);
    (form.contacts || []).forEach((c, i) => {
        const key = `contacts.${i}.email`;
        if (emails[key] && touchedEmails?.has(c.id)) e[key] = emails[key];
    });
    return e;
}

export function validate(form, { billingCountryName, currencies } = {}) {
    const e = {};
    const t = form.gstTreatment;
    if (!form.legalName.trim()) e.legalName = "Enter the legal name";
    if (!form.displayName.trim()) e.displayName = "Enter the billing name shown on invoices";
    if (!t) e.gstTreatment = "Choose a GST treatment";
    else if (t === GST_TREATMENT.OVERSEAS && sameText(billingCountryName, "India")) e.gstTreatment = "Overseas needs a billing country outside India";
    else if (t !== GST_TREATMENT.OVERSEAS && billingCountryName && !sameText(billingCountryName, "India")) e.gstTreatment = "Only Overseas can use a billing country outside India";

    const g = form.gstin;
    if (GSTIN_REQUIRED_FOR.includes(t)) {
        const m = g ? gstinError(g) : "Enter the GSTIN (15 characters)";
        if (m) e.gstin = m;
    } else if (g) {
        e.gstin = gstinError(g) || "Clear the GSTIN. This GST treatment does not use one.";
    }

    const pan = form.pan;
    if (!pan) {
        if (!PAN_OPTIONAL_FOR.includes(t)) e.pan = "Enter the PAN";
    } else if (!PAN_PATTERN.test(pan)) {
        e.pan = "Enter a valid PAN (format AAAPK1234A)";
    } else {
        const decoded = decodeGstin(g);
        if (decoded && decoded.pan !== pan) e.pan = "PAN must equal characters 3-12 of the GSTIN";
    }

    if (t !== GST_TREATMENT.OVERSEAS && !form.placeOfSupply?.stateId) e["placeOfSupply.stateId"] = "Choose the place of supply";
    if (!form.billingAddress.address1.trim()) e["billingAddress.address1"] = "Enter address line 1";
    if (!form.billingAddress.city.trim()) e["billingAddress.city"] = "Enter the city";
    if (!form.billingAddress.countryId) e["billingAddress.countryId"] = "Choose the country";
    if (!form.currency.country || !form.currency.code) e.currency = "Choose the currency";
    else if (currencies?.length && !currencies.some(o => o?.value === form.currency.country && o?.obj?.code === form.currency.code)) e.currency = "Choose the currency";

    const emails = emailErrors(form);
    form.contacts.forEach((c, i) => {
        const key = `contacts.${i}.email`;
        if (!str(c.email).trim()) e[key] = c.isPrimary ? "Enter the primary contact's email" : "Enter an email";
        else if (emails[key]) e[key] = emails[key];
        ["workPhone", "mobile"].forEach(k => {
            const digits = phoneNumberPart(cleanPhone(c[k])).replace(/[^0-9]/g, "");
            if (digits && (digits.length < PHONE_DIGITS.min || digits.length > PHONE_DIGITS.max)) e[`contacts.${i}.${k}`] = `Enter ${PHONE_DIGITS.min} to ${PHONE_DIGITS.max} digits`;
        });
    });
    if (form.contacts.length > MAX_CONTACTS) e.contacts = `Up to ${MAX_CONTACTS} contacts`;
    else if (form.contacts.filter(c => c.isPrimary).length > 1) e.contacts = "Only one contact can be primary";
    return e;
}

export function isFreshVerification(verification, gstin) {
    return !!(gstin && verification && normalize(verification.snapshot?.gstin) === gstin);
}

export function toPayload(form, { dbId, subCompanyId, verification }) {
    const t = form.gstTreatment;
    const a = form.billingAddress;
    const payload = {
        dbId,
        subCompanyId: subCompanyId || null,
        legalName: form.legalName.trim(),
        displayName: form.displayName.trim(),
        gstTreatment: t,
        gstin: form.gstin,
        pan: form.pan,
        placeOfSupply: { stateId: t === GST_TREATMENT.OVERSEAS ? null : form.placeOfSupply.stateId },
        currency: { country: form.currency.country, code: form.currency.code },
        billingAddress: { attention: a.attention.trim(), address1: a.address1.trim(), address2: a.address2.trim(), city: a.city.trim(), stateId: a.stateId || null, countryId: a.countryId, zip: a.zip.trim() },
        contacts: form.contacts.map(c => ({ salutation: str(c.salutation), firstName: str(c.firstName).trim(), lastName: str(c.lastName).trim(), email: str(c.email).trim().toLowerCase(), workPhone: cleanPhone(c.workPhone), mobile: cleanPhone(c.mobile), designation: str(c.designation).trim(), isPrimary: !!c.isPrimary, receivesInvoice: c.receivesInvoice !== false })),
        rounding: !!form.rounding,
        remarks: form.remarks.trim(),
    };
    if (!subCompanyId) {
        payload.billingMode = form.billingMode;
        payload.isNonEssEnabled = !!form.isNonEssEnabled;
        if (form.classification) payload.classification = classificationPayload(form.classification);
    }
    if (isFreshVerification(verification, form.gstin)) payload.verification = verification;
    return payload;
}

const JOI_CONTACT_EMAIL = /^"contacts\[(\d+)\]\.email"/;

export function isContactEmailError(message) {
    return JOI_CONTACT_EMAIL.test(str(message));
}

export function mapServerError(message) {
    const contact = str(message).match(JOI_CONTACT_EMAIL);
    if (contact) return { [`contacts.${contact[1]}.email`]: EMAIL_INVALID };
    const field = SERVER_ERROR_FIELDS[message];
    return field ? { [field]: message } : {};
}

export function taxLine(tax, dirty) {
    if (!tax?.taxType) return "";
    let text = "";
    if (tax.taxType === "CGST_SGST") text = `CGST ${tax.cgstPercent}% + SGST ${tax.sgstPercent}% (intra-state)`;
    else if (tax.taxType === "IGST" && tax.reason === "SEZ_OR_DEEMED_EXPORT") text = `IGST ${tax.igstPercent}% (SEZ / deemed export)`;
    else if (tax.taxType === "IGST" && tax.reason === "PLACE_OF_SUPPLY_MISSING") text = `IGST ${tax.igstPercent}% (place of supply not set)`;
    else if (tax.taxType === "IGST") text = `IGST ${tax.igstPercent}% (inter-state)`;
    else if (tax.taxType === "NO_TAX") text = "none (outside India)";
    else return "";
    return `Tax on invoices: ${text}${dirty ? " - shows the saved details, updates after Save" : ""}`;
}

const isActiveStatus = (status) => !status || sameText(status, "active");

export function verificationChip({ form, savedDetail, pendingVerification, formatDate }) {
    if (!form.gstin) return null;
    const fmt = (d) => (d ? formatDate(d) : "-");
    if (isFreshVerification(pendingVerification, form.gstin)) {
        const status = pendingVerification.snapshot?.status;
        const tooltip = `GST portal record dated ${fmt(pendingVerification.sourceFetchedAt)}`;
        if (!isActiveStatus(status)) return { tone: "red", text: `Fetched just now - portal status ${status} - save to keep it`, tooltip };
        return { tone: "green", text: "Fetched just now - save to keep it", tooltip };
    }
    const saved = savedDetail?.gstinVerification;
    const savedGstin = normalize(savedDetail?.gstin);
    if (saved?.status === VERIFY_STATUS.VERIFIED && savedGstin === form.gstin) {
        const status = saved.snapshot?.status;
        const tooltip = `GST portal record dated ${fmt(saved.sourceFetchedAt)}`;
        if (!isActiveStatus(status)) return { tone: "red", text: `Fetched ${fmt(saved.verifiedAt)} - portal status ${status}`, tooltip };
        return { tone: "green", text: `Fetched ${fmt(saved.verifiedAt)}`, tooltip };
    }
    if (savedGstin && savedGstin !== form.gstin) return { tone: "orange", text: "GSTIN changed, fetch again", tooltip: "" };
    return { tone: "grey", text: "Not fetched", tooltip: "" };
}

export function cityFromAddress(address, stateName) {
    const m = str(address).match(/,\s*([^,]+),\s*([^,]+),\s*(\d{6})\s*$/);
    if (!m || !stateName || !sameText(m[2], stateName)) return "";
    return m[1].trim();
}

function portalTreatment(taxpayerType, current) {
    const t = str(taxpayerType).toLowerCase();
    if (t.includes("sez")) return GST_TREATMENT.SEZ;
    if (t.includes("composition")) return GST_TREATMENT.REGISTERED_COMPOSITION;
    if ([GST_TREATMENT.SEZ, GST_TREATMENT.DEEMED_EXPORT].includes(current)) return current;
    return GST_TREATMENT.REGISTERED_REGULAR;
}

const STREET_SPLIT_AT = 60;

export function splitPortalAddress(address, stateName) {
    const parts = str(address).split(",").map(p => p.trim()).filter(Boolean);
    let pin = "";
    if (parts.length && /^\d{6}$/.test(parts[parts.length - 1])) pin = parts.pop();
    let city = "";
    if (parts.length > 1 && stateName && sameText(parts[parts.length - 1], stateName)) {
        parts.pop();
        if (parts.length > 1) city = parts.pop();
    }
    const street = parts.join(", ");
    if (street.length <= STREET_SPLIT_AT || parts.length < 2) return { street1: street, street2: "", city, pin };
    let best = 1;
    let bestDiff = Infinity;
    let cumulative = 0;
    for (let k = 0; k < parts.length - 1; k++) {
        cumulative += parts[k].length + 2;
        const diff = Math.abs(street.length / 2 - cumulative);
        if (diff < bestDiff) {
            bestDiff = diff;
            best = k + 1;
        }
    }
    return { street1: parts.slice(0, best).join(", "), street2: parts.slice(best).join(", "), city, pin };
}

export function portalPatch(form, data, decoded, { countries = [], indiaStates = [], currencies = [] } = {}) {
    const changes = [];
    const currentOf = (path) => {
        const raw = str(getPath(form, path));
        if (!raw) return "";
        if (path === "gstTreatment") return GST_TREATMENT_OPTIONS.find(o => str(o.value) === raw)?.label || raw;
        if (path.endsWith("stateId")) return (indiaStates || []).find(s => str(s?._id) === raw)?.name || "Another state";
        if (path.endsWith("countryId")) return (countries || []).find(c => str(c?._id) === raw)?.name || "Another country";
        return raw;
    };
    const add = (path, value, label, shown) => {
        if (value === undefined || value === null) return;
        if (value === "" && !str(getPath(form, path))) return;
        if (value === "" && path !== "billingAddress.address2") return;
        if (str(getPath(form, path)) === str(value)) return;
        changes.push({ path, value, label, shown: shown || str(value), current: currentOf(path) });
    };
    const legalName = str(data?.legalName).trim().slice(0, MAX_LENGTH.legalName);
    const tradeName = str(data?.tradeName).trim();
    const address = str(data?.address).trim();
    const treatment = portalTreatment(data?.taxpayerType, form.gstTreatment);
    add("gstTreatment", treatment, "GST treatment", GST_TREATMENT_OPTIONS.find(o => o.value === treatment)?.label);
    add("gstin", normalize(data?.gstin || form.gstin), "GSTIN");
    if (decoded?.pan) add("pan", decoded.pan, "PAN");
    add("legalName", legalName, "Legal name");
    if (!str(form.billingAddress?.attention).trim() && legalName) add("billingAddress.attention", legalName.slice(0, MAX_LENGTH.attention), "Attention");
    if (!form.displayName.trim()) add("displayName", (tradeName || legalName).slice(0, MAX_LENGTH.displayName), "Billing name on invoice");
    const state = findStateByName(indiaStates, decoded?.stateName);
    if (state) add("placeOfSupply.stateId", String(state._id), "Place of supply", state.name);
    const india = (countries || []).find(c => sameText(c?.name, "India"));
    if (india) add("billingAddress.countryId", String(india._id), "Country", india.name);
    if (state) add("billingAddress.stateId", String(state._id), "State", state.name);
    const parsed = splitPortalAddress(address, decoded?.stateName);
    if (parsed.street1) add("billingAddress.address1", parsed.street1.slice(0, MAX_LENGTH.address), "Street 1");
    if (parsed.street1) add("billingAddress.address2", parsed.street2.slice(0, MAX_LENGTH.address), "Street 2");
    if (parsed.city) add("billingAddress.city", parsed.city.slice(0, MAX_LENGTH.city), "City");
    if (parsed.pin) add("billingAddress.zip", parsed.pin, "PIN code");
    if (!form.currency.code) {
        const inr = (currencies || []).find(o => sameText(o?.value, "India") && o?.obj?.code === "INR");
        if (inr) changes.push({ path: "currency", value: { country: inr.value, code: "INR" }, label: "Currency", shown: "INR", current: "" });
    }
    return changes;
}

export function applyPortalDetails(form, data, decoded, lists) {
    return portalPatch(form, data, decoded, lists).reduce((f, c) => setPath(f, c.path, c.value), form);
}

function formatHistoryValue(field, value, ctx) {
    if (field === "remarks") return value ? "Note" : "-";
    if (value === null || value === undefined || value === "") return "-";
    switch (field) {
        case "billingMode": return BILLING_MODE_SHORT[value] || "-";
        case "gstTreatment": return GST_TREATMENT_OPTIONS.find(o => o.value === value)?.label || "-";
        case "billingAddress.stateId": return (ctx.states || []).find(s => String(s._id) === String(value))?.name || "Other state";
        case "billingAddress.countryId": return (ctx.countries || []).find(c => String(c._id) === String(value))?.name || "Other country";
        case "contacts": {
            const n = Array.isArray(value) ? value.length : 0;
            if (!n) return "No contacts";
            return n === 1 ? "1 contact" : `${n} contacts`;
        }
        case "rounding": return value ? "Yes" : "No";
        case "gstinVerification.status": return VERIFY_STATUS_LABEL[value] || "-";
        case "gstinVerification.verifiedAt": return ctx.formatDateTime(value);
        default: return str(value);
    }
}

const CONTACT_COMPARE = ["salutation", "firstName", "lastName", "workPhone", "mobile", "designation", "receivesInvoice"];

function contactsDiff(before, after) {
    const key = (c) => str(c?.email).trim().toLowerCase();
    const label = (c) => {
        const name = contactName(contactFromView(c, ""));
        const email = key(c);
        if (name && email) return `${name} (${email})`;
        return name || email || "a contact";
    };
    const oldList = Array.isArray(before) ? before : [];
    const newList = Array.isArray(after) ? after : [];
    const oldBy = new Map(oldList.map(c => [key(c), c]));
    const newBy = new Map(newList.map(c => [key(c), c]));
    const view = (c) => contactFromView(c, "");
    const lines = [];
    const added = newList.filter(c => !oldBy.has(key(c))).map(label);
    const removed = oldList.filter(c => !newBy.has(key(c))).map(label);
    const updated = newList.filter(c => oldBy.has(key(c)) && CONTACT_COMPARE.some(f => str(view(c)[f]) !== str(view(oldBy.get(key(c)))[f]))).map(label);
    if (added.length) lines.push(`Added ${added.join(", ")}`);
    if (removed.length) lines.push(`Removed ${removed.join(", ")}`);
    if (updated.length) lines.push(`Updated ${updated.join(", ")}`);
    const oldPrimary = oldList.find(c => c?.isPrimary);
    const newPrimary = newList.find(c => c?.isPrimary);
    const primaryMoved = key(oldPrimary) !== key(newPrimary);
    return { text: lines.join("\n"), primary: primaryMoved ? { from: oldPrimary ? label(oldPrimary) : "-", to: newPrimary ? label(newPrimary) : "-" } : null };
}

export function historyEvents(rows, ctx) {
    return (rows || []).map(r => ({
        _id: r._id,
        at: r.at,
        byInfo: r.byInfo || null,
        changes: (r.changes || []).flatMap(c => {
            if (c.field === "remarks") return [{ label: LABELS.remarks, text: c.new ? (c.old ? "Note updated" : "Note added") : "Note removed" }];
            if (c.field === "documents") return [{ label: LABELS.documents, text: c.new ? `Added ${c.new}` : `Removed ${c.old || "a file"}` }];
            if (c.field === "companyProfile.researchNotes") return [{ label: LABELS[c.field], text: c.new ? (c.old ? "Notes updated" : "Notes added") : "Notes removed" }];
            if (c.field === "contacts") {
                const d = contactsDiff(c.old, c.new);
                const out = [];
                if (d.primary) out.push({ label: "Primary contact", from: d.primary.from, to: d.primary.to });
                if (d.text) out.push({ label: LABELS.contacts, text: d.text });
                return out;
            }
            const from = formatHistoryValue(c.field, c.old, ctx);
            const to = formatHistoryValue(c.field, c.new, ctx);
            return from === to ? [] : [{ label: LABELS[c.field] || c.field, from, to }];
        }),
    })).filter(e => e.changes.length);
}

let contactSeq = 0;

export function newContact() {
    contactSeq += 1;
    return { id: `n${contactSeq}`, salutation: "", firstName: "", lastName: "", email: "", workPhone: "", mobile: "", designation: "", isPrimary: false, receivesInvoice: true };
}

export function isDirty(form, original) {
    return JSON.stringify(form) !== JSON.stringify(original);
}
