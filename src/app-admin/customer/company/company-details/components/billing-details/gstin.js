export const GST_STATE_CODES = Object.freeze({
    '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand',
    '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim',
    '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya',
    '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh',
    '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa',
    '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands',
    '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other Territory',
});

const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SHAPE_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const PAN_HOLDER_TYPES = Object.freeze({
    A: 'Association of Persons', B: 'Body of Individuals', C: 'Company', F: 'Firm / LLP', G: 'Government',
    H: 'Hindu Undivided Family', J: 'Artificial Juridical Person', L: 'Local Authority', P: 'Individual', T: 'Trust',
});

export const normalize = (v) => String(v || '').replace(/\s+/g, '').toUpperCase();

function checkChar(first14) {
    let factor = 2, sum = 0;
    for (let i = first14.length - 1; i >= 0; i--) {
        const product = CHARS.indexOf(first14[i]) * factor;
        sum += Math.floor(product / 36) + (product % 36);
        factor = factor === 2 ? 1 : 2;
    }
    return CHARS[(36 - (sum % 36)) % 36];
}

export function isValidGstin(value) {
    const g = normalize(value);
    if (!SHAPE_RE.test(g)) return false;
    if (!GST_STATE_CODES[g.slice(0, 2)]) return false;
    return checkChar(g.slice(0, 14)) === g[14];
}

export function decodeGstin(value) {
    const g = normalize(value);
    if (!isValidGstin(g)) return null;
    const pan = g.slice(2, 12);
    return {
        gstin: g,
        stateCode: g.slice(0, 2),
        stateName: GST_STATE_CODES[g.slice(0, 2)],
        pan,
        panHolderCode: pan[3],
        panHolderType: PAN_HOLDER_TYPES[pan[3]] || 'Unknown',
        entityNumber: g[12],
        checkChar: g[14],
    };
}

export function stateCodeFromName(name) {
    const target = String(name || '').toLowerCase();
    if (!target) return null;
    return Object.keys(GST_STATE_CODES).find(k => GST_STATE_CODES[k].toLowerCase() === target) || null;
}

export function gstinError(value) {
    const g = normalize(value);
    if (!g) return '';
    if (g.length < 15) return 'Enter the GSTIN (15 characters)';
    if (g.length > 15 || !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][0-9A-Z][0-9A-Z]$/.test(g)) return 'Enter a valid 15-character GSTIN';
    if (g[13] !== 'Z') return 'This GSTIN is a TDS/TCS or special registration, not a regular taxpayer';
    if (!GST_STATE_CODES[g.slice(0, 2)]) return 'The first 2 digits of this GSTIN are not a GST state code';
    if (!isValidGstin(g)) return 'Enter a valid 15-character GSTIN (checksum failed)';
    return '';
}
