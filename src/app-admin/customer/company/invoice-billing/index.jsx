import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import { useRouteMatch, useHistory } from "react-router-dom";
import Select from "react-select";
import Popup from 'reactjs-popup';
import SubHeader from "../../../../common/components/sub-header";
import FieldHelp from "../../../../common/components/field-help";
import UTags from "ubs-framework/v2/UTags";
import UButton from "ubs-framework/v2/UButton";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UInput from "ubs-framework/v2/UInput";
import UIcon from "ubs-framework/v2/UIcon";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import { notificationToast, numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import { COLOR } from 'ubs-framework/v2/common/constant';
import useUAC from "ubs-framework/v2/hooks/useUAC";
import * as Icon from 'ubs-icons';
import moment from 'moment';
import {
    walletSettingFetch,
    walletInvoiceTermPreview, walletInvoiceTermGenerate,
    walletInvoiceCatchupPreview, walletInvoiceCatchupGenerate,
    walletInvoiceOveragePreview, walletInvoiceOverageGenerate,
    walletSettingNotifyClient, walletDryRunInvoicesList,
} from "../../../../store/action/billing-wallet";
import TableNumberInput from "../../../../common/components/table-number-input";
import { OVERAGE_MODE, OVERAGE_FREQUENCY, TRUE_UP_WAIT, effectiveOverageMode, effectiveOverageFrequency, overageFrequencyName, nextOverageBlock } from "../../../config/wallet-billing";

const PROFORMA_STATUS_LABEL = { 1: 'Paid', 2: 'Unpaid', 3: 'Partially paid', 4: 'Cancelled' };
const PROFORMA_STATUS_COLOR = { 1: COLOR.u_green, 2: COLOR.u_orange, 3: COLOR.u_orange, 4: COLOR.u_red };
const TRUE_UP_HELD_TEXT = {
    [TRUE_UP_WAIT.COUNT_MISSING]: "no monthly billing count for this product in the term's first month",
    [TRUE_UP_WAIT.COUNT_ZERO]: "the monthly billing count of the term's first month is 0",
    [TRUE_UP_WAIT.COUNT_OVER_MAX]: "the monthly billing count of the term's first month is above the plan's maximum employees",
    [TRUE_UP_WAIT.NO_ESS]: "the monthly billing count of the term's first month is not above the plan's non-ESS employees",
};
const COUNT_MISSING_TEXT = "The monthly billing count of this term's first month is not written yet for this company";
const preStartWaitText = (months) => `No monthly billing count for ${months} (the plan's Last Billing From - To period) - the Billing Report could not be read for it, so the term invoice waits for the next daily run. Check the company Billing Report, or move Last Billing From past it.`;
const isWaitingForCount = (g) => g?.due === true && !g?.existingInvoice && (!!g?.trueUp?.waitReason || (g?.overage?.preStartHeldMonths || []).length > 0);
const waitReasonText = (g) => g?.trueUp?.waitReason
    ? `${COUNT_MISSING_TEXT} (${g.trueUp.countMonth || 'the month the term starts in'}) - the term invoice waits for the next daily run.`
    : preStartWaitText((g?.overage?.preStartHeldMonths || []).join(', '));
const termSkipReason = (r) => {
    const code = String(r?.code || '');
    if (code === 'SKIP count-missing') return `${COUNT_MISSING_TEXT} - the term invoice waits for the next daily run.`;
    if (code === 'SKIP pre-start-count-missing') return preStartWaitText(r.months || 'a month');
    if (code === 'SKIP window-count-pending') return "The employee count for the term that just ended is not written yet - the term invoice waits for the next daily run.";
    if (code === 'SKIP not-due') return `The term starting ${r.termStart ? moment(r.termStart).format('DD-MM-YYYY') : '-'} is not due yet - it is billed on the day after it starts.`;
    if (code.includes('already-paid') || code.includes('link-paid')) return "This term is already paid - nothing was sent.";
    if (code.includes('link-active')) return "The client already holds a live payment link for this term - nothing new was emailed. Use Resend in Payment Links.";
    return "An existing invoice already covers the current term.";
};

const OVERAGE_MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => {
    const m = moment().subtract(i + 1, 'months');
    return { value: m.format('YYYY-MM'), label: m.format('MMM YYYY'), month: m.month() + 1, year: m.year() };
});

