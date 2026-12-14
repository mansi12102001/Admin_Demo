/**
 * Run Monthly Deduction modal — preview -> (optional admin overrides) -> confirm -> deduct.
 * Who: admins with the Wallet create permission. When: a month's cron run needs a
 * manual (re)trigger, or the amounts need an admin correction BEFORE deducting.
 * What: the server previews the month's invoice (snapshot employee count, per-product
 * amounts, GST); the admin may override employees / per-product amounts WITH a note;
 * confirm runs the full chain (invoice -> auto-settle -> wallet deduction).
 * Impact: money moves out of the company's wallet — an already-deducted month is
 * never re-run (the server returns the existing invoice instead).
 * Final gross is ALWAYS recomputed server-side — this screen never sends totals.
 */
import React, { useEffect, useState } from 'react';
import { useDispatch } from "react-redux";
import UButton from "ubs-framework/v2/UButton";
import UInput from "ubs-framework/v2/UInput";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UTags from "ubs-framework/v2/UTags";
import Select from "react-select";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import * as Icon from 'ubs-icons';
import moment from 'moment';
import { COLOR } from 'ubs-framework/v2/common/constant';
import { numberWithComaToFixed } from "ubs-framework/v2/common/function";
import { walletDeductionPreview, walletDeductionRun } from "../../../../../store/action/billing-wallet";

// last 12 COMPLETE months — the server rejects the current/future months anyway
const buildMonthOptions = () => {
    const options = [];
    for (let i = 1; i <= 12; i++) {
        const m = moment().subtract(i, 'months');
        options.push({ value: `${m.year()}-${m.month() + 1}`, month: m.month() + 1, year: m.year(), label: m.format('MMMM YYYY') });
    }
    return options;
};

const COUNT_SOURCE_LABEL = {
    'snapshot': { title: 'Snapshot count', color: COLOR.u_green },
    'live-fallback': { title: 'Live count (snapshot missing)', color: COLOR.u_orange },
    'admin-override': { title: 'Admin override', color: COLOR.u_blue },
};

const Detail = ({ label, children }) => (
    <div className="u_col-4 u_mb-15">
        <p className="u_font-12 u_color-font u_pb-2">{label}</p>
        <p className="u_font-14 u_fw-600 u_color-title">{children}</p>
    </div>
);

