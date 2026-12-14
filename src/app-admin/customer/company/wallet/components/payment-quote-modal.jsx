/**
 * Generate Payment Link modal — two amount modes:
 *  - Auto: server-computed quote (per-product breakdown + GST preview)
 *  - Custom: admin types the exact amount to request
 * Currency and (for Auto) the amount always come from the server.
 * After "Generate Only" the modal switches to a clean SUCCESS view (link + copy);
 * the form, active-link warning and generate buttons never mix with the result.
 */
import React, { useEffect, useRef, useState } from 'react';
import { useDispatch } from "react-redux";
import UButton from "ubs-framework/v2/UButton";
import UInput from "ubs-framework/v2/UInput";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UTags from "ubs-framework/v2/UTags";
import Select from "react-select";
import Validator from "simple-react-validator";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import * as Icon from 'ubs-icons';
import { useForceUpdate } from "ubs-framework/v2/hooks/useForceUpdate";
import { COLOR } from 'ubs-framework/v2/common/constant';
import { notificationToast, numberWithComaToFixed } from "ubs-framework/v2/common/function";
import { walletPaymentQuote, walletPaymentGenerate, walletPaymentGenerateAndSend } from "../../../../../store/action/billing-wallet";

// constant.ADMIN.WALLET_PAYMENT_PURPOSE (backend)
const PURPOSE_MANUAL_LINK = 4;
const PURPOSE_ADDITIONAL_CHARGE = 5; // auto-deduct links live on their own duplicate-guard channel

const MODE_OPTIONS = [
    { value: 'auto', label: 'Auto calculate from plans' },
    { value: 'custom', label: 'Custom amount' },
];

const Detail = ({ label, children }) => (
    <div className="u_col-4 u_mb-15">
        <p className="u_font-12 u_color-font u_pb-2">{label}</p>
        <p className="u_font-14 u_fw-600 u_color-title">{children}</p>
    </div>
);

