import React, { useEffect, useRef, useState } from 'react';
import { useDispatch } from "react-redux";
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UPopup from "ubs-framework/v2/UPopup";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import Select from "react-select";
import * as Icon from 'ubs-icons';
import { notificationToast, setDate } from "ubs-framework/v2/common/function";
import { showMoreText } from "ubs-framework/v2/ShowMoreText";
import { COLOR } from "ubs-framework/v2/common/constant";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import UTags from "ubs-framework/v2/UTags";
import Error403 from "../../../common/components/errorPage/error403";
import FieldHelp from "../../../common/components/field-help";
import ChangeHistoryModal from "../../../common/components/change-history-modal";
import ConfirmationModal from "../../../common/components/UPopup/ConfirmationModal";
import NoticeScheduleEditor, { MAIL_TEMPLATE_CATEGORY_LABEL, MAIL_TEMPLATE_CATEGORY_OPTIONS } from "../../../common/components/notice-schedule-editor";
import ReminderScheduleEditor from "../../../common/components/reminder-schedule-editor";
import { walletGlobalSettingFetch, walletGlobalSettingUpdate, walletGlobalSettingActivity, walletSettingUpdate, walletMailTemplateList, walletMailTemplateCreate, walletMailTemplateUpdate, walletMailTemplateDelete, walletMailTemplatePreview } from "../../../store/action/billing-wallet";
import { getOrganizationList } from "../../../store/action/organization";

const TOGGLE_OPTIONS = [
    { value: true, label: "Enabled" },
    { value: false, label: "Disabled" },
];

// single dunning threshold: whole day 1-365 (matches backend Joi), null = invalid
const parseDunningDay = (text) => {
    const day = Number(String(text ?? '').trim());
    return (Number.isInteger(day) && day >= 1 && day <= 365) ? day : null;
};

// client top-up minimum: positive amount 1..1,00,00,000 (matches backend normalizeTopupMin)
const parseTopupMin = (text) => {
    const amount = Number(String(text ?? '').trim());
    return (Number.isFinite(amount) && amount >= 1 && amount <= 10000000) ? Number(amount.toFixed(2)) : null;
};

export const parseNoticeRows = (rawRows) => {
    const seen = new Set();
    const rows = [];
    for (const raw of rawRows || []) {
        const day = Number(String(raw?.afterDays ?? '').trim());
        if (!Number.isInteger(day) || day < 1 || day > 90) {
            return { error: "Each notice day must be a whole number between 1 and 90." };
        }
        if (seen.has(day)) return { error: `Day ${day} is listed twice - each notice day must be unique.` };
        seen.add(day);
        rows.push({ afterDays: day, templateId: raw?.templateId ?? null });
    }
    if (rows.length > 6) return { error: "A notice schedule can have at most 6 days." };
    return { rows: rows.sort((a, b) => a.afterDays - b.afterDays) };
};

export const parseReminderRows = (rawRows) => {
    const seen = new Set();
    const rows = [];
    for (const raw of rawRows || []) {
        const day = Number(String(raw?.afterDays ?? '').trim());
        if (!Number.isInteger(day) || day < 1 || day > 180) {
            return { error: "Each reminder day must be a whole number between 1 and 180." };
        }
        if (seen.has(day)) return { error: `Day ${day} is listed twice - each reminder day must be unique.` };
        seen.add(day);
        rows.push({ afterDays: day, topupTemplateId: raw?.topupTemplateId ?? null, chargeTemplateId: raw?.chargeTemplateId ?? null });
    }
    if (rows.length > 10) return { error: "A reminder schedule can have at most 10 days." };
    return { rows: rows.sort((a, b) => a.afterDays - b.afterDays) };
};

const SEND_FILTER_OPTIONS = [
    { value: null, label: "All" },
    { value: 'on', label: "Sending ON" },
    { value: 'off', label: "Sending OFF" },
];

export const MAIL_RECIPIENT_OPTIONS = [
    { value: 1, label: "Owner only" },
    { value: 2, label: "Owner + billing access users" },
];

export * from './overage';

// activity modal: field slug -> admin-facing label (matches this page's field labels)
export const WALLET_SETTING_FIELD_LABELS = {
    reminderAfterDays: "Payment link reminder days",
    lowBalanceWarn: "Low balance warning email",
    "razorpayNotify.sms": "Razorpay SMS notification",
    "razorpayNotify.email": "Razorpay email notification",
    ownerOnlyDays: "Owner notice after (days)",
    allEmployeeDays: "Everyone notice after (days)",
    blockAccess: "Block access",
    blockAfterDays: "Block after (days)",
    clientTopupMinINR: "Client top-up minimum (INR)",
    clientTopupMinUSD: "Client top-up minimum (USD)",
    creditLimitINR: "Credit limit (INR)",
    creditLimitUSD: "Credit limit (USD)",
    creditLimit: "Credit limit",
    renewalAdvanceDays: "Renewal invoice advance (days)",
    overageAutoSend: "Overage invoice auto-send",
    invoiceBaseOverageMode: "Overage billing",
    invoiceBaseOverageFrequency: "Overage frequency",
    invoiceNoticeSchedule: "Payment notice schedule",
    walletReminderSchedule: "Payment link reminder schedule",
    billingMailRecipients: "Billing mail recipients",
    "invoiceRazorpayNotify.sms": "Razorpay SMS notification (invoice)",
    "invoiceRazorpayNotify.email": "Razorpay email notification (invoice)",
    invoiceOwnerOnlyDays: "Owner notice after (days, invoice)",
    invoiceAllEmployeeDays: "Everyone notice after (days, invoice)",
    invoiceBlockAccess: "Block access (invoice)",
    invoiceBlockAfterDays: "Block after (days, invoice)",
    invoiceRazorpayNotify: "Razorpay notifications (invoice)",
    disabledMailTypes: "Mail sending (per type)",
    tdsNotifyEmails: "TDS claim notify emails",
};

export const formatNoticeSchedule = (rows) => {
    if (rows === null || rows === undefined) return "Use global";
    if (Array.isArray(rows) && !rows.length) return "Notices off";
    if (!Array.isArray(rows)) return String(rows);
    return rows.map(r => `Day ${r?.afterDays}${(r?.templateId || r?.topupTemplateId || r?.chargeTemplateId) ? ' (custom template)' : ' (default template)'}`).join(", ");
};

export const formatMailRecipients = (value) => MAIL_RECIPIENT_OPTIONS.find(o => o.value === Number(value))?.label ?? String(value);

const humanizeMailKey = (key) => String(key || '').split('_').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');
export const formatDisabledMailTypes = (value) => {
    if (value === null || value === undefined || value === '') return "Use global";
    if (!Array.isArray(value)) return String(value);
    if (!value.length) return "All mails ON";
    return `OFF: ${value.map(humanizeMailKey).join(", ")}`;
};

export const formatTdsNotifyEmails = (value) => {
    if (value === null || value === undefined || value === '') return "Not set";
    if (!Array.isArray(value)) return String(value);
    if (!value.length) return "Nobody (notification skipped)";
    return value.join(", ");
};

// activity modal: raw stored value -> readable text
export const formatWalletSettingValue = (value) => {
    if (value === null || value === undefined || value === '') return "Use global";
    if (value === true) return "Enabled";
    if (value === false) return "Disabled";
    if (Array.isArray(value)) {
        if (value.some(v => v !== null && typeof v === 'object')) return formatNoticeSchedule(value);
        return value.join(", ");
    }
    return String(value);
};

const cellText = (text, max = 70) => {
    const value = String(text ?? '').trim();
    if (!value) return <span className="u_color-font">-</span>;
    return showMoreText(value, max);
};

