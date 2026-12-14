import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import moment from "moment/moment";
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import UButton from "ubs-framework/v2/UButton";
import UPopup from "ubs-framework/v2/UPopup";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import Popup from "reactjs-popup";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import Select from "react-select";
import * as Icon from 'ubs-icons';
import Validator from "simple-react-validator";
import { useForceUpdate } from "ubs-framework/v2/hooks/useForceUpdate";
import { notificationToast, numberWithComaToFixed } from "ubs-framework/v2/common/function";
import { COLOR } from "ubs-framework/v2/common/constant";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import FieldHelp from "../../../../../../../common/components/field-help";
import ChangeHistoryModal from "../../../../../../../common/components/change-history-modal";
import NoticeScheduleEditor from "../../../../../../../common/components/notice-schedule-editor";
import { WALLET_SETTING_FIELD_LABELS, formatWalletSettingValue, formatNoticeSchedule, parseNoticeRows, parseReminderRows, MAIL_RECIPIENT_OPTIONS, formatMailRecipients, formatDisabledMailTypes, OVERAGE_MODE, OVERAGE_MODE_OPTIONS, OVERAGE_FREQUENCY_OPTIONS, effectiveOverageMode, effectiveOverageFrequency, formatOverageMode, formatOverageFrequency, isIstFirstOfMonth, istMonthStartToPicker, pickerToIstMonthStart } from "../../../../../../config/wallet-billing";
import ReminderScheduleEditor from "../../../../../../../common/components/reminder-schedule-editor";
import { walletSettingFetch, walletSettingUpdate, walletSettingHistory, walletGlobalSettingFetch, walletInvoicePreview, walletSettingNotifyClient, walletInvoiceCatchupPreview, walletInvoiceCatchupGenerate, walletMailTemplateList, walletPaymentList } from "../../../../../../../store/action/billing-wallet";

const BILLING_METHOD = { MANUAL: "manual", WALLET: "wallet", INVOICE: "invoice" };

const BILLING_METHOD_TYPE = [
    { value: BILLING_METHOD.MANUAL, label: "Manual" },
    { value: BILLING_METHOD.WALLET, label: "Wallet Based" },
    { value: BILLING_METHOD.INVOICE, label: "Invoice Based" },
];

const methodFromDoc = (doc) => doc?.isWalletBaseBilling ? BILLING_METHOD.WALLET : doc?.isInvoiceBaseBilling ? BILLING_METHOD.INVOICE : BILLING_METHOD.MANUAL;

const METHOD_LABEL = { [BILLING_METHOD.MANUAL]: "Manual", [BILLING_METHOD.WALLET]: "Wallet Based", [BILLING_METHOD.INVOICE]: "Invoice Based" };

const COUNT_SOURCE_LABEL = {
    'snapshot': 'Snapshot',
    'attrition-reconstructed': 'Billing Report',
};

const PROFORMA_STATUS_LABEL = { 1: 'Paid', 2: 'Unpaid', 3: 'Partially paid', 4: 'Cancelled' };

const PORTAL_OPTIONS = [
    { value: true, label: "Visible" },
    { value: false, label: "Hidden" },
];

const TDS_CLAIM_OPTIONS = [
    { value: true, label: "Enabled" },
    { value: false, label: "Disabled" },
];

// per-company override select - null means "use the global setting"
const OVERRIDE_TOGGLE_OPTIONS = [
    { value: null, label: "Use global setting" },
    { value: true, label: "Enabled" },
    { value: false, label: "Disabled" },
];

const COUNT_BASIS_OPTIONS = [
    { value: null, label: "Unique active (default)" },
    { value: 2, label: "Peak active (highest single day)" },
];
const formatCountBasis = (v) => (v === 2 ? "Peak active (highest single day)" : "Unique active (default)");

// override threshold: empty = use global (null); otherwise a whole day 1-365 (backend Joi)
const parseOverrideDay = (text) => {
    const trimmed = String(text ?? '').trim();
    if (trimmed === '') return null;
    const day = Number(trimmed);
    return (Number.isInteger(day) && day >= 1 && day <= 365) ? day : undefined; // undefined = invalid
};

const parseOverrideCredit = (text) => {
    const trimmed = String(text ?? '').trim();
    if (trimmed === '') return null;
    const amount = Number(trimmed);
    return (Number.isFinite(amount) && amount >= 0 && amount <= 1000000000) ? Number(amount.toFixed(2)) : undefined;
};


// history modal: field -> label + value formatter (dates/booleans/arrays readable)
const HISTORY_FIELDS = [
    { key: 'billingMethod', label: 'Billing Method', fmt: (v) => METHOD_LABEL[v] || 'Manual' },
    { key: 'invoiceBaseAnchorDate', label: 'Invoice Billing Anchor', fmt: (v) => (v ? new Date(v).toLocaleDateString() : '-'), isDate: true },
    { key: 'clientPortalEnabled', label: 'Client Billing Portal', fmt: (v) => (v === false ? 'Hidden' : 'Visible') },
    { key: 'tdsClaimEnabled', label: 'TDS Claim', fmt: (v) => (v === true ? 'Enabled' : 'Disabled') },
    { key: 'startWalletBaseBillingDate', label: 'Start Date', fmt: (v) => (v ? new Date(v).toLocaleDateString() : '-'), isDate: true },
    { key: 'lastPaymentDate', label: 'Last Payment Date', fmt: (v) => (v ? new Date(v).toLocaleDateString() : '-'), isDate: true },
    { key: 'lastPaymentAmount', label: 'Last Payment Amount', fmt: (v) => (v ?? '-') },
    // client-portal access grants (owner manages from the account app) — the ids are
    // not readable here, so the history shows the people COUNT change
    { key: 'allowedUsers', label: 'Client billing access', fmt: (v) => (Array.isArray(v) && v.length ? `${v.length} ${v.length === 1 ? 'person' : 'people'}` : 'Owner only') },
    { key: 'reminderAfterDays', label: WALLET_SETTING_FIELD_LABELS.reminderAfterDays, fmt: (v) => (Array.isArray(v) && v.length ? v.join(', ') : 'Use global') },
    { key: 'lowBalanceWarn', label: WALLET_SETTING_FIELD_LABELS.lowBalanceWarn, fmt: formatWalletSettingValue },
    { key: 'razorpayNotify.sms', label: WALLET_SETTING_FIELD_LABELS['razorpayNotify.sms'], fmt: formatWalletSettingValue },
    { key: 'razorpayNotify.email', label: WALLET_SETTING_FIELD_LABELS['razorpayNotify.email'], fmt: formatWalletSettingValue },
    { key: 'creditLimit', label: WALLET_SETTING_FIELD_LABELS.creditLimit, fmt: (v) => (v === null || v === undefined || v === '' ? 'No credit' : String(v)) },
    { key: 'ownerOnlyDays', label: WALLET_SETTING_FIELD_LABELS.ownerOnlyDays, fmt: formatWalletSettingValue },
    { key: 'allEmployeeDays', label: WALLET_SETTING_FIELD_LABELS.allEmployeeDays, fmt: formatWalletSettingValue },
    { key: 'blockAccess', label: WALLET_SETTING_FIELD_LABELS.blockAccess, fmt: formatWalletSettingValue },
    { key: 'blockAfterDays', label: WALLET_SETTING_FIELD_LABELS.blockAfterDays, fmt: formatWalletSettingValue },
    { key: 'renewalAdvanceDays', label: WALLET_SETTING_FIELD_LABELS.renewalAdvanceDays, fmt: formatWalletSettingValue },
    { key: 'overageAutoSend', label: WALLET_SETTING_FIELD_LABELS.overageAutoSend, fmt: formatWalletSettingValue },
    { key: 'invoiceBaseOverageMode', label: WALLET_SETTING_FIELD_LABELS.invoiceBaseOverageMode, fmt: formatOverageMode },
    { key: 'invoiceBaseOverageFrequency', label: WALLET_SETTING_FIELD_LABELS.invoiceBaseOverageFrequency, fmt: formatOverageFrequency },
    { key: 'invoiceNoticeSchedule', label: WALLET_SETTING_FIELD_LABELS.invoiceNoticeSchedule, fmt: formatNoticeSchedule, isJson: true },
    { key: 'walletReminderSchedule', label: WALLET_SETTING_FIELD_LABELS.walletReminderSchedule, fmt: formatNoticeSchedule, isJson: true },
    { key: 'billingMailRecipients', label: WALLET_SETTING_FIELD_LABELS.billingMailRecipients, fmt: (v) => (v === null || v === undefined || v === '' ? 'Use global' : formatMailRecipients(v)) },
    { key: 'invoiceRazorpayNotify.sms', label: WALLET_SETTING_FIELD_LABELS['invoiceRazorpayNotify.sms'], fmt: formatWalletSettingValue },
    { key: 'invoiceRazorpayNotify.email', label: WALLET_SETTING_FIELD_LABELS['invoiceRazorpayNotify.email'], fmt: formatWalletSettingValue },
    { key: 'invoiceOwnerOnlyDays', label: WALLET_SETTING_FIELD_LABELS.invoiceOwnerOnlyDays, fmt: formatWalletSettingValue },
    { key: 'invoiceAllEmployeeDays', label: WALLET_SETTING_FIELD_LABELS.invoiceAllEmployeeDays, fmt: formatWalletSettingValue },
    { key: 'invoiceBlockAccess', label: WALLET_SETTING_FIELD_LABELS.invoiceBlockAccess, fmt: formatWalletSettingValue },
    { key: 'invoiceBlockAfterDays', label: WALLET_SETTING_FIELD_LABELS.invoiceBlockAfterDays, fmt: formatWalletSettingValue },
    { key: 'disabledMailTypes', label: WALLET_SETTING_FIELD_LABELS.disabledMailTypes, fmt: formatDisabledMailTypes, isJson: true },
    { key: 'employeeCountBasis', label: 'Employee Count Basis', fmt: formatCountBasis },
];

const historyValue = (row, key) => {
    if (key === 'billingMethod') return methodFromDoc(row);
    if (key === 'razorpayNotify.sms') return row?.razorpayNotify?.sms ?? null;
    if (key === 'razorpayNotify.email') return row?.razorpayNotify?.email ?? null;
    if (key === 'invoiceRazorpayNotify.sms') return row?.invoiceRazorpayNotify?.sms ?? null;
    if (key === 'invoiceRazorpayNotify.email') return row?.invoiceRazorpayNotify?.email ?? null;
    return row?.[key] ?? null;
};

const sameHistoryValue = (field, a, b) => {
    if (field.isDate) return (a ? new Date(a).getTime() : null) === (b ? new Date(b).getTime() : null);
    if (field.isJson) return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    if (Array.isArray(a) || Array.isArray(b)) return (Array.isArray(a) ? a.join(',') : '') === (Array.isArray(b) ? b.join(',') : '');
    return String(a ?? null) === String(b ?? null);
};

/**
 * Convert raw snapshots (current + isHistory copies) into change events, newest first.
 * Each history row is the state BEFORE a save (stamped lastUpdatedAt = save time), so
 * the change at time T = diff(history-row-at-T, next snapshot in time).
 */
const buildHistoryEvents = (rows) => {
    const snapshots = [...rows].sort((a, b) => {
        const ta = new Date(a.isHistory ? (a.lastUpdatedAt || a.createdAt) : '9999-12-31').getTime();
        const tb = new Date(b.isHistory ? (b.lastUpdatedAt || b.createdAt) : '9999-12-31').getTime();
        return ta - tb;
    });

    const events = [];
    for (let i = 0; i < snapshots.length - 1; i++) {
        const before = snapshots[i], after = snapshots[i + 1];
        const changes = [];
        for (const field of HISTORY_FIELDS) {
            const a = historyValue(before, field.key), b = historyValue(after, field.key);
            if (!sameHistoryValue(field, a, b)) changes.push({ label: field.label, from: field.fmt(a), to: field.fmt(b) });
        }
        const scheduleLabel = WALLET_SETTING_FIELD_LABELS.walletReminderSchedule;
        const dayLabel = WALLET_SETTING_FIELD_LABELS.reminderAfterDays;
        const deduped = changes.some(c => c.label === scheduleLabel) ? changes.filter(c => c.label !== dayLabel) : changes;
        events.push({
            _id: before._id,
            at: before.lastUpdatedAt || before.createdAt,
            byInfo: after.updatedByInfo || before.updatedByInfo || null,
            changes: deduped,
        });
    }
    // creation event (oldest snapshot) at the end. The creation time lives on the
    // CURRENT (isHistory:false) doc - the archive flow strips createdAt off history rows.
    if (snapshots.length) {
        const first = snapshots[0];
        const current = rows.find(r => !r.isHistory);
        events.push({
            _id: `created-${first._id}`,
            at: first.createdAt || current?.createdAt || null,
            byInfo: first.updatedByInfo || null,
            changes: [],
            created: true,
            method: METHOD_LABEL[methodFromDoc(first)] || 'Manual',
        });
    }
    return events.reverse();
};