const RunDeductionModal = ({ dbId, onClose, onSuccess }) => {
    const dispatch = useDispatch();
    const monthOptions = buildMonthOptions();

    const [monthSel, setMonthSel] = useState(monthOptions[0]);
    const [loading, setLoading] = useState(false);
    const [preview, setPreview] = useState(null);
    const [previewError, setPreviewError] = useState(null);
    // edits: { [appName]: { employees?: string, amount?: string } } — strings while typing
    const [edits, setEdits] = useState({});
    const [note, setNote] = useState("");
    const [noteError, setNoteError] = useState(null);
    const [serverError, setServerError] = useState(null);
    const [saving, setSaving] = useState(false);
    const [result, setResult] = useState(null); // success view (deducted OR already-deducted)

    const fetchPreview = (sel) => {
        setLoading(true);
        setPreview(null);
        setPreviewError(null);
        setServerError(null);
        setEdits({});
        setNote("");
        setNoteError(null);
        dispatch(walletDeductionPreview({ filter: { dbId }, month: sel.month, year: sel.year }, (res) => {
            setLoading(false);
            if (res?.statusCode && res.statusCode !== 200) {
                setPreviewError(res?.message ?? res?.error ?? "Could not load the deduction preview — please try again");
                return;
            }
            setPreview(res?.result ?? res);
        }));
    };

    useEffect(() => {
        if (dbId && monthSel) fetchPreview(monthSel);
    }, [dbId, monthSel?.value]);

    const currency = preview?.currency || 'INR';
    const money = (v) => numberWithComaToFixed(v ?? 0, currency);

    // an edit counts only when it differs from the previewed value
    const overrideRows = (preview?.perApp || []).map(row => {
        const edit = edits[row.appName] || {};
        const employees = edit.employees !== undefined && edit.employees !== "" && Number(edit.employees) !== row.employees ? Number(edit.employees) : undefined;
        const amount = edit.amount !== undefined && edit.amount !== "" && Number(edit.amount) !== row.baseAmount ? Number(edit.amount) : undefined;
        return (employees !== undefined || amount !== undefined) ? { appName: row.appName, ...(employees !== undefined ? { employees } : {}), ...(amount !== undefined ? { amount } : {}) } : null;
    }).filter(Boolean);
    const hasOverrides = overrideRows.length > 0;

    // client-side sanity mirror of the server guards (server still re-validates)
    const invalidEdit = overrideRows.some(r =>
        (r.employees !== undefined && (!Number.isInteger(r.employees) || r.employees < 1)) ||
        (r.amount !== undefined && (isNaN(r.amount) || r.amount < 0))
    );

    const handle = {
        edit: (appName, field, value) => {
            setServerError(null);
            setEdits(prev => ({ ...prev, [appName]: { ...prev[appName], [field]: value } }));
        },
        confirm: () => {
            if (saving || loading || !preview || preview.alreadyDeducted) return;
            if (invalidEdit) {
                setServerError("Overrides must be whole positive employee counts and non-negative amounts");
                return;
            }
            if (hasOverrides && !note.trim()) {
                setNoteError("A note is required when you override the amounts — it becomes part of the audit trail");
                return;
            }
            setNoteError(null);
            setServerError(null);
            setSaving(true);
            const payload = {
                filter: { dbId },
                month: monthSel.month,
                year: monthSel.year,
                ...(hasOverrides ? { overrides: { perApp: overrideRows, note: note.trim() } } : {}),
            };
            dispatch(walletDeductionRun(payload, (res) => {
                setSaving(false);
                if (res?.statusCode && res.statusCode !== 200) {
                    // inline red line — not a toast (money screen)
                    setServerError(res?.message ?? res?.error ?? "Could not run the deduction — please try again");
                    return;
                }
                setResult(res?.result ?? res);
                if (onSuccess) onSuccess();
            }));
        },
    };

    const countTag = COUNT_SOURCE_LABEL[preview?.countSource] || null;
    const gstLabel = preview
        ? (!preview.gst?.isIndia ? 'No GST (outside India)' : (preview.gst?.isGujarat ? 'CGST + SGST' : 'IGST'))
        : '';

    const alreadyDone = preview?.alreadyDeducted || result?.alreadyDeducted;

    return (
        <UModal open onClose={onClose} maxWidth={1100} position="right" closeOnOutsideClick
            header={<h4>Run Monthly Deduction</h4>}
            footer={result
                ? <div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                    <UButton cn="u_maxw-120" variant="blue" title="Done" onClick={onClose}>Done</UButton>
                </div>
                : <div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                    <UButton cn="u_maxw-120" disabled={saving} variant="white" type="cancel" onClick={onClose} />
                    {!alreadyDone && (
                        <UButton cn="u_maxw-220 u_ws-nowrap" disabled={saving || loading || !preview || !!previewError} loading={saving} variant="blue"
                            title="Create the invoice, settle it and deduct the wallet"
                            onClick={handle.confirm}>
                            {hasOverrides ? 'Confirm With Overrides' : 'Confirm & Deduct'}
                        </UButton>
                    )}
                </div>}>
            {result && (
                <div className="u_p-20">
                    {result.alreadyDeducted
                        ? <div className="u_p-15 u_bg-orange-1 u_radius-4 u_mb-20">
                            <div className="u_flex u_align-center u_gap-10">
                                <Icon.Info fill={COLOR.u_orange} size={18} />
                                <span className="u_font-16 u_fw-700 u_color-title">This month is already deducted</span>
                            </div>
                            <p className="u_font-12 u_color-font u_pt-5">{result.hint}</p>
                        </div>
                        : <div className="u_p-15 u_bg-green-1 u_radius-4 u_mb-20">
                            <div className="u_flex u_align-center u_gap-10">
                                <Icon.CheckMark fill={COLOR.u_green} size={18} />
                                <span className="u_font-16 u_fw-700 u_color-title">Deduction completed</span>
                            </div>
                            <p className="u_font-12 u_color-font u_pt-5">
                                The invoice is settled from the wallet (receipt mode: Wallet).{result.renewalLinkSent ? ' The balance is short for next month, so a top-up payment link has been emailed to the company.' : ''}
                            </p>
                        </div>}
                    <div className="u_row">
                        <Detail label="Invoice">{result?.invoice?.invoiceNumber || result?.invoiceNumber || '-'}</Detail>
                        <Detail label="Deducted Amount">{money(result?.invoice?.netPayable ?? result?.gross)}</Detail>
                        {result?.balanceAfter !== undefined && (
                            <Detail label="Wallet Balance After">
                                <span className={result.balanceAfter < 0 ? "u_color-red" : ""}>{money(result.balanceAfter)}</span>
                            </Detail>
                        )}
                    </div>
                </div>
            )}
            {!result && <div className="u_p-20">
                <div className="u_row">
                    <div className="u_col-5 u_mb-20">
                        <UInput label="Deduction Month" select selectValue={monthSel?.value}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={monthOptions}
                                placeholder=" "
                                name="month"
                                value={monthSel}
                                onChange={(e) => setMonthSel(e)}
                                maxMenuHeight={160}
                            />
                        </UInput>
                    </div>
                </div>

                {loading && <TSkeleton />}

                {!loading && previewError && (
                    <div className="u_mb-20">
                        <div className="u_error_message">{previewError}</div>
                        <UButton variant="white" cn="u_mt-10 u_maxw-100" title="Retry" onClick={() => fetchPreview(monthSel)}>Retry</UButton>
                    </div>
                )}

                {!loading && !previewError && preview?.alreadyDeducted && (
                    <div className="u_p-15 u_bg-orange-1 u_radius-4 u_mb-20">
                        <div className="u_flex u_align-center u_gap-10">
                            <Icon.Info fill={COLOR.u_orange} size={18} />
                            <span className="u_font-16 u_fw-700 u_color-title">Already deducted — invoice {preview?.invoice?.invoiceNumber || '-'}</span>
                        </div>
                        <p className="u_font-12 u_color-font u_pt-5">{preview?.hint}</p>
                        <div className="u_row u_mt-10">
                            <Detail label="Invoice Amount">{money(preview?.invoice?.netPayable)}</Detail>
                            <Detail label="Count Source">{COUNT_SOURCE_LABEL[preview?.invoice?.countSource]?.title || '-'}</Detail>
                        </div>
                    </div>
                )}

                {!loading && !previewError && preview && !preview.alreadyDeducted && (
                    <React.Fragment>
                        <div className="u_flex u_align-center u_flex-wrap u_gap-10 u_mb-20">
                            <UTags className="u_ib" color={COLOR.u_blue} title={`Currency : ${currency}`} />
                            <UTags className="u_ib" color={COLOR.u_blue} title={`Billable employees : ${preview.employees}`} />
                            {countTag && <UTags className="u_ib" color={countTag.color} title={countTag.title} />}
                            {preview.period?.prorated && <UTags className="u_ib" color={COLOR.u_orange} title="Partial month (prorated from wallet start date)" />}
                            <UTags className="u_ib" color={preview.gst?.isIndia ? COLOR.u_orange : COLOR.u_green} title={gstLabel} />
                        </div>

                        {preview.countSource === 'live-fallback' && (
                            <div className="u_p-10 u_bg-orange-1 u_radius-4 u_mb-15">
                                <p className="u_font-12 u_color-font">The monthly snapshot for this month is missing or incomplete, so the CURRENT live employee count is used. Review it before confirming — you can override the count below.</p>
                            </div>
                        )}

                        <div className="u_table-resource u_table-resource-no-sticky u_mb-10">
                            <table>
                                <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Product</th>
                                        <th>Employees</th>
                                        <th>Base Amount ({currency})</th>
                                        <th>Add-ons</th>
                                        <th>GST</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(preview.perApp || []).map((row) => {
                                        const edit = edits[row.appName] || {};
                                        return (
                                            <tr key={row.appName}>
                                                <td className="u_text-bold">{row.appName?.toUpperCase()}</td>
                                                <td>
                                                    <input
                                                        min={1}
                                                        type="number"
                                                        onWheelCapture={e => e.target.blur()}
                                                        name={`employees-${row.appName}`}
                                                        className="u_login-input u_w-200"
                                                        value={edit.employees !== undefined ? edit.employees : row.employees}
                                                        onChange={(e) => handle.edit(row.appName, 'employees', e.target.value)}
                                                        onKeyDown={e => ["e", "E", "+", "-", "."].includes(e.key) && e.preventDefault()}
                                                        autoComplete="off"
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        min={0}
                                                        type="number"
                                                        onWheelCapture={e => e.target.blur()}
                                                        name={`amount-${row.appName}`}
                                                        className="u_login-input u_w-200"
                                                        value={edit.amount !== undefined ? edit.amount : row.baseAmount}
                                                        onChange={(e) => handle.edit(row.appName, 'amount', e.target.value)}
                                                        onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                                        autoComplete="off"
                                                    />
                                                </td>
                                                <td>{row.addonAmount > 0 ? money(row.addonAmount) : '-'}</td>
                                                <td>{preview.gst?.isIndia ? money(row.taxAmount) : '-'}</td>
                                                <td className="u_text-bold">{money(row.total)}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <p className="u_small-font u_color-font u_mb-15">Changing employees or a base amount marks this run as an admin override — GST and the final total are recomputed on the server from your values.</p>

                        <div className="u_flex u_content-end u_mb-20">
                            <div className="u_minw-320">
                                <div className="u_flex u_content-between u_align-center u_py-4">
                                    <span className="u_font-14 u_color-font">Subtotal</span>
                                    <span className="u_font-14 u_color-title">{money(preview.subTotal)}</span>
                                </div>
                                <div className="u_flex u_content-between u_align-center u_py-4">
                                    <span className="u_font-14 u_color-font">GST</span>
                                    {/* derived from the SAME two server fields shown around it so
                                        Subtotal + GST always reconciles with the total on screen —
                                        a client-side sum of the three tax fields can drift by rounding */}
                                    <span className="u_font-14 u_color-title">{preview.gst?.isIndia ? money(Math.max(0, (preview.grossTotal || 0) - (preview.subTotal || 0))) : '-'}</span>
                                </div>
                                <div className="u_flex u_content-between u_align-center u_gap-10 u_py-4 u_bt-light">
                                    <span className="u_font-16 u_text-bold u_color-title">{hasOverrides ? 'Total before overrides' : 'Total to deduct'}</span>
                                    <span className="u_font-18 u_text-bold u_color-title">{money(preview.grossTotal)}</span>
                                </div>
                                {hasOverrides && <p className="u_font-12 u_color-font u_text-right">Final total is recomputed from your overrides on confirm</p>}
                            </div>
                        </div>

                        {hasOverrides && (
                            <div className="u_mb-20">
                                <UInput label="Override Note" asterisk
                                    hasError={noteError ? <div className="u_error_message">{noteError}</div> : null}>
                                    <input
                                        type="text"
                                        name="note"
                                        placeholder=" "
                                        className="u_login-input"
                                        value={note}
                                        onChange={(e) => { setNoteError(null); setNote(e.target.value); }}
                                        autoComplete="off"
                                        maxLength={1000}
                                    />
                                </UInput>
                                <p className="u_small-font u_color-font u_pt-5">Why are you overriding? This note is stored on the invoice and in the billing audit log.</p>
                            </div>
                        )}
                    </React.Fragment>
                )}

                {serverError && <div className="u_error_message u_mb-10">{serverError}</div>}
            </div>}
        </UModal>
    );
};

export default RunDeductionModal;