const WalletBilling = () => {
    const dispatch = useDispatch();
    const _C_BC = useUAC("settings", "billingConfiguration");

    const [original, setOriginal] = useState(null);
    const [reminderRows, setReminderRows] = useState([]);
    const [lowBalanceWarn, setLowBalanceWarn] = useState(true);
    const [notifySms, setNotifySms] = useState(false);
    const [notifyEmail, setNotifyEmail] = useState(false);
    const [invNotifySms, setInvNotifySms] = useState(false);
    const [invNotifyEmail, setInvNotifyEmail] = useState(false);
    const [invOwnerOnlyDaysText, setInvOwnerOnlyDaysText] = useState("7");
    const [invAllEmployeeDaysText, setInvAllEmployeeDaysText] = useState("15");
    const [invBlockAccess, setInvBlockAccess] = useState(false);
    const [invBlockAfterDaysText, setInvBlockAfterDaysText] = useState("30");
    const [invDunningError, setInvDunningError] = useState("");
    const [mailRecipients, setMailRecipients] = useState(1);
    const [tdsEmailsText, setTdsEmailsText] = useState("");
    const [tdsEmailsError, setTdsEmailsError] = useState("");
    const [ownerOnlyDaysText, setOwnerOnlyDaysText] = useState("7");
    const [allEmployeeDaysText, setAllEmployeeDaysText] = useState("15");
    const [blockAfterDaysText, setBlockAfterDaysText] = useState("30");
    const [blockAccess, setBlockAccess] = useState(false);
    const [topupMinInrText, setTopupMinInrText] = useState("100");
    const [topupMinUsdText, setTopupMinUsdText] = useState("5");
    const [topupError, setTopupError] = useState("");
    const [overageAutoSend, setOverageAutoSend] = useState(true);
    const [noticeRows, setNoticeRows] = useState([]);
    const [noticeError, setNoticeError] = useState("");
    const [templates, setTemplates] = useState({ loading: true, rows: [], placeholders: [], mailType: null, mailSending: null, error: "" });
    const [tplSendSaving, setTplSendSaving] = useState(false);
    const [tplSendConfirm, setTplSendConfirm] = useState(null);
    const [tplSendFilter, setTplSendFilter] = useState(null);
    const [tplModule, setTplModule] = useState("INVOICE_NOTICE");
    const [mailTypes, setMailTypes] = useState([]);
    const [scheduleTemplates, setScheduleTemplates] = useState([]);
    const [reminderTplTopup, setReminderTplTopup] = useState([]);
    const [reminderTplCharge, setReminderTplCharge] = useState([]);
    const [tplCompany, setTplCompany] = useState(null);
    const [tplCompanyOptions, setTplCompanyOptions] = useState([]);
    const [tplCompanySearching, setTplCompanySearching] = useState(false);
    const [tplModal, setTplModal] = useState(null);
    const [tplDelete, setTplDelete] = useState(null);
    const [tplView, setTplView] = useState(null);
    const [tplFilter, setTplFilter] = useState(null);
    const [tplMenuPortalEl, setTplMenuPortalEl] = useState(null);
    const [activeTab, setActiveTab] = useState("wallet");

    const [isChange, setIsChange] = useState(false);
    const [saving, setSaving] = useState(false);
    const [emailsError, setEmailsError] = useState("");
    const [dunningError, setDunningError] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [activity, setActivity] = useState({ open: false, loading: false, rows: [] });

    const applyDoc = (doc) => {
        setOriginal(doc || null);
        setReminderRows((doc?.walletReminderSchedule || (doc?.reminderAfterDays || [3, 7]).map(d => ({ afterDays: d, topupTemplateId: null, chargeTemplateId: null })))
            .map(r => ({ afterDays: String(r?.afterDays ?? ''), topupTemplateId: r?.topupTemplateId ?? null, chargeTemplateId: r?.chargeTemplateId ?? null })));
        setLowBalanceWarn(doc?.lowBalanceWarn !== false);
        setNotifySms(doc?.razorpayNotify?.sms === true);
        setNotifyEmail(doc?.razorpayNotify?.email === true);
        setInvNotifySms(doc?.invoiceRazorpayNotify?.sms === true);
        setInvNotifyEmail(doc?.invoiceRazorpayNotify?.email === true);
        setInvOwnerOnlyDaysText(String(doc?.invoiceOwnerOnlyDays ?? 7));
        setInvAllEmployeeDaysText(String(doc?.invoiceAllEmployeeDays ?? 15));
        setInvBlockAccess(doc?.invoiceBlockAccess === true);
        setInvBlockAfterDaysText(String(doc?.invoiceBlockAfterDays ?? 30));
        setMailRecipients(doc?.billingMailRecipients === 2 ? 2 : 1);
        setTdsEmailsText((doc?.tdsNotifyEmails || []).join(", "));
        setOwnerOnlyDaysText(String(doc?.ownerOnlyDays ?? 7));
        setAllEmployeeDaysText(String(doc?.allEmployeeDays ?? 15));
        setBlockAfterDaysText(String(doc?.blockAfterDays ?? 30));
        setBlockAccess(doc?.blockAccess === true);
        setTopupMinInrText(String(doc?.clientTopupMinINR ?? 100));
        setTopupMinUsdText(String(doc?.clientTopupMinUSD ?? 5));
        setOverageAutoSend(doc?.overageAutoSend !== false);
        setNoticeRows((doc?.invoiceNoticeSchedule || []).map(r => ({ afterDays: String(r?.afterDays ?? ''), templateId: r?.templateId ?? null })));
        setIsChange(false);
        setEmailsError("");
        setDunningError("");
        setInvDunningError("");
        setTopupError("");
        setNoticeError("");
        setTdsEmailsError("");
    };

    const fetchSettings = () => {
        setLoading(true);
        setLoadError("");
        dispatch(walletGlobalSettingFetch({}, (res) => {
            setLoading(false);
            // backend success = {result} with no statusCode; any statusCode present = failure
            if (res?.statusCode && res.statusCode !== 200) {
                setLoadError(res?.message ?? res?.error ?? "Could not load billing settings");
                return;
            }
            if (!res?.result) {
                setLoadError("Could not load billing settings");
                return;
            }
            applyDoc(res.result);
        }));
    };

    const tplFetchSeqRef = useRef(0);
    const tplScopeRef = useRef({ module: 'INVOICE_NOTICE', dbId: null });
    const fetchTemplates = (module = tplModule, dbId = tplCompany?.value ?? null) => {
        const seq = ++tplFetchSeqRef.current;
        setTemplates(t => ({ ...t, loading: true, error: "" }));
        dispatch(walletMailTemplateList({ filter: { module, ...(dbId ? { dbId } : {}) } }, (res) => {
            if (seq !== tplFetchSeqRef.current) return;
            if (res?.statusCode && res.statusCode !== 200) {
                setTemplates({ loading: false, rows: [], placeholders: [], mailType: null, mailSending: null, scopeDbId: dbId ?? null, error: res?.message ?? res?.error ?? "Could not load mail templates" });
                return;
            }
            setTemplates({ loading: false, rows: res?.result ?? [], placeholders: res?.placeholders ?? [], placeholdersByModule: res?.placeholdersByModule ?? {}, mailType: res?.mailType ?? null, mailSending: res?.mailSending ?? null, scopeDbId: dbId ?? null, error: "" });
            if (res?.mailTypes) setMailTypes(res.mailTypes);
            if (!dbId) {
                if (module === "INVOICE_NOTICE") setScheduleTemplates(res?.result ?? []);
                if (module === "WALLET_TOPUP_REMINDER") setReminderTplTopup(res?.result ?? []);
                if (module === "WALLET_CHARGE_REMINDER") setReminderTplCharge(res?.result ?? []);
            }
        }));
    };

    const fetchPickerTemplates = () => {
        ["WALLET_TOPUP_REMINDER", "WALLET_CHARGE_REMINDER"].forEach(module => {
            dispatch(walletMailTemplateList({ filter: { module } }, (res) => {
                if (res?.statusCode && res.statusCode !== 200) return;
                if (module === "WALLET_TOPUP_REMINDER") setReminderTplTopup(res?.result ?? []);
                else setReminderTplCharge(res?.result ?? []);
            }));
        });
    };

    const tplCompanySearchRef = useRef({ timer: null, seq: 0, failsafe: null });
    const searchTplCompanies = (text) => {
        const value = String(text || '').trim();
        if (value.length < 3) return;
        const ref = tplCompanySearchRef.current;
        if (ref.timer) clearTimeout(ref.timer);
        ref.timer = setTimeout(() => {
            const seq = ++ref.seq;
            setTplCompanySearching(true);
            if (ref.failsafe) clearTimeout(ref.failsafe);
            ref.failsafe = setTimeout(() => { if (seq === ref.seq) setTplCompanySearching(false); }, 8000);
            dispatch(getOrganizationList({ search: value, action: 'company', limit: 20, currentPage: 1 }, (res) => {
                if (seq !== ref.seq) return;
                if (ref.failsafe) clearTimeout(ref.failsafe);
                setTplCompanySearching(false);
                setTplCompanyOptions((res?.organizations?.result || []).map(o => ({ value: String(o._id), label: o.company || o.companyDisplayName || o.orgId })));
            }));
        }, 400);
    };

    useEffect(() => {
        if (_C_BC?.read) { fetchSettings(); fetchPickerTemplates(); }
        else setLoading(false);
    }, [_C_BC?.read]);

    useEffect(() => {
        tplScopeRef.current = { module: tplModule, dbId: tplCompany?.value ?? null };
        if (_C_BC?.read) { setTplFilter(null); setTplSendFilter(null); fetchTemplates(tplModule); }
    }, [_C_BC?.read, tplModule, tplCompany?.value]);

    const tplContentRef = useRef(null);

    const handle = {
        change: (setter) => (value) => {
            setter(value);
            setIsChange(true);
            setEmailsError("");
            setDunningError("");
            setInvDunningError("");
            setTopupError("");
            setNoticeError("");
            setTdsEmailsError("");
        },
        cancel: () => applyDoc(original),
        save: () => {
            const parsedReminder = parseReminderRows(reminderRows);
            if (parsedReminder.error) {
                setActiveTab("wallet");
                setEmailsError(parsedReminder.error);
                return;
            }
            const ownerOnlyDays = parseDunningDay(ownerOnlyDaysText);
            const allEmployeeDays = parseDunningDay(allEmployeeDaysText);
            let blockAfterDays = parseDunningDay(blockAfterDaysText);
            if (ownerOnlyDays === null || allEmployeeDays === null || (blockAccess && blockAfterDays === null)) {
                setActiveTab("wallet");
                setDunningError("Each overdue threshold must be a whole number of days between 1 and 365.");
                return;
            }
            // the Block-after field is hidden while blocking is off — keep the stored
            // value from silently breaking the backend's ordering invariant by lifting
            // it to the everyone-notice threshold (it is meaningless until blocking is on)
            if (!blockAccess) {
                blockAfterDays = Math.max(blockAfterDays ?? 0, allEmployeeDays);
            }
            // same ordering rule the backend enforces with a 400
            if (!(ownerOnlyDays <= allEmployeeDays && allEmployeeDays <= blockAfterDays)) {
                setActiveTab("wallet");
                setDunningError("Days must be in order: owner notice first, then everyone notice, then block. Example: 7, 15, 30.");
                return;
            }
            const clientTopupMinINR = parseTopupMin(topupMinInrText);
            const clientTopupMinUSD = parseTopupMin(topupMinUsdText);
            if (clientTopupMinINR === null || clientTopupMinUSD === null) {
                setActiveTab("wallet");
                setTopupError("Both top-up minimums must be numbers between 1 and 1,00,00,000.");
                return;
            }
            const invoiceOwnerOnlyDays = parseDunningDay(invOwnerOnlyDaysText);
            const invoiceAllEmployeeDays = parseDunningDay(invAllEmployeeDaysText);
            let invoiceBlockAfterDays = parseDunningDay(invBlockAfterDaysText);
            if (invoiceOwnerOnlyDays === null || invoiceAllEmployeeDays === null || (invBlockAccess && invoiceBlockAfterDays === null)) {
                setActiveTab("invoice");
                setInvDunningError("Each overdue threshold must be a whole number of days between 1 and 365.");
                return;
            }
            if (!invBlockAccess) {
                invoiceBlockAfterDays = Math.max(invoiceBlockAfterDays ?? 0, invoiceAllEmployeeDays);
            }
            if (!(invoiceOwnerOnlyDays <= invoiceAllEmployeeDays && invoiceAllEmployeeDays <= invoiceBlockAfterDays)) {
                setActiveTab("invoice");
                setInvDunningError("Days must be in order: owner notice first, then everyone notice, then block. Example: 7, 15, 30.");
                return;
            }
            const parsedNotice = parseNoticeRows(noticeRows);
            if (parsedNotice.error) {
                setActiveTab("invoice");
                setNoticeError(parsedNotice.error);
                return;
            }
            const tdsNotifyEmails = tdsEmailsText.split(/[,;\s]+/).map(v => v.trim()).filter(Boolean);
            const badTdsEmails = tdsNotifyEmails.filter(v => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
            if (badTdsEmails.length || tdsNotifyEmails.length > 10) {
                setActiveTab("wallet");
                setTdsEmailsError(badTdsEmails.length
                    ? `Enter valid email addresses (comma separated). Invalid: ${badTdsEmails.join(", ")}`
                    : "Up to 10 notify emails are allowed.");
                return;
            }
            setSaving(true);
            const update = {
                walletReminderSchedule: parsedReminder.rows,
                lowBalanceWarn,
                razorpayNotify: { sms: notifySms, email: notifyEmail },
                ownerOnlyDays,
                allEmployeeDays,
                blockAccess,
                blockAfterDays,
                clientTopupMinINR,
                clientTopupMinUSD,
                overageAutoSend,
                invoiceNoticeSchedule: parsedNotice.rows,
                invoiceRazorpayNotify: { sms: invNotifySms, email: invNotifyEmail },
                invoiceOwnerOnlyDays,
                invoiceAllEmployeeDays,
                invoiceBlockAccess: invBlockAccess,
                invoiceBlockAfterDays,
                billingMailRecipients: mailRecipients,
                tdsNotifyEmails,
            };
            dispatch(walletGlobalSettingUpdate({ update }, (res) => {
                setSaving(false);
                if ((res?.statusCode && res.statusCode !== 200) || !res?.result) {
                    setActiveTab("wallet");
                    setDunningError(res?.message ?? res?.error ?? "Could not save billing settings");
                    return;
                }
                notificationToast("success", "Saved", "Billing settings updated");
                applyDoc(res.result);
            }));
        },
        openActivity: () => {
            setActivity({ open: true, loading: true, error: "", rows: [] });
            dispatch(walletGlobalSettingActivity({ pagination: { limit: 50 } }, (res) => {
                // a failed fetch must never read as "no changes recorded"
                if (res?.statusCode && res.statusCode !== 200) {
                    setActivity({ open: true, loading: false, error: res?.message ?? res?.error ?? "Could not load the change history", rows: [] });
                    return;
                }
                setActivity({ open: true, loading: false, error: "", rows: res?.result ?? [] });
            }));
        },

        tplOpenCreate: () => setTplModal({ mode: 'create', module: tplModule, dbId: tplCompany?.value ?? null, _id: null, name: "", subject: "", content: "", description: "", note: "", category: 1, saving: false, error: "", preview: null }),
        tplOpenEdit: (row) => setTplModal({ mode: 'edit', module: row.module || tplModule, dbId: row.dbId ?? null, scope: row.scope, _id: row._id, isDefault: row.isDefault, name: row.name, subject: row.subject, content: row.content, description: row.description || "", note: row.note || "", category: row.category || 1, saving: false, error: "", preview: null }),
        tplOpenDuplicate: (row) => setTplModal({ mode: 'create', module: row.module || tplModule, dbId: tplCompany?.value ?? null, _id: null, name: `${row.name} (Copy)`, subject: row.subject, content: row.content, description: row.description || "", note: "", category: row.category || 1, saving: false, error: "", preview: null }),
        tplOpenCustomize: (row) => setTplModal({ mode: 'create', isCustomize: true, module: row.module || tplModule, dbId: tplCompany?.value ?? null, _id: null, name: `${row.name} (${tplCompany?.label || 'Company'})`, subject: row.subject, content: row.content, description: row.description || "", note: "", category: row.category || 1, saving: false, error: "", preview: null }),
        tplOpenView: (row) => {
            setTplView({ row, loading: true, error: "", data: null });
            dispatch(walletMailTemplatePreview({ filter: { _id: row._id, module: row.module || tplModule } }, (res) => {
                if ((res?.statusCode && res.statusCode !== 200) || !res?.result) {
                    setTplView(v => (v ? { ...v, loading: false, error: res?.message ?? res?.error ?? "Could not build the preview" } : v));
                    return;
                }
                setTplView(v => (v ? { ...v, loading: false, error: "", data: res.result } : v));
            }));
        },
        tplField: (patch) => setTplModal(m => (m ? { ...m, ...patch, error: "", preview: null } : m)),
        tplInsertPlaceholder: (key) => {
            setTplModal(m => {
                if (!m) return m;
                const token = `{{${key}}}`;
                const el = tplContentRef.current;
                const at = (el && typeof el.selectionStart === 'number') ? el.selectionStart : (m.content || '').length;
                const content = `${(m.content || '').slice(0, at)}${token}${(m.content || '').slice(at)}`;
                return { ...m, content, error: "", preview: null };
            });
        },
        tplPreview: () => {
            setTplModal(m => (m ? { ...m, preview: { loading: true } } : m));
            dispatch(walletMailTemplatePreview({ template: { module: tplModal?.module || tplModule, subject: tplModal?.subject || "", content: tplModal?.content || "", category: tplModal?.category || 1 } }, (res) => {
                if ((res?.statusCode && res.statusCode !== 200) || !res?.result) {
                    setTplModal(m => (m ? { ...m, preview: null, error: res?.message ?? res?.error ?? "Could not build the preview" } : m));
                    return;
                }
                setTplModal(m => (m ? { ...m, preview: { loading: false, ...res.result } } : m));
            }));
        },
        tplSave: () => {
            const name = String(tplModal?.name || '').trim();
            const subject = String(tplModal?.subject || '').trim();
            const content = String(tplModal?.content || '').trim();
            if (!name || !subject || !content) {
                setTplModal(m => (m ? { ...m, error: "Name, subject and content are all required." } : m));
                return;
            }
            if (/<%/.test(content)) {
                setTplModal(m => (m ? { ...m, error: "Content cannot contain '<%' - use {{placeholder}} tokens only." } : m));
                return;
            }
            const allowedKeys = new Set((templates.placeholdersByModule?.[tplModal?.module || tplModule] || []).map(p => p.key));
            if (allowedKeys.size) {
                const unknown = [...new Set([...`${subject}\n${content}`.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)].map(m => m[1]).filter(k => !allowedKeys.has(k)))];
                if (unknown.length) {
                    setTplModal(m => (m ? { ...m, error: `This mail type does not fill ${unknown.map(k => `{{${k}}}`).join(', ')} - it would show as empty in the real mail. Use only the placeholder chips below.` } : m));
                    return;
                }
            }
            setTplModal(m => (m ? { ...m, saving: true, error: "" } : m));
            const done = (res) => {
                if ((res?.statusCode && res.statusCode !== 200) || !res?.result) {
                    setTplModal(m => (m ? { ...m, saving: false, error: res?.message ?? res?.error ?? "Could not save the template" } : m));
                    return;
                }
                notificationToast("success", "Saved", tplModal?.mode === 'create' ? "Template created" : "Template updated");
                setTplModal(null);
                fetchTemplates();
            };
            const category = tplModal?.category || 1;
            const description = String(tplModal?.description || '').trim();
            const note = String(tplModal?.note || '').trim();
            if (tplModal?.mode === 'create') dispatch(walletMailTemplateCreate({ template: { module: tplModal?.module || tplModule, ...(tplModal?.dbId ? { dbId: tplModal.dbId } : {}), name, subject, content, category, description, note } }, done));
            else dispatch(walletMailTemplateUpdate({ filter: { _id: tplModal._id }, template: { name, subject, content, category, description, note } }, done));
        },
        tplToggleSend: (module, turnOff) => {
            if (!templates.mailSending || tplSendSaving || !mailTypes.find(t => t.module === module)) return;
            if (turnOff) {
                setTplSendConfirm({
                    module,
                    label: mailTypes.find(t => t.module === module)?.label || module,
                    scopeLabel: tplCompany ? `for ${tplCompany.label} ONLY` : 'for EVERY company (global default)',
                });
                return;
            }
            handle.tplDoToggleSend(module, false);
        },
        tplDoToggleSend: (module, turnOff) => {
            const ms = templates.mailSending;
            if (!ms || tplSendSaving) return;
            if ((templates.scopeDbId ?? null) !== (tplCompany?.value ?? null)) {
                notificationToast("warning", "Refreshing", "The list is still refreshing for this scope - try again in a moment");
                fetchTemplates(tplScopeRef.current.module, tplScopeRef.current.dbId);
                return;
            }
            setTplSendSaving(true);
            const done = (res) => {
                setTplSendSaving(false);
                if ((res?.statusCode && res.statusCode !== 200) || !res?.result) {
                    if (turnOff) setTplSendConfirm(c => (c ? { ...c, error: res?.message ?? res?.error ?? "Could not update the mail send toggle" } : c));
                    else notificationToast("error", "Failed", res?.message ?? res?.error ?? "Could not update the mail send toggle");
                    return;
                }
                setTplSendConfirm(null);
                notificationToast("success", "Saved", turnOff ? "This mail is now OFF - it will not be sent" : "This mail is now ON");
                fetchTemplates(tplScopeRef.current.module, tplScopeRef.current.dbId);
            };
            if (tplCompany?.value) {
                const base = ms.companyDisabled !== null ? ms.companyDisabled : (ms.globalDisabled || []);
                const next = turnOff ? [...new Set([...base, module])] : base.filter(m => m !== module);
                dispatch(walletSettingUpdate({ filter: { dbId: tplCompany.value }, update: { disabledMailTypes: next } }, done));
            } else {
                const next = turnOff ? [...new Set([...(ms.globalDisabled || []), module])] : (ms.globalDisabled || []).filter(m => m !== module);
                dispatch(walletGlobalSettingUpdate({ update: { disabledMailTypes: next } }, done));
            }
        },
        tplResetSendToGlobal: () => {
            if (!tplCompany?.value || tplSendSaving) return;
            setTplSendSaving(true);
            dispatch(walletSettingUpdate({ filter: { dbId: tplCompany.value }, update: { disabledMailTypes: null } }, (res) => {
                setTplSendSaving(false);
                if ((res?.statusCode && res.statusCode !== 200) || !res?.result) {
                    notificationToast("error", "Failed", res?.message ?? res?.error ?? "Could not update the mail send toggle");
                    return;
                }
                notificationToast("success", "Saved", "This company now follows the global mail toggles");
                fetchTemplates(tplScopeRef.current.module, tplScopeRef.current.dbId);
            }));
        },
        tplConfirmDelete: () => {
            setTplDelete(d => (d ? { ...d, deleting: true, error: "" } : d));
            dispatch(walletMailTemplateDelete({ filter: { _id: tplDelete?.row?._id } }, (res) => {
                if ((res?.statusCode && res.statusCode !== 200) || !res?.result) {
                    setTplDelete(d => (d ? { ...d, deleting: false, error: res?.message ?? res?.error ?? "Could not delete the template" } : d));
                    return;
                }
                notificationToast("success", "Deleted", "Template deleted");
                setTplDelete(null);
                fetchTemplates();
            }));
        },
    };

    if (!_C_BC?.read) return <Error403 />;
    if (loading) return <TSkeleton />;

    if (loadError) {
        return (
            <div className="u_layout-storage">
                <div className="u_m-20 u_flex u_direction-column u_align-start u_gap-10">
                    <div className="u_color-red u_font-14">{loadError}</div>
                    <UButton variant="white" type="Retry" onClick={fetchSettings} />
                </div>
            </div>
        );
    }

    const canUpdate = _C_BC?.update;
    const canCreate = _C_BC?.create;
    const canDelete = _C_BC?.delete;
    const cellClass = `u_col-4 u_mb-10 ${!canUpdate ? "u_disable" : ""}`;

    const kindOf = (module) => mailTypes.find(t => t.module === module)?.kind;
    const sendOffOf = (module) => !!templates.mailSending && (templates.mailSending.effectiveDisabled || []).includes(module);
    const visibleTplRows = templates.rows
        .filter(r => tplFilter === null || (r.category || 1) === tplFilter)
        .filter(r => tplSendFilter === null || !templates.mailSending || sendOffOf(r.module) === (tplSendFilter === 'off'));
    const modalIsLibrary = kindOf(tplModal?.module ?? tplModule) === 'library';
    const modalTypeLabel = mailTypes.find(t => t.module === (tplModal?.module ?? tplModule))?.label || 'Template';
    const modalPlaceholders = templates.placeholdersByModule?.[tplModal?.module ?? tplModule] || templates.placeholders || [];

    // settings-section band (HRMS general-settings / admin config-invoice idiom):
    // grey subheader with title + (i) concept tooltip, fields in a padded body below
    const groupHeader = (title, desc) => (
        <div className="u_content-subheader u_p-20">
            <div className="u_flex u_align-center">
                <h5>{title}</h5>
                <FieldHelp className="u_ml-10" desc={desc} />
            </div>
        </div>
    );

    const recipientsSection = (<>
        {groupHeader("Mail Recipients", <span>
            Who receives every billing email - payment links, reminders, notices, receipts and summaries. This is ONE setting for wallet and invoice billing together. <br />
            Owner only = just the company owner. Owner + billing access users = the owner, plus the members the owner granted billing access to, plus the company's saved invoice email addresses (external accountant inboxes). <br />
            Inactive or removed members NEVER receive billing mails, whatever is chosen. A company's own Billing card can override this.
        </span>)}
        <div className="u_p-20">
            <div className="u_row">
                <div className={cellClass}>
                    <UInput label="Send billing mails to" select
                        selectValue={MAIL_RECIPIENT_OPTIONS.find(o => o.value === mailRecipients)}>
                        <Select
                            className="u_input-select-inner"
                            classNamePrefix="u_select"
                            options={MAIL_RECIPIENT_OPTIONS}
                            placeholder=" "
                            name="billingMailRecipients"
                            value={MAIL_RECIPIENT_OPTIONS.find(o => o.value === mailRecipients)}
                            onChange={(e) => handle.change(setMailRecipients)(e?.value ?? 1)}
                            maxMenuHeight={120}
                        />
                    </UInput>
                    <div className="u_color-font u_font-12 u_mt-5">
                        Applies to wallet AND invoice billing mails. Billing access users are managed by the company owner in their billing portal; the company's saved invoice emails are included in the wider option too.
                    </div>
                </div>
            </div>
        </div>
    </>);

    const tdsNotifySection = (<>
        {groupHeader("TDS Claim Notifications", <span>
            When a client submits a TDS claim from their billing portal, these Superworks inboxes get the notification mail with a Show Details link to the claim. <br />
            Comma separated, up to 10 addresses. Leave empty to skip the notification (the claim is still recorded - only the mail is skipped).
        </span>)}
        <div className="u_p-20">
            <div className="u_row">
                <div className={cellClass}>
                    <UInput label="TDS claim notify emails" hasError={tdsEmailsError || false}>
                        <input
                            type="text"
                            name="tdsNotifyEmails"
                            placeholder=" "
                            className="u_login-input"
                            value={tdsEmailsText}
                            onChange={(e) => handle.change(setTdsEmailsText)(e.target.value)}
                            autoComplete="off"
                        />
                    </UInput>
                    <div className="u_color-font u_font-12 u_mt-5">
                        Example: billing@superworks.com, accounts@superworks.com - every TDS claim submission mails each of these inboxes.
                    </div>
                    {tdsEmailsError && <div className="u_color-red u_font-12 u_mt-5">{tdsEmailsError}</div>}
                </div>
            </div>
        </div>
    </>);

    return (
        <div className={"u_layout-storage"}>
            <div className="u_header-filters u_content-header">
                <div>
                    <h2>Billing</h2>
                    <p className="u_font-12 u_color-font u_mt-2">
                        Default billing settings for every company, by billing method. A company's own Billing card can override each value - when it does, the company value wins.
                    </p>
                </div>
                <div className="u_flex u_align-center u_gap-15">
                    <UPopup params={{ className: "u_tooltip" }} desc={<span>View Change History</span>}>
                        <div className="u_icon-rollover u_filters-icon u_cp" onClick={handle.openActivity}>
                            <Icon.History fill={COLOR.u_icon_bg} size={18} />
                        </div>
                    </UPopup>

                    {isChange && (<div className="u_flex u_gap-10">
                        <UButton disabled={saving} variant="white" type="cancel" cn="u_ml-10" onClick={handle.cancel} />
                        <UButton disabled={saving} loading={saving} variant="blue" type="Save" cn="u_ml-10" onClick={handle.save} />
                    </div>)}
                </div>
            </div>

            <div className="u_bg-white u_tab-container u_px-20">
                <a className={`u_small-font u_cp ${activeTab === "wallet" ? "active-tab" : ""}`} onClick={() => setActiveTab("wallet")}>Wallet</a>
                <a className={`u_small-font u_cp ${activeTab === "invoice" ? "active-tab" : ""}`} onClick={() => setActiveTab("invoice")}>Invoice</a>
                <a className={`u_small-font u_cp ${activeTab === "templates" ? "active-tab" : ""}`} onClick={() => setActiveTab("templates")}>Mail Templates</a>
            </div>

            {/* u_overflow-y-auto: the settings sections outgrow the viewport — same
                scroll container the shipped config/invoice page uses (without it the
                bottom sections are simply unreachable) */}
            <div className="u_overflow-y-auto">

            {activeTab === "wallet" && <>
            {/* ---------- Client Top-ups (first — the money rule admins look for most) ---------- */}
            {groupHeader("Client Top-ups", <span>
                Clients can add wallet balance themselves from their account app. <br />
                This is the smallest amount a client is allowed to add in one go — set separately for INR and USD wallets.
            </span>)}
            <div className="u_p-20">
                <div className="u_row">
                    <div className={cellClass}>
                        <UInput label="Minimum top-up (INR)" asterisk hasError={topupError || false}>
                            <input
                                type="text"
                                name="clientTopupMinINR"
                                placeholder=" "
                                className="u_login-input"
                                value={topupMinInrText}
                                onChange={(e) => handle.change(setTopupMinInrText)(e.target.value)}
                                autoComplete="off"
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            An INR-wallet client top-up below this amount is rejected.
                        </div>
                    </div>
                    <div className={cellClass}>
                        <UInput label="Minimum top-up (USD)" asterisk hasError={topupError || false}>
                            <input
                                type="text"
                                name="clientTopupMinUSD"
                                placeholder=" "
                                className="u_login-input"
                                value={topupMinUsdText}
                                onChange={(e) => handle.change(setTopupMinUsdText)(e.target.value)}
                                autoComplete="off"
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            A USD-wallet client top-up below this amount is rejected.
                        </div>
                    </div>
                </div>
                {topupError && <div className="u_color-red u_font-12 u_mt-5">{topupError}</div>}
            </div>


            {/* ---------- Payment Reminders ---------- */}
            {groupHeader("Payment Reminders", <span>
                When a payment link stays unpaid, the client gets a reminder email on each of these days after the link was sent. <br />
                Pick which mail template goes out on each day - top-up links and additional-charge links each have their own template library (Mail Templates tab). <br />
                Remove all rows to turn reminders off. The low balance warning goes out when the wallet will not cover next month's charge.
            </span>)}
            <div className="u_p-20">
                <div className="u_maxw-900 u_mb-15">
                    <ReminderScheduleEditor
                        rows={reminderRows}
                        onChange={handle.change(setReminderRows)}
                        topupTemplates={reminderTplTopup}
                        chargeTemplates={reminderTplCharge}
                        disabled={!canUpdate}
                    />
                </div>
                {emailsError && <div className="u_color-red u_font-12 u_mb-10">{emailsError}</div>}
                <div className="u_row">
                    <div className={cellClass}>
                        <UInput label="Low balance warning email" select
                            selectValue={TOGGLE_OPTIONS.find(o => o.value === lowBalanceWarn)}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={TOGGLE_OPTIONS}
                                placeholder=" "
                                name="lowBalanceWarn"
                                value={TOGGLE_OPTIONS.find(option => option.value === lowBalanceWarn)}
                                onChange={(e) => handle.change(setLowBalanceWarn)(e?.value)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Warn the client by email before the wallet runs short, with a top-up link.
                        </div>
                    </div>
                </div>
            </div>

            {/* ---------- Razorpay Notifications ---------- */}
            {groupHeader("Razorpay Notifications", <span>
                Razorpay can send its own SMS and email when a new payment link is created. <br />
                Superworks branded emails always go to the client, regardless of these two.
            </span>)}
            <div className="u_p-20">
                <div className="u_row">
                    <div className={cellClass}>
                        <UInput label="SMS from Razorpay" select
                            selectValue={TOGGLE_OPTIONS.find(o => o.value === notifySms)}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={TOGGLE_OPTIONS}
                                placeholder=" "
                                name="razorpayNotifySms"
                                value={TOGGLE_OPTIONS.find(option => option.value === notifySms)}
                                onChange={(e) => handle.change(setNotifySms)(e?.value)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Razorpay sends an SMS with the payment link to the client's phone.
                        </div>
                    </div>

                    <div className={cellClass}>
                        <UInput label="Email from Razorpay" select
                            selectValue={TOGGLE_OPTIONS.find(o => o.value === notifyEmail)}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={TOGGLE_OPTIONS}
                                placeholder=" "
                                name="razorpayNotifyEmail"
                                value={TOGGLE_OPTIONS.find(option => option.value === notifyEmail)}
                                onChange={(e) => handle.change(setNotifyEmail)(e?.value)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Razorpay sends its own email with the payment link.
                        </div>
                    </div>
                </div>
            </div>

            {recipientsSection}

            {tdsNotifySection}

            {/* ---------- Overdue Notice Bars ---------- */}
            {groupHeader("Overdue Notice Bars", <span>
                When a company's wallet balance goes below zero, a payment-due bar shows inside Superworks. <br />
                First only the owner sees it; after more days, every employee sees it. <br />
                The bar disappears automatically the moment the payment comes in.
            </span>)}
            <div className="u_p-20">
                <div className="u_row">
                    <div className={cellClass}>
                        <UInput label="Show to owner after (days)" asterisk>
                            <input
                                type="text"
                                name="ownerOnlyDays"
                                placeholder=" "
                                className="u_login-input"
                                value={ownerOnlyDaysText}
                                onChange={(e) => handle.change(setOwnerOnlyDaysText)(e.target.value)}
                                autoComplete="off"
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Days overdue before the company owner sees the payment-due bar.
                        </div>
                    </div>

                    <div className={cellClass}>
                        <UInput label="Show to everyone after (days)" asterisk>
                            <input
                                type="text"
                                name="allEmployeeDays"
                                placeholder=" "
                                className="u_login-input"
                                value={allEmployeeDaysText}
                                onChange={(e) => handle.change(setAllEmployeeDaysText)(e.target.value)}
                                autoComplete="off"
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Days overdue before every employee of the company sees the bar.
                        </div>
                    </div>
                </div>
            </div>

            {/* ---------- Access Blocking ---------- */}
            {groupHeader("Access Blocking", <span>
                The last step for long-overdue payments: employees of the company can no longer use Superworks. <br />
                The owner can always sign in and pay - access is restored the moment the payment comes in. <br />
                Disabled by default: no company is ever blocked unless you turn this on.
            </span>)}
            <div className="u_p-20 u_mb-30">
                <div className="u_row">
                    <div className={cellClass}>
                        <UInput label="Block access" select
                            selectValue={TOGGLE_OPTIONS.find(o => o.value === blockAccess)}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={TOGGLE_OPTIONS}
                                placeholder=" "
                                name="blockAccess"
                                value={TOGGLE_OPTIONS.find(option => option.value === blockAccess)}
                                onChange={(e) => handle.change(setBlockAccess)(e?.value)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Turn blocking on or off for all wallet-billing companies.
                        </div>
                    </div>

                    {blockAccess === true && <div className={cellClass}>
                        <UInput label="Block after (days)" asterisk>
                            <input
                                type="text"
                                name="blockAfterDays"
                                placeholder=" "
                                className="u_login-input"
                                value={blockAfterDaysText}
                                onChange={(e) => handle.change(setBlockAfterDaysText)(e.target.value)}
                                autoComplete="off"
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Days overdue before access is blocked.
                        </div>
                    </div>}
                </div>

                {dunningError && <div className="u_color-red u_font-12 u_mt-5">{dunningError}</div>}
            </div>
            </>}

            {activeTab === "invoice" && <>
            {groupHeader("Overage Invoice", <span>
                Companies on Separate overage billing get an overage invoice for employees above their plan minimum, on the schedule set in their Billing Settings (monthly, quarterly or half-yearly). <br />
                Auto-send Enabled = the invoice, payment link and email all go out automatically. <br />
                Disabled = the invoice and payment link are still created, but the email is NOT sent - an admin reviews and sends it from the company's Payment Links. <br />
                A company's own Billing card can override this value.
            </span>)}
            <div className="u_p-20">
                <div className="u_row">
                    <div className={cellClass}>
                        <UInput label="Overage invoice auto-send" select
                            selectValue={TOGGLE_OPTIONS.find(o => o.value === overageAutoSend)}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={TOGGLE_OPTIONS}
                                placeholder=" "
                                name="overageAutoSend"
                                value={TOGGLE_OPTIONS.find(option => option.value === overageAutoSend)}
                                onChange={(e) => handle.change(setOverageAutoSend)(e?.value ?? true)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Disabled = invoices are generated for review; send them from the company's Payment Links.
                        </div>
                    </div>
                </div>
            </div>

            {groupHeader("Payment Notices", <span>
                When an invoice payment link stays unpaid, the client gets a notice email on each of these days after the link was emailed. <br />
                Pick which mail template goes out on each day - manage the templates on the Mail Templates tab. <br />
                Remove all rows to turn notices off. A company's own Billing card can override this schedule.
            </span>)}
            <div className="u_p-20">
                <div className="u_maxw-600">
                    <NoticeScheduleEditor
                        rows={noticeRows}
                        onChange={handle.change(setNoticeRows)}
                        templates={scheduleTemplates}
                        disabled={!canUpdate}
                    />
                </div>
                {noticeError && <div className="u_color-red u_font-12 u_mt-5">{noticeError}</div>}
            </div>

            {groupHeader("Razorpay Notifications", <span>
                Razorpay can send its own SMS and email when a new invoice payment link is created (renewal, catch-up and overage links). <br />
                Superworks branded emails always go to the client, regardless of these two. <br />
                These are separate from the wallet settings - the two billing methods can be tuned independently.
            </span>)}
            <div className="u_p-20">
                <div className="u_row">
                    <div className={cellClass}>
                        <UInput label="SMS from Razorpay" select
                            selectValue={TOGGLE_OPTIONS.find(o => o.value === invNotifySms)}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={TOGGLE_OPTIONS}
                                placeholder=" "
                                name="invoiceRazorpayNotifySms"
                                value={TOGGLE_OPTIONS.find(option => option.value === invNotifySms)}
                                onChange={(e) => handle.change(setInvNotifySms)(e?.value)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Razorpay sends an SMS with the invoice payment link to the client's phone.
                        </div>
                    </div>

                    <div className={cellClass}>
                        <UInput label="Email from Razorpay" select
                            selectValue={TOGGLE_OPTIONS.find(o => o.value === invNotifyEmail)}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={TOGGLE_OPTIONS}
                                placeholder=" "
                                name="invoiceRazorpayNotifyEmail"
                                value={TOGGLE_OPTIONS.find(option => option.value === invNotifyEmail)}
                                onChange={(e) => handle.change(setInvNotifyEmail)(e?.value)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Razorpay sends its own email with the invoice payment link.
                        </div>
                    </div>
                </div>
            </div>

            {recipientsSection}

            {tdsNotifySection}

            {groupHeader("Overdue Notice Bars", <span>
                When an invoice payment link stays unpaid after it was emailed, a payment-due bar shows inside Superworks. <br />
                Days count from the day the payment link was emailed. First only the owner sees the bar; after more days, every employee sees it. <br />
                The bar disappears automatically the moment the payment comes in (or the link is cancelled).
            </span>)}
            <div className="u_p-20">
                <div className="u_row">
                    <div className={cellClass}>
                        <UInput label="Show to owner after (days)" asterisk>
                            <input
                                type="text"
                                name="invoiceOwnerOnlyDays"
                                placeholder=" "
                                className="u_login-input"
                                value={invOwnerOnlyDaysText}
                                onChange={(e) => handle.change(setInvOwnerOnlyDaysText)(e.target.value)}
                                autoComplete="off"
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Days after the link was emailed before the company owner sees the payment-due bar.
                        </div>
                    </div>

                    <div className={cellClass}>
                        <UInput label="Show to everyone after (days)" asterisk>
                            <input
                                type="text"
                                name="invoiceAllEmployeeDays"
                                placeholder=" "
                                className="u_login-input"
                                value={invAllEmployeeDaysText}
                                onChange={(e) => handle.change(setInvAllEmployeeDaysText)(e.target.value)}
                                autoComplete="off"
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Days after the link was emailed before every employee of the company sees the bar.
                        </div>
                    </div>
                </div>
            </div>

            {groupHeader("Access Blocking", <span>
                The last step for long-unpaid invoices: employees of the company can no longer use Superworks. <br />
                The owner can always sign in and pay - access is restored the moment the payment comes in. <br />
                When access gets blocked, the client is emailed once (the Access Blocked mail - customize it on the Mail Templates tab). <br />
                Disabled by default: no company is ever blocked unless you turn this on.
            </span>)}
            <div className="u_p-20 u_mb-30">
                <div className="u_row">
                    <div className={cellClass}>
                        <UInput label="Block access" select
                            selectValue={TOGGLE_OPTIONS.find(o => o.value === invBlockAccess)}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={TOGGLE_OPTIONS}
                                placeholder=" "
                                name="invoiceBlockAccess"
                                value={TOGGLE_OPTIONS.find(option => option.value === invBlockAccess)}
                                onChange={(e) => handle.change(setInvBlockAccess)(e?.value)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Turn blocking on or off for all invoice-billing companies.
                        </div>
                    </div>

                    {invBlockAccess === true && <div className={cellClass}>
                        <UInput label="Block after (days)" asterisk>
                            <input
                                type="text"
                                name="invoiceBlockAfterDays"
                                placeholder=" "
                                className="u_login-input"
                                value={invBlockAfterDaysText}
                                onChange={(e) => handle.change(setInvBlockAfterDaysText)(e.target.value)}
                                autoComplete="off"
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            Days after the link was emailed before access is blocked.
                        </div>
                    </div>}
                </div>

                {invDunningError && <div className="u_color-red u_font-12 u_mt-5">{invDunningError}</div>}
            </div>
            </>}

            {activeTab === "templates" && <>
            {groupHeader("Billing Mail Templates", <span>
                Every billing email - wallet and invoice - grouped by mail type. Pick a type to see and edit its template. <br />
                Each mail's subject and message are fully customizable; amounts, tables and buttons are always added by the system so the figures can never be wrong. <br />
                Payment Notices (Invoice) is a library: create multiple templates and assign them to notice days. Other mail types have one editable template each.
            </span>)}
            <div className="u_p-20 u_mb-30">
                <div className="u_flex u_content-between u_align-center u_mb-15">
                    <div className="u_flex u_align-center u_gap-10 u_flex-wrap">
                        <div className="u_maxw-340 u_minw-300">
                            <UInput label="Mail type" select
                                selectValue={tplModule === 'ALL'
                                    ? { value: 'ALL', label: 'All mail types' }
                                    : mailTypes.map(t => ({ value: t.module, label: t.label })).find(o => o.value === tplModule)}>
                                <Select
                                    className="u_input-select-inner"
                                    classNamePrefix="u_select"
                                    options={[
                                        { value: 'ALL', label: 'All mail types' },
                                        ...["Invoice", "Wallet", "General"].map(g => ({
                                            label: g,
                                            options: mailTypes.filter(t => t.group === g).map(t => ({ value: t.module, label: t.label })),
                                        })),
                                    ]}
                                    placeholder=" "
                                    name="tplModule"
                                    value={tplModule === 'ALL'
                                        ? { value: 'ALL', label: 'All mail types' }
                                        : mailTypes.map(t => ({ value: t.module, label: t.label })).find(o => o.value === tplModule) || null}
                                    onChange={(e) => e?.value && setTplModule(e.value)}
                                    maxMenuHeight={320}
                                    formatGroupLabel={(g) => (
                                        <div className="u_flex u_content-between u_align-center u_fw-600 u_color-title u_font-12">
                                            <span>{g.label}</span>
                                            <span className="u_color-font">{g.options.length}</span>
                                        </div>
                                    )}
                                    styles={{ menu: (base) => ({ ...base, minWidth: '340px' }) }}
                                />
                            </UInput>
                        </div>
                        <div className="u_maxw-300 u_minw-260">
                            <UInput label="Scope" select
                                selectValue={tplCompany || { value: null, label: 'Global (all companies)' }}>
                                <Select
                                    className="u_input-select-inner"
                                    classNamePrefix="u_select"
                                    options={[{ value: null, label: 'Global (all companies)' }, ...tplCompanyOptions]}
                                    placeholder=" "
                                    name="tplCompany"
                                    isLoading={tplCompanySearching}
                                    value={tplCompany || { value: null, label: 'Global (all companies)' }}
                                    onInputChange={(text, meta) => { if (meta?.action === 'input-change') searchTplCompanies(text); }}
                                    onChange={(e) => setTplCompany(e?.value ? e : null)}
                                    noOptionsMessage={() => 'Type at least 3 letters of the company name'}
                                    filterOption={() => true}
                                    maxMenuHeight={240}
                                />
                            </UInput>
                        </div>
                        {templates.mailType?.kind === 'library' && (
                            <div className="u_maxw-220 u_minw-180">
                                <UInput label="Tone" select
                                    selectValue={[{ value: null, label: "All tones" }, ...MAIL_TEMPLATE_CATEGORY_OPTIONS].find(o => o.value === tplFilter)}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={[{ value: null, label: "All tones" }, ...MAIL_TEMPLATE_CATEGORY_OPTIONS]}
                                        placeholder=" "
                                        name="tplTypeFilter"
                                        value={[{ value: null, label: "All tones" }, ...MAIL_TEMPLATE_CATEGORY_OPTIONS].find(o => o.value === tplFilter)}
                                        onChange={(e) => setTplFilter(e?.value ?? null)}
                                        maxMenuHeight={160}
                                    />
                                </UInput>
                            </div>
                        )}
                        {templates.mailType?.kind === 'all' && templates.mailSending && (
                            <div className="u_maxw-200 u_minw-160">
                                <UInput label="Sending" select
                                    selectValue={SEND_FILTER_OPTIONS.find(o => o.value === tplSendFilter)}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={SEND_FILTER_OPTIONS}
                                        placeholder=" "
                                        name="tplSendFilter"
                                        value={SEND_FILTER_OPTIONS.find(o => o.value === tplSendFilter)}
                                        onChange={(e) => setTplSendFilter(e?.value ?? null)}
                                        maxMenuHeight={160}
                                    />
                                </UInput>
                            </div>
                        )}
                        <div className="u_color-font u_font-12">
                            {templates.rows.length ? `${visibleTplRows.length} of ${templates.rows.length} template${templates.rows.length === 1 ? '' : 's'}` : ''}
                        </div>
                    </div>
                    {canCreate && templates.mailType?.kind === 'library' && (
                        <UPopup params={{ className: "u_tooltip" }} desc={<span>New Template</span>}>
                            <span className="u_add-btn u_flex u_cp" onClick={handle.tplOpenCreate}>
                                <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white} />
                            </span>
                        </UPopup>
                    )}
                </div>
                {templates.mailType?.kind !== 'all' && (() => {
                    const whenSent = templates.rows.find(r => r.isDefault)?.description || templates.mailType?.whenSent || '';
                    const ms = templates.mailSending;
                    const isOff = !!ms && (ms.effectiveDisabled || []).includes(tplModule);
                    const hasOverride = !!tplCompany && !!ms && ms.companyDisabled !== null;
                    if (!whenSent && !ms) return null;
                    return (
                        <div className="u_flex u_align-center u_gap-10 u_flex-wrap u_mb-10">
                            {ms && (
                                <UPopup params={{ className: "u_tooltip" }} desc={<span>
                                    {isOff ? 'This mail is NOT being sent' : 'This mail is being sent normally'}
                                    {tplCompany
                                        ? (hasOverride ? ` for ${tplCompany.label} (company override).` : ` for ${tplCompany.label} (following global).`)
                                        : ' for every company (global default).'}
                                    {' '}Use the mail icon in the Action column to change it.
                                </span>}>
                                    <span><UTags className="u_ib" showFullTitle color={isOff ? COLOR.u_red : COLOR.u_green} title={isOff ? 'Sending OFF' : 'Sending ON'} /></span>
                                </UPopup>
                            )}
                            {whenSent && (
                                <span className="u_font-12 u_color-font">
                                    <span className="u_color-title u_fw-600">When it is sent:</span> {whenSent}
                                </span>
                            )}
                            {canUpdate && hasOverride && (
                                <UButton variant="white" cn="u_btn__filter u_ws-nowrap" title="Use global" disabled={tplSendSaving}
                                    onClick={handle.tplResetSendToGlobal}>
                                    Use global
                                </UButton>
                            )}
                        </div>
                    );
                })()}
                {templates.mailType?.kind === 'all' && templates.mailSending && !!tplCompany && templates.mailSending.companyDisabled !== null && (
                    <div className="u_flex u_align-center u_gap-10 u_flex-wrap u_mb-10">
                        <span className="u_font-12 u_color-font">{tplCompany.label} has its own mail send toggles (company override).</span>
                        {canUpdate && (
                            <UButton variant="white" cn="u_btn__filter u_ws-nowrap" title="Use global" disabled={tplSendSaving}
                                onClick={handle.tplResetSendToGlobal}>
                                Use global
                            </UButton>
                        )}
                    </div>
                )}
                {templates.mailType && templates.mailType.kind !== 'library' && templates.mailType.kind !== 'all' && (
                    <div className="u_color-font u_font-12 u_mb-10">
                        This mail has one template - edit it to change the subject and message. The client's amounts, tables and buttons are always added automatically.
                    </div>
                )}
                {tplCompany && (
                    <div className="u_color-font u_font-12 u_mb-10">
                        Showing <b>{tplCompany.label}</b>'s own templates plus the globals. Use <b>Customize</b> on a global mail to give this company its own version - its mails then use the company version; every other company keeps the global one.
                        To go back to the global template, use the red <b>delete</b> action on the company version - removing it makes that mail use the global template again.
                        For library mails (Payment Notices and the two Link Reminders), a company copy takes effect only after you pick it in that company's schedule on its Billing card.
                    </div>
                )}

                {templates.loading && <TSkeleton />}
                {!templates.loading && templates.error && (
                    <div className="u_flex u_align-center u_gap-10">
                        <div className="u_color-red u_font-12">{templates.error}</div>
                        <UButton variant="white" cn="u_ws-nowrap u_btn__filter" title="Retry" onClick={() => fetchTemplates()}>Retry</UButton>
                    </div>
                )}
                {!templates.loading && !templates.error && (
                    <>
                        <div className="u_table-resource u_table-resource-no-sticky u_table-bordered u_table-no-capitilized">
                            <table>
                                <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Template Name</th>
                                        {templates.mailType?.kind === 'all' && <th className="u_ws-nowrap">Mail Type</th>}
                                        {templates.mailType?.kind === 'all' && templates.mailSending && <th className="u_ws-nowrap">Sending</th>}
                                        {templates.mailType?.kind === 'library' && <th className="u_ws-nowrap">Tone</th>}
                                        <th>Mail Subject</th>
                                        <th>Description</th>
                                        <th>Internal Note</th>
                                        <th className="u_ws-nowrap">Last Updated</th>
                                        <th className="u_ws-nowrap">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visibleTplRows.map(row => {
                                        const rowIsLibrary = kindOf(row.module || tplModule) === 'library';
                                        const rowIsCompany = row.scope === 'COMPANY';
                                        const companyHasCopy = !!templates.rows.find(r => r.scope === 'COMPANY' && r.module === row.module);
                                        const canCustomize = !!tplCompany && canCreate && !rowIsCompany && (rowIsLibrary || !companyHasCopy);
                                        return (
                                        <tr key={row._id}>
                                            <td className="u_ws-initial u_text-bold">
                                                {row.name}
                                                {rowIsLibrary && row.isDefault && <span className="u_color-blue u_font-12 u_ml-5">Default</span>}
                                                {tplCompany && (
                                                    <UTags className="u_ib u_ml-5" showFullTitle
                                                        color={rowIsCompany ? COLOR.u_green : COLOR.u_icon_bg}
                                                        title={rowIsCompany ? 'Company' : 'Global'} />
                                                )}
                                            </td>
                                            {templates.mailType?.kind === 'all' && (
                                                <td className="u_ws-nowrap">
                                                    <UPopup params={{ className: "u_tooltip" }} desc={<span>{row.description || mailTypes.find(t => t.module === row.module)?.whenSent || ''}</span>}>
                                                        <span className="u_cp">{mailTypes.find(t => t.module === row.module)?.label || row.module}</span>
                                                    </UPopup>
                                                </td>
                                            )}
                                            {templates.mailType?.kind === 'all' && templates.mailSending && (
                                                <td className="u_ws-nowrap">
                                                    <UTags className="u_ib" showFullTitle
                                                        color={sendOffOf(row.module) ? COLOR.u_red : COLOR.u_green}
                                                        title={sendOffOf(row.module) ? 'OFF' : 'ON'} />
                                                </td>
                                            )}
                                            {templates.mailType?.kind === 'library' && (
                                                <td className="u_ws-nowrap">
                                                    <UTags className="u_ib" showFullTitle
                                                        color={{ 1: COLOR.u_blue, 2: COLOR.u_orange, 3: COLOR.u_red }[row.category || 1]}
                                                        title={MAIL_TEMPLATE_CATEGORY_LABEL[row.category || 1]} />
                                                </td>
                                            )}
                                            <td className="u_ws-initial">{cellText(row.subject)}</td>
                                            <td className="u_ws-initial u_font-12">{cellText(row.description || mailTypes.find(t => t.module === row.module)?.whenSent || '')}</td>
                                            <td className="u_ws-initial u_font-12">{cellText(row.note)}</td>
                                            <td className="u_ws-nowrap">{row.updatedAt ? setDate(row.updatedAt, 'ddd DD MMM, YYYY') : '-'}</td>
                                            <td className="u_ws-nowrap">
                                                <div className="u_flex u_align-center">
                                                    <UPopup params={{ className: "u_tooltip" }} desc={<span>Preview mail</span>}>
                                                        <span className="u_icon-rollover u_cp" onClick={() => handle.tplOpenView(row)}>
                                                            <Icon.Eye size={16} fill={COLOR.u_blue} />
                                                        </span>
                                                    </UPopup>
                                                    {canUpdate && (
                                                        <UPopup params={{ className: "u_tooltip" }} desc={<span>Edit</span>}>
                                                            <span className="u_icon-rollover u_cp u_ml-5" onClick={() => handle.tplOpenEdit(row)}>
                                                                <Icon.Edit size={16} fill={COLOR.u_blue} />
                                                            </span>
                                                        </UPopup>
                                                    )}
                                                    {canUpdate && templates.mailSending && (
                                                        <UPopup params={{ className: "u_tooltip" }} desc={<span>
                                                            {sendOffOf(row.module) ? 'Mail sending is OFF - click to turn it ON' : 'Mail sending is ON - click to turn it OFF'}
                                                            {tplCompany ? ` for ${tplCompany.label}` : ' for every company'}
                                                        </span>}>
                                                            <span className={`u_icon-rollover u_cp u_ml-5 ${tplSendSaving ? 'u_disable' : ''}`}
                                                                onClick={() => handle.tplToggleSend(row.module, !sendOffOf(row.module))}>
                                                                <Icon.Mail size={16} fill={sendOffOf(row.module) ? COLOR.u_red : COLOR.u_green} />
                                                            </span>
                                                        </UPopup>
                                                    )}
                                                    {canCustomize && (
                                                        <UPopup params={{ className: "u_tooltip" }} desc={<span>{rowIsLibrary ? 'Copy for this company' : 'Customize for this company'}</span>}>
                                                            <span className="u_icon-rollover u_cp u_ml-5" onClick={() => handle.tplOpenCustomize(row)}>
                                                                <Icon.Copy size={16} fill={COLOR.u_green} />
                                                            </span>
                                                        </UPopup>
                                                    )}
                                                    {canCreate && rowIsLibrary && !tplCompany && (
                                                        <UPopup params={{ className: "u_tooltip" }} desc={<span>Duplicate</span>}>
                                                            <span className="u_icon-rollover u_cp u_ml-5" onClick={() => handle.tplOpenDuplicate(row)}>
                                                                <Icon.Copy size={16} fill={COLOR.u_blue} />
                                                            </span>
                                                        </UPopup>
                                                    )}
                                                    {!row.isDefault && (rowIsCompany ? canUpdate : (canDelete && rowIsLibrary)) && (
                                                        <UPopup params={{ className: "u_tooltip" }} desc={<span>{rowIsCompany ? 'Remove company version (back to global)' : 'Delete'}</span>}>
                                                            <span className="u_icon-rollover u_cp u_ml-5" onClick={() => setTplDelete({ row, deleting: false, error: "" })}>
                                                                <Icon.Delete size={16} fill={COLOR.u_red} />
                                                            </span>
                                                        </UPopup>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        {!visibleTplRows.length && <UNoDataFound image="/images/no-data-found.svg" message="No templates to display" />}
                    </>
                )}
            </div>
            </>}

            </div>{/* /u_overflow-y-auto */}

            {tplModal && (
                <UModal open onClose={() => setTplModal(null)} maxWidth={860}
                    header={<h4>{tplModal.mode === 'create'
                        ? `${tplModal.isCustomize ? 'Customize' : 'New Template'} - ${modalTypeLabel}${tplModal.dbId && tplCompany ? ` (${tplCompany.label})` : ''}`
                        : `Edit: ${modalIsLibrary ? `Template${tplModal.isDefault ? ' (Default)' : ''}` : (modalTypeLabel)}${tplModal.scope === 'COMPANY' && tplCompany ? ` (${tplCompany.label})` : ''}`}</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={tplModal.saving} variant="white" type="Preview" onClick={handle.tplPreview} />
                        <UButton cn="u_maxw-140" disabled={tplModal.saving} loading={tplModal.saving} variant="blue"
                            type={tplModal.mode === 'create' ? 'Create' : 'Save'} onClick={handle.tplSave} />
                    </div>}>
                    <div className="u_p-20">
                        <div ref={setTplMenuPortalEl} />
                        {tplCompany && tplModal.mode === 'edit' && tplModal.scope !== 'COMPANY' && (
                            <div className="u_color-orange u_font-12 u_mb-10">
                                This is the GLOBAL template - saving changes it for EVERY company, not just {tplCompany.label}. To change it for this company only, close this and use Customize on the list instead.
                            </div>
                        )}
                        <div className="u_row">
                            <div className={`${modalIsLibrary ? 'u_col-4' : 'u_col-6'} u_mb-20`}>
                                <UInput label="Template name" asterisk hasError={false}>
                                    <input type="text" name="tplName" placeholder=" " className="u_login-input"
                                        value={tplModal.name} autoComplete="off"
                                        onChange={(e) => handle.tplField({ name: e.target.value })} />
                                </UInput>
                            </div>
                            <div className={`${modalIsLibrary ? 'u_col-4' : 'u_col-6'} u_mb-20`}>
                                <UInput label="Mail subject" asterisk hasError={false}>
                                    <input type="text" name="tplSubject" placeholder=" " className="u_login-input"
                                        value={tplModal.subject} autoComplete="off"
                                        onChange={(e) => handle.tplField({ subject: e.target.value })} />
                                </UInput>
                            </div>
                            {modalIsLibrary && (
                                <div className="u_col-4 u_mb-20">
                                    <UInput label="Tone" select
                                        selectValue={MAIL_TEMPLATE_CATEGORY_OPTIONS.find(o => o.value === (tplModal.category || 1))}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={MAIL_TEMPLATE_CATEGORY_OPTIONS}
                                            placeholder=" "
                                            name="tplCategory"
                                            value={MAIL_TEMPLATE_CATEGORY_OPTIONS.find(o => o.value === (tplModal.category || 1))}
                                            onChange={(e) => handle.tplField({ category: e?.value ?? 1 })}
                                            maxMenuHeight={160}
                                            menuPosition="fixed"
                                            menuPortalTarget={tplMenuPortalEl}
                                            styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999999 }) }}
                                        />
                                    </UInput>
                                    <div className="u_color-font u_font-12 u_mt-5">
                                        Tone tags the template (and drives the mail's look for invoice notices) - pick any tone for any day.
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="u_mb-15">
                            <div className="u_font-12 u_color-font u_mb-5">Click to insert a placeholder (you can also type these in the subject):</div>
                            <div className="u_flex u_flex-wrap u_gap-5">
                                {modalPlaceholders.map(p => (
                                    <UPopup key={p.key} params={{ className: "u_tooltip" }} desc={<span>{p.label}<br />Example: {p.sample}</span>}>
                                        <UTags className="u_ib u_cp" color={COLOR.u_blue} title={`{{${p.key}}}`} showFullTitle onClick={() => handle.tplInsertPlaceholder(p.key)} />
                                    </UPopup>
                                ))}
                            </div>
                        </div>

                        <div className="u_mb-15">
                            <UInput label="Description - when is this mail sent" hasError={false}>
                                <input type="text" name="tplDescription" placeholder=" " className="u_login-input"
                                    value={tplModal.description || ''} autoComplete="off"
                                    onChange={(e) => handle.tplField({ description: e.target.value })} />
                            </UInput>
                        </div>

                        <UInput label="Mail content (HTML)" asterisk textarea hasError={false}>
                            <textarea
                                ref={tplContentRef}
                                className="u_textarea u_textarea-six-rows"
                                name="tplContent"
                                placeholder=" "
                                value={tplModal.content}
                                onChange={(e) => handle.tplField({ content: e.target.value })}
                            />
                        </UInput>
                        <div className="u_color-font u_font-12 u_mt-5">
                            This is the message part of the mail. The branded header, amount summary and Pay Now button are always added around it automatically.
                        </div>

                        <div className="u_mt-15">
                            <UInput label="Internal note (change history, why it was edited)" textarea hasError={false}>
                                <textarea
                                    className="u_textarea"
                                    name="tplNote"
                                    placeholder=" "
                                    value={tplModal.note || ''}
                                    onChange={(e) => handle.tplField({ note: e.target.value })}
                                />
                            </UInput>
                            <div className="u_color-font u_font-12 u_mt-5">
                                Only admins see this note - it is never sent to the client.
                            </div>
                        </div>

                        {tplModal.error && <div className="u_color-red u_font-12 u_mt-10">{tplModal.error}</div>}

                        {tplModal.preview && !tplModal.preview.loading && (
                            <div className="u_mt-15">
                                <div className="u_flex u_align-center u_gap-10 u_mb-5">
                                    <div className="u_font-14 u_color-title"><b>Mail preview</b> <span className="u_font-12 u_color-font">(sample data - this is how the client will see it)</span></div>
                                    <UTags className="u_ib" showFullTitle
                                        color={modalIsLibrary
                                            ? ({ 1: COLOR.u_blue, 2: COLOR.u_orange, 3: COLOR.u_red }[tplModal.preview.category || 1])
                                            : COLOR.u_blue}
                                        title={modalIsLibrary
                                            ? (tplModal.preview.categoryLabel || MAIL_TEMPLATE_CATEGORY_LABEL[tplModal.preview.category || 1] || 'Notice')
                                            : (modalTypeLabel)} />
                                </div>
                                <div className="u_font-12 u_color-title u_mb-5"><b>Subject:</b> {tplModal.preview.subject}</div>
                                {(tplModal.preview.warnings || []).map((w, i) => (
                                    <div key={i} className="u_color-red u_font-12">{w}</div>
                                ))}
                                {tplModal.preview.mailHtml ? (
                                    <iframe
                                        title="Notice mail preview"
                                        srcDoc={tplModal.preview.mailHtml}
                                        sandbox=""
                                        scrolling="auto"
                                        className="u_mt-5"
                                        style={{ width: '100%', height: '500px', border: '1px solid #EBECF2', borderRadius: '3px', background: '#E5E5E5', display: 'block' }}
                                    />
                                ) : (
                                    <div className="u_mt-5 u_border-top u_border-bottom u_border-left u_border-right u_p-15">
                                        <div className="u_color-orange u_font-12 u_mb-10">
                                            Showing the message body only - the full mail preview needs the latest backend (restart the ADMIN service), or the mail frame failed to render.
                                        </div>
                                        <div dangerouslySetInnerHTML={{ __html: tplModal.preview.bodyHtml }} />
                                    </div>
                                )}
                            </div>
                        )}
                        {tplModal.preview?.loading && <div className="u_color-font u_font-12 u_mt-10">Building preview...</div>}
                    </div>
                </UModal>
            )}

            {tplView && (
                <UModal open onClose={() => setTplView(null)} maxWidth={860}
                    header={<h4>Mail Preview: {tplView.row?.name}</h4>} footer={''}>
                    <div className="u_p-20">
                        <div className="u_flex u_align-center u_gap-10 u_mb-5">
                            <UTags className="u_ib" showFullTitle color={COLOR.u_blue}
                                title={mailTypes.find(t => t.module === (tplView.row?.module || tplModule))?.label || 'Mail'} />
                            {kindOf(tplView.row?.module || tplModule) === 'library' && (
                                <UTags className="u_ib" showFullTitle
                                    color={{ 1: COLOR.u_blue, 2: COLOR.u_orange, 3: COLOR.u_red }[tplView.row?.category || 1]}
                                    title={MAIL_TEMPLATE_CATEGORY_LABEL[tplView.row?.category || 1]} />
                            )}
                        </div>
                        {(tplView.row?.description || mailTypes.find(t => t.module === (tplView.row?.module || tplModule))?.whenSent) && (
                            <div className="u_font-12 u_color-title u_mb-5"><b>When it is sent:</b> {tplView.row?.description || mailTypes.find(t => t.module === (tplView.row?.module || tplModule))?.whenSent}</div>
                        )}
                        {tplView.row?.note && (
                            <div className="u_font-12 u_color-font u_mb-10 u_ws-pre-line"><b>Internal note:</b> {tplView.row.note}</div>
                        )}
                        {tplView.loading && <div className="u_color-font u_font-12">Building preview...</div>}
                        {!tplView.loading && tplView.error && <div className="u_color-red u_font-12">{tplView.error}</div>}
                        {!tplView.loading && !tplView.error && tplView.data && (
                            <>
                                <div className="u_font-12 u_color-title u_mb-5"><b>Subject:</b> {tplView.data.subject}</div>
                                {tplView.data.mailHtml ? (
                                    <iframe
                                        title="Mail preview"
                                        srcDoc={tplView.data.mailHtml}
                                        sandbox=""
                                        scrolling="auto"
                                        className="u_mt-5"
                                        style={{ width: '100%', height: '520px', border: '1px solid #EBECF2', borderRadius: '3px', background: '#E5E5E5', display: 'block' }}
                                    />
                                ) : (
                                    <div className="u_mt-5 u_border-top u_border-bottom u_border-left u_border-right u_p-15" dangerouslySetInnerHTML={{ __html: tplView.data.bodyHtml }} />
                                )}
                            </>
                        )}
                    </div>
                </UModal>
            )}

            {tplSendConfirm && (
                <ConfirmationModal
                    open
                    header="Turn Off Mail Sending"
                    close={() => setTplSendConfirm(null)}
                    icon={<span className="u_icon u_red-bgicon u_m-auto"><Icon.Mail fill={COLOR.u_red} size={30} /></span>}
                    description={`This mail will STOP going out ${tplSendConfirm.scopeLabel}. Payment links, bars and blocking keep working - only this email stops until it is turned back on. Turn off`}
                    name={tplSendConfirm.label}
                    error={tplSendConfirm.error || ''}
                    confirmationButton={<button className="u_btn u_btn__lightblue" disabled={tplSendSaving} onClick={() => handle.tplDoToggleSend(tplSendConfirm.module, true)}>{tplSendSaving ? 'Saving...' : 'Turn OFF'}</button>}
                />
            )}

            {tplDelete && (
                <ConfirmationModal
                    open
                    header={tplDelete.row?.scope === 'COMPANY' ? "Remove Company Version" : "Delete Template"}
                    close={() => setTplDelete(null)}
                    icon={<span className="u_icon u_red-bgicon u_m-auto"><Icon.Delete fill={COLOR.u_red} size={30} /></span>}
                    description={tplDelete.row?.scope === 'COMPANY'
                        ? `This company's own version will be removed — this mail then uses the GLOBAL template again. Remove the company version`
                        : `Are you sure you want to delete the template`}
                    name={tplDelete.row?.name}
                    error={tplDelete.error || ''}
                    confirmationButton={<button className="u_btn u_btn__lightblue" disabled={tplDelete.deleting} onClick={handle.tplConfirmDelete}>{tplDelete.deleting ? (tplDelete.row?.scope === 'COMPANY' ? 'Removing...' : 'Deleting...') : (tplDelete.row?.scope === 'COMPANY' ? 'Remove' : 'Delete')}</button>}
                />
            )}

            <ChangeHistoryModal
                open={activity.open}
                title="Billing Change History"
                loading={activity.loading}
                emptyText={activity.error ? `${activity.error} - close and try again.` : "No changes recorded yet. Changes made from now on will show here."}
                events={activity.rows.map(row => ({
                    _id: row._id,
                    at: row.actionAt,
                    byInfo: row.actionByInfo,
                    changes: (row.changes || [])
                        .filter(change => !(change.field === 'reminderAfterDays' && (row.changes || []).some(c => c.field === 'walletReminderSchedule')))
                        .map(change => ({
                            label: WALLET_SETTING_FIELD_LABELS[change.field] || change.field,
                            from: change.field === 'billingMailRecipients' ? formatMailRecipients(change.from)
                                : change.field === 'disabledMailTypes' ? formatDisabledMailTypes(change.from)
                                    : change.field === 'tdsNotifyEmails' ? formatTdsNotifyEmails(change.from)
                                        : formatWalletSettingValue(change.from),
                            to: change.field === 'billingMailRecipients' ? formatMailRecipients(change.to)
                                : change.field === 'disabledMailTypes' ? formatDisabledMailTypes(change.to)
                                    : change.field === 'tdsNotifyEmails' ? formatTdsNotifyEmails(change.to)
                                        : formatWalletSettingValue(change.to),
                        })),
                }))}
                onClose={() => setActivity({ open: false, loading: false, rows: [] })}
            />
        </div>
    );
};

export default WalletBilling;
