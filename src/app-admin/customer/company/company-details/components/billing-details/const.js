export const GST_TREATMENT = { REGISTERED_REGULAR: 1, REGISTERED_COMPOSITION: 2, UNREGISTERED: 3, CONSUMER: 4, OVERSEAS: 5, SEZ: 6, DEEMED_EXPORT: 7 };

export const GST_TREATMENT_OPTIONS = [
    { value: 1, label: "Registered business - Regular" },
    { value: 2, label: "Registered business - Composition" },
    { value: 3, label: "Unregistered business" },
    { value: 4, label: "Consumer" },
    { value: 5, label: "Overseas" },
    { value: 6, label: "Special Economic Zone" },
    { value: 7, label: "Deemed export" },
];

export const GSTIN_REQUIRED_FOR = [1, 2, 6, 7];
export const PAN_OPTIONAL_FOR = [4, 5];
export const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
export const MAX_CONTACTS = 10;
export const SALUTATION_OPTIONS = ["Mr.", "Mrs.", "Ms.", "Miss", "Dr."].map(v => ({ value: v, label: v }));
export const PHONE_DIGITS = { min: 6, max: 15 };
export const FORM_TABS = [
    { key: "tax", label: "GST & Tax" },
    { key: "address", label: "Address" },
    { key: "contacts", label: "Contact Persons" },
    { key: "classification", label: "Classification" },
    { key: "remarks", label: "Remarks" },
    { key: "documents", label: "Documents" },
];
export const COMPANY_ONLY_TABS = ["classification"];

export const BILLING_MODE = { COMPANY: 1, ENTITY: 2 };
export const BILLING_MODE_OPTIONS = [
    { value: 1, label: "Company-wise (one billing profile)" },
    { value: 2, label: "Legal entity-wise (one profile per legal entity)" },
];
export const BILLING_MODE_SHORT = { 1: "Company-wise", 2: "Legal entity-wise" };

export const VERIFY_STATUS = { NONE: 0, VERIFIED: 1, FAILED: 2 };
export const VERIFY_STATUS_LABEL = { 0: "Not fetched", 1: "Fetched", 2: "Failed" };

export const MAX_LENGTH = { legalName: 200, displayName: 200, attention: 100, address: 200, city: 100, zip: 20, contactName: 100, phone: 20, designation: 100, remarks: 1000 };
export const PRIMARY_FIELDS = ["salutation", "firstName", "lastName", "email", "workPhone", "mobile"];

export const DEFAULT_COOLDOWN_SEC = 60;
export const DOCUMENT_UPLOAD_FIELD = "billingDocument";
export const DOCUMENT_MAX_MB = 10;
export const DOCUMENT_MAX_PER_UPLOAD = 10;
export const DOCUMENT_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "webp", "doc", "docx", "xls", "xlsx", "csv"];
export const HISTORY_LIMIT = 50;

export const LABELS = {
    billingMode: "Billing scope",
    legalName: "Legal name",
    displayName: "Billing name",
    gstTreatment: "GST treatment",
    gstin: "GSTIN",
    pan: "PAN",
    "placeOfSupply.stateName": "Place of supply",
    "currency.country": "Currency country",
    "currency.code": "Currency",
    "billingAddress.address1": "Street 1",
    "billingAddress.address2": "Street 2",
    "billingAddress.city": "City",
    "billingAddress.zip": "PIN code",
    "billingAddress.stateId": "State",
    "billingAddress.countryId": "Country",
    "billingAddress.attention": "Attention",
    contacts: "Contacts",
    rounding: "Round invoice totals",
    remarks: "Remarks",
    documents: "Document",
    "gstinVerification.status": "GSTIN check",
    "gstinVerification.verifiedAt": "GSTIN fetched on",
    industry: "Industry",
    businessCategory: "Business category",
    companyClassification: "Company classification",
    businessModel: "Business model",
    secondaryBusinessModel: "Secondary business model",
    entityType: "Entity type",
    dataConfidence: "Data confidence",
    "companyProfile.isListed": "Listed on stock market",
    "companyProfile.stockTicker": "Stock ticker",
    "companyProfile.isSharkTank": "Shark Tank India",
    "companyProfile.sharkTankDetail": "Shark Tank detail",
    "companyProfile.researchNotes": "Research notes",
};

export const SERVER_ERROR_FIELDS = {
    "Place of supply state not found": "placeOfSupply.stateId",
    "Billing address state not found": "billingAddress.stateId",
    "Billing address country not found": "billingAddress.countryId",
    "Overseas treatment needs a billing country outside India": "gstTreatment",
    "Only the Overseas treatment can use a billing country outside India": "gstTreatment",
    "The selected Industry is no longer available. Please select it again.": "classification.industry",
    "The selected Company Classification is no longer available. Please select it again.": "classification.companyClassification",
    "The selected Business Model is no longer available. Please select it again.": "classification.businessModel",
    "The selected Secondary Business Model is no longer available. Please select it again.": "classification.secondaryBusinessModel",
    "The selected Business Category is no longer available. Please select it again.": "classification.businessCategory",
    "The selected Entity Type is no longer available. Please select it again.": "classification.entityType",
    "Stock Ticker can be at most 50 characters": "classification.stockTicker",
    "Shark Tank Detail can be at most 300 characters": "classification.sharkTankDetail",
    "Research Notes can be at most 2000 characters": "classification.researchNotes",
};

export const ENTITY_GONE_MESSAGE = "Legal entity not found or inactive";

export const LOOKUP_MESSAGES = {
    NOT_CONFIGURED: "GST API key is not set on this server. You can still save.",
    AUTH: "GST API key was rejected. Tell the platform team. You can still save.",
    GSTIN_NOT_FOUND: "The GST portal has no record of this GSTIN.",
    INVALID_GSTIN: "Enter a valid 15-character GSTIN (checksum failed)",
    PORTAL_ERROR: "Could not reach the GST API. You can still save and fetch later.",
    UNAVAILABLE: "Could not reach the GST API. You can still save and fetch later.",
};

export const COOLDOWN_CODES = ["RATE_LIMITED", "BUSY"];