const BillingSetting = () => {
    const dispatch = useDispatch();
    const _CD = useSelector((e) => e.auth.companyDetail);
    const _C_CSG = useUAC("companyOverview", "companySettinggeneral");
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: { forceUpdate }
    }));

    const [setting, setSetting] = useState(null);          // raw doc from backend
    const [globalConfig, setGlobalConfig] = useState(null); // global defaults (hints + partial-override resolution)
    const [globalConfigFailed, setGlobalConfigFailed] = useState(false); // hints may be inaccurate when true
    const [isChange, setIsChange] = useState(false);       // unsaved changes
    const [saving, setSaving] = useState(false);
    const [history, setHistory] = useState({ open: false, rows: [], totalRecords: 0 });
    const [allValues, setAllValues] = useState({
        method: BILLING_METHOD.MANUAL,
        startWalletBaseBillingDate: null,
        lastPaymentDate: null,
        lastPaymentAmount: "",
        invoiceBaseAnchorDate: null,
    });

    // per-company overrides - empty/null = "use global"
    const [emails, setEmails] = useState({ lowBalanceWarn: null, notifySms: null, notifyEmail: null });
    const [emailsError, setEmailsError] = useState("");
    const [dunning, setDunning] = useState({ ownerOnlyDays: "", allEmployeeDays: "", blockAccess: null, blockAfterDays: "" });
    const [dunningError, setDunningError] = useState("");
    const [creditLimitText, setCreditLimitText] = useState(""); // "" = use global
    const [creditError, setCreditError] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [portalEnabled, setPortalEnabled] = useState(true);
    const [tdsClaimEnabled, setTdsClaimEnabled] = useState(false);
    const [anchorConfirmModal, setAnchorConfirmModal] = useState(false);
    const [goLiveModal, setGoLiveModal] = useState(false);
    const [goLiveError, setGoLiveError] = useState("");
    const [testOnModal, setTestOnModal] = useState(false);
    const [testOnLinks, setTestOnLinks] = useState({ loading: false, rows: [], error: "" });
    const [testOnCancelChecked, setTestOnCancelChecked] = useState(false);
    const [dryRunChecked, setDryRunChecked] = useState(true);
    const [typeOffModal, setTypeOffModal] = useState({ open: false, loading: false, links: [], error: "" });
    const [typeOffCancelChecked, setTypeOffCancelChecked] = useState(false);
    const [notifyChecked, setNotifyChecked] = useState(false);
    const [invoicePreview, setInvoicePreview] = useState({ loading: false, error: "", data: null });
    const [saveError, setSaveError] = useState("");
    const [sendModal, setSendModal] = useState({ open: false, sending: false, error: "" });

    const [catchupData, setCatchupData] = useState({ loading: false, error: "", data: null });
    const [catchupModal, setCatchupModal] = useState({ open: false, generating: false, error: "" });

    const [noticeOverrideOn, setNoticeOverrideOn] = useState(false);
    const [noticeRows, setNoticeRows] = useState([]);
    const [noticeError, setNoticeError] = useState("");
    const [noticeTemplates, setNoticeTemplates] = useState({ loaded: false, rows: [] });

    const [reminderOverrideOn, setReminderOverrideOn] = useState(false);
    const [reminderRows, setReminderRows] = useState([]);
    const [reminderTemplates, setReminderTemplates] = useState({ loaded: false, topup: [], charge: [] });
    const [mailRecipientsOverride, setMailRecipientsOverride] = useState(null);
    const [countBasisSetting, setCountBasisSetting] = useState(null);
    const [invNotify, setInvNotify] = useState({ sms: null, email: null });
    const [invDunning, setInvDunning] = useState({ ownerOnlyDays: "", allEmployeeDays: "", blockAccess: null, blockAfterDays: "" });
    const [invDunningError, setInvDunningError] = useState("");

    const [overageAutoSendOverride, setOverageAutoSendOverride] = useState(null);
    const [overageMode, setOverageMode] = useState(null);
    const [overageFrequency, setOverageFrequency] = useState(null);


    const dbId = _CD?._id;
    const dbIdRef = useRef(dbId);
    dbIdRef.current = dbId;
    const isWallet = allValues.method === BILLING_METHOD.WALLET;
    const isInvoice = allValues.method === BILLING_METHOD.INVOICE;
    const savedMethod = methodFromDoc(setting);
    const methodChanged = allValues.method !== savedMethod;
    const savedDryRun = setting?.isInvoiceBaseBilling === true && setting?.invoiceBaseDryRun === true;
    const anchorSettled = savedMethod === BILLING_METHOD.INVOICE && setting?.invoiceBaseCatchupDone === true;
    const storedAnchorMs = setting?.invoiceBaseAnchorDate ? new Date(setting.invoiceBaseAnchorDate).getTime() : null;
    const anchorChanged = savedMethod === BILLING_METHOD.INVOICE && isInvoice && !!allValues.invoiceBaseAnchorDate
        && (storedAnchorMs === null || Math.abs(pickerToIstMonthStart(allValues.invoiceBaseAnchorDate).getTime() - storedAnchorMs) >= 1000);

    // per-group override counts, shown on the right of each section band
    const groupCounts = {
        reminders: [reminderOverrideOn, emails.lowBalanceWarn !== null].filter(Boolean).length,
        razorpay: [emails.notifySms !== null, emails.notifyEmail !== null].filter(Boolean).length,
        bars: [dunning.ownerOnlyDays !== "", dunning.allEmployeeDays !== ""].filter(Boolean).length,
        block: [dunning.blockAccess !== null, dunning.blockAfterDays !== ""].filter(Boolean).length,
        credit: [String(creditLimitText) !== ""].filter(Boolean).length,
        invoice: [overageAutoSendOverride !== null, noticeOverrideOn].filter(Boolean).length,
        recipients: [mailRecipientsOverride !== null].filter(Boolean).length,
        countBasis: [countBasisSetting !== null].filter(Boolean).length,
        invRazorpay: [invNotify.sms !== null, invNotify.email !== null].filter(Boolean).length,
        invBars: [invDunning.ownerOnlyDays !== "", invDunning.allEmployeeDays !== ""].filter(Boolean).length,
        invBlock: [invDunning.blockAccess !== null, invDunning.blockAfterDays !== ""].filter(Boolean).length,
    };

    const applyDoc = (doc) => {
        setSetting(doc || null);
        setAllValues({
            method: methodFromDoc(doc),
            startWalletBaseBillingDate: doc?.startWalletBaseBillingDate ? new Date(doc.startWalletBaseBillingDate) : null,
            lastPaymentDate: doc?.lastPaymentDate ? new Date(doc.lastPaymentDate) : null,
            lastPaymentAmount: doc?.lastPaymentAmount ?? "",
            invoiceBaseAnchorDate: istMonthStartToPicker(doc?.invoiceBaseAnchorDate),
        });
        setPortalEnabled(doc?.clientPortalEnabled !== false);
        setTdsClaimEnabled(doc?.tdsClaimEnabled === true);
        setDryRunChecked(doc?.isInvoiceBaseBilling === true ? doc?.invoiceBaseDryRun === true : true);
        setNotifyChecked(false);
        setSaveError("");
        setEmails({
            lowBalanceWarn: typeof doc?.lowBalanceWarn === 'boolean' ? doc.lowBalanceWarn : null,
            notifySms: typeof doc?.razorpayNotify?.sms === 'boolean' ? doc.razorpayNotify.sms : null,
            notifyEmail: typeof doc?.razorpayNotify?.email === 'boolean' ? doc.razorpayNotify.email : null,
        });
        setDunning({
            ownerOnlyDays: doc?.ownerOnlyDays ?? "",
            allEmployeeDays: doc?.allEmployeeDays ?? "",
            blockAccess: typeof doc?.blockAccess === 'boolean' ? doc.blockAccess : null,
            blockAfterDays: doc?.blockAfterDays ?? "",
        });
        setCreditLimitText(doc?.creditLimit ?? "");
        setOverageAutoSendOverride(typeof doc?.overageAutoSend === 'boolean' ? doc.overageAutoSend : null);
        setOverageMode(doc?.invoiceBaseOverageMode ?? null);
        setOverageFrequency(doc?.invoiceBaseOverageFrequency ?? null);
        setNoticeOverrideOn(Array.isArray(doc?.invoiceNoticeSchedule));
        setNoticeRows((doc?.invoiceNoticeSchedule || []).map(r => ({ afterDays: String(r?.afterDays ?? ''), templateId: r?.templateId ?? null })));
        setReminderOverrideOn(Array.isArray(doc?.walletReminderSchedule));
        setReminderRows((doc?.walletReminderSchedule || []).map(r => ({ afterDays: String(r?.afterDays ?? ''), topupTemplateId: r?.topupTemplateId ?? null, chargeTemplateId: r?.chargeTemplateId ?? null })));
        setMailRecipientsOverride([1, 2].includes(doc?.billingMailRecipients) ? doc.billingMailRecipients : null);
        setCountBasisSetting(doc?.employeeCountBasis === 2 ? 2 : null);
        setInvNotify({
            sms: typeof doc?.invoiceRazorpayNotify?.sms === 'boolean' ? doc.invoiceRazorpayNotify.sms : null,
            email: typeof doc?.invoiceRazorpayNotify?.email === 'boolean' ? doc.invoiceRazorpayNotify.email : null,
        });
        setInvDunning({
            ownerOnlyDays: doc?.invoiceOwnerOnlyDays ?? "",
            allEmployeeDays: doc?.invoiceAllEmployeeDays ?? "",
            blockAccess: typeof doc?.invoiceBlockAccess === 'boolean' ? doc.invoiceBlockAccess : null,
            blockAfterDays: doc?.invoiceBlockAfterDays ?? "",
        });
        setEmailsError("");
        setDunningError("");
        setInvDunningError("");
        setCreditError("");
        setNoticeError("");
    };

    const fetchSetting = () => {
        setLoading(true);
        setLoadError("");
        dispatch(walletSettingFetch({ filter: { dbId } }, (res) => {
            setLoading(false);
            // failure envelope carries a statusCode - never render it as if it were the doc
            if (res?.statusCode && res.statusCode !== 200) {
                setLoadError(res?.message ?? res?.error ?? "Could not load billing settings");
                return;
            }
            applyDoc(res?.result ?? res);
        }));
    };

    useEffect(() => {
        if (!dbId) return;
        fetchSetting();
        // global defaults for the "Global: X" hints; on failure the hints fall back to
        // hard defaults, so surface a warning instead of letting them read as authoritative
        dispatch(walletGlobalSettingFetch({}, (res) => {
            if (res?.result && !(res?.statusCode && res.statusCode !== 200)) {
                setGlobalConfig(res.result);
                setGlobalConfigFailed(false);
            } else {
                setGlobalConfigFailed(true);
            }
        }));
    }, [dbId]);

    useEffect(() => {
        setNoticeTemplates({ loaded: false, rows: [] });
        setReminderTemplates({ loaded: false, topup: [], charge: [] });
        setTypeOffModal({ open: false, loading: false, links: [], error: "" });
        setTypeOffCancelChecked(false);
    }, [dbId]);

    useEffect(() => {
        if (!isInvoice || noticeTemplates.loaded || !dbId) return;
        const requestDbId = dbId;
        setNoticeTemplates({ loaded: true, rows: [] });
        dispatch(walletMailTemplateList({ filter: { dbId: requestDbId } }, (res) => {
            if (String(requestDbId) !== String(dbIdRef.current)) return;
            if (res?.statusCode && res.statusCode !== 200) return;
            setNoticeTemplates({ loaded: true, rows: res?.result ?? [] });
        }));
    }, [isInvoice, noticeTemplates.loaded, dbId]);

    useEffect(() => {
        if (!isWallet || reminderTemplates.loaded || !dbId) return;
        const requestDbId = dbId;
        setReminderTemplates({ loaded: true, topup: [], charge: [] });
        dispatch(walletMailTemplateList({ filter: { module: 'WALLET_TOPUP_REMINDER', dbId: requestDbId } }, (res) => {
            if (String(requestDbId) !== String(dbIdRef.current)) return;
            if (res?.statusCode && res.statusCode !== 200) return;
            setReminderTemplates(t => ({ ...t, topup: res?.result ?? [] }));
        }));
        dispatch(walletMailTemplateList({ filter: { module: 'WALLET_CHARGE_REMINDER', dbId: requestDbId } }, (res) => {
            if (String(requestDbId) !== String(dbIdRef.current)) return;
            if (res?.statusCode && res.statusCode !== 200) return;
            setReminderTemplates(t => ({ ...t, charge: res?.result ?? [] }));
        }));
    }, [isWallet, reminderTemplates.loaded, dbId]);

    useEffect(() => {
        if (!dbId || !isInvoice) return;
        setInvoicePreview({ loading: true, error: "", data: null });
        dispatch(walletInvoicePreview({ filter: { dbId } }, (res) => {
            if (res?.statusCode && res.statusCode !== 200) {
                setInvoicePreview({ loading: false, error: res?.message ?? res?.error ?? "Could not load the invoice billing preview", data: null });
                return;
            }
            setInvoicePreview({ loading: false, error: "", data: res?.result ?? null });
            const derived = isIstFirstOfMonth(res?.result?.anchorDate) ? istMonthStartToPicker(res.result.anchorDate) : null;
            if (derived) setAllValues(v => (v.invoiceBaseAnchorDate ? v : { ...v, invoiceBaseAnchorDate: derived }));
        }));
    }, [dbId, isInvoice]);

    const catchupPending = savedMethod === BILLING_METHOD.INVOICE && setting?.invoiceBaseCatchupDone !== true;
    const catchupInvoiceStatus = catchupData.data?.existingInvoice?.status;
    const catchupResumable = catchupInvoiceStatus === 2;
    const catchupCancelled = catchupInvoiceStatus === 4;
    const showCatchupSection = savedMethod === BILLING_METHOD.INVOICE && !methodChanged &&
        (catchupPending || catchupResumable || catchupCancelled || catchupData.loading || !!catchupData.error);



    const fetchCatchupPreview = (soft = false) => {
        const requestDbId = dbId;
        setCatchupData(d => soft ? { ...d, loading: true, error: "" } : { loading: true, error: "", data: null });
        dispatch(walletInvoiceCatchupPreview({ filter: { dbId: requestDbId } }, (res) => {
            if (requestDbId !== dbIdRef.current) return;
            if (res?.statusCode && res.statusCode !== 200) {
                setCatchupData(d => ({ loading: false, error: res?.message ?? res?.error ?? "Could not load the catch-up preview", data: soft ? d.data : null }));
                return;
            }
            setCatchupData({ loading: false, error: "", data: res?.result ?? null });
        }));
    };

    const refreshSetting = () => {
        const requestDbId = dbId;
        dispatch(walletSettingFetch({ filter: { dbId: requestDbId } }, (res) => {
            if (requestDbId !== dbIdRef.current) return;
            if (res?.statusCode && res.statusCode !== 200) return;
            applyDoc(res?.result ?? res);
        }));
    };

    useEffect(() => {
        if (!dbId || savedMethod !== BILLING_METHOD.INVOICE) return;
        fetchCatchupPreview();
    }, [dbId, savedMethod]);

    // effective block-access for this company (override ?? global) - the "Block after"
    // override only shows when blocking can actually fire. When the global config
    // could not be loaded, FAIL-VISIBLE: show the field rather than hiding a control
    // the admin may genuinely need (the backend validates everything anyway).
    const effectiveBlockAccess = dunning.blockAccess ?? (globalConfig ? globalConfig.blockAccess === true : true);
    const effectiveInvBlockAccess = invDunning.blockAccess ?? (globalConfig ? globalConfig.invoiceBlockAccess === true : true);

    // "Global: X" hint line under an override field (readable 12px - base font is 10px)
    const globalHint = (text) => (
        <div className="u_color-font u_font-12 u_mt-5">{text}</div>
    );

    const handle = {
        change: (value, name) => {
            setAllValues(v => ({ ...v, [name]: value }));
            setIsChange(true);
            if (name === 'method') {
                setSaveError("");
                if (value === savedMethod) setNotifyChecked(false);
            }
        },
        changePortal: (value) => {
            setPortalEnabled(value);
            setIsChange(true);
        },
        changeTdsClaim: (value) => {
            setTdsClaimEnabled(value);
            setIsChange(true);
        },
        changeEmails: (value, name) => {
            setEmails(v => ({ ...v, [name]: value }));
            setIsChange(true);
            setEmailsError("");
        },
        changeDunning: (value, name) => {
            setDunning(v => ({ ...v, [name]: value }));
            setIsChange(true);
            setDunningError("");
        },
        changeCredit: (value) => {
            setCreditLimitText(value);
            setIsChange(true);
            setCreditError("");
        },
        cancel: () => {
            applyDoc(setting);
            setIsChange(false);
            validator.current.hideMessages();
        },
        openTypeOffConfirm: () => {
            setTypeOffCancelChecked(false);
            setTypeOffModal({ open: false, loading: true, links: [], error: "" });
            const requestDbId = dbId;
            dispatch(walletPaymentList({
                filter: { dbId: requestDbId, module: 'INVOICE', onlyOpen: true },
                pagination: { limit: 100, currentPage: 1 },
            }, (res) => {
                if (String(requestDbId) !== String(dbIdRef.current)) return;
                if (res?.statusCode && res.statusCode !== 200) {
                    setTypeOffModal({ open: true, loading: false, links: [], error: res?.message ?? res?.error ?? "Could not load the open payment links — they stay active unless cancelled from Payment Links." });
                    return;
                }
                const rows = res?.result ?? [];
                if (!rows.length) {
                    setTypeOffModal({ open: false, loading: false, links: [], error: "" });
                    handle.save(false, true, false);
                    return;
                }
                setTypeOffModal({ open: true, loading: false, links: rows, error: "" });
            }));
        },
        openTestOnConfirm: () => {
            setTestOnCancelChecked(false);
            setGoLiveError("");
            setTestOnLinks({ loading: true, rows: [], error: "" });
            setTestOnModal(true);
            const requestDbId = dbId;
            dispatch(walletPaymentList({
                filter: { dbId: requestDbId, module: 'INVOICE', onlyOpen: true },
                pagination: { limit: 100, currentPage: 1 },
            }, (res) => {
                if (String(requestDbId) !== String(dbIdRef.current)) return;
                if (res?.statusCode && res.statusCode !== 200) {
                    setTestOnLinks({ loading: false, rows: [], error: res?.message ?? res?.error ?? "Could not load the open payment links — any link still open stays payable in test mode." });
                    return;
                }
                setTestOnLinks({ loading: false, rows: res?.result ?? [], error: "" });
            }));
        },
        save: (anchorConfirmed, typeOffConfirmed, typeOffCancel, goLiveConfirmed) => {
            const confirmed = anchorConfirmed === true;
            const typeOffOk = typeOffConfirmed === true;
            const cancelLinksIntent = typeOffCancel === true;
            if ((isWallet || isInvoice) && !validator.current.allValid()) {
                validator.current.showMessages();
                return;
            }
            if (anchorChanged && !confirmed) {
                setAnchorConfirmModal(true);
                return;
            }
            const turningOffInvoice = savedMethod === BILLING_METHOD.INVOICE && allValues.method !== BILLING_METHOD.INVOICE;
            if (turningOffInvoice && !typeOffOk) {
                if (!typeOffModal.loading) handle.openTypeOffConfirm();
                return;
            }
            if (savedDryRun && isInvoice && dryRunChecked !== true && goLiveConfirmed !== true) {
                setGoLiveError("");
                setGoLiveModal(true);
                return;
            }
            // turning test mode ON for a company that is already billing for real also has
            // client-visible consequences (notices stop, an active access block is lifted)
            if (!savedDryRun && savedMethod === BILLING_METHOD.INVOICE && isInvoice && dryRunChecked === true && goLiveConfirmed !== true) {
                if (!testOnLinks.loading) handle.openTestOnConfirm();
                return;
            }
            const update = { isWalletBaseBilling: isWallet, isInvoiceBaseBilling: isInvoice };
            if (allValues.method !== BILLING_METHOD.MANUAL) {
                update.clientPortalEnabled = portalEnabled;
                update.billingMailRecipients = mailRecipientsOverride;
                update.employeeCountBasis = countBasisSetting;
            }
            update.tdsClaimEnabled = tdsClaimEnabled;
            if (isWallet) {
                update.startWalletBaseBillingDate = new Date(allValues.startWalletBaseBillingDate);
                update.lastPaymentDate = new Date(allValues.lastPaymentDate);
                update.lastPaymentAmount = Number(allValues.lastPaymentAmount);

                if (reminderOverrideOn) {
                    const parsedReminder = parseReminderRows(reminderRows);
                    if (parsedReminder.error) {
                        setEmailsError(parsedReminder.error);
                        return;
                    }
                    update.walletReminderSchedule = parsedReminder.rows;
                } else {
                    update.walletReminderSchedule = null;
                }
                // ONE unit - when only one of sms/email is overridden, the other is
                // filled from the current global value so the stored pair stays accurate.
                update.lowBalanceWarn = emails.lowBalanceWarn;
                if (emails.notifySms === null && emails.notifyEmail === null) {
                    update.razorpayNotify = null;
                } else {
                    update.razorpayNotify = {
                        sms: emails.notifySms ?? (globalConfig?.razorpayNotify?.sms === true),
                        email: emails.notifyEmail ?? (globalConfig?.razorpayNotify?.email === true),
                    };
                }

                // dunning overrides: empty = null = "use global"; a bad value is a
                // parse error (undefined) and blocks the save with an inline message
                const ownerOnlyDays = parseOverrideDay(dunning.ownerOnlyDays);
                const allEmployeeDays = parseOverrideDay(dunning.allEmployeeDays);
                // Block-after is discarded (null = use global) while blocking is off for
                // this company - the field is hidden then, so it must never be validated
                // (a leftover invalid value would block the save pointing at an
                // invisible field) nor break the backend's ordering invariant
                const blockAfterDays = effectiveBlockAccess ? parseOverrideDay(dunning.blockAfterDays) : null;
                if (ownerOnlyDays === undefined || allEmployeeDays === undefined || blockAfterDays === undefined) {
                    setDunningError("Each overdue threshold must be a whole number of days between 1 and 365, or left empty to use the global setting.");
                    return;
                }
                // ordering pre-check when all three are overridden here; partial
                // overrides are validated against the global values by the backend (400)
                if (ownerOnlyDays !== null && allEmployeeDays !== null && blockAfterDays !== null
                    && !(ownerOnlyDays <= allEmployeeDays && allEmployeeDays <= blockAfterDays)) {
                    setDunningError("Days must be in order: owner notice first, then everyone notice, then block. Example: 7, 15, 30.");
                    return;
                }
                update.ownerOnlyDays = ownerOnlyDays;
                update.allEmployeeDays = allEmployeeDays;
                update.blockAccess = dunning.blockAccess;
                update.blockAfterDays = blockAfterDays;

                // credit-limit override: empty = null = "use global"; invalid blocks the save
                const creditLimit = parseOverrideCredit(creditLimitText);
                if (creditLimit === undefined) {
                    setCreditError("Credit limit must be a number between 0 and 1,00,00,00,000, or left empty to use the global setting.");
                    return;
                }
                update.creditLimit = creditLimit;
            }
            if (isInvoice) {
                update.overageAutoSend = overageAutoSendOverride;
                update.invoiceBaseOverageMode = overageMode;
                update.invoiceBaseOverageFrequency = overageFrequency;
                update.invoiceBaseDryRun = dryRunChecked === true;
                if (noticeOverrideOn) {
                    const parsedNotice = parseNoticeRows(noticeRows);
                    if (parsedNotice.error) {
                        setNoticeError(parsedNotice.error);
                        return;
                    }
                    update.invoiceNoticeSchedule = parsedNotice.rows;
                } else {
                    update.invoiceNoticeSchedule = null;
                }
                if (invNotify.sms === null && invNotify.email === null) {
                    update.invoiceRazorpayNotify = null;
                } else {
                    update.invoiceRazorpayNotify = {
                        sms: invNotify.sms ?? (globalConfig?.invoiceRazorpayNotify?.sms === true),
                        email: invNotify.email ?? (globalConfig?.invoiceRazorpayNotify?.email === true),
                    };
                }

                const invoiceOwnerOnlyDays = parseOverrideDay(invDunning.ownerOnlyDays);
                const invoiceAllEmployeeDays = parseOverrideDay(invDunning.allEmployeeDays);
                const invoiceBlockAfterDays = effectiveInvBlockAccess ? parseOverrideDay(invDunning.blockAfterDays) : null;
                if (invoiceOwnerOnlyDays === undefined || invoiceAllEmployeeDays === undefined || invoiceBlockAfterDays === undefined) {
                    setInvDunningError("Each overdue threshold must be a whole number of days between 1 and 365, or left empty to use the global setting.");
                    return;
                }
                if (invoiceOwnerOnlyDays !== null && invoiceAllEmployeeDays !== null && invoiceBlockAfterDays !== null
                    && !(invoiceOwnerOnlyDays <= invoiceAllEmployeeDays && invoiceAllEmployeeDays <= invoiceBlockAfterDays)) {
                    setInvDunningError("Days must be in order: owner notice first, then everyone notice, then block. Example: 7, 15, 30.");
                    return;
                }
                update.invoiceOwnerOnlyDays = invoiceOwnerOnlyDays;
                update.invoiceAllEmployeeDays = invoiceAllEmployeeDays;
                update.invoiceBlockAccess = invDunning.blockAccess;
                update.invoiceBlockAfterDays = invoiceBlockAfterDays;

                if (allValues.invoiceBaseAnchorDate) {
                    update.invoiceBaseAnchorDate = pickerToIstMonthStart(allValues.invoiceBaseAnchorDate);
                }
            }
            setSaving(true);
            dispatch(walletSettingUpdate({ filter: { dbId }, update, notifyClient: methodChanged && notifyChecked, ...(confirmed ? { confirmAnchorChange: true } : {}), ...((typeOffOk && cancelLinksIntent) || (goLiveConfirmed === true && dryRunChecked === true && testOnCancelChecked === true) ? { cancelOpenLinks: true } : {}) }, (res) => {
                setSaving(false);
                if (res?.statusCode && res.statusCode !== 200) {
                    const message = res?.message ?? res?.error ?? "Could not update billing method";
                    if (goLiveModal || testOnModal) setGoLiveError(message);
                    if (isWallet) setDunningError(message); else setSaveError(message);
                    notificationToast("error", "Not saved", message);
                    return;
                }
                setTypeOffModal({ open: false, loading: false, links: [], error: "" });
                setTypeOffCancelChecked(false);
                setGoLiveModal(false);
                setTestOnModal(false);
                setTestOnLinks({ loading: false, rows: [], error: "" });
                setTestOnCancelChecked(false);
                setGoLiveError("");
                setIsChange(false);
                notificationToast("success", "Updated", res?.unchanged ? "No changes to save" : "Billing settings updated");
                if (res?.notify?.sent === true) {
                    notificationToast("success", "Email sent", `Billing details emailed to ${(res.notify.sentTo || []).join(', ')}`);
                } else if (res?.notify && res.notify.sent !== true && methodChanged && notifyChecked) {
                    notificationToast("warning", "Email not sent", res.notify.reason
                        ? `Settings saved, but the billing details email was not sent - ${res.notify.reason}.`
                        : "Settings saved, but the billing details email could not be sent. Use Send Billing Details to retry.");
                }
                if ((res?.warnings || []).length) {
                    notificationToast("warning", "Heads up", res.warnings.join(' '));
                }
                refreshSetting();
            }));
        },
        generateCatchup: () => {
            if (catchupData.loading || !catchupData.data || isChange || catchupCancelled) return;
            setCatchupModal({ open: true, generating: false, error: "" });
        },
        generateCatchupConfirm: () => {
            setCatchupModal(m => ({ ...m, generating: true, error: "" }));
            const expectedTotal = catchupData.data?.existingInvoice
                ? Number(catchupData.data.existingInvoice.netPayable || 0)
                : Number(catchupData.data?.estimatedTotal || 0);
            dispatch(walletInvoiceCatchupGenerate({ filter: { dbId }, expectedTotal }, (res) => {
                if (res?.statusCode && res.statusCode !== 200) {
                    setCatchupModal(m => ({ ...m, generating: false, error: res?.message ?? res?.error ?? "Could not generate the catch-up invoice" }));
                    fetchCatchupPreview(true);
                    return;
                }
                setCatchupModal({ open: false, generating: false, error: "" });
                const out = res?.result ?? {};
                if (out.code === 'NO_CHARGES') {
                    notificationToast("success", "Catch-up complete", "No additional-employee charges were found for the pending months.");
                } else if (out.code === 'GENERATED') {
                    notificationToast("success", "Invoice generated", `Catch-up invoice ${out.invoiceNumber} generated — payment link emailed to ${(out.sentTo || []).join(', ') || 'the client'}.`);
                } else if (out.code === 'GENERATED mail-pending') {
                    notificationToast("warning", "Invoice generated", `Catch-up invoice ${out.invoiceNumber} was generated but the email could not be sent — press "Resume Invoice & Send Link" to resend, or use Payment Links.`);
                } else if (out.code === 'SKIP link-active') {
                    notificationToast("warning", "Already sent", `The client already holds this payment link${(out.linkUrl ? '' : '')} — nothing new was emailed. Use Payment Links > Resend email to send it again.`);
                } else if (out.code === 'SKIP link-paid' || out.code === 'SKIP already-paid') {
                    notificationToast("success", "Already paid", `Catch-up invoice ${out.invoiceNumber || ''} is already paid — nothing was sent.`);
                } else if (out.code === 'GENERATED zero-amount') {
                    notificationToast("success", "Catch-up complete", `Invoice ${out.invoiceNumber || ''} came to zero — no payment link is needed.`);
                } else {
                    notificationToast("success", "Catch-up processed", out.invoiceNumber ? `Invoice ${out.invoiceNumber} processed.` : 'Done.');
                }
                refreshSetting();
                fetchCatchupPreview(true);
            }));
        },
        changeOverageAutoSend: (value) => {
            setOverageAutoSendOverride(value);
            setIsChange(true);
        },
        changeOverageMode: (value) => {
            setOverageMode(value);
            setIsChange(true);
        },
        changeOverageFrequency: (value) => {
            setOverageFrequency(value);
            setIsChange(true);
        },
        changeNoticeOverride: (on) => {
            setNoticeOverrideOn(on);
            if (on && !noticeRows.length) {
                setNoticeRows((globalConfig?.invoiceNoticeSchedule || []).map(r => ({ afterDays: String(r?.afterDays ?? ''), templateId: r?.templateId ?? null })));
            }
            setIsChange(true);
            setNoticeError("");
        },
        changeNoticeRows: (rows) => {
            setNoticeRows(rows);
            setIsChange(true);
            setNoticeError("");
        },
        changeReminderOverride: (on) => {
            setReminderOverrideOn(on);
            if (on && !reminderRows.length) {
                setReminderRows((globalConfig?.walletReminderSchedule || (globalConfig?.reminderAfterDays || [3, 7]).map(d => ({ afterDays: d })))
                    .map(r => ({ afterDays: String(r?.afterDays ?? ''), topupTemplateId: r?.topupTemplateId ?? null, chargeTemplateId: r?.chargeTemplateId ?? null })));
            }
            setIsChange(true);
            setEmailsError("");
        },
        changeReminderRows: (rows) => {
            setReminderRows(rows);
            setIsChange(true);
            setEmailsError("");
        },
        changeMailRecipients: (value) => {
            setMailRecipientsOverride(value);
            setIsChange(true);
        },
        changeCountBasis: (value) => {
            setCountBasisSetting(value === 2 ? 2 : null);
            setIsChange(true);
        },
        changeInvNotify: (value, key) => {
            setInvNotify(v => ({ ...v, [key]: value }));
            setIsChange(true);
        },
        changeInvDunning: (value, key) => {
            setInvDunning(v => ({ ...v, [key]: value }));
            setIsChange(true);
            setInvDunningError("");
        },
        sendDetails: () => {
            if (savedMethod === BILLING_METHOD.MANUAL || isChange || saving) return;
            setSendModal({ open: true, sending: false, error: "" });
        },
        sendDetailsConfirm: () => {
            setSendModal(m => ({ ...m, sending: true, error: "" }));
            dispatch(walletSettingNotifyClient({ filter: { dbId } }, (res) => {
                if (res?.statusCode && res.statusCode !== 200) {
                    setSendModal(m => ({ ...m, sending: false, error: res?.message ?? res?.error ?? "Could not send the billing details email" }));
                    return;
                }
                setSendModal({ open: false, sending: false, error: "" });
                const sentTo = res?.sentTo ?? res?.result?.sentTo ?? [];
                notificationToast("success", "Email sent", `Billing details emailed to ${sentTo.join(', ') || 'the client'}`);
            }));
        },
        activityLog: () => {
            const referenceId = setting?._id;
            if (!referenceId) return setHistory({ open: true, loading: false, error: "", rows: [], totalRecords: 0 });
            setHistory({ open: true, loading: true, error: "", rows: [], totalRecords: 0 });
            dispatch(walletSettingHistory({ filter: { referenceId }, pagination: { limit: 50, currentPage: 1 } }, (res) => {
                // a failed fetch must never read as "No history yet."
                if (res?.statusCode && res.statusCode !== 200) {
                    setHistory({ open: true, loading: false, error: res?.message ?? res?.error ?? "Could not load the change history", rows: [], totalRecords: 0 });
                    return;
                }
                setHistory({ open: true, loading: false, error: "", rows: res?.result ?? [], totalRecords: res?.totalRecords ?? 0 });
            }));
        },
    };

    // settings-section band (HRMS general-settings / admin config-invoice idiom):
    // grey subheader with title + (i) concept tooltip; right side tells at a glance
    // whether this company customizes the group or follows the global settings
    const groupHeader = (title, desc, count, rightText = null) => (
        <div className="u_content-subheader u_p-20">
            <div className="u_flex u_align-center">
                <h5>{title}</h5>
                <FieldHelp className="u_ml-10" desc={desc} />
            </div>
            <span className="u_font-12 u_color-font">
                {rightText !== null ? rightText : (count > 0 ? `${count} custom setting${count === 1 ? "" : "s"} for this company` : "Using global settings")}
            </span>
        </div>
    );

    if (loading) return <TSkeleton />;

    if (loadError) {
        return (
            <div className={"u_layout-storage"}>
                <div className="u_m-20 u_flex u_direction-column u_align-start u_gap-10">
                    <div className="u_color-red u_font-14">{loadError}</div>
                    <UButton variant="white" type="Retry" onClick={fetchSetting} />
                </div>
            </div>
        );
    }

    const cellClass = `u_col-3 u_mb-20 ${!_C_CSG?.update ? "u_disable" : ""}`;
    const historyEvents = history.open ? buildHistoryEvents(history.rows) : [];

    const catchupRows = (catchupData.data?.monthRows || []).flatMap(m => {
        const monthCells = { label: m.label, count: m.count, source: COUNT_SOURCE_LABEL[m.countSource] || m.countSource };
        if (!m.extras?.length) {
            return [{ ...monthCells, key: `${m.year}-${m.month}-none`, first: true, span: 1, name: '-', employees: 0, amount: 0 }];
        }
        return m.extras.map((extra, i) => ({
            ...monthCells,
            key: `${m.year}-${m.month}-${i}`,
            first: i === 0,
            span: m.extras.length,
            name: extra.kind === 'addon'
                ? `${(extra.appName || '').toUpperCase()} — ${extra.name}`
                : (extra.name || extra.appName || '-').toUpperCase(),
            employees: extra.employees,
            amount: extra.amount,
        }));
    });

    validator.current.purgeFields();

    return (
        <>
                <div className="u_header-filters u_content-header">
                    <h2>Billing</h2>
                    <div className="u_flex u_align-center u_gap-15">
                        <UPopup params={{ className: "u_tooltip" }} desc={<span>View Change History</span>}>
                            <div className="u_icon-rollover u_filters-icon u_cp" onClick={() => handle.activityLog()}>
                                <Icon.History fill={COLOR.u_icon_bg} size={18} />
                            </div>
                        </UPopup>

                        {_C_CSG?.update && (
                            <Popup
                                trigger={
                                    <div className="u_icon-rollover u_filters-icon u_cp">
                                        <Icon.VerticalMenu size={18} fill={COLOR.u_icon_bg} />
                                    </div>
                                }
                                position="bottom right"
                                on="click"
                                closeOnDocumentClick
                                contentStyle={{ padding: '0px', border: 'none', background: 'transparent' }}
                                arrow={false}
                            >
                                {(close) => {
                                    const sendDisabled = savedMethod === BILLING_METHOD.MANUAL || isChange || saving || savedDryRun;
                                    return (
                                        <div className="u_action-menu u_mt-5">
                                            <div
                                                className={`u_action-menu-item ${sendDisabled ? 'u_disabled' : ''}`}
                                                onClick={() => { if (!sendDisabled) { close(); handle.sendDetails(); } }}
                                            >
                                                <p className="u_font-14 u_color-title">Send Billing Details</p>
                                                <p className="u_font-12 u_color-font u_pt-2">
                                                    {savedMethod === BILLING_METHOD.MANUAL
                                                        ? 'Available once the company is on Wallet or Invoice billing'
                                                        : savedDryRun ? 'Test mode — this email describes the test billing setup, so it is not sent'
                                                            : isChange ? 'Save your changes first — the email describes the saved settings'
                                                                : 'Email the current billing details to the client'}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                }}
                            </Popup>
                        )}

                        {isChange && (<div className="u_flex u_gap-10">
                            <UButton disabled={saving || typeOffModal.loading} variant="white" type="cancel" cn="u_ml-10" onClick={handle.cancel} />
                            <UButton disabled={saving || typeOffModal.loading} loading={saving || typeOffModal.loading} variant="blue" type="Save" cn="u_ml-10" onClick={handle.save} />
                        </div>)}
                    </div>
                </div>
                {/* UCustomScrollBar: the company-details right pane does not scroll on its
                    own — every sibling page (company-settings general) wraps its content in
                    this framework scrollbar. A bare u_overflow-y-auto div has no height
                    bound here, so its bottom sections were unreachable. */}
                <UCustomScrollBar>
                <div className="u_m-20">
                    <div className="u_row">
                        <div className={cellClass}>
                            <UInput label="Billing Method" select asterisk
                                hasError={validator?.current.message('billing method', allValues?.method, 'required')}
                                selectValue={allValues?.method}>
                                <Select
                                    className="u_input-select-inner"
                                    classNamePrefix="u_select"
                                    options={BILLING_METHOD_TYPE}
                                    placeholder=" "
                                    name='Billing Method'
                                    value={BILLING_METHOD_TYPE?.find(option => option.value === allValues?.method)}
                                    onChange={(e) => handle.change(e?.value, 'method')}
                                    maxMenuHeight={120}
                                />
                            </UInput>
                        </div>

                        {allValues.method !== BILLING_METHOD.MANUAL && (
                            <div className={cellClass}>
                                <UInput label="Client Billing Portal" select
                                    selectValue={PORTAL_OPTIONS.find(option => option.value === portalEnabled)}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={PORTAL_OPTIONS}
                                        placeholder=" "
                                        name="clientPortalEnabled"
                                        value={PORTAL_OPTIONS.find(option => option.value === portalEnabled)}
                                        onChange={(e) => handle.changePortal(e?.value ?? true)}
                                        maxMenuHeight={120}
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">Hidden = the client does not see the Billing section in their Superworks account.</div>
                            </div>
                        )}

                        <div className={cellClass}>
                            <UInput label="TDS Claim" select
                                selectValue={TDS_CLAIM_OPTIONS.find(option => option.value === tdsClaimEnabled)}>
                                <Select
                                    className="u_input-select-inner"
                                    classNamePrefix="u_select"
                                    options={TDS_CLAIM_OPTIONS}
                                    placeholder=" "
                                    name="tdsClaimEnabled"
                                    value={TDS_CLAIM_OPTIONS.find(option => option.value === tdsClaimEnabled)}
                                    onChange={(e) => handle.changeTdsClaim(e?.value === true)}
                                    maxMenuHeight={120}
                                />
                            </UInput>
                            <div className="u_color-font u_font-12 u_mt-5">Enabled = the client gets a TDS Claim tab in their billing portal to claim TDS on payments. Works with any billing method{allValues.method !== BILLING_METHOD.MANUAL ? '; a hidden Client Billing Portal hides TDS too' : ''}.</div>
                        </div>

                        {isInvoice && (
                            <div className={cellClass}>
                                <UInput label="Billing Start Date" datepicker asterisk
                                    selectDate={allValues.invoiceBaseAnchorDate}
                                    hasError={validator.current.message("billing start date", allValues.invoiceBaseAnchorDate, "required")}>
                                    <UDatePicker
                                        selected={allValues.invoiceBaseAnchorDate}
                                        onChange={(e) => handle.change(e ? new Date(e.getFullYear(), e.getMonth(), 1) : null, 'invoiceBaseAnchorDate')}
                                        name="invoiceBaseAnchorDate"
                                        dateFormat="dd/MM/yyyy"
                                        showMonthYearPicker
                                        className="u_month-picker"
                                        popperPlacement="bottom-start"
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">
                                    {anchorSettled
                                        ? 'The first day Superworks bills. Changing it asks for confirmation - already-billed months stay settled either way.'
                                        : invoicePreview.loading
                                            ? 'Reading the plans...'
                                            : "The first day Superworks bills (always the 1st of a month). Everything before it was billed outside Superworks, e.g. Zoho."}
                                </div>
                            </div>
                        )}

                    </div>

                    {isInvoice && _C_CSG?.update && (
                        <div className="u_mt-10 u_mb-10">
                            <UCheckBox
                                id="invoiceBaseDryRun"
                                label="Test mode — new invoices stay internal"
                                checked={dryRunChecked}
                                onChange={(e) => { setDryRunChecked(e.target.checked); setIsChange(true); }}
                            />
                            <p className="u_small-font u_color-font u_pt-5 u_pl-25">
                                {savedDryRun
                                    ? `In test mode since ${setting?.invoiceBaseDryRunSince ? moment(setting.invoiceBaseDryRunSince).format('DD-MM-YYYY') : '-'}${setting?.invoiceBaseDryRunSince ? ` (${Math.max(0, moment().diff(moment(setting.invoiceBaseDryRunSince), 'days'))} days)` : ''}. Invoices generated from now on are marked as test invoices — no payment link, no mail, and the client never sees them. Billing raised BEFORE test mode keeps running normally. Untick and save to GO LIVE.`
                                    : dryRunChecked
                                        ? 'Invoices generated from now on are marked as test invoices — the engine computes them in full for your review, but they get no payment link, send no mail and never appear in the client portal. Anything already billed keeps running normally. Recommended for the first 2-3 months on Invoice billing.'
                                        : 'Live billing — every new invoice gets a payment link and reaches the client.'}
                            </p>
                        </div>
                    )}

                    {isInvoice && methodChanged && !invoicePreview.loading && (() => {
                        const chosenAnchor = allValues.invoiceBaseAnchorDate
                            || istMonthStartToPicker(invoicePreview.data?.anchorDate);
                        const pendingMonths = chosenAnchor ? Math.max(0, moment().diff(moment(chosenAnchor), 'months')) : 0;
                        return invoicePreview.error ? (
                            <div className="u_p-10 u_bg-red-1 u_radius-4 u_mb-10">
                                <p className="u_font-12 u_color-red">{invoicePreview.error}</p>
                            </div>
                        ) : invoicePreview.data && !(invoicePreview.data.plans || []).length ? (
                            <div className="u_p-10 u_bg-red-1 u_radius-4 u_mb-10">
                                <p className="u_font-12 u_color-red">
                                    This company has no active product plan — set one on the Org Plan tab before saving Invoice Based billing.
                                </p>
                            </div>
                        ) : pendingMonths > 0 ? (
                            <div className="u_p-10 u_bg-orange-1 u_radius-4 u_mb-10">
                                <p className="u_font-12 u_color-font">
                                    Saving will calculate additional-employee charges pending since {moment(chosenAnchor).format('DD-MM-YYYY')} (about {pendingMonths} month{pendingMonths === 1 ? '' : 's'}).
                                    You will review these charges before any invoice goes out. Plan pricing is in "View Plan &amp; Pricing" at the top of this page.
                                </p>
                            </div>
                        ) : null;
                    })()}

                    {isWallet && <div className="u_row">
                            <div className={cellClass}>
                                <UInput label="Start Date" datepicker asterisk
                                    selectDate={allValues.startWalletBaseBillingDate}
                                    hasError={validator.current.message("start date", allValues.startWalletBaseBillingDate, "required")}>
                                    <UDatePicker
                                        selected={allValues.startWalletBaseBillingDate}
                                        onChange={(e) => handle.change(e, 'startWalletBaseBillingDate')}
                                        name="startWalletBaseBillingDate"
                                        dateFormat="dd/MM/yyyy"
                                        popperPlacement="bottom-start"
                                    />
                                </UInput>
                            </div>
                            <div className={cellClass}>
                                <UInput label="Last Payment Date" datepicker asterisk
                                    selectDate={allValues.lastPaymentDate}
                                    hasError={validator.current.message("last payment date", allValues.lastPaymentDate, "required")}>
                                    <UDatePicker
                                        selected={allValues.lastPaymentDate}
                                        onChange={(e) => handle.change(e, 'lastPaymentDate')}
                                        name="lastPaymentDate"
                                        dateFormat="dd/MM/yyyy"
                                        popperPlacement="bottom-start"
                                    />
                                </UInput>
                            </div>
                            <div className={cellClass}>
                                <UInput label="Last Payment Amount" asterisk
                                    hasError={validator.current.message("last payment amount", allValues.lastPaymentAmount, "required|numeric|min:0,num")}>
                                    <input
                                        min={0}
                                        type="number"
                                        onWheelCapture={e => e.target.blur()}
                                        name="lastPaymentAmount"
                                        placeholder=" "
                                        className="u_login-input"
                                        value={allValues.lastPaymentAmount}
                                        onChange={(e) => handle.change(e.target.value, 'lastPaymentAmount')}
                                        onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                        autoComplete="off"
                                    />
                                </UInput>
                            </div>
                    </div>}

                    {saveError && !isWallet && (
                        <div className="u_p-10 u_bg-red-1 u_radius-4 u_mt-10">
                            <p className="u_font-12 u_color-red">{saveError}</p>
                        </div>
                    )}

                    {methodChanged && _C_CSG?.update && (
                        <div className="u_mt-10">
                            <UCheckBox
                                id="billingNotifyClient"
                                label="Notify client by email"
                                checked={notifyChecked}
                                onChange={(e) => setNotifyChecked(e.target.checked)}
                            />
                            <p className="u_small-font u_color-font u_pt-5 u_pl-25">
                                After saving, the client gets an email explaining their new billing method — plan summary,
                                what invoices or payment links to expect, and where to see their billing.
                            </p>
                        </div>
                    )}
                </div>

                    {isInvoice && <>
                        {showCatchupSection && <>
                            {groupHeader("Pending Catch-up Charges", <span>
                                Additional employees (above the plan minimum) between the billing anchor and the last completed month. <br />
                                Each month uses its monthly billing count; a month with no count is left out and billed by overage once a count exists. <br />
                                Nothing is charged until you review this table and press Confirm &amp; Generate.
                            </span>, 0, catchupData.loading
                                ? 'Loading...'
                                : catchupData.data?.existingInvoice
                                    ? `Invoice ${catchupData.data.existingInvoice.invoiceNumber} — ${PROFORMA_STATUS_LABEL[catchupData.data.existingInvoice.status] || 'Unknown'}`
                                    : catchupData.data?.windowStart
                                        ? `Window: ${new Date(catchupData.data.windowStart).toLocaleDateString()} – ${catchupData.data?.windowEnd ? new Date(catchupData.data.windowEnd).toLocaleDateString() : ''}`
                                        : catchupData.data
                                            ? 'Nothing pending — billing anchor is current'
                                            : 'Awaiting review')}
                            <div className="u_p-20">
                                {catchupData.loading && <div className="u_color-font u_font-12">Loading catch-up preview...</div>}
                                {!catchupData.loading && catchupData.error && (
                                    <div className="u_flex u_direction-column u_align-start u_gap-10">
                                        <div className="u_color-red u_font-12">{catchupData.error}</div>
                                        <UButton variant="white" type="Retry" onClick={fetchCatchupPreview} />
                                    </div>
                                )}
                                {!catchupData.loading && !catchupData.error && catchupData.data && (
                                    <>
                                        {catchupData.data.existingInvoice && (
                                            <div className="u_p-10 u_bg-orange-1 u_radius-4 u_mb-15">
                                                <p className="u_font-12 u_color-font">
                                                    {catchupCancelled
                                                        ? <>Catch-up invoice {catchupData.data.existingInvoice.invoiceNumber} was <span className="u_color-red">cancelled</span> — it cannot be resumed. Delete it from the Proforma Invoice tab to generate a fresh catch-up invoice.</>
                                                        : <>Catch-up invoice {catchupData.data.existingInvoice.invoiceNumber} ({PROFORMA_STATUS_LABEL[catchupData.data.existingInvoice.status] || 'Unknown'}) already exists —
                                                            Resume sends its payment link instead of creating a new invoice.</>}
                                                </p>
                                                {!catchupCancelled && catchupData.data.existingLink && (
                                                    <p className="u_font-12 u_color-title u_pt-5">
                                                        {(catchupData.data.existingLink.sentTo || []).length
                                                            ? `Payment link emailed to: ${catchupData.data.existingLink.sentTo.join(', ')}`
                                                            : 'Payment link created but NOT emailed yet — Resume will send it.'}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                        {!(catchupData.data.monthRows || []).length ? (
                                            <p className="u_font-12 u_color-font u_mb-15">
                                                No completed months to catch up — the billing anchor{catchupData.data.anchorDate ? ` (${new Date(catchupData.data.anchorDate).toLocaleDateString()})` : ''} is current.
                                                Mark the catch-up as complete so this reminder goes away; monthly additional-employee billing takes over from here.
                                            </p>
                                        ) : (
                                            <>
                                                {(catchupData.data.heldMonths || []).length > 0 && (
                                                    <p className="u_font-12 u_color-orange u_mb-10">
                                                        No monthly billing count for {catchupData.data.heldMonths.join(', ')} yet - those months are not on this catch-up and are billed by overage once a count exists.
                                                    </p>
                                                )}
                                                <div className="u_table-resource u_table-resource-no-sticky u_table-bordered u_mb-10">
                                                    <table>
                                                        <thead className="u_table-resource-header">
                                                            <tr>
                                                                <th>Month</th>
                                                                <th>Employees</th>
                                                                <th>Count Source</th>
                                                                <th>Item</th>
                                                                <th>Additional</th>
                                                                <th>Amount ({catchupData.data.currency})</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {catchupRows.map(row => (
                                                                <tr key={row.key}>
                                                                    {row.first && <td rowSpan={row.span} className="u_text-bold">{row.label}</td>}
                                                                    {row.first && <td rowSpan={row.span}>{row.count}</td>}
                                                                    {row.first && <td rowSpan={row.span}><span className="u_font-12 u_color-font">{row.source}</span></td>}
                                                                    <td>{row.name}</td>
                                                                    <td>{row.employees}</td>
                                                                    <td>{Number(row.amount || 0).toFixed(2)}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                        <tfoot>
                                                            <tr>
                                                                <td colSpan={5} className="u_text-bold">Sub-total</td>
                                                                <td className="u_text-bold">{Number(catchupData.data.subTotal || 0).toFixed(2)}</td>
                                                            </tr>
                                                            {Number(catchupData.data.gstAmount || 0) > 0 && (
                                                                <tr>
                                                                    <td colSpan={5}>GST</td>
                                                                    <td>{Number(catchupData.data.gstAmount || 0).toFixed(2)}</td>
                                                                </tr>
                                                            )}
                                                            <tr>
                                                                <td colSpan={5} className="u_text-bold">Total payable</td>
                                                                <td className="u_text-bold">{Number(catchupData.data.estimatedTotal || 0).toFixed(2)}</td>
                                                            </tr>
                                                        </tfoot>
                                                    </table>
                                                </div>
                                            </>
                                        )}
                                        {_C_CSG?.update && !catchupCancelled && (
                                            <div className="u_flex u_align-center u_gap-10 u_mt-10">
                                                <UButton
                                                    cn="u_maxw-260 u_ws-nowrap"
                                                    variant="blue"
                                                    disabled={isChange || catchupData.loading}
                                                    type={catchupResumable
                                                        ? "Resume Invoice & Send Link"
                                                        : catchupData.data.hasCharges ? "Confirm & Generate Invoice" : "Mark Catch-up Complete"}
                                                    onClick={handle.generateCatchup}
                                                />
                                                {isChange && (
                                                    <span className="u_font-12 u_color-font">Save or cancel your billing changes first.</span>
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </>}


                        {globalConfigFailed && (
                            <div className="u_p-20 u_color-orange u_font-12">
                                Could not load the global Billing defaults - the "Global: ..." hint below shows the standard default and may not match your actual global settings.
                            </div>
                        )}
                        {groupHeader("Invoice Billing", <span>
                            Every term invoice is created and emailed from the day after the term starts. <br />
                            It bills the monthly billing count of the term's first month as it stands when the invoice is generated (HRMS: all active employees), never below the plan minimum. The count it billed is saved on the plan as Last Invoice Employees.
                        </span>, groupCounts.invoice)}
                        <div className="u_p-20">
                            <div className="u_row">
                                <div className={cellClass}>
                                    <UInput label="Overage invoice auto-send" select
                                        selectValue={OVERRIDE_TOGGLE_OPTIONS.find(o => o.value === overageAutoSendOverride)}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={OVERRIDE_TOGGLE_OPTIONS}
                                            placeholder=" "
                                            name="overageAutoSend"
                                            value={OVERRIDE_TOGGLE_OPTIONS.find(option => option.value === overageAutoSendOverride)}
                                            onChange={(e) => handle.changeOverageAutoSend(e?.value ?? null)}
                                            maxMenuHeight={120}
                                            menuPlacement="auto"
                                            menuPortalTarget={document.body}
                                            styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999999 }) }}
                                        />

                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">
                                        Disabled = separate overage invoices generate WITHOUT emailing; send them from Payment Links. Global: {globalConfig?.overageAutoSend === false ? 'Disabled' : 'Enabled'}
                                    </div>
                                </div>
                                <div className={cellClass}>
                                    <UInput label="Overage billing" select
                                        selectValue={OVERAGE_MODE_OPTIONS.find(o => o.value === effectiveOverageMode(overageMode))}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={OVERAGE_MODE_OPTIONS}
                                            placeholder=" "
                                            name="invoiceBaseOverageMode"
                                            value={OVERAGE_MODE_OPTIONS.find(o => o.value === effectiveOverageMode(overageMode))}
                                            onChange={(e) => handle.changeOverageMode(e?.value ?? null)}
                                            maxMenuHeight={120}
                                            menuPlacement="auto"
                                            menuPortalTarget={document.body}
                                            styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999999 }) }}
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">
                                        {effectiveOverageMode(overageMode) === OVERAGE_MODE.WITH_TERM
                                            ? 'Employees above the minimum are added to the next term invoice, raised on the day after the next term starts.'
                                            : 'Employees above the minimum get their own overage invoice.'}
                                    </div>
                                </div>
                                {effectiveOverageMode(overageMode) === OVERAGE_MODE.SEPARATE && (
                                    <div className={cellClass}>
                                        <UInput label="Overage frequency" select
                                            selectValue={OVERAGE_FREQUENCY_OPTIONS.find(o => o.value === effectiveOverageFrequency(overageFrequency))}>
                                            <Select
                                                className="u_input-select-inner"
                                                classNamePrefix="u_select"
                                                options={OVERAGE_FREQUENCY_OPTIONS}
                                                placeholder=" "
                                                name="invoiceBaseOverageFrequency"
                                                value={OVERAGE_FREQUENCY_OPTIONS.find(o => o.value === effectiveOverageFrequency(overageFrequency))}
                                                onChange={(e) => handle.changeOverageFrequency(e?.value ?? null)}
                                                maxMenuHeight={120}
                                                menuPlacement="auto"
                                                menuPortalTarget={document.body}
                                                styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999999 }) }}
                                            />
                                        </UInput>
                                        <div className="u_color-font u_font-12 u_mt-5">
                                            Counted from the Billing Start Date. Each invoice lists every month on its own row.
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {groupHeader("Payment Notices", <span>
                            Reminder emails for this company's unpaid invoice payment links (term, catch-up and overage). <br />
                            Use global = the schedule from Config → Billing → Invoice applies. <br />
                            Custom = this company gets its own day → template schedule. Remove all rows to turn notices off for this company.
                        </span>, noticeOverrideOn ? 1 : 0)}
                        <div className="u_p-20">
                            <div className="u_row">
                                <div className={cellClass}>
                                    <UInput label="Notice schedule" select
                                        selectValue={noticeOverrideOn ? { value: true, label: "Custom for this company" } : { value: false, label: "Use global setting" }}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={[
                                                { value: false, label: "Use global setting" },
                                                { value: true, label: "Custom for this company" },
                                            ]}
                                            placeholder=" "
                                            name="noticeScheduleMode"
                                            value={noticeOverrideOn ? { value: true, label: "Custom for this company" } : { value: false, label: "Use global setting" }}
                                            onChange={(e) => handle.changeNoticeOverride(e?.value === true)}
                                            maxMenuHeight={120}
                                            menuPlacement="auto"
                                            menuPortalTarget={document.body}
                                            styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999999 }) }}
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">
                                        Global: {formatNoticeSchedule(globalConfig?.invoiceNoticeSchedule ?? null) === 'Use global' ? 'Day 3, Day 7, Day 15 (default template)' : formatNoticeSchedule(globalConfig?.invoiceNoticeSchedule)}
                                    </div>
                                </div>
                            </div>
                            {noticeOverrideOn && (
                                <div className="u_mt-10 u_maxw-600">
                                    <NoticeScheduleEditor
                                        rows={noticeRows}
                                        onChange={handle.changeNoticeRows}
                                        templates={noticeTemplates.rows}
                                        disabled={!_C_CSG?.update}
                                    />
                                </div>
                            )}
                            {noticeError && <div className="u_color-red u_font-12 u_mt-5">{noticeError}</div>}
                        </div>

                        {groupHeader("Razorpay Notifications", <span>
                            Razorpay's own SMS and email for this company's new invoice payment links. <br />
                            Superworks branded emails always go to the client, regardless of these two.
                        </span>, groupCounts.invRazorpay)}
                        <div className="u_p-20">
                            <div className="u_row">
                                <div className={cellClass}>
                                    <UInput label="SMS from Razorpay" select
                                        selectValue={OVERRIDE_TOGGLE_OPTIONS.find(o => o.value === invNotify.sms)}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={OVERRIDE_TOGGLE_OPTIONS}
                                            placeholder=" "
                                            name="invoiceRazorpayNotifySms"
                                            value={OVERRIDE_TOGGLE_OPTIONS.find(option => option.value === invNotify.sms)}
                                            onChange={(e) => handle.changeInvNotify(e?.value ?? null, 'sms')}
                                            maxMenuHeight={120}
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">Global: {globalConfig?.invoiceRazorpayNotify?.sms === true ? 'Enabled' : 'Disabled'}</div>
                                </div>
                                <div className={cellClass}>
                                    <UInput label="Email from Razorpay" select
                                        selectValue={OVERRIDE_TOGGLE_OPTIONS.find(o => o.value === invNotify.email)}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={OVERRIDE_TOGGLE_OPTIONS}
                                            placeholder=" "
                                            name="invoiceRazorpayNotifyEmail"
                                            value={OVERRIDE_TOGGLE_OPTIONS.find(option => option.value === invNotify.email)}
                                            onChange={(e) => handle.changeInvNotify(e?.value ?? null, 'email')}
                                            maxMenuHeight={120}
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">Global: {globalConfig?.invoiceRazorpayNotify?.email === true ? 'Enabled' : 'Disabled'}</div>
                                </div>
                            </div>
                        </div>

                        {groupHeader("Mail Recipients", <span>
                            Who receives this company's billing emails - payment links, notices, receipts. <br />
                            Owner + billing access users = the owner, plus the members the owner granted billing access to, plus this company's saved invoice email addresses (external accountant inboxes). <br />
                            Inactive or removed members NEVER receive billing mails, whatever is chosen.
                        </span>, groupCounts.recipients)}
                        <div className="u_p-20">
                            <div className="u_row">
                                <div className={cellClass}>
                                    <UInput label="Send billing mails to" select
                                        selectValue={[{ value: null, label: "Use global setting" }, ...MAIL_RECIPIENT_OPTIONS].find(o => o.value === mailRecipientsOverride)}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={[{ value: null, label: "Use global setting" }, ...MAIL_RECIPIENT_OPTIONS]}
                                            placeholder=" "
                                            name="billingMailRecipientsInvoice"
                                            value={[{ value: null, label: "Use global setting" }, ...MAIL_RECIPIENT_OPTIONS].find(o => o.value === mailRecipientsOverride)}
                                            onChange={(e) => handle.changeMailRecipients(e?.value ?? null)}
                                            maxMenuHeight={120}
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">Global: {formatMailRecipients(globalConfig?.billingMailRecipients ?? 1)}</div>
                                </div>
                            </div>
                        </div>

                        {groupHeader("Employee Count Basis", <span>
                            Which monthly employee figure this company is billed on. <br />
                            Unique active = every person who was active on at least one day of the month (the default). <br />
                            Peak active = the highest single-day active count of the month. Applies from the next bill onward - already-billed months never change.
                        </span>, groupCounts.countBasis)}
                        <div className="u_p-20">
                            <div className="u_row">
                                <div className={cellClass}>
                                    <UInput label="Bill employees by" select
                                        selectValue={COUNT_BASIS_OPTIONS.find(o => o.value === countBasisSetting)}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={COUNT_BASIS_OPTIONS}
                                            placeholder=" "
                                            name="employeeCountBasisInvoice"
                                            value={COUNT_BASIS_OPTIONS.find(o => o.value === countBasisSetting)}
                                            onChange={(e) => handle.changeCountBasis(e?.value ?? null)}
                                            maxMenuHeight={120}
                                        />
                                    </UInput>
                                </div>
                            </div>
                        </div>

                        {groupHeader("Overdue Notice Bars", <span>
                            When this company's invoice payment link stays unpaid after it was emailed, a payment-due bar shows inside Superworks - first to the owner, later to everyone. <br />
                            Days count from the day the payment link was emailed. The bar disappears the moment the payment comes in (or the link is cancelled).
                        </span>, groupCounts.invBars)}
                        <div className="u_p-20">
                            <div className="u_row">
                                <div className={cellClass}>
                                    <UInput label="Show to owner after (days)">
                                        <input
                                            type="text"
                                            name="invoiceOwnerOnlyDays"
                                            placeholder=" "
                                            className="u_login-input"
                                            value={invDunning.ownerOnlyDays}
                                            onChange={(e) => handle.changeInvDunning(e.target.value, 'ownerOnlyDays')}
                                            autoComplete="off"
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">Days after the link was emailed before the owner sees the bar. Global: {globalConfig?.invoiceOwnerOnlyDays ?? 7} days</div>
                                </div>
                                <div className={cellClass}>
                                    <UInput label="Show to everyone after (days)">
                                        <input
                                            type="text"
                                            name="invoiceAllEmployeeDays"
                                            placeholder=" "
                                            className="u_login-input"
                                            value={invDunning.allEmployeeDays}
                                            onChange={(e) => handle.changeInvDunning(e.target.value, 'allEmployeeDays')}
                                            autoComplete="off"
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">Days after the link was emailed before every employee sees the bar. Global: {globalConfig?.invoiceAllEmployeeDays ?? 15} days</div>
                                </div>
                            </div>
                        </div>

                        {groupHeader("Access Blocking", <span>
                            The last step for this company's long-unpaid invoices: employees can no longer use Superworks. <br />
                            The owner can always sign in and pay - access is restored the moment the payment comes in. <br />
                            When access gets blocked, the client is emailed once (the Access Blocked mail).
                        </span>, groupCounts.invBlock)}
                        <div className="u_p-20 u_mb-30">
                            <div className="u_row">
                                <div className={cellClass}>
                                    <UInput label="Block access" select
                                        selectValue={OVERRIDE_TOGGLE_OPTIONS.find(o => o.value === invDunning.blockAccess)}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={OVERRIDE_TOGGLE_OPTIONS}
                                            placeholder=" "
                                            name="invoiceBlockAccess"
                                            value={OVERRIDE_TOGGLE_OPTIONS.find(option => option.value === invDunning.blockAccess)}
                                            onChange={(e) => handle.changeInvDunning(e?.value ?? null, 'blockAccess')}
                                            maxMenuHeight={120}
                                            menuPlacement="auto"
                                            menuPortalTarget={document.body}
                                            styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999999 }) }}
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">Global: {globalConfig?.invoiceBlockAccess === true ? 'Enabled' : 'Disabled'}</div>
                                </div>
                                {effectiveInvBlockAccess === true && <div className={cellClass}>
                                    <UInput label="Block after (days)">
                                        <input
                                            type="text"
                                            name="invoiceBlockAfterDays"
                                            placeholder=" "
                                            className="u_login-input"
                                            value={invDunning.blockAfterDays}
                                            onChange={(e) => handle.changeInvDunning(e.target.value, 'blockAfterDays')}
                                            autoComplete="off"
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">Days after the link was emailed before access is blocked. Global: {globalConfig?.invoiceBlockAfterDays ?? 30} days</div>
                                </div>}
                            </div>
                            {invDunningError && <div className="u_color-red u_font-12 u_mt-5">{invDunningError}</div>}
                        </div>
                    </>}

                {isWallet && <>
                    {globalConfigFailed && (
                        <div className="u_p-20 u_color-orange u_font-12">
                            Could not load the global Wallet Billing defaults - the "Global: ..." hints below show standard defaults and may not match your actual global settings.
                        </div>
                    )}

                    {/* ---------- Payment Reminders ---------- */}
                    {groupHeader("Payment Reminders", <span>
                        Reminder emails for this company's unpaid wallet payment links (day → mail template), and the low balance warning email. <br />
                        Use global = the schedule from Config → Billing → Wallet applies. Custom = this company gets its own schedule; remove all rows to turn reminders off for this company.
                    </span>, groupCounts.reminders)}
                    <div className="u_p-20">
                        <div className="u_row">
                            <div className={cellClass}>
                                <UInput label="Reminder schedule" select
                                    selectValue={reminderOverrideOn ? { value: true, label: "Custom for this company" } : { value: false, label: "Use global setting" }}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={[
                                            { value: false, label: "Use global setting" },
                                            { value: true, label: "Custom for this company" },
                                        ]}
                                        placeholder=" "
                                        name="reminderScheduleMode"
                                        value={reminderOverrideOn ? { value: true, label: "Custom for this company" } : { value: false, label: "Use global setting" }}
                                        onChange={(e) => handle.changeReminderOverride(e?.value === true)}
                                        maxMenuHeight={120}
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">
                                    Global: {formatNoticeSchedule(globalConfig?.walletReminderSchedule ?? null) === 'Use global' ? `Day ${(globalConfig?.reminderAfterDays || [3, 7]).join(', Day ')} (default template)` : formatNoticeSchedule(globalConfig?.walletReminderSchedule)}
                                </div>
                            </div>
                            <div className={cellClass}>
                                <UInput label="Low balance warning email" select
                                    selectValue={OVERRIDE_TOGGLE_OPTIONS.find(o => o.value === emails.lowBalanceWarn)}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={OVERRIDE_TOGGLE_OPTIONS}
                                        placeholder=" "
                                        name="lowBalanceWarn"
                                        value={OVERRIDE_TOGGLE_OPTIONS.find(option => option.value === emails.lowBalanceWarn)}
                                        onChange={(e) => handle.changeEmails(e?.value ?? null, 'lowBalanceWarn')}
                                        maxMenuHeight={120}
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">Warn the client before the wallet runs short. Global: {globalConfig?.lowBalanceWarn === false ? 'Disabled' : 'Enabled'}</div>
                            </div>
                        </div>
                        {reminderOverrideOn && (
                            <div className="u_mt-10 u_maxw-900">
                                <ReminderScheduleEditor
                                    rows={reminderRows}
                                    onChange={handle.changeReminderRows}
                                    topupTemplates={reminderTemplates.topup}
                                    chargeTemplates={reminderTemplates.charge}
                                    disabled={!_C_CSG?.update}
                                />
                            </div>
                        )}
                        {emailsError && <div className="u_color-red u_font-12 u_mt-5">{emailsError}</div>}
                    </div>

                    {/* ---------- Razorpay Notifications ---------- */}
                    {groupHeader("Razorpay Notifications", <span>
                        Razorpay's own SMS and email for new payment links. <br />
                        Superworks branded emails always go to the client, regardless of these two.
                    </span>, groupCounts.razorpay)}
                    <div className="u_p-20">
                        <div className="u_row">
                            <div className={cellClass}>
                                <UInput label="SMS from Razorpay" select
                                    selectValue={OVERRIDE_TOGGLE_OPTIONS.find(o => o.value === emails.notifySms)}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={OVERRIDE_TOGGLE_OPTIONS}
                                        placeholder=" "
                                        name="razorpayNotifySms"
                                        value={OVERRIDE_TOGGLE_OPTIONS.find(option => option.value === emails.notifySms)}
                                        onChange={(e) => handle.changeEmails(e?.value ?? null, 'notifySms')}
                                        maxMenuHeight={120}
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">Global: {globalConfig?.razorpayNotify?.sms === true ? 'Enabled' : 'Disabled'}</div>
                            </div>
                            <div className={cellClass}>
                                <UInput label="Email from Razorpay" select
                                    selectValue={OVERRIDE_TOGGLE_OPTIONS.find(o => o.value === emails.notifyEmail)}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={OVERRIDE_TOGGLE_OPTIONS}
                                        placeholder=" "
                                        name="razorpayNotifyEmail"
                                        value={OVERRIDE_TOGGLE_OPTIONS.find(option => option.value === emails.notifyEmail)}
                                        onChange={(e) => handle.changeEmails(e?.value ?? null, 'notifyEmail')}
                                        maxMenuHeight={120}
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">Global: {globalConfig?.razorpayNotify?.email === true ? 'Enabled' : 'Disabled'}</div>
                            </div>
                        </div>
                    </div>

                    {groupHeader("Mail Recipients", <span>
                        Who receives this company's billing emails - payment links, reminders, notices, receipts and summaries. <br />
                        Owner + billing access users = the owner, plus the members the owner granted billing access to, plus this company's saved invoice email addresses (external accountant inboxes). <br />
                        Inactive or removed members NEVER receive billing mails, whatever is chosen.
                    </span>, groupCounts.recipients)}
                    <div className="u_p-20">
                        <div className="u_row">
                            <div className={cellClass}>
                                <UInput label="Send billing mails to" select
                                    selectValue={[{ value: null, label: "Use global setting" }, ...MAIL_RECIPIENT_OPTIONS].find(o => o.value === mailRecipientsOverride)}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={[{ value: null, label: "Use global setting" }, ...MAIL_RECIPIENT_OPTIONS]}
                                        placeholder=" "
                                        name="billingMailRecipients"
                                        value={[{ value: null, label: "Use global setting" }, ...MAIL_RECIPIENT_OPTIONS].find(o => o.value === mailRecipientsOverride)}
                                        onChange={(e) => handle.changeMailRecipients(e?.value ?? null)}
                                        maxMenuHeight={120}
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">Global: {formatMailRecipients(globalConfig?.billingMailRecipients ?? 1)}</div>
                            </div>
                        </div>
                    </div>

                    {groupHeader("Employee Count Basis", <span>
                        Which monthly employee figure this company is billed on. <br />
                        Unique active = every person who was active on at least one day of the month (the default). <br />
                        Peak active = the highest single-day active count of the month. Applies from the next bill onward - already-billed months never change.
                    </span>, groupCounts.countBasis)}
                    <div className="u_p-20">
                        <div className="u_row">
                            <div className={cellClass}>
                                <UInput label="Bill employees by" select
                                    selectValue={COUNT_BASIS_OPTIONS.find(o => o.value === countBasisSetting)}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={COUNT_BASIS_OPTIONS}
                                        placeholder=" "
                                        name="employeeCountBasisWallet"
                                        value={COUNT_BASIS_OPTIONS.find(o => o.value === countBasisSetting)}
                                        onChange={(e) => handle.changeCountBasis(e?.value ?? null)}
                                        maxMenuHeight={120}
                                    />
                                </UInput>
                            </div>
                        </div>
                    </div>

                    {groupHeader("Credit Line", <span>
                        How far below zero this company's wallet may run before the overdue process starts. <br />
                        Within its credit the company is treated as healthy - no notice bars, no warning emails, no blocking. <br />
                        Credit is granted per company only. Empty or 0 = no credit (overdue starts the moment the balance goes below zero).
                    </span>, groupCounts.credit)}
                    <div className="u_p-20">
                        <div className="u_row">
                            <div className={cellClass}>
                                <UInput label="Credit limit (wallet currency)">
                                    <input
                                        type="text"
                                        name="creditLimit"
                                        placeholder=" "
                                        className="u_login-input"
                                        value={creditLimitText}
                                        onChange={(e) => handle.changeCredit(e.target.value)}
                                        autoComplete="off"
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">
                                    Amount in this company's own wallet currency. Empty or 0 = no credit for this company.
                                </div>
                            </div>
                        </div>
                        {creditError && <div className="u_color-red u_font-12 u_mt-5">{creditError}</div>}
                    </div>

                    {/* ---------- Overdue Notice Bars ---------- */}
                    {groupHeader("Overdue Notice Bars", <span>
                        When this company's wallet balance goes below its credit line (zero when it has no credit), a payment-due bar shows inside Superworks - first to the owner, later to everyone. <br />
                        The bar disappears automatically the moment the payment comes in.
                    </span>, groupCounts.bars)}
                    <div className="u_p-20">
                        <div className="u_row">
                            <div className={cellClass}>
                                <UInput label="Show to owner after (days)">
                                    <input
                                        type="text"
                                        name="ownerOnlyDays"
                                        placeholder=" "
                                        className="u_login-input"
                                        value={dunning.ownerOnlyDays}
                                        onChange={(e) => handle.changeDunning(e.target.value, 'ownerOnlyDays')}
                                        autoComplete="off"
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">Days overdue before the owner sees the bar. Global: {globalConfig?.ownerOnlyDays ?? 7} days</div>
                            </div>
                            <div className={cellClass}>
                                <UInput label="Show to everyone after (days)">
                                    <input
                                        type="text"
                                        name="allEmployeeDays"
                                        placeholder=" "
                                        className="u_login-input"
                                        value={dunning.allEmployeeDays}
                                        onChange={(e) => handle.changeDunning(e.target.value, 'allEmployeeDays')}
                                        autoComplete="off"
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">Days overdue before every employee sees the bar. Global: {globalConfig?.allEmployeeDays ?? 15} days</div>
                            </div>
                        </div>
                    </div>

                    {/* ---------- Access Blocking ---------- */}
                    {groupHeader("Access Blocking", <span>
                        The last step for long-overdue payments: employees of this company can no longer use Superworks. <br />
                        The owner can always sign in and pay - access is restored the moment the payment comes in.
                    </span>, groupCounts.block)}
                    {/* u_mb-30: last section — inputs must not sit flush against the
                        scroll container's bottom edge */}
                    <div className="u_p-20 u_mb-30">
                        <div className="u_row">
                            <div className={cellClass}>
                                <UInput label="Block access" select
                                    selectValue={OVERRIDE_TOGGLE_OPTIONS.find(o => o.value === dunning.blockAccess)}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={OVERRIDE_TOGGLE_OPTIONS}
                                        placeholder=" "
                                        name="blockAccess"
                                        value={OVERRIDE_TOGGLE_OPTIONS.find(option => option.value === dunning.blockAccess)}
                                        onChange={(e) => handle.changeDunning(e?.value ?? null, 'blockAccess')}
                                        maxMenuHeight={120}
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">Global: {globalConfig?.blockAccess === true ? 'Enabled' : 'Disabled'}</div>
                            </div>
                            {effectiveBlockAccess === true && <div className={cellClass}>
                                <UInput label="Block after (days)">
                                    <input
                                        type="text"
                                        name="blockAfterDays"
                                        placeholder=" "
                                        className="u_login-input"
                                        value={dunning.blockAfterDays}
                                        onChange={(e) => handle.changeDunning(e.target.value, 'blockAfterDays')}
                                        autoComplete="off"
                                    />
                                </UInput>
                                <div className="u_color-font u_font-12 u_mt-5">Days overdue before the block applies. Global: {globalConfig?.blockAfterDays ?? 30} days</div>
                            </div>}
                        </div>
                        {dunningError && <div className="u_color-red u_font-12 u_mt-5">{dunningError}</div>}
                    </div>
                </>}
            </UCustomScrollBar>

            {catchupModal.open && (
                <UModal open onClose={() => !catchupModal.generating && setCatchupModal({ open: false, generating: false, error: "" })}
                    maxWidth={520} header={<h4>{catchupResumable ? 'Resume Catch-up Invoice' : catchupData.data?.hasCharges ? 'Generate Catch-up Invoice' : 'Mark Catch-up Complete'}</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={catchupModal.generating} variant="white" type="cancel"
                            onClick={() => setCatchupModal({ open: false, generating: false, error: "" })} />
                        <UButton cn="u_maxw-180"
                            disabled={catchupModal.generating || catchupData.loading ||
                                ((catchupResumable || catchupData.data?.hasCharges) && !(catchupData.data?.mailRecipients || []).length)}
                            loading={catchupModal.generating} variant="blue"
                            type={catchupResumable ? "Resume & Send" : catchupData.data?.hasCharges ? "Confirm & Generate" : "Confirm"}
                            onClick={handle.generateCatchupConfirm} />
                    </div>}>
                    <div className="u_p-20">
                        {catchupResumable ? (
                            <>
                                <p className="u_font-14 u_color-title u_mb-10">
                                    Resume catch-up invoice {catchupData.data.existingInvoice.invoiceNumber} of {catchupData.data?.currency} {Number(catchupData.data.existingInvoice.netPayable || 0).toFixed(2)}?
                                </p>
                                <p className="u_font-12 u_color-font">
                                    No new invoice is created — the existing invoice's Razorpay payment link and email are (re)sent to the client's invoice email addresses.
                                    To bill different amounts instead, delete that invoice first (its payment link is cancelled automatically).
                                </p>
                            </>
                        ) : catchupData.data?.hasCharges ? (
                            <>
                                <p className="u_font-14 u_color-title u_mb-10">
                                    Generate ONE consolidated invoice of {catchupData.data?.currency} {Number(catchupData.data?.estimatedTotal || 0).toFixed(2)} covering {(catchupData.data?.monthRows || []).length} month{(catchupData.data?.monthRows || []).length === 1 ? '' : 's'} of additional employees?
                                </p>
                                <p className="u_font-12 u_color-font">
                                    A Razorpay payment link is created and emailed to the client's invoice email addresses with the month-wise breakdown.
                                    This is a one-time settlement — it does not change the company's plan dates or renewal cycle.
                                </p>
                                {(catchupData.data?.heldMonths || []).length > 0 && (
                                    <p className="u_font-12 u_color-orange u_mt-10">
                                        No monthly billing count for {catchupData.data.heldMonths.join(', ')} yet - those months are not on this catch-up and are billed by overage once a count exists.
                                    </p>
                                )}
                            </>
                        ) : (
                            <p className="u_font-14 u_color-title u_mb-10">
                                No additional-employee charges were found for the pending months. Confirm to mark the catch-up as complete — no invoice will be created.
                            </p>
                        )}
                        {(catchupResumable || catchupData.data?.hasCharges) && (
                            (catchupData.data?.mailRecipients || []).length ? (
                                <p className="u_font-12 u_color-font u_mt-10">
                                    Payment link email will go to: <span className="u_color-title">{catchupData.data.mailRecipients.join(', ')}</span>.
                                    Wrong or old address? Update the company's invoice emails first.
                                </p>
                            ) : (
                                <div className="u_p-10 u_bg-red-1 u_radius-4 u_mt-10">
                                    <p className="u_font-12 u_color-red">
                                        No invoice email or owner email found for this company — set the invoice email in company Details first. The confirm button stays disabled until then.
                                    </p>
                                </div>
                            )
                        )}
                        {catchupModal.error && <div className="u_color-red u_font-12 u_mt-10">{catchupModal.error}</div>}
                    </div>
                </UModal>
            )}

            {anchorConfirmModal && (
                <UModal open onClose={() => setAnchorConfirmModal(false)} maxWidth={560}
                    header={<h4>Change Billing Start Date?</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" variant="white" type="cancel" onClick={() => setAnchorConfirmModal(false)} />
                        <UButton cn="u_maxw-180" variant="blue" type="Confirm & Save"
                            onClick={() => { setAnchorConfirmModal(false); handle.save(true); }} />
                    </div>}>
                    <div className="u_p-20">
                        <p className="u_font-14 u_color-title u_mb-15">
                            {setting?.invoiceBaseAnchorDate ? moment(istMonthStartToPicker(setting.invoiceBaseAnchorDate)).format('DD-MM-YYYY') : 'Not set'}
                            {' '}&rarr;{' '}
                            <span className="u_text-bold">{allValues.invoiceBaseAnchorDate ? moment(allValues.invoiceBaseAnchorDate).format('DD-MM-YYYY') : '-'}</span>
                        </p>
                        <p className="u_font-12 u_color-font u_mb-5">• Already-billed months (catch-up / overage invoices) stay settled — they are never re-billed.</p>
                        <p className="u_font-12 u_color-font u_mb-5">&bull; Months before the new date were billed outside Superworks and are never billed here.</p>
                        <p className="u_font-12 u_color-font u_mb-10">&bull; Unbilled months after the new date become billable - bill a specific month from the Invoice Billing panel (Billing &gt; Wallet) &rarr; Overage &rarr; Review &amp; Generate (each shows a preview first).</p>
                        <p className="u_font-12 u_color-font">A wrong date cannot double-charge: settled months are blocked at the invoice level regardless of this setting.</p>
                    </div>
                </UModal>
            )}

            {testOnModal && (
                <UModal open onClose={() => { if (!saving) setTestOnModal(false); }} maxWidth={620}
                    header={<h4>Turn Test Mode ON for a live company?</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={saving} variant="white" type="cancel" onClick={() => setTestOnModal(false)} />
                        <UButton cn="u_maxw-220" disabled={saving || testOnLinks.loading} loading={saving} variant="blue" type="Turn On Test Mode"
                            onClick={() => handle.save(anchorChanged ? true : false, false, false, true)} />
                    </div>}>
                    <div className="u_p-20">
                        {goLiveError && (
                            <div className="u_p-10 u_bg-red-1 u_radius-4 u_mb-10">
                                <p className="u_font-12 u_color-red">{goLiveError}</p>
                            </div>
                        )}
                        <p className="u_font-14 u_color-title u_mb-10">Test mode only affects invoices generated FROM NOW ON:</p>
                        <p className="u_font-12 u_color-font u_mb-5">• New invoices are marked as test invoices — no payment link, no email, and they never appear in the client portal.</p>
                        <p className="u_font-12 u_color-font u_mb-5">• "Send Billing Details" is disabled (that email describes the test setup).</p>
                        <p className="u_font-12 u_color-font u_mb-10">• Everything else on this company is untouched.</p>
                        <p className="u_font-14 u_color-title u_mb-5">Billing already raised keeps running normally:</p>
                        <p className="u_font-12 u_color-font u_mb-5">• Payment links already sent stay payable; paying one settles the invoice and the client gets their receipt email as usual.</p>
                        <p className="u_font-12 u_color-font u_mb-5">• Reminders, overdue notices, the overdue bar and the access block all continue on those real invoices.</p>
                        <p className="u_font-12 u_color-font u_mb-10">• The client's Billing portal stays visible and keeps showing their real invoices and receipts.</p>

                        {testOnLinks.loading && <p className="u_font-12 u_color-font">Checking for payment links already sent to the client...</p>}
                        {!testOnLinks.loading && testOnLinks.error && (
                            <div className="u_p-10 u_bg-red-1 u_radius-4">
                                <p className="u_font-12 u_color-red">{testOnLinks.error}</p>
                            </div>
                        )}
                        {!testOnLinks.loading && !testOnLinks.error && testOnLinks.rows.length > 0 && (
                            <>
                                <p className="u_font-14 u_color-title u_mb-5">
                                    Your call &mdash; {testOnLinks.rows.length === 1 ? '1 payment link is' : `${testOnLinks.rows.length} payment links are`} already live at Razorpay:
                                </p>
                                {testOnLinks.rows.map((l) => (
                                    <p key={String(l._id)} className="u_font-12 u_color-font u_mb-2">
                                        • {({ 1: 'Subscription', 2: 'Catch-up', 3: 'Overage', 4: 'Additional charge' })[l.purpose] || 'Invoice'} — {numberWithComaToFixed(l.amount ?? 0, l.currency || 'INR')} ({l.referenceId}){(l.sentTo || []).length ? '' : ' — never emailed'}
                                    </p>
                                ))}
                                <p className="u_font-12 u_color-font u_mt-10 u_mb-10">
                                    Leave them alone and nothing changes for them — payable, reminders, receipt email and overdue enforcement all continue.
                                    Tick the box only if this company should stop being chased for that money while you review.
                                </p>
                                <UCheckBox id="testOnCancelLinks" label={`Cancel ${testOnLinks.rows.length === 1 ? 'this open link' : 'these open links'} now`}
                                    checked={testOnCancelChecked} onChange={(e) => setTestOnCancelChecked(e.target.checked)} />
                                <p className="u_small-font u_color-font u_pt-5 u_pl-25">
                                    Each link is verified with Razorpay first — a link that was already paid is absorbed as a payment and NOT cancelled. Results appear after the save.
                                </p>
                            </>
                        )}
                    </div>
                </UModal>
            )}

            {goLiveModal && (
                <UModal open onClose={() => { if (!saving) setGoLiveModal(false); }} maxWidth={620}
                    header={<h4>Go Live — end Test Mode?</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={saving} variant="white" type="cancel" onClick={() => setGoLiveModal(false)} />
                        <UButton cn="u_maxw-180" disabled={saving} loading={saving} variant="blue" type="Go Live & Save"
                            onClick={() => handle.save(anchorChanged ? true : false, false, false, true)} />
                    </div>}>
                    <div className="u_p-20">
                        {goLiveError && (
                            <div className="u_p-10 u_bg-red-1 u_radius-4 u_mb-10">
                                <p className="u_font-12 u_color-red">{goLiveError}</p>
                            </div>
                        )}
                        <p className="u_font-14 u_color-title u_mb-10">From the moment you save, every newly generated invoice is real:</p>
                        <p className="u_font-12 u_color-font u_mb-5">• New invoices get a Razorpay payment link and reach the client; their reminders and overdue notices start.</p>
                        <p className="u_font-12 u_color-font u_mb-5">• The client's Billing portal is unchanged — it never showed test invoices, only real ones.</p>
                        <p className="u_font-12 u_color-font u_mb-5">• Every unpaid TEST invoice is archived automatically — the client never sees them and their invoice numbers return to the pool. They stay reviewable under Test Mode Invoices on the Invoice Billing panel.</p>
                        <p className="u_font-12 u_color-font u_mb-5">• An archived test catch-up makes the catch-up pending again — review and generate it for real from this page.</p>
                        <p className="u_font-12 u_color-font u_mb-10">&bull; Archived test overage months are never auto-billed - re-generate each from Overage &gt; Review &amp; Generate on the Invoice Billing panel.</p>
                        <p className="u_font-12 u_color-font">Nothing from test mode is ever billed twice — live billing starts fresh from the billed boundary.</p>
                    </div>
                </UModal>
            )}

            {typeOffModal.open && (
                <UModal open onClose={() => { if (!saving) { setTypeOffModal({ open: false, loading: false, links: [], error: "" }); setTypeOffCancelChecked(false); } }}
                    maxWidth={620} header={<h4>Turn Off Invoice Billing?</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={saving} variant="white" type="cancel"
                            onClick={() => { setTypeOffModal({ open: false, loading: false, links: [], error: "" }); setTypeOffCancelChecked(false); }} />
                        <UButton cn="u_maxw-180" disabled={saving} loading={saving} variant="blue" type="Confirm & Save"
                            onClick={() => handle.save(false, true, typeOffCancelChecked)} />
                    </div>}>
                    <div className="u_p-20">
                        {typeOffModal.error ? (
                            <div className="u_p-10 u_bg-red-1 u_radius-4 u_mb-10">
                                <p className="u_font-12 u_color-red">{typeOffModal.error}</p>
                            </div>
                        ) : (
                            <>
                                <p className="u_font-14 u_color-title u_mb-10">
                                    This company still has {typeOffModal.links.length} open invoice payment link{typeOffModal.links.length === 1 ? '' : 's'}:
                                </p>
                                {typeOffModal.links.map(l => (
                                    <p key={String(l._id)} className="u_font-12 u_color-font u_mb-5">
                                        • {({ 1: 'Subscription', 2: 'Catch-up', 3: 'Overage' })[l.purpose] || 'Invoice'} — {numberWithComaToFixed(l.amount ?? 0, l.currency || 'INR')} ({l.referenceId}){(l.sentTo || []).length ? '' : ' — never emailed'}
                                    </p>
                                ))}
                                <p className="u_font-12 u_color-font u_mt-10 u_mb-10">
                                    Links you keep stay payable at Razorpay (a payment still settles its invoice), but no more notices or reminders go out after the switch.
                                    Unpaid proforma invoices always stay on record — only the links are affected here.
                                </p>
                                <UCheckBox id="typeOffCancelLinks" label={`Cancel ${typeOffModal.links.length === 1 ? 'this open link' : 'these open links'} now`}
                                    checked={typeOffCancelChecked} onChange={(e) => setTypeOffCancelChecked(e.target.checked)} />
                                <p className="u_small-font u_color-font u_pt-5 u_pl-25">
                                    Each link is verified with Razorpay first — a link that was already paid is absorbed as a payment and NOT cancelled. Results appear after the save.
                                </p>
                            </>
                        )}
                    </div>
                </UModal>
            )}



            {sendModal.open && (
                <UModal open onClose={() => !sendModal.sending && setSendModal({ open: false, sending: false, error: "" })}
                    maxWidth={480} header={<h4>Send Billing Details</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={sendModal.sending} variant="white" type="cancel"
                            onClick={() => setSendModal({ open: false, sending: false, error: "" })} />
                        <UButton cn="u_maxw-160" disabled={sendModal.sending} loading={sendModal.sending} variant="blue" type="Send Email"
                            onClick={handle.sendDetailsConfirm} />
                    </div>}>
                    <div className="u_p-20">
                        <p className="u_font-14 u_color-title u_mb-10">
                            Email this company's current billing details ({METHOD_LABEL[savedMethod]}) to the client?
                        </p>
                        <p className="u_font-12 u_color-font">
                            The email goes to the company's invoice email addresses (or the owner when none are set) and
                            explains their billing method, plan summary and what to expect. Each send is recorded in the
                            billing activity log.
                        </p>
                        {sendModal.error && <div className="u_color-red u_font-12 u_mt-10">{sendModal.error}</div>}
                    </div>
                </UModal>
            )}

            <ChangeHistoryModal
                open={history.open}
                title="Billing Change History"
                loading={history.loading}
                emptyText={history.error ? `${history.error} - close and try again.` : "No history yet."}
                events={historyEvents
                    // legacy junk rows (saves where nothing actually changed — the old
                    // comparator wrote a history row on every partial save) are hidden;
                    // the backend no longer writes such rows
                    .filter(event => event.created || event.changes.length)
                    .map(event => ({
                        _id: event._id,
                        at: event.at,
                        byInfo: event.byInfo,
                        changes: event.changes,
                        headline: event.created ? `Billing setting created (${event.method})` : undefined,
                    }))}
                onClose={() => setHistory({ open: false, rows: [], totalRecords: 0 })}
            />

        </>
    );
};

export default BillingSetting;