const PaymentQuoteModal = ({ dbId, onClose, onSuccess }) => {
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: { forceUpdate }
    }));

    const [mode, setMode] = useState('auto');
    const [customAmount, setCustomAmount] = useState("");
    const [note, setNote] = useState("");
    // additional-charge mode: on payment the amount is credited to the wallet and
    // immediately deducted again (paired entry) — the balance is never inflated
    const [autoDeduct, setAutoDeduct] = useState(false);
    const [loading, setLoading] = useState(true);
    const [quote, setQuote] = useState(null);
    const [quoteError, setQuoteError] = useState(null);
    const [serverError, setServerError] = useState(null);
    const [saving, setSaving] = useState(null); // null | 'generate' | 'send'
    const [cancelExisting, setCancelExisting] = useState(false);
    // "Generate Only" success — switches the whole modal to the result view
    const [generatedLink, setGeneratedLink] = useState(null);

    const purpose = autoDeduct ? PURPOSE_ADDITIONAL_CHARGE : PURPOSE_MANUAL_LINK;

    // request-generation token: a purpose flip (auto-deduct toggle) can leave two quote
    // requests in flight — only the LATEST response may land, or a slow purpose-4 reply
    // would clobber the purpose-5 active-link state (and vice versa)
    const quoteReqRef = useRef(0);
    const fetchQuote = (forPurpose = purpose) => {
        const reqId = ++quoteReqRef.current;
        setLoading(true);
        setQuoteError(null);
        dispatch(walletPaymentQuote({ dbId, purpose: forPurpose }, (res) => {
            if (reqId !== quoteReqRef.current) return; // stale response — a newer request owns the state
            setLoading(false);
            if (res?.statusCode && res.statusCode !== 200) {
                setQuoteError(res?.message ?? res?.error ?? "Could not calculate the top-up amount — please try again");
                return;
            }
            setQuote(res?.result ?? res);
        }));
    };

    // purpose is part of the duplicate-open-link channel — the active-link banner
    // must always describe the channel the link will actually be created on
    useEffect(() => {
        if (dbId) fetchQuote(purpose);
    }, [dbId, purpose]);

    const currency = quote?.currency || 'INR';
    const money = (v) => numberWithComaToFixed(v ?? 0, currency);
    // while a (re)fetch is in flight the stored active link may belong to the OTHER
    // purpose channel — never render or gate on it until the fresh response lands
    const activeLink = loading ? null : quote?.activeLink;
    const blocked = !!activeLink && !cancelExisting;
    // custom mode must stay usable even when the quote engine has nothing to bill
    const disableActions = !!saving || blocked || (mode === 'auto' && (loading || !!quoteError));

    const handle = {
        mode: (value) => {
            setMode(value);
            setServerError(null);
            // auto-deduct rides on custom amounts only (a quote total IS wallet money);
            // cancel-consent never survives a mode switch — it was given for whichever
            // channel's link was on screen at the time
            if (value !== 'custom') setAutoDeduct(false);
            setCancelExisting(false);
            validator.current.hideMessages();
        },
        autoDeduct: (checked) => {
            setAutoDeduct(checked);
            setServerError(null);
            setCancelExisting(false); // the cancel consent belonged to the other channel's link
        },
        // back to a fresh form from the success view (the new link now shows as the active-link banner)
        createAnother: () => {
            setGeneratedLink(null);
            setServerError(null);
            setCancelExisting(false);
            setCustomAmount("");
            setNote("");
            validator.current.hideMessages();
            // when the last link was auto-deduct, resetting the flag flips purpose 5->4
            // and the [dbId, purpose] effect refetches — an explicit call here too would
            // race two identical requests; only fetch directly when purpose won't change
            if (autoDeduct) setAutoDeduct(false);
            else fetchQuote(PURPOSE_MANUAL_LINK);
        },
        copy: (url) => {
            navigator.clipboard?.writeText(url).then(
                () => notificationToast("success", "Copied", "Payment link copied to clipboard"),
                () => notificationToast("error", "Copy failed", "Select and copy the link manually")
            );
        },
        run: (action) => {
            if (disableActions) return;
            if (mode === 'custom' && !validator.current.allValid()) {
                validator.current.showMessages();
                return;
            }
            setSaving(action);
            setServerError(null);
            const payload = {
                dbId,
                purpose,
                cancelExisting,
                ...(note.trim() ? { description: note.trim() } : {}),
                ...(mode === 'custom'
                    ? { amount: Number(customAmount), ...(autoDeduct ? { autoDeduct: true } : {}) }
                    // the link must be for EXACTLY the previewed total — the server
                    // re-computes and rejects if anything changed since this preview
                    : (quote?.totalAmount > 0 ? { expectedAmount: quote.totalAmount } : {})),
            };
            const actionFn = action === 'send' ? walletPaymentGenerateAndSend : walletPaymentGenerate;
            dispatch(actionFn(payload, (res) => {
                setSaving(null);
                if (res?.statusCode && res.statusCode !== 200) {
                    // inline red line — not a toast; refresh the quote so an active-link 412 shows its banner
                    setServerError(res?.message ?? res?.error ?? "Could not create the payment link — please try again");
                    fetchQuote();
                    return;
                }
                const row = res?.result ?? res;
                if (onSuccess) onSuccess(row);
                if (action === 'send') {
                    notificationToast("success", "Link sent", `Payment link emailed to ${(row?.sentTo || []).join(', ') || 'the company'}`);
                    if (onClose) onClose();
                } else {
                    // switch to the success view — the admin copies the link from there
                    setGeneratedLink(row);
                    setCancelExisting(false);
                }
            }));
        },
    };

    const gstLabel = quote
        ? (!quote.isIndia ? 'No GST (outside India)' : (quote.isGujarat ? `CGST ${quote.gst?.cgstPercent}% + SGST ${quote.gst?.sgstPercent}%` : `IGST ${quote.gst?.igstPercent}%`))
        : '';

    return (
        <UModal open onClose={onClose} maxWidth={1100} position="right" closeOnOutsideClick
            header={<h4>Generate Payment Link</h4>}
            footer={generatedLink
                ? <div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                    <UButton cn="u_maxw-160 u_ws-nowrap" variant="white" title="Create another link" onClick={handle.createAnother}>Create Another</UButton>
                    <UButton cn="u_maxw-120" variant="blue" title="Done" onClick={onClose}>Done</UButton>
                </div>
                : <div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                    <UButton cn="u_maxw-120" disabled={!!saving} variant="white" type="cancel" onClick={onClose} />
                    <UButton cn="u_maxw-160 u_ws-nowrap" disabled={disableActions} loading={saving === 'generate'} variant="white" title="Create the link and copy it — no email is sent" onClick={() => handle.run('generate')}>Generate Only</UButton>
                    <UButton cn="u_maxw-180 u_ws-nowrap" disabled={disableActions} loading={saving === 'send'} variant="blue" title="Create the link and email it to the company" onClick={() => handle.run('send')}>Generate &amp; Send</UButton>
                </div>}>
            {generatedLink && (
                <div className="u_p-20">
                    {/* success view — the form and warnings never mix with the result */}
                    <div className="u_p-15 u_bg-green-1 u_radius-4 u_mb-20">
                        <div className="u_flex u_align-center u_gap-10">
                            <Icon.CheckMark fill={COLOR.u_green} size={18} />
                            <span className="u_font-16 u_fw-700 u_color-title">Payment link created</span>
                        </div>
                        <p className="u_font-12 u_color-font u_pt-5">
                            No email has been sent. Copy the link below and share it yourself, or use "Resend email" from the Payment Links list anytime.
                        </p>
                    </div>

                    <div className="u_row">
                        <Detail label="Amount">{numberWithComaToFixed(generatedLink.amount ?? 0, generatedLink.currency || currency)} {generatedLink.currency || currency}</Detail>
                        <Detail label="Reference">{generatedLink.referenceId || '-'}</Detail>
                        <Detail label="Status">Created — awaiting payment</Detail>
                        {generatedLink?.meta?.autoDeduct === true && (
                            <Detail label="Type">Additional charge — auto-deducts from the wallet once paid</Detail>
                        )}
                        {generatedLink?.meta?.note && <Detail label="Note">{generatedLink.meta.note}</Detail>}
                    </div>

                    <p className="u_font-12 u_color-font u_pb-5">Payment Link</p>
                    <div className="u_flex u_align-center u_gap-10">
                        <span className="u_font-14 u_color-title u_one-line u_flex-1">{generatedLink.shortUrl || '-'}</span>
                        {generatedLink.shortUrl && (
                            <UButton cn="u_maxw-100" variant="white" title="Copy link" onClick={() => handle.copy(generatedLink.shortUrl)}>Copy</UButton>
                        )}
                    </div>
                </div>
            )}
            {!generatedLink && <div className="u_p-20">
                <div className="u_row">
                    <div className="u_col-5 u_mb-20">
                        <UInput label="Amount Type" select selectValue={mode}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={MODE_OPTIONS}
                                placeholder=" "
                                name="mode"
                                value={MODE_OPTIONS.find(o => o.value === mode)}
                                onChange={(e) => handle.mode(e?.value)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                    </div>
                    {mode === 'custom' && (
                        <div className="u_col-4 u_mb-20">
                            <UInput label={`Amount (${currency})`} asterisk
                                hasError={validator.current.message("amount", customAmount, "required|numeric|min:1,num|max:10000000,num")}>
                                <input
                                    min={0}
                                    type="number"
                                    onWheelCapture={e => e.target.blur()}
                                    name="amount"
                                    placeholder=" "
                                    className="u_login-input"
                                    value={customAmount}
                                    onChange={(e) => { setServerError(null); setCustomAmount(e.target.value); }}
                                    onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                    autoComplete="off"
                                />
                            </UInput>
                            <p className="u_small-font u_color-font u_pt-5">This exact amount will be requested — enter it including GST, if any.</p>
                        </div>
                    )}
                </div>

                <div className="u_row">
                    <div className="u_col-9 u_mb-20">
                        <UInput label="Note" textarea>
                            <textarea
                                maxLength={500}
                                name="linkNote"
                                placeholder=" "
                                className="u_textarea u_textarea-two-rows"
                                value={note}
                                onChange={(e) => { setServerError(null); setNote(e.target.value); }}
                                autoComplete="off"
                            />
                        </UInput>
                        <p className="u_small-font u_color-font u_pt-5">
                            Optional — what this payment is for. Shown on the Razorpay checkout page, in the payment email, and in the Payment Links list.
                        </p>
                    </div>
                </div>

                {mode === 'custom' && (
                    <div className="u_mb-20">
                        <label className="u_flex u_align-center u_gap-10 u_cp">
                            <input type="checkbox" checked={autoDeduct} onChange={(e) => handle.autoDeduct(e.target.checked)} />
                            <span className="u_font-14 u_fw-600 u_color-title">Auto-deduct after payment (additional charge)</span>
                        </label>
                        <p className="u_small-font u_color-font u_pt-5 u_pl-25">
                            Use this when the payment is for an additional charge, not a wallet top-up. When the company pays,
                            the amount is credited to the wallet and immediately deducted as a charge — both entries appear in
                            the wallet history, and the wallet balance is not increased.
                        </p>
                    </div>
                )}

                {mode === 'auto' && loading && <TSkeleton />}

                {mode === 'auto' && !loading && quoteError && (
                    <div className="u_mb-20">
                        <div className="u_error_message">{quoteError}</div>
                        <UButton variant="white" cn="u_mt-10" title="Retry" onClick={fetchQuote}>Retry</UButton>
                    </div>
                )}

                {mode === 'auto' && !loading && !quoteError && quote && (
                    <React.Fragment>
                        <div className="u_flex u_align-center u_flex-wrap u_gap-10 u_mb-20">
                            <UTags className="u_ib" color={COLOR.u_blue} title={`Currency : ${currency}`} />
                            <UTags className="u_ib" color={COLOR.u_blue} title={`Live employees : ${quote.liveCount}`} />
                            <UTags className="u_ib" color={quote.isIndia ? COLOR.u_orange : COLOR.u_green} title={gstLabel} />
                        </div>

                        <div className="u_table-resource u_table-resource-no-sticky u_mb-10">
                            <table>
                                <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Product</th>
                                        <th>Employees</th>
                                        <th>Months</th>
                                        <th>Price / Month</th>
                                        <th>Amount</th>
                                        <th>GST</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(quote.perAppBreakdown || []).map((row) => (
                                        <tr key={row.appName}>
                                            <td>{row.displayName}</td>
                                            <td>{row.employees}{row.nonEssEmployees > 0 ? ` (+${row.nonEssEmployees} non-ESS)` : ''}</td>
                                            <td>{row.months}</td>
                                            <td>{money(row.price)}</td>
                                            <td>
                                                {money(row.subTotal)}
                                                {(row.addons > 0 || row.nonESS > 0) && (
                                                    <div className="u_small-font u_color-font">
                                                        {[
                                                            row.addons > 0 ? `Add-ons ${money(row.addons)}` : null,
                                                            row.nonESS > 0 ? `Non-ESS ${money(row.nonESS)}` : null,
                                                        ].filter(Boolean).join(' · ')}
                                                    </div>
                                                )}
                                            </td>
                                            <td>{quote.isIndia ? money(row.taxAmount) : '-'}</td>
                                            <td className="u_text-bold">{money(row.total)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="u_flex u_content-end u_mb-20">
                            <div className="u_minw-320">
                                <div className="u_flex u_content-between u_align-center u_py-4">
                                    <span className="u_font-14 u_color-font">Subtotal</span>
                                    <span className="u_font-14 u_color-title">{money(quote.baseAmount)}</span>
                                </div>
                                <div className="u_flex u_content-between u_align-center u_py-4">
                                    <span className="u_font-14 u_color-font">GST{quote.isIndia ? ` (${gstLabel})` : ''}</span>
                                    <span className="u_font-14 u_color-title">{quote.isIndia ? money(quote.gst?.amount) : '-'}</span>
                                </div>
                                <div className="u_flex u_content-between u_align-center u_gap-10 u_py-4 u_bt-light">
                                    <span className="u_font-16 u_text-bold u_color-title">Total to request</span>
                                    <span className="u_font-18 u_text-bold u_color-title">{money(quote.totalAmount)}</span>
                                </div>
                                <p className="u_font-12 u_color-font u_text-right">Rounded to whole {currency}</p>
                            </div>
                        </div>
                    </React.Fragment>
                )}

                {activeLink && (
                    <div className="u_mb-20">
                        <div className="u_flex u_align-center u_gap-10">
                            <UTags className="u_ib" color={COLOR.u_orange} title="Active link exists" />
                            <span className="u_small-font u_color-font">
                                A {money(activeLink.amount)} link ({activeLink.referenceId}) is still open{(activeLink.sentTo || []).length ? ` — already emailed to ${activeLink.sentTo.join(', ')}` : ''}. Creating a new one will cancel it, and the old link will stop working.
                            </span>
                        </div>
                        <label className="u_flex u_align-center u_gap-10 u_mt-10 u_cp">
                            <input type="checkbox" checked={cancelExisting} onChange={(e) => setCancelExisting(e.target.checked)} />
                            <span className="u_small-font">Cancel the existing link and create a new one</span>
                        </label>
                    </div>
                )}

                {serverError && <div className="u_error_message u_mb-10">{serverError}</div>}
                {/* fallback: active-link 412 on a company whose quote fails (no billable plans) —
                    the banner above never renders there, so offer the cancel-first option here */}
                {serverError && !activeLink && /active payment link/i.test(serverError) && (
                    <label className="u_flex u_align-center u_gap-10 u_mb-10 u_cp">
                        <input type="checkbox" checked={cancelExisting} onChange={(e) => setCancelExisting(e.target.checked)} />
                        <span className="u_small-font">Cancel the existing link and create a new one</span>
                    </label>
                )}
            </div>}
        </UModal>
    );
};

export default PaymentQuoteModal;