const InvoiceBilling = () => {
    const dispatch = useDispatch();
    const history = useHistory();
    const { url } = useRouteMatch();
    const settingsUrl = url.replace(/\/billing\/wallet$/, '/billing/settings');
    const paymentLinksUrl = url.replace(/\/billing\/wallet$/, '/billing/payment-links');
    const _CD = useSelector((e) => e.auth.companyDetail);
    const _C_W = useUAC("companyOverview", "wallet");
    const _C_CSG = useUAC("companyOverview", "companySettinggeneral");
    const _P = Object.keys(_C_W || {}).length ? _C_W : _C_CSG;

    const dbId = _CD?._id;
    const dbIdRef = useRef(dbId);
    dbIdRef.current = dbId;

    const [setting, setSetting] = useState({ loading: true, error: "", data: null });
    const [termData, setTermData] = useState({ loading: true, error: "", data: null });
    const [catchupData, setCatchupData] = useState({ loading: true, error: "", data: null });
    const [overageMonth, setOverageMonth] = useState(OVERAGE_MONTH_OPTIONS[0]);
    const [overageData, setOverageData] = useState({ loading: false, error: "", data: null });
    const overageMonthRef = useRef(overageMonth?.value);
    overageMonthRef.current = overageMonth?.value;
    const [overageOverrides, setOverageOverrides] = useState({});
    const [overageRowsBase, setOverageRowsBase] = useState([]);
    const [overageAddedRows, setOverageAddedRows] = useState([]);
    const [overageAddPicker, setOverageAddPicker] = useState(false);
    const [overageCustomForm, setOverageCustomForm] = useState({ open: false, name: '', employees: '', price: '', error: '' });
    const [overageRemovedRows, setOverageRemovedRows] = useState([]);
    const overrideDebounceRef = useRef(null);

    const [dryRunInvoices, setDryRunInvoices] = useState({ loading: false, error: "", rows: [] });
    const [termModal, setTermModal] = useState({ open: false, generating: false, error: "" });
    const [catchupModal, setCatchupModal] = useState({ open: false, generating: false, error: "" });
    const [overageModal, setOverageModal] = useState({ open: false, generating: false, error: "" });
    const [sendModal, setSendModal] = useState({ open: false, sending: false, error: "" });
    const [overageMenuPortalEl, setOverageMenuPortalEl] = useState(null);

    const isFailed = (res) => res?.statusCode && res.statusCode !== 200;

    const fetchSetting = () => {
        const requestDbId = dbId;
        setSetting(s => ({ ...s, loading: true, error: "" }));
        dispatch(walletSettingFetch({ filter: { dbId: requestDbId } }, (res) => {
            if (String(requestDbId) !== String(dbIdRef.current)) return;
            if (isFailed(res)) {
                setSetting({ loading: false, error: res?.message ?? res?.error ?? "Could not load the billing settings", data: null });
                return;
            }
            setSetting({ loading: false, error: "", data: res?.result ?? res });
        }));
    };

    const fetchTermPreview = () => {
        const requestDbId = dbId;
        setTermData(t => ({ ...t, loading: true, error: "" }));
        dispatch(walletInvoiceTermPreview({ filter: { dbId: requestDbId } }, (res) => {
            if (String(requestDbId) !== String(dbIdRef.current)) return;
            if (isFailed(res)) {
                setTermData({ loading: false, error: res?.message ?? res?.error ?? "Could not load the term preview", data: null });
                return;
            }
            setTermData({ loading: false, error: "", data: res?.result ?? null });
        }));
    };

    const fetchCatchupPreview = (soft = false) => {
        const requestDbId = dbId;
        setCatchupData(d => soft ? { ...d, loading: true, error: "" } : { loading: true, error: "", data: null });
        dispatch(walletInvoiceCatchupPreview({ filter: { dbId: requestDbId } }, (res) => {
            if (String(requestDbId) !== String(dbIdRef.current)) return;
            if (isFailed(res)) {
                setCatchupData(d => ({ loading: false, error: res?.message ?? res?.error ?? "Could not load the catch-up preview", data: soft ? d.data : null }));
                return;
            }
            setCatchupData({ loading: false, error: "", data: res?.result ?? null });
        }));
    };

    const overrideRowsOf = (map) => Object.entries(map || {}).map(([key, v]) => {
        let row;
        if (key.startsWith('custom|')) {
            row = { kind: 'custom', name: key.slice('custom|'.length) };
        } else {
            const [kind, appName, addonKey] = key.split('|');
            row = { kind, appName };
            if (addonKey) row.addonKey = addonKey;
        }
        if (v?.employees !== undefined && v.employees !== '' && !isNaN(Number(v.employees))) row.employees = Math.max(0, Math.floor(Number(v.employees)));
        if (v?.price !== undefined && v.price !== '' && !isNaN(Number(v.price))) row.price = Math.max(0, Number(v.price));
        return row;
    }).filter(r => r.employees !== undefined || r.price !== undefined);

    const fetchOveragePreview = (soft = false, overridesMap = null) => {
        const requestDbId = dbId;
        const month = overageMonth;
        const rows = overrideRowsOf(overridesMap ?? overageOverrides);
        setOverageData(d => soft ? { ...d, loading: true, error: "" } : { loading: true, error: "", data: null });
        dispatch(walletInvoiceOveragePreview({ filter: { dbId: requestDbId }, month: month.month, year: month.year, ...(rows.length ? { overrides: rows } : {}) }, (res) => {
            if (String(requestDbId) !== String(dbIdRef.current)) return;
            if (month.value !== overageMonthRef.current) return;
            if (isFailed(res)) {
                setOverageData(d => ({ loading: false, error: res?.message ?? res?.error ?? "Could not load the overage preview", data: soft ? d.data : null }));
                return;
            }
            setOverageData({ loading: false, error: "", data: res?.result ?? null });
            if (!rows.length) setOverageRowsBase(res?.result?.monthRow?.extras || []);
        }));
    };

    const fetchDryRunInvoices = () => {
        const requestDbId = dbId;
        setDryRunInvoices(d => ({ ...d, loading: true, error: "" }));
        dispatch(walletDryRunInvoicesList({ filter: { dbId: requestDbId } }, (res) => {
            if (String(requestDbId) !== String(dbIdRef.current)) return;
            if (isFailed(res)) {
                setDryRunInvoices({ loading: false, error: res?.message ?? res?.error ?? "Could not load the test-mode invoices", rows: [] });
                return;
            }
            setDryRunInvoices({ loading: false, error: "", rows: res?.result ?? [] });
        }));
    };

    const refreshAll = () => {
        fetchSetting();
        fetchTermPreview();
        fetchCatchupPreview();
        fetchDryRunInvoices();
    };

    useEffect(() => {
        if (!dbId) return;
        refreshAll();
    }, [dbId]);

    useEffect(() => {
        if (!dbId || !overageModal.open || !overageMonth) return;
        if (overrideDebounceRef.current) clearTimeout(overrideDebounceRef.current);
        setOverageOverrides({});
        setOverageRowsBase([]);
        setOverageAddedRows([]);
        setOverageAddPicker(false);
        setOverageCustomForm({ open: false, name: '', employees: '', price: '', error: '' });
        setOverageRemovedRows([]);
        fetchOveragePreview(false, {});
    }, [dbId, overageModal.open, overageMonth?.value]);

    const doc = setting.data;
    const isDryRun = !!doc && doc.isInvoiceBaseBilling === true && doc.invoiceBaseDryRun === true;
    const dryRunDays = isDryRun && doc.invoiceBaseDryRunSince ? Math.max(0, moment().diff(moment(doc.invoiceBaseDryRunSince), 'days')) : null;
    const dryRunStale = dryRunDays !== null && dryRunDays > 90;
    const catchupPending = !!doc && doc.invoiceBaseCatchupDone !== true;
    const catchupInvoiceStatus = catchupData.data?.existingInvoice?.status;
    const catchupResumable = catchupInvoiceStatus === 2;
    const catchupCancelled = catchupInvoiceStatus === 4;
    const showCatchupSection = !setting.loading && !catchupData.loading &&
        (catchupPending || catchupResumable || catchupCancelled || !!catchupData.error);

    const overageInvoiceStatus = overageData.data?.existingInvoice?.status;
    const overageResumable = overageInvoiceStatus === 2;
    const overageCancelled = overageInvoiceStatus === 4;
    const overageBlockMonths = overageData.data?.block?.months || [];
    const overageIsBlock = overageBlockMonths.length > 1;
    const overageBlockReason = (overageData.data && !overageData.data.existingInvoice) ? (
        !overageData.data.catchupDone ? 'Complete the pending catch-up first - until then every completed month still belongs to the catch-up window.'
            : !overageData.data.monthCompleted ? (overageIsBlock
                ? `This month belongs to the ${overageData.data.block.label} block, which is still running - a block is billed once all its months are complete.`
                : 'This month is still running - only a completed month can be overage-billed.')
                : !overageData.data.monthEligible
                    ? `This month is before the Billing Start Date${overageData.data.startDate ? ` (${moment(overageData.data.startDate).format('DD-MM-YYYY')})` : ''} - it was billed outside Superworks.`
                    : overageData.data.catchupCovered ? (
                        overageData.data.catchupCovered.coveredBy === 'billed'
                            ? `This month was billed by catch-up invoice ${overageData.data.catchupCovered.invoiceNumber || ''} - overage does not apply to it.`
                            : `This month falls in the window reviewed by catch-up invoice ${overageData.data.catchupCovered.invoiceNumber || ''} - it had no extra charges at that review, so overage does not re-bill it.`
                    )
                        : (overageData.data.snapshotStatus === 'no-snapshot' && !overageIsBlock) ? 'No employee-count snapshot exists for this month - ask ops to recompute the monthly count first.'
                            : null
    ) : null;
    const overageActionable = !overageCancelled && (overageResumable ||
        (!overageBlockReason && !overageData.data?.existingInvoice && overageData.data?.hasCharges === true));

    const overageRowKeyOf = (r) => r.kind === 'custom'
        ? `custom|${r.name || ''}`
        : `${r.kind}|${r.appName}|${r.addonKey || ''}`;
    const overageRowLabelOf = (r) => r.kind === 'custom'
        ? `${r.name} (custom)`
        : r.kind === 'addon'
            ? `${(r.appName || '').toUpperCase()} — ${r.name}`
            : (r.name || r.appName || '-').toUpperCase();
    const overageServerRows = overageData.data?.monthRow?.extras || [];
    const overageHasOverrides = Object.keys(overageOverrides).length > 0;
    const overageAnchorRows = [
        ...((overageHasOverrides && overageRowsBase.length) ? overageRowsBase : overageServerRows),
    ];
    for (const added of overageAddedRows) {
        if (!overageAnchorRows.some(r => overageRowKeyOf(r) === overageRowKeyOf(added))) {
            overageAnchorRows.push({ ...added, employees: 0, amount: 0, isAdded: true });
        }
    }
    const overageDisplayRows = overageAnchorRows
        .map(r => {
            const server = overageServerRows.find(s => overageRowKeyOf(s) === overageRowKeyOf(r));
            return server ? { ...server, isAdded: r.isAdded === true } : r;
        })
        .filter(r => !overageRemovedRows.some(x => overageRowKeyOf(x) === overageRowKeyOf(r)));
    const overageOverrideEditable = !overageIsBlock && !overageData.data?.existingInvoice && !overageBlockReason && !overageModal.generating;
    const overageAddableItems = (overageData.data?.availableItems || [])
        .filter(item => !overageDisplayRows.some(r => overageRowKeyOf(r) === overageRowKeyOf(item)));
    const overageTax = overageData.data?.tax;
    const overageTaxLabel = overageTax?.isIndia
        ? (overageTax.isGujarat
            ? `CGST ${overageTax.cgstPercent}% + SGST ${overageTax.sgstPercent}%`
            : `IGST ${overageTax.igstPercent}%`)
        : null;

    const overageMode = effectiveOverageMode(doc?.invoiceBaseOverageMode);
    const overageFrequency = effectiveOverageFrequency(doc?.invoiceBaseOverageFrequency);
    const isWithTerm = overageMode === OVERAGE_MODE.WITH_TERM;
    const isMonthlyOverage = overageFrequency === OVERAGE_FREQUENCY.MONTHLY;
    const nextBlock = nextOverageBlock(doc?.invoiceBaseAnchorDate, overageFrequency);
    const nextTermStart = (termData.data?.groups || []).filter(g => !g.existingInvoice).map(g => moment(g.termStart)).sort((a, b) => a - b)[0] || null;
    const overageAutoSendCompany = typeof doc?.overageAutoSend === 'boolean' ? doc.overageAutoSend : null;

    const currency = termData.data?.currency || catchupData.data?.currency || 'INR';
    const money = (v) => numberWithComaToFixed(v ?? 0, currency);
    const groups = termData.data?.groups || [];

    const handle = {
        generateTermConfirm: () => {
            setTermModal(m => ({ ...m, generating: true, error: "" }));
            dispatch(walletInvoiceTermGenerate({ filter: { dbId } }, (res) => {
                if (isFailed(res)) {
                    setTermModal(m => ({ ...m, generating: false, error: res?.message ?? res?.error ?? "Could not generate the term invoice" }));
                    fetchTermPreview();
                    return;
                }
                setTermModal({ open: false, generating: false, error: "" });
                const results = res?.result?.results || [];
                const made = results.filter(r => String(r.code || '').startsWith('GENERATED'));
                const skipped = results.filter(r => String(r.code || '').startsWith('SKIP'));
                const failed = results.filter(r => r.code === 'ERROR');
                if (made.length) {
                    notificationToast("success", "Term invoice processed", made.map(r => {
                        const number = r.invoiceNumber || 'The term invoice';
                        if (r.code === 'GENERATED zero-amount') return `${number} came to zero — no payment link is needed.`;
                        if (r.mailSent === false || r.code === 'GENERATED mail-pending') return `${number} was generated but the email could not be sent — use Send on its link in Payment Links.`;
                        if (r.code === 'GENERATED undeliverable') return `${number} was generated but the client has no reachable billing email — add one and resend.`;
                        return `${number} generated — payment link emailed to ${(r.sentTo || []).join(', ') || 'the client'}.`;
                    }).join(' '));
                }
                if (!made.length && skipped.length) {
                    notificationToast("warning", "Nothing generated", [...new Set(skipped.map(termSkipReason))].join(' '));
                }
                if (failed.length) {
                    notificationToast("error", "Term generation failed", failed.map(r => r.error || 'error').join('; '));
                }
                refreshAll();
            }));
        },
        generateCatchupConfirm: () => {
            setCatchupModal(m => ({ ...m, generating: true, error: "" }));
            const expectedTotal = catchupData.data?.existingInvoice
                ? Number(catchupData.data.existingInvoice.netPayable || 0)
                : Number(catchupData.data?.estimatedTotal || 0);
            dispatch(walletInvoiceCatchupGenerate({ filter: { dbId }, expectedTotal }, (res) => {
                if (isFailed(res)) {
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
                    notificationToast("warning", "Invoice generated", `Catch-up invoice ${out.invoiceNumber} was generated but the email could not be sent — use Send on its link below.`);
                } else if (out.code === 'SKIP link-active') {
                    notificationToast("warning", "Already sent", "The client already holds this payment link — nothing new was emailed. Use Resend on its link below.");
                } else if (out.code === 'SKIP link-paid' || out.code === 'SKIP already-paid') {
                    notificationToast("success", "Already paid", `Catch-up invoice ${out.invoiceNumber || ''} is already paid — nothing was sent.`);
                } else if (out.code === 'GENERATED zero-amount') {
                    notificationToast("success", "Catch-up complete", `Invoice ${out.invoiceNumber || ''} came to zero — no payment link is needed.`);
                } else {
                    notificationToast("success", "Catch-up processed", out.invoiceNumber ? `Invoice ${out.invoiceNumber} processed.` : 'Done.');
                }
                refreshAll();
            }));
        },
        changeOverageOverride: (extra, field, value) => {
            const key = overageRowKeyOf(extra);
            setOverageOverrides(prev => {
                const next = { ...prev, [key]: { ...prev[key], [field]: value } };
                if (overrideDebounceRef.current) clearTimeout(overrideDebounceRef.current);
                overrideDebounceRef.current = setTimeout(() => fetchOveragePreview(true, next), 600);
                return next;
            });
        },
        resetOverageOverrides: () => {
            if (overrideDebounceRef.current) clearTimeout(overrideDebounceRef.current);
            setOverageOverrides({});
            setOverageAddedRows([]);
            setOverageAddPicker(false);
            setOverageCustomForm({ open: false, name: '', employees: '', price: '', error: '' });
            setOverageRemovedRows([]);
            fetchOveragePreview(true, {});
        },
        addOverageCustom: () => {
            const name = String(overageCustomForm.name || '').trim().replace(/\|/g, '');
            const employees = Math.max(0, Math.floor(Number(overageCustomForm.employees)) || 0);
            const price = Math.max(0, Number(overageCustomForm.price) || 0);
            if (!name || employees <= 0 || price <= 0) {
                setOverageCustomForm(f => ({ ...f, error: 'Name, quantity (above 0) and price (above 0) are all required.' }));
                return;
            }
            const key = `custom|${name}`;
            if (overageDisplayRows.some(r => overageRowKeyOf(r) === key)) {
                setOverageCustomForm(f => ({ ...f, error: 'A line with this name already exists — use a different name.' }));
                return;
            }
            setOverageAddedRows(rows => [...rows, { kind: 'custom', name, price }]);
            setOverageCustomForm({ open: false, name: '', employees: '', price: '', error: '' });
            setOverageOverrides(prev => {
                const next = { ...prev, [key]: { employees: String(employees), price: String(price) } };
                if (overrideDebounceRef.current) clearTimeout(overrideDebounceRef.current);
                overrideDebounceRef.current = setTimeout(() => fetchOveragePreview(true, next), 300);
                return next;
            });
        },
        addOverageItem: (item) => {
            if (!item) return;
            setOverageAddPicker(false);
            setOverageAddedRows(rows => rows.some(r => `${r.kind}|${r.appName}|${r.addonKey || ''}` === `${item.kind}|${item.appName}|${item.addonKey || ''}`)
                ? rows
                : [...rows, { kind: item.kind, appName: item.appName, ...(item.addonKey ? { addonKey: item.addonKey } : {}), name: item.name, price: item.price }]);
        },
        removeOverageItem: (row) => {
            const key = overageRowKeyOf(row);
            if (row.isAdded === true) {
                setOverageAddedRows(rows => rows.filter(r => overageRowKeyOf(r) !== key));
                setOverageOverrides(prev => {
                    if (!(key in prev)) return prev;
                    const next = { ...prev };
                    delete next[key];
                    if (overrideDebounceRef.current) clearTimeout(overrideDebounceRef.current);
                    overrideDebounceRef.current = setTimeout(() => fetchOveragePreview(true, next), 300);
                    return next;
                });
                return;
            }
            setOverageRemovedRows(rows => rows.some(r => overageRowKeyOf(r) === key) ? rows : [...rows, row]);
            setOverageOverrides(prev => {
                const next = { ...prev, [key]: { ...prev[key], employees: '0' } };
                if (overrideDebounceRef.current) clearTimeout(overrideDebounceRef.current);
                overrideDebounceRef.current = setTimeout(() => fetchOveragePreview(true, next), 300);
                return next;
            });
        },
        undoRemoveOverageItem: (row) => {
            const key = overageRowKeyOf(row);
            setOverageRemovedRows(rows => rows.filter(r => overageRowKeyOf(r) !== key));
            setOverageOverrides(prev => {
                const next = { ...prev };
                delete next[key];
                if (overrideDebounceRef.current) clearTimeout(overrideDebounceRef.current);
                overrideDebounceRef.current = setTimeout(() => fetchOveragePreview(true, next), 300);
                return next;
            });
        },
        generateOverageConfirm: () => {
            setOverageModal(m => ({ ...m, generating: true, error: "" }));
            const expectedTotal = overageData.data?.existingInvoice
                ? Number(overageData.data.existingInvoice.netPayable || 0)
                : Number(overageData.data?.estimatedTotal || 0);
            const overrideRows = overrideRowsOf(overageOverrides);
            dispatch(walletInvoiceOverageGenerate({ filter: { dbId }, month: overageMonth.month, year: overageMonth.year, expectedTotal, ...(overrideRows.length ? { overrides: overrideRows } : {}) }, (res) => {
                if (isFailed(res)) {
                    setOverageModal(m => ({ ...m, generating: false, error: res?.message ?? res?.error ?? "Could not generate the overage invoice" }));
                    fetchOveragePreview(true);
                    return;
                }
                setOverageModal({ open: false, generating: false, error: "" });
                const out = res?.result ?? {};
                if (out.code === 'NO_CHARGES') {
                    notificationToast("success", "No overage", `No employees over the paid minimum in ${overageMonth.label} — no invoice is needed.`);
                } else if (out.code === 'GENERATED') {
                    notificationToast("success", "Invoice generated", `Overage invoice ${out.invoiceNumber} generated — payment link emailed to ${(out.sentTo || []).join(', ') || 'the client'}.`);
                } else if (out.code === 'GENERATED mail-pending') {
                    notificationToast("warning", "Invoice generated", `Overage invoice ${out.invoiceNumber} was generated but the email could not be sent — use Send on its link below.`);
                } else if (out.code === 'SKIP link-active') {
                    notificationToast("warning", "Already sent", "The client already holds this payment link — nothing new was emailed. Use Resend on its link below.");
                } else if (out.code === 'SKIP link-paid' || out.code === 'SKIP already-paid') {
                    notificationToast("success", "Already paid", `Overage invoice ${out.invoiceNumber || ''} is already paid — nothing was sent.`);
                } else if (out.code === 'GENERATED zero-amount') {
                    notificationToast("success", "No overage", `Invoice ${out.invoiceNumber || ''} came to zero — no payment link is needed.`);
                } else {
                    notificationToast("success", "Overage processed", out.invoiceNumber ? `Invoice ${out.invoiceNumber} processed.` : 'Done.');
                }
                refreshAll();
            }));
        },
        sendDetailsConfirm: () => {
            setSendModal(m => ({ ...m, sending: true, error: "" }));
            dispatch(walletSettingNotifyClient({ filter: { dbId } }, (res) => {
                if (isFailed(res)) {
                    setSendModal(m => ({ ...m, sending: false, error: res?.message ?? res?.error ?? "Could not send the billing details email" }));
                    return;
                }
                setSendModal({ open: false, sending: false, error: "" });
                const sentTo = res?.sentTo ?? res?.result?.sentTo ?? [];
                notificationToast("success", "Email sent", `Billing details emailed to ${sentTo.join(', ') || 'the client'}`);
            }));
        },
    };

    const pageError = setting.error || termData.error;

    const kpiCard = (icon, iconColor, value, label, subLines = []) => (
        <div className="u_flex-1-0">
            <div className="u_details-inner">
                <div className="u_flex">
                    <UIcon color={iconColor} thumb={48} icon={icon} />
                    <div className="u_dashboard-text u_pl-15">
                        <p className="u_one-line">{value}</p>
                        <span>{label}</span>
                    </div>
                </div>
                {subLines.length > 0 && (
                    <ul className="u_details-text">
                        {subLines.map((line, i) => <li key={i}>{line.label}:<span>{line.value}</span></li>)}
                    </ul>
                )}
            </div>
        </div>
    );

    const sectionBand = (title, desc, right = null) => (
        <div className="u_content-subheader u_p-20">
            <div className="u_flex u_align-center">
                <h5>{title}</h5>
                {desc && <FieldHelp className="u_ml-10" desc={desc} />}
            </div>
            {right}
        </div>
    );

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters u_bt-light">
                    <div className="u_flex u_align-center u_gap-10">
                        <SubHeader text="Invoice Billing" />
                        <UTags className='u_ib' color={COLOR.u_green} title="Invoice-Based Billing" />
                        {!setting.loading && isDryRun && <UTags className='u_ib' color={dryRunStale ? COLOR.u_red : COLOR.u_orange} title="Test Mode" />}
                        {!setting.loading && catchupPending && <UTags className='u_ib' color={COLOR.u_orange} title="Catch-up Pending" />}
                    </div>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end u_gap-15">
                            {_P?.update && <UButton variant="blue" cn="u_ws-nowrap u_btn__filter" title="Term Invoice" onClick={() => setTermModal({ open: true, generating: false, error: "" })}>
                                <span className="u_flex u_align-center"><Icon.Plus size={13} fill={COLOR.u_white} /><span className="u_ml-5">Term Invoice</span></span>
                            </UButton>}
                            {_P?.update && (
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
                                    {(close) => (
                                        <div className="u_action-menu u_mt-5">
                                            <div className={`u_action-menu-item${isDryRun ? ' u_disabled' : ''}`} onClick={() => { if (isDryRun) return; close(); setSendModal({ open: true, sending: false, error: "" }); }}>
                                                <p className="u_font-14 u_color-title">Send Billing Details</p>
                                                <p className="u_font-12 u_color-font u_pt-2">{isDryRun ? 'Test mode — this email describes the test billing setup, so it is not sent' : 'Email the current billing details to the client'}</p>
                                            </div>
                                            <div className="u_action-menu-item" onClick={() => { close(); history.push(settingsUrl); }}>
                                                <p className="u_font-14 u_color-title">Billing Settings</p>
                                                <p className="u_font-12 u_color-font u_pt-2">Method, schedules and month-wise charge reviews</p>
                                            </div>
                                            <div className="u_action-menu-item" onClick={() => { close(); history.push(paymentLinksUrl); }}>
                                                <p className="u_font-14 u_color-title">Payment Links</p>
                                                <p className="u_font-12 u_color-font u_pt-2">Full history — paid, expired and cancelled links too</p>
                                            </div>
                                        </div>
                                    )}
                                </Popup>
                            )}
                        </div>
                    </div>
                </div>

                <UCustomScrollBar>
                    <div className="u_m-20">
                        {isDryRun && (
                            <div className={`u_flex u_align-center u_content-between u_gap-10 ${dryRunStale ? 'u_bg-red-1' : 'u_bg-orange-1'} u_radius-4 u_p-10 u_mb-15`}>
                                <p className="u_font-12 u_fw-600 u_color-title">
                                    TEST MODE — invoices generated from now on are test invoices: no payment link, no mail, never shown to the client. Billing raised before test mode keeps running normally.
                                    {doc?.invoiceBaseDryRunSince ? ` Test mode since ${moment(doc.invoiceBaseDryRunSince).format('DD-MM-YYYY')} (${dryRunDays} day${dryRunDays === 1 ? '' : 's'})${dryRunStale ? ' — review is overdue, go live or extend deliberately' : ''}.` : ''}
                                </p>
                                {_P?.update && <UButton cn="u_maxw-120 u_ws-nowrap" variant="white" type="Go Live" onClick={() => history.push(settingsUrl)} />}
                            </div>
                        )}
                        {pageError && (
                            <div className="u_flex u_align-center u_content-between u_bg-red-1 u_radius-4 u_p-10 u_mb-15">
                                <p className="u_font-12 u_fw-600 u_color-red">{pageError}</p>
                                <UButton cn="u_maxw-100" variant="white" type="Retry" onClick={refreshAll} />
                            </div>
                        )}

                        <div className="u_details u_details--compact u_flex u_gap-15 u_mb-20">
                            {kpiCard(<Icon.Calendar size={20} fill={COLOR.u_blue} />, COLOR.u_blue,
                                doc?.invoiceBaseAnchorDate ? moment(doc.invoiceBaseAnchorDate).format('DD-MM-YYYY') : '-',
                                'Billing Start Date')}
                            {kpiCard(<Icon.Billable size={20} fill={COLOR.u_orange} />, COLOR.u_orange,
                                doc?.lastInvoiceDate ? moment(doc.lastInvoiceDate).format('DD-MM-YYYY') : '-',
                                'Last Invoice')}
                            {kpiCard(<Icon.Rupees size={20} fill={COLOR.u_green} />, COLOR.u_green,
                                doc?.lastPaymentDate ? moment(doc.lastPaymentDate).format('DD-MM-YYYY') : '-',
                                'Last Payment',
                                doc?.lastPaymentAmount != null ? [{ label: 'Amount', value: money(doc.lastPaymentAmount) }] : [])}
                            {isWithTerm
                                ? kpiCard(<Icon.Clock size={20} fill={COLOR.u_purple} />, COLOR.u_purple,
                                    nextTermStart ? nextTermStart.format('DD-MM-YYYY') : '-',
                                    'Next Overage Run',
                                    [{ label: 'Bills', value: 'On the term invoice' }])
                                : kpiCard(<Icon.Clock size={20} fill={COLOR.u_purple} />, COLOR.u_purple,
                                    nextBlock ? nextBlock.runDate.format('DD-MM-YYYY') : '-',
                                    'Next Overage Run',
                                    [{ label: 'Bills', value: nextBlock ? nextBlock.label : '-' }])}
                        </div>

                        {isWithTerm ? sectionBand('Overage', <span>
                            Employees above the count each term invoice billed are billed at the plan's regular monthly rate on the next term invoice. <br />
                            The term invoice is raised on the day after the next term starts and carries one line per product and add-on for the months of the term that just ended.
                        </span>,
                            <span className="u_font-12 u_color-font u_ws-nowrap">Billed on the term invoice</span>
                        ) : sectionBand(`Overage (${overageFrequencyName(overageFrequency)})`, <span>
                            Employees above the count the term invoice billed, in a completed month, are billed at the plan's regular monthly rate - product-wise and add-on-wise. <br />
                            {isMonthlyOverage
                                ? 'This runs automatically on the 1st of every month for the previous month.'
                                : `Months are grouped in blocks of ${overageFrequency} from the Billing Start Date; each block is invoiced on the 1st after it ends, one row per month.`} <br />
                            Open Review &amp; Generate to check any month, adjust its line items, or bill/resend one the automatic run skipped. Nothing is charged until you confirm inside the popup.
                        </span>,
                            <span className="u_font-12 u_color-font u_ws-nowrap">{isMonthlyOverage ? 'Auto-invoices on the 1st of every month' : `Auto-invoices every ${overageFrequency} months`}</span>
                        )}
                        <div className="u_px-20 u_py-15">
                            {isWithTerm ? (
                                <p className="u_font-12 u_color-font u_mb-10">
                                    No separate overage invoice is created for this company. The overage of each finished term is added to the next term invoice - see Current Term below.
                                </p>
                            ) : (<React.Fragment>
                            <p className="u_font-12 u_color-font u_mb-10">
                                {isMonthlyOverage
                                    ? 'Employees above the count the term invoice billed are billed automatically on the 1st of every month for the previous month.'
                                    : `Employees above the count the term invoice billed are billed automatically every ${overageFrequency} months, on the 1st after each block of months ends.`}
                            </p>
                            <p className="u_font-12 u_color-font u_mb-10">
                                Use <span className="u_color-title">Review &amp; Generate</span> to see any month's extra-employee charges, adjust its line items, bill a month the automatic run missed, or resend an unpaid overage invoice's payment link.
                            </p>
                            <p className="u_font-12 u_color-font u_mb-10">
                                {overageAutoSendCompany === null
                                    ? 'Invoice emails follow the global auto-send setting.'
                                    : overageAutoSendCompany
                                        ? 'Invoice emails are sent automatically for this company.'
                                        : 'Auto-send is OFF for this company — overage invoices are created WITHOUT emailing; send their links from Billing > Payment Links.'}
                            </p>
                            {_P?.update && (
                                <div className="u_flex u_align-center u_gap-10">
                                    <UButton cn="u_maxw-220 u_ws-nowrap" variant="blue" type="Review & Generate"
                                        disabled={setting.loading || catchupPending}
                                        onClick={() => setOverageModal({ open: true, generating: false, error: "" })} />
                                    {catchupPending && (
                                        <span className="u_font-12 u_color-font">Available after the pending catch-up (shown below) is settled.</span>
                                    )}
                                </div>
                            )}
                            </React.Fragment>)}
                        </div>

                        {isWithTerm ? sectionBand('Current Term', <span>
                            Every term is billed at the monthly billing count of its first month when the invoice is generated, plus the overage of the term that just ended. <br />
                            The invoice and Razorpay payment link are created from the day after the term starts. <br />
                            "Due" terms are invoiced on the next daily run, or right now with the Term Invoice button above.
                        </span>,
                            <span className="u_font-12 u_color-font">Invoices auto-generate the day after each term starts</span>
                        ) : sectionBand('Current Term', <span>
                            Every term is billed at the monthly billing count of its first month when the invoice is generated - the invoice and Razorpay payment link are created from the day after the term starts. <br />
                            Employees above the minimum are never part of the term invoice; Overage bills them separately. <br />
                            "Due" terms are invoiced on the next daily run, or right now with the Term Invoice button above.
                        </span>,
                            <span className="u_font-12 u_color-font">Invoices auto-generate the day after each term starts</span>
                        )}
                        <div className="u_px-20 u_py-15">
                        <p className="u_font-12 u_color-font u_mb-10">
                            {isWithTerm
                                ? "Every term invoice carries the monthly billing count of the new term's first month (never below the plan minimum) and one additional line per product and add-on for the months of the term that just ended, above the count that term billed. The first invoice also bills the plan's Last Billing From - To period above its Last Invoice Employees."
                                : "Every term is billed at the monthly billing count of its first month, never below the plan minimum. Employees above that count during the term are billed separately by Overage. The first invoice also bills the plan's Last Billing From - To period above its Last Invoice Employees."}
                        </p>
                        {termData.loading ? <TSkeleton /> : groups.length ? (
                            <div className="u_table-resource u_table-resource-no-sticky u_table-bordered u_table-no-capitilized u_mb-10">
                                <table>
                                    <thead className="u_table-resource-header">
                                        <tr>
                                            <th>Product</th>
                                            <th className="u_ws-nowrap">Employees</th>
                                            <th className="u_ws-nowrap">Price per Employee / Month ({currency})</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {groups.map((g, gi) => {
                                            const plans = (g.plans || []).length ? g.plans : [{ _id: `empty-${gi}`, appName: '-', minEmployee: '-', price: null }];
                                            return (
                                                <React.Fragment key={gi}>
                                                    <tr>
                                                        <td colSpan={3} className="u_bg-blue-1">
                                                            <div className="u_flex u_align-center u_content-between u_flex-wrap u_gap-10">
                                                                <span className="u_text-bold u_color-title u_ws-nowrap">
                                                                    {moment(g.termStart).format('DD-MM-YYYY')} &rarr; {moment(g.termEnd).format('DD-MM-YYYY')}
                                                                    <span className="u_color-font u_fw-500"> · {g.months} month{g.months === 1 ? '' : 's'}</span>
                                                                </span>
                                                                <span className="u_flex u_align-center u_gap-10 u_ws-nowrap">
                                                                    <span className="u_color-font">Term Total: <span className="u_text-bold u_color-title">{isWaitingForCount(g) ? '-' : money(g.quote?.estimatedTotal ?? g.quote?.total ?? 0)}</span></span>
                                                                    {g.existingInvoice ? (
                                                                        <React.Fragment>
                                                                            <span className="u_color-title">{g.existingInvoice.invoiceNumber}</span>
                                                                            <UTags className="u_ib" color={PROFORMA_STATUS_COLOR[g.existingInvoice.status] || COLOR.u_font}
                                                                                title={PROFORMA_STATUS_LABEL[g.existingInvoice.status] || '-'} />
                                                                        </React.Fragment>
                                                                    ) : isWaitingForCount(g) ? (
                                                                        <UTags className="u_ib" color={COLOR.u_orange} title="Waiting for count" />
                                                                    ) : g.due ? (
                                                                        <UTags className="u_ib" color={COLOR.u_orange} title="Due" />
                                                                    ) : (
                                                                        <UTags className="u_ib" color={COLOR.u_font} title="Not due yet" />
                                                                    )}
                                                                </span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                    {plans.map((p) => (
                                                        <tr key={`${gi}-${String(p._id)}`}>
                                                            <td className="u_text-bold">{(p.name || p.appName || '-').toUpperCase()}</td>
                                                            <td>{isWaitingForCount(g) ? '-' : (p.minEmployee ?? '-')}</td>
                                                            <td>{p.price != null ? money(p.price) : '-'}</td>
                                                        </tr>
                                                    ))}
                                                    {isWaitingForCount(g) ? (
                                                        <tr key={`${gi}-trueup-wait`}>
                                                            <td colSpan={3} className="u_color-orange">{waitReasonText(g)}</td>
                                                        </tr>
                                                    ) : (g.trueUp?.kept || []).length > 0 && (
                                                        <tr key={`${gi}-trueup-kept`}>
                                                            <td colSpan={3} className="u_color-font">{g.trueUp.kept.map(app => ((g.plans || []).find(p => p.appName === app)?.name || app).toUpperCase()).join(', ')}: months of this term were already billed for overage, so this term keeps the employee count they were billed above.</td>
                                                        </tr>
                                                    )}
                                                    {!isWaitingForCount(g) && (g.trueUp?.held || []).map((h) => (
                                                        <tr key={`${gi}-trueup-held-${h.appName}`}>
                                                            <td colSpan={3} className="u_color-orange">{((g.plans || []).find(p => p.appName === h.appName)?.name || h.appName).toUpperCase()}: {TRUE_UP_HELD_TEXT[h.reason] || TRUE_UP_HELD_TEXT[TRUE_UP_WAIT.COUNT_MISSING]} - billed at its plan minimum on this term. Check the employee count or the plan.</td>
                                                        </tr>
                                                    ))}
                                                    {(g.overage?.lines || []).map((line, li) => (
                                                        <tr key={`${gi}-overage-${li}`}>
                                                            <td className="u_text-bold">{line.name}{line.addonName ? ` - ${line.addonName}` : ''}</td>
                                                            <td>{line.employees} employee-months</td>
                                                            <td>{money(line.price)}</td>
                                                        </tr>
                                                    ))}
                                                    {g.overage && !(g.overage.lines || []).length && (
                                                        <tr key={`${gi}-overage-none`}>
                                                            <td colSpan={3} className="u_color-font">No employees above the minimum{g.overage.monthsLabel ? ` for ${g.overage.monthsLabel}` : ''} - nothing extra on this invoice.</td>
                                                        </tr>
                                                    )}
                                                    {(g.overage?.heldMonths || []).length > 0 && (
                                                        <tr key={`${gi}-overage-held`}>
                                                            <td colSpan={3} className="u_color-orange">No employee count yet for {g.overage.heldMonths.join(', ')} - not on this invoice; it moves to the next term invoice once the count exists.</td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="u_p-10 u_bg-orange-1 u_radius-4 u_mb-10">
                                <p className="u_font-12 u_color-font">{termData.error ? `${termData.error} — this is a load failure, not a confirmation that the company has no plan.` : 'No active product plans — set one on the Org Plan tab first. Without a plan there is nothing to bill.'}</p>
                            </div>
                        )}
                        {!termData.loading && groups.some(g => g.due && !g.existingInvoice) && (
                            <p className="u_font-12 u_color-font u_pt-2">"Due" terms are invoiced automatically on the next daily run — or generate now with the Term Invoice button above.</p>
                        )}
                        {!termData.loading && termData.data?.everPaidTerm === false && groups.length > 0 && (
                            <p className="u_font-12 u_color-font u_pt-2">No term invoice has been paid yet — the first invoice is due immediately once generated.</p>
                        )}
                        </div>

                        {showCatchupSection && (
                            <React.Fragment>
                                {sectionBand('Switch-on Catch-up', <span>
                                    The months between the billing start date and today that were never billed for additional employees. <br />
                                    ONE consolidated invoice settles them — monthly overage billing starts only after that. <br />
                                    Month-wise figures can be reviewed and adjusted on Billing Settings before generating.
                                </span>,
                                    <span className="u_font-12 u_color-blue u_cp" onClick={() => history.push(settingsUrl)}>Month-wise breakdown in Billing Settings</span>
                                )}
                                <div className="u_px-20 u_py-15">
                                {catchupData.error ? (
                                    <div className="u_flex u_align-center u_content-between u_bg-red-1 u_radius-4 u_p-10 u_mb-20">
                                        <p className="u_font-12 u_fw-600 u_color-red">{catchupData.error}</p>
                                        <UButton cn="u_maxw-100" variant="white" type="Retry" onClick={() => fetchCatchupPreview()} />
                                    </div>
                                ) : (
                                    <div className={`u_p-15 ${catchupCancelled ? 'u_bg-red-1' : 'u_bg-orange-1'} u_radius-4 u_mb-20`}>
                                        {catchupCancelled ? (
                                            <p className="u_font-12 u_color-font">
                                                Catch-up invoice <span className="u_color-title u_text-bold">{catchupData.data.existingInvoice.invoiceNumber}</span> was <span className="u_color-red">cancelled</span> — it cannot be resumed.
                                                Delete it from the Proforma Invoice tab to generate a fresh one.
                                            </p>
                                        ) : catchupResumable ? (
                                            <p className="u_font-12 u_color-font">
                                                Catch-up invoice <span className="u_color-title u_text-bold">{catchupData.data.existingInvoice.invoiceNumber}</span> ({PROFORMA_STATUS_LABEL[catchupInvoiceStatus] || '-'}) of <span className="u_color-title u_text-bold">{money(catchupData.data.existingInvoice.netPayable)}</span> is waiting for payment —
                                                Resume &amp; Send re-emails its payment link to the client.
                                            </p>
                                        ) : catchupData.data ? (
                                            <p className="u_font-12 u_color-font">
                                                The months between the billing start date ({catchupData.data?.anchorDate ? moment(catchupData.data.anchorDate).format('DD-MM-YYYY') : '-'}) and today have not been reviewed yet
                                                — {(catchupData.data?.monthRows || []).length} month{(catchupData.data?.monthRows || []).length === 1 ? '' : 's'} with additional employees, estimated <span className="u_color-title u_text-bold">{money(catchupData.data?.estimatedTotal)}</span>.
                                                One consolidated invoice settles them; monthly overage billing starts after that.
                                            </p>
                                        ) : (
                                            <p className="u_font-12 u_color-font">Catch-up details could not be loaded — use Retry above or review from Billing Settings.</p>
                                        )}
                                        {!catchupCancelled && _P?.update && catchupData.data && (
                                            <div className="u_flex u_align-center u_gap-15 u_mt-10">
                                                <UButton cn="u_maxw-180" variant="white"
                                                    type={catchupResumable ? "Resume & Send" : "Review & Generate"}
                                                    onClick={() => setCatchupModal({ open: true, generating: false, error: "" })} />
                                            </div>
                                        )}
                                    </div>
                                )}
                                </div>
                            </React.Fragment>
                        )}

                        {(isDryRun || dryRunInvoices.rows.length > 0 || dryRunInvoices.error) && (
                            <React.Fragment>
                                {sectionBand('Test Mode Invoices', <span>
                                    Invoices generated while this company was in test mode — none of them ever reached the client. <br />
                                    Rows marked Archived were retired automatically at go-live and their invoice numbers returned to the pool. <br />
                                    Use them to reconcile what live billing will look like before and after going live.
                                </span>,
                                    <span className="u_font-12 u_color-font u_ws-nowrap">Review only — nothing here is payable</span>
                                )}
                                <div className="u_px-20 u_py-15">
                                    {dryRunInvoices.error ? (
                                        <div className="u_flex u_align-center u_content-between u_bg-red-1 u_radius-4 u_p-10 u_mb-10">
                                            <p className="u_font-12 u_fw-600 u_color-red">{dryRunInvoices.error}</p>
                                            <UButton cn="u_maxw-100" variant="white" type="Retry" onClick={fetchDryRunInvoices} />
                                        </div>
                                    ) : dryRunInvoices.loading ? <TSkeleton /> : !dryRunInvoices.rows.length ? (
                                        <div className="u_flex u_align-center u_content-between u_gap-10 u_p-10 u_bg-orange-1 u_radius-4 u_mb-10">
                                            <p className="u_font-12 u_color-font">No test invoice has been generated yet - run Term Invoice or Overage above and it will appear here.</p>
                                            <UButton cn="u_maxw-100" variant="white" type="Retry" onClick={fetchDryRunInvoices} />
                                        </div>
                                    ) : (
                                        <div className="u_table-resource u_table-resource-no-sticky u_table-bordered u_table-no-capitilized u_mb-10">
                                            <table>
                                                <thead className="u_table-resource-header">
                                                    <tr>
                                                        <th>Invoice</th>
                                                        <th>Type</th>
                                                        <th className="u_ws-nowrap">Period</th>
                                                        <th className="u_ws-nowrap">Amount</th>
                                                        <th className="u_ws-nowrap">Created</th>
                                                        <th>Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {dryRunInvoices.rows.map((r) => (
                                                        <tr key={String(r._id)}>
                                                            <td className="u_text-bold">{r.invoiceNumber || '-'}</td>
                                                            <td>{r.type === 'TERM' ? 'Term' : r.type === 'CATCHUP' ? 'Catch-up' : r.type === 'OVERAGE' ? 'Overage' : (r.type || '-')}</td>
                                                            <td className="u_ws-nowrap">
                                                                {r.month && r.year ? moment(`${r.year}-${String(r.month).padStart(2, '0')}-01`).format('MMM YYYY')
                                                                    : r.termStart ? <span>{moment(r.termStart).format('DD-MM-YYYY')} &rarr; {r.termEnd ? moment(r.termEnd).format('DD-MM-YYYY') : '-'}</span>
                                                                        : '-'}
                                                            </td>
                                                            <td className="u_ws-nowrap">{numberWithComaToFixed(r.netPayable ?? 0, r.currency)}</td>
                                                            <td className="u_ws-nowrap">{r.createdAt ? moment(r.createdAt).format('DD-MM-YYYY') : '-'}</td>
                                                            <td className="u_ws-nowrap">
                                                                <UTags className="u_ib" color={r.isArchived ? COLOR.u_font : COLOR.u_orange} title={r.isArchived ? 'Archived at go-live' : 'Test invoice'} />
                                                                {r.status ? <UTags className="u_ib u_ml-5" color={PROFORMA_STATUS_COLOR[r.status] || COLOR.u_font} title={PROFORMA_STATUS_LABEL[r.status] || '-'} /> : null}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </React.Fragment>
                        )}

                        <div className="u_mb-30" />
                    </div>
                </UCustomScrollBar>
            </div>

            {termModal.open && (
                <UModal open onClose={() => !termModal.generating && setTermModal({ open: false, generating: false, error: "" })}
                    maxWidth={620} header={<h4>Generate Term Invoice</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={termModal.generating} variant="white" type="cancel"
                            onClick={() => setTermModal({ open: false, generating: false, error: "" })} />
                        <UButton cn="u_maxw-180" disabled={termModal.generating || termData.loading || !groups.some(g => g.existingInvoice || (g.due && !isWaitingForCount(g)))}
                            loading={termModal.generating} variant="blue" type="Generate Now"
                            onClick={handle.generateTermConfirm} />
                    </div>}>
                    <div className="u_p-20">
                        {termData.loading ? <p className="u_font-12 u_color-font">Loading term preview...</p> : groups.length ? (
                            <React.Fragment>
                                <p className="u_font-14 u_color-title u_mb-10">Generate the current term invoice now?</p>
                                <div className="u_table-resource u_table-resource-no-sticky u_table-bordered u_table-no-capitilized u_mb-10">
                                    <table>
                                        <thead className="u_table-resource-header">
                                            <tr>
                                                <th className="u_ws-nowrap">Term Period</th>
                                                <th className="u_ws-nowrap">Term Total ({currency})</th>
                                                <th className="u_ws-nowrap">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {groups.map((g, i) => (
                                                <tr key={i}>
                                                    <td className="u_ws-nowrap u_color-title">
                                                        {moment(g.termStart).format('DD-MM-YYYY')} &rarr; {moment(g.termEnd).format('DD-MM-YYYY')}
                                                    </td>
                                                    <td className="u_text-bold">{isWaitingForCount(g) ? '-' : money(g.quote?.estimatedTotal ?? g.quote?.total ?? 0)}</td>
                                                    <td className="u_ws-nowrap">
                                                        {g.existingInvoice ? (
                                                            <React.Fragment>
                                                                <span className="u_mr-5">{g.existingInvoice.invoiceNumber}</span>
                                                                <UTags className="u_ib" color={PROFORMA_STATUS_COLOR[g.existingInvoice.status] || COLOR.u_font}
                                                                    title={PROFORMA_STATUS_LABEL[g.existingInvoice.status] || '-'} />
                                                            </React.Fragment>
                                                        ) : isWaitingForCount(g) ? (
                                                            <UTags className="u_ib" color={COLOR.u_orange} title="Waiting for count" />
                                                        ) : g.due ? (
                                                            <UTags className="u_ib" color={COLOR.u_orange} title="Due" />
                                                        ) : (
                                                            <UTags className="u_ib" color={COLOR.u_font} title="Not due yet" />
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {groups.filter(isWaitingForCount).map((g, i) => (
                                    <p key={`wait-${i}`} className="u_font-12 u_color-orange u_mb-5">
                                        {moment(g.termStart).format('DD-MM-YYYY')} &rarr; {moment(g.termEnd).format('DD-MM-YYYY')}: {waitReasonText(g)}
                                    </p>
                                ))}
                                <p className="u_font-12 u_color-font">
                                    "Due" terms get their invoice + Razorpay payment link now, emailed to the client's invoice email addresses.
                                    "Not due yet" terms are not billed - a term is billed from the day after it starts. Terms that already have an invoice are left untouched - nothing is billed twice.
                                </p>
                                <p className="u_font-12 u_color-font u_pt-2">
                                    The system does this automatically on the day after each term starts - use this only to recover a failed run.
                                </p>
                            </React.Fragment>
                        ) : <p className="u_font-12 u_color-font">No active billable plans — nothing to generate.</p>}
                        {termModal.error && <div className="u_color-red u_font-12 u_mt-10">{termModal.error}</div>}
                    </div>
                </UModal>
            )}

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
                            <React.Fragment>
                                <p className="u_font-14 u_color-title u_mb-10">
                                    Resume catch-up invoice {catchupData.data.existingInvoice.invoiceNumber} of {money(catchupData.data.existingInvoice.netPayable)}?
                                </p>
                                <p className="u_font-12 u_color-font">
                                    No new invoice is created — the existing invoice's Razorpay payment link and email are (re)sent to the client's invoice email addresses.
                                    To bill different amounts instead, delete that invoice first (its payment link is cancelled automatically).
                                </p>
                            </React.Fragment>
                        ) : catchupData.data?.hasCharges ? (
                            <React.Fragment>
                                <p className="u_font-14 u_color-title u_mb-10">
                                    Generate ONE consolidated invoice of {money(catchupData.data?.estimatedTotal)} covering {(catchupData.data?.monthRows || []).length} month{(catchupData.data?.monthRows || []).length === 1 ? '' : 's'} of additional employees?
                                </p>
                                <p className="u_font-12 u_color-font">
                                    A Razorpay payment link is created and emailed with the month-wise breakdown. This is a one-time settlement — it does not change plan dates or the renewal cycle.
                                    To adjust the month figures first, use <span className="u_color-blue u_cp" onClick={() => { setCatchupModal({ open: false, generating: false, error: "" }); history.push(settingsUrl); }}>Billing Settings</span>.
                                </p>
                                {(catchupData.data?.heldMonths || []).length > 0 && (
                                    <p className="u_font-12 u_color-orange u_mt-10">
                                        No monthly billing count for {catchupData.data.heldMonths.join(', ')} yet - the catch-up is not generated until every month has a count. Retry later.
                                    </p>
                                )}
                            </React.Fragment>
                        ) : (
                            <p className="u_font-14 u_color-title u_mb-10">
                                No additional-employee charges were found for the pending months. Confirm to mark the catch-up as complete — no invoice will be created.
                            </p>
                        )}
                        {(catchupResumable || catchupData.data?.hasCharges) && (
                            (catchupData.data?.mailRecipients || []).length ? (
                                <p className="u_font-12 u_color-font u_mt-10">
                                    Payment link email will go to: <span className="u_color-title">{catchupData.data.mailRecipients.join(', ')}</span>.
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

            {overageModal.open && (
                <UModal open onClose={() => !overageModal.generating && setOverageModal({ open: false, generating: false, error: "" })}
                    maxWidth={900} position="right" header={<h4>Overage - Review &amp; Generate</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={overageModal.generating} variant="white" type="cancel"
                            onClick={() => setOverageModal({ open: false, generating: false, error: "" })} />
                        {overageActionable && (
                            <UButton cn="u_maxw-180"
                                disabled={overageModal.generating || overageData.loading || !(overageData.data?.mailRecipients || []).length}
                                loading={overageModal.generating} variant="blue"
                                type={overageResumable ? "Resume & Send" : "Confirm & Generate"}
                                onClick={handle.generateOverageConfirm} />
                        )}
                    </div>}>
                    <div className="u_p-20">
                        <div ref={setOverageMenuPortalEl} />
                        <p className="u_font-12 u_color-font u_mb-10">
                            {isMonthlyOverage
                                ? 'Select a completed month to see its extra-employee charges. The previous month is selected by default.'
                                : `This company is billed every ${overageFrequency} months. Select any month - the whole block it belongs to is shown and billed as one invoice.`}
                        </p>
                        <div className="u_mb-15">
                            <UInput label="Month" select
                                selectValue={OVERAGE_MONTH_OPTIONS.find(o => o.value === overageMonth?.value)}>
                                <Select
                                    className="u_input-select-inner"
                                    classNamePrefix="u_select"
                                    options={OVERAGE_MONTH_OPTIONS}
                                    placeholder=" "
                                    name="overageMonth"
                                    isDisabled={overageModal.generating}
                                    value={OVERAGE_MONTH_OPTIONS.find(option => option.value === overageMonth?.value)}
                                    onChange={(e) => setOverageMonth(OVERAGE_MONTH_OPTIONS.find(option => option.value === e?.value) || OVERAGE_MONTH_OPTIONS[0])}
                                    maxMenuHeight={200}
                                    menuPortalTarget={overageMenuPortalEl}
                                    menuPosition="fixed"
                                />
                            </UInput>
                        </div>

                        {overageData.loading && !overageData.data && <div className="u_color-font u_font-12">Loading overage preview...</div>}
                        {!overageData.loading && overageData.error && (
                            <div className="u_flex u_direction-column u_align-start u_gap-10">
                                <div className="u_color-red u_font-12">{overageData.error}</div>
                                <UButton cn="u_maxw-120" variant="white" type="Retry" onClick={() => fetchOveragePreview()} />
                            </div>
                        )}
                        {!overageData.error && overageData.data && (
                            <React.Fragment>
                                {overageData.data.existingInvoice && (
                                    <div className="u_p-10 u_bg-orange-1 u_radius-4 u_mb-15">
                                        <p className="u_font-12 u_color-font">
                                            {overageCancelled
                                                ? <React.Fragment>Overage invoice {overageData.data.existingInvoice.invoiceNumber} for {overageData.data.label} was <span className="u_color-red">cancelled</span> — it cannot be resumed. Delete it from the Proforma Invoice tab to generate a fresh one.</React.Fragment>
                                                : overageResumable
                                                    ? <React.Fragment>Overage invoice {overageData.data.existingInvoice.invoiceNumber} ({PROFORMA_STATUS_LABEL[overageData.data.existingInvoice.status] || '-'}) of {money(overageData.data.existingInvoice.netPayable)} already exists for {overageData.data.label} —
                                                        Resume &amp; Send re-sends its payment link, no new invoice is created. To bill different amounts, delete that invoice first (its link is cancelled automatically).</React.Fragment>
                                                    : overageInvoiceStatus === 3
                                                        ? <React.Fragment>Overage invoice {overageData.data.existingInvoice.invoiceNumber} for {overageData.data.label} is partially settled — its link would carry the FULL amount, so it cannot be re-sent. Collect the remaining balance manually (record it on the invoice).</React.Fragment>
                                                        : <React.Fragment>Overage invoice {overageData.data.existingInvoice.invoiceNumber} for {overageData.data.label} is {PROFORMA_STATUS_LABEL[overageData.data.existingInvoice.status] || '-'} — nothing more to do for this month.</React.Fragment>}
                                        </p>
                                        {!overageCancelled && overageData.data.existingLink && (
                                            <p className="u_font-12 u_color-title u_pt-5">
                                                {(overageData.data.existingLink.sentTo || []).length
                                                    ? `Payment link emailed to: ${overageData.data.existingLink.sentTo.join(', ')}`
                                                    : 'Payment link created but NOT emailed yet — Resume & Send will email it.'}
                                            </p>
                                        )}
                                    </div>
                                )}
                                {overageBlockReason && (
                                    <p className="u_font-12 u_color-font u_mb-15">{overageBlockReason}</p>
                                )}
                                {overageIsBlock && (
                                    <div className="u_mb-10">
                                        <p className="u_font-12 u_color-title u_mb-5">Block: <span className="u_text-bold">{overageData.data.block.label}</span> ({overageBlockMonths.join(', ')})</p>
                                        {(overageData.data.block.billedMonths || []).length > 0 && (
                                            <p className="u_font-12 u_color-font u_mb-5">Already billed: {overageData.data.block.billedMonths.join(', ')} - never billed again.</p>
                                        )}
                                        {(overageData.data.block.heldMonths || []).length > 0 && (
                                            <p className="u_font-12 u_color-orange u_mb-5">No employee count yet for {overageData.data.block.heldMonths.join(', ')} - left out now and billed once the count exists.</p>
                                        )}
                                    </div>
                                )}
                                {!overageBlockReason && !overageData.data.existingInvoice && overageData.data.monthRow?.countSource === 'snapshot-partial' && !overageIsBlock && (
                                    <div className="u_p-10 u_bg-orange-1 u_radius-4 u_mb-10">
                                        <p className="u_font-12 u_color-font">The employee count for {overageData.data.label} is partial (some days are missing) - the bill uses the same figures the Billing Employee Count report shows.</p>
                                    </div>
                                )}
                                {overageIsBlock && !overageBlockReason && !overageData.data.existingInvoice && (overageData.data.block.monthRows || []).length > 0 && (
                                    <div className="u_table-resource u_table-resource-no-sticky u_table-bordered u_table-no-capitilized u_mb-10">
                                        <table>
                                            <thead className="u_table-resource-header">
                                                <tr>
                                                    <th>Month</th>
                                                    <th>Item</th>
                                                    <th className="u_ws-nowrap">Additional</th>
                                                    <th className="u_ws-nowrap">Price / Month ({overageData.data.currency})</th>
                                                    <th className="u_ws-nowrap">Amount ({overageData.data.currency})</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {overageData.data.block.monthRows.map((row) => (row.extras || []).length ? row.extras.map((extra, ei) => (
                                                    <tr key={`${row.label}-${ei}`}>
                                                        <td>{ei === 0 ? row.label : ''}</td>
                                                        <td className="u_text-bold">{overageRowLabelOf(extra)}</td>
                                                        <td>{extra.employees}</td>
                                                        <td>{Number(extra.price || 0).toFixed(2)}</td>
                                                        <td>{Number(extra.amount || 0).toFixed(2)}</td>
                                                    </tr>
                                                )) : (
                                                    <tr key={`${row.label}-none`}>
                                                        <td>{row.label}</td>
                                                        <td colSpan={4} className="u_color-font">{row.count ?? 0} employees - none above the paid minimum{row.countSource === 'snapshot-partial' ? ' (partial count)' : ''}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot>
                                                <tr>
                                                    <td colSpan={4} className="u_text-bold">Sub-total</td>
                                                    <td className="u_text-bold">{Number(overageData.data.subTotal || 0).toFixed(2)}</td>
                                                </tr>
                                                {Number(overageData.data.gstAmount || 0) > 0 && (
                                                    <tr>
                                                        <td colSpan={4}>GST{overageTaxLabel ? ` (${overageTaxLabel})` : ''}</td>
                                                        <td>{Number(overageData.data.gstAmount || 0).toFixed(2)}</td>
                                                    </tr>
                                                )}
                                                <tr>
                                                    <td colSpan={4} className="u_text-bold">Total payable</td>
                                                    <td className="u_text-bold">{Number(overageData.data.estimatedTotal || 0).toFixed(2)}</td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                )}
                                {!overageIsBlock && !overageBlockReason && !overageData.data.existingInvoice && !overageData.data.hasCharges && !overageDisplayRows.length && (
                                    <p className="u_font-12 u_color-font u_mb-15">
                                        {overageData.data.label}: {overageData.data.monthRow?.count ?? 0} employees — none above the paid minimum, so there is nothing to bill.
                                    </p>
                                )}
                                {!overageIsBlock && !overageBlockReason && !overageData.data.existingInvoice && overageDisplayRows.length > 0 && (
                                    <React.Fragment>
                                        <p className="u_font-12 u_color-font u_mb-5">
                                            {overageData.data.label}: {overageData.data.monthRow?.count ?? 0} employees counted — extras above the plan minimum bill at the regular monthly rate. Plan dates and the renewal cycle do not change.
                                        </p>
                                        <p className="u_font-12 u_color-font u_mb-10">
                                            Additional count and per-employee price are editable — totals recalculate automatically before you confirm.
                                        </p>
                                        {overageHasOverrides && (
                                            <p className="u_font-12 u_color-title u_mb-10">
                                                <span className="u_text-bold">Adjusted figures</span> (recalculated by the server; the invoice records your adjustments).{' '}
                                                <span className="u_color-blue u_cp" onClick={handle.resetOverageOverrides}>Reset to actual counts</span>
                                            </p>
                                        )}
                                        <div className="u_table-resource u_table-resource-no-sticky u_table-bordered u_mb-10">
                                            <table>
                                                <thead className="u_table-resource-header">
                                                    <tr>
                                                        <th>Item</th>
                                                        <th className="u_ws-nowrap">Additional</th>
                                                        <th className="u_ws-nowrap">Price / Month ({overageData.data.currency})</th>
                                                        <th className="u_ws-nowrap">Amount ({overageData.data.currency})</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {overageDisplayRows.map((extra) => {
                                                        const rowKey = overageRowKeyOf(extra);
                                                        const ov = overageOverrides[rowKey] || {};
                                                        return (
                                                            <tr key={rowKey}>
                                                                <td className="u_text-bold">
                                                                    <div className="u_flex u_align-center u_content-between u_gap-10">
                                                                        <span>
                                                                            {extra.kind === 'custom'
                                                                                ? <React.Fragment>{extra.name} <span className="u_color-font u_font-12">(custom)</span></React.Fragment>
                                                                                : overageRowLabelOf(extra)}
                                                                        </span>
                                                                        {overageOverrideEditable && (
                                                                            <span className="u_sm-close u_flex-shrink"
                                                                                title={extra.isAdded === true ? 'Remove this added line' : 'Remove this line from the bill (undo available)'}
                                                                                onClick={() => handle.removeOverageItem(extra)}>
                                                                                <Icon.Close size={12} fill={COLOR.u_blue} />
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    {overageOverrideEditable ? (
                                                                        <TableNumberInput integer
                                                                            name={`overage-employees-${rowKey}`}
                                                                            value={String(ov.employees ?? extra.employees)}
                                                                            onChange={(value) => handle.changeOverageOverride(extra, 'employees', value)}
                                                                        />
                                                                    ) : extra.employees}
                                                                </td>
                                                                <td>
                                                                    {overageOverrideEditable ? (
                                                                        <TableNumberInput step="0.01"
                                                                            name={`overage-price-${rowKey}`}
                                                                            value={String(ov.price ?? extra.price)}
                                                                            onChange={(value) => handle.changeOverageOverride(extra, 'price', value)}
                                                                        />
                                                                    ) : Number(extra.price || 0).toFixed(2)}
                                                                </td>
                                                                <td>{Number(extra.amount || 0).toFixed(2)}</td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                                <tfoot>
                                                    <tr>
                                                        <td colSpan={3} className="u_text-bold">Sub-total</td>
                                                        <td className="u_text-bold">{Number(overageData.data.subTotal || 0).toFixed(2)}</td>
                                                    </tr>
                                                    {Number(overageData.data.gstAmount || 0) > 0 && (
                                                        <tr>
                                                            <td colSpan={3}>GST{overageTaxLabel ? ` (${overageTaxLabel})` : ''}</td>
                                                            <td>{Number(overageData.data.gstAmount || 0).toFixed(2)}</td>
                                                        </tr>
                                                    )}
                                                    <tr>
                                                        <td colSpan={3} className="u_text-bold">Total payable</td>
                                                        <td className="u_text-bold">{Number(overageData.data.estimatedTotal || 0).toFixed(2)}</td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>
                                        {overageTaxLabel && Number(overageData.data.gstAmount || 0) > 0 && (
                                            <p className="u_font-12 u_color-font u_mb-10">
                                                GST {overageTaxLabel}{overageTax?.isGujarat ? ' (Gujarat company — CGST + SGST)' : ''} — applied on each line item.
                                            </p>
                                        )}
                                        {overageTax && !overageTax.isIndia && (
                                            <p className="u_font-12 u_color-font u_mb-10">No GST — the company is billed outside India.</p>
                                        )}
                                        {overageData.loading && <p className="u_font-12 u_color-font u_mb-10">Recalculating...</p>}
                                    </React.Fragment>
                                )}
                                {!overageBlockReason && !overageData.data.existingInvoice && overageRemovedRows.length > 0 && (
                                    <p className="u_font-12 u_color-font u_mb-10">
                                        Removed from this bill:{' '}
                                        {overageRemovedRows.map((row) => (
                                            <span key={overageRowKeyOf(row)} className="u_mr-10">
                                                <span className="u_color-title u_text-bold">{overageRowLabelOf(row)}</span>{' '}
                                                <span className="u_color-blue u_cp" onClick={() => handle.undoRemoveOverageItem(row)}>Undo</span>
                                            </span>
                                        ))}
                                    </p>
                                )}
                                {!overageBlockReason && !overageData.data.existingInvoice && overageOverrideEditable && (
                                    <div className="u_mb-10">
                                        {!overageAddPicker && !overageCustomForm.open && (
                                            <UButton cn="u_maxw-140 u_ws-nowrap" variant="white"
                                                title="Add a plan line or a custom item to this month's bill"
                                                onClick={() => setOverageAddPicker(true)}>+ Add Item</UButton>
                                        )}
                                        {overageAddPicker && !overageCustomForm.open && (
                                            <div className="u_maxw-320">
                                                <UInput label="Add Item" select>
                                                    <Select
                                                        className="u_input-select-inner"
                                                        classNamePrefix="u_select"
                                                        options={[
                                                            ...overageAddableItems.map(item => ({
                                                                value: `${item.kind}|${item.appName}|${item.addonKey || ''}`,
                                                                label: item.kind === 'addon'
                                                                    ? `${(item.appName || '').toUpperCase()} — ${item.name} (add-on)`
                                                                    : (item.name || item.appName || '').toUpperCase(),
                                                                item,
                                                            })),
                                                            { value: '__custom__', label: 'Custom item — type any name...', item: null },
                                                        ]}
                                                        placeholder=" "
                                                        name="overageAddItem"
                                                        value={null}
                                                        onChange={(opt) => {
                                                            if (opt?.value === '__custom__') {
                                                                setOverageAddPicker(false);
                                                                setOverageCustomForm({ open: true, name: '', employees: '', price: '', error: '' });
                                                            } else {
                                                                handle.addOverageItem(opt?.item);
                                                            }
                                                        }}
                                                        maxMenuHeight={200}
                                                        menuPortalTarget={overageMenuPortalEl}
                                                        menuPosition="fixed"
                                                    />
                                                </UInput>
                                            </div>
                                        )}
                                        {overageCustomForm.open && (
                                            <React.Fragment>
                                                <div className="u_flex u_align-center u_flex-wrap u_gap-10">
                                                    <div className="u_maxw-280 u_min-w-calc-100">
                                                        <UInput label="Item Name" asterisk>
                                                            <input type="text" maxLength={120} placeholder=" " name="overageCustomName"
                                                                value={overageCustomForm.name}
                                                                onChange={(e) => setOverageCustomForm(f => ({ ...f, name: e.target.value.replace(/\|/g, ''), error: '' }))}
                                                                autoComplete="off"
                                                            />
                                                        </UInput>
                                                    </div>
                                                    <TableNumberInput integer label="Quantity"
                                                        name="overageCustomEmployees"
                                                        value={overageCustomForm.employees}
                                                        onChange={(value) => setOverageCustomForm(f => ({ ...f, employees: value, error: '' }))}
                                                    />
                                                    <TableNumberInput step="0.01" label={`Price / Month (${overageData.data.currency})`}
                                                        widthClass="u_maxw-180"
                                                        name="overageCustomPrice"
                                                        value={overageCustomForm.price}
                                                        onChange={(value) => setOverageCustomForm(f => ({ ...f, price: value, error: '' }))}
                                                    />
                                                    <UButton cn="u_maxw-100" variant="blue" title="Add this custom line" onClick={handle.addOverageCustom}>Add</UButton>
                                                    <UButton cn="u_maxw-100" variant="white" type="cancel"
                                                        onClick={() => setOverageCustomForm({ open: false, name: '', employees: '', price: '', error: '' })} />
                                                </div>
                                                {overageCustomForm.error && <p className="u_font-12 u_color-red u_mt-5">{overageCustomForm.error}</p>}
                                            </React.Fragment>
                                        )}
                                    </div>
                                )}
                                {overageActionable && (
                                    (overageData.data.mailRecipients || []).length ? (
                                        <p className="u_font-12 u_color-font u_mt-10">
                                            Payment link email will go to: <span className="u_color-title">{overageData.data.mailRecipients.join(', ')}</span>.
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
                            </React.Fragment>
                        )}
                        {overageModal.error && <div className="u_color-red u_font-12 u_mt-10">{overageModal.error}</div>}
                    </div>
                </UModal>
            )}

            {sendModal.open && (
                <UModal open onClose={() => !sendModal.sending && setSendModal({ open: false, sending: false, error: "" })}
                    maxWidth={480} header={<h4>Send Billing Details</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={sendModal.sending} variant="white" type="cancel"
                            onClick={() => setSendModal({ open: false, sending: false, error: "" })} />
                        <UButton cn="u_maxw-180" disabled={sendModal.sending} loading={sendModal.sending} variant="blue" type="Send Email"
                            onClick={handle.sendDetailsConfirm} />
                    </div>}>
                    <div className="u_p-20">
                        <p className="u_font-14 u_color-title u_mb-10">Email the current billing details to the client?</p>
                        <p className="u_font-12 u_color-font">
                            The mail describes the SAVED settings: billing method, plan summary (minimum employees, price, duration) and what happens next (when invoices and payment links arrive).
                        </p>
                        {sendModal.error && <div className="u_color-red u_font-12 u_mt-10">{sendModal.error}</div>}
                    </div>
                </UModal>
            )}

        </React.Fragment>
    );
};

export default InvoiceBilling;
