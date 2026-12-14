/**
 * Wallet entry modal — ONE reusable component for both flows:
 *  - New entry: pick the type (Credit/Debit/Refund) inside the modal
 *  - Edit (pass `entry`): same modal, type + currency locked, amount/reference/
 *    note/attachments editable; the wallet moves by the amount difference
 */
import React, { useRef, useState } from 'react';
import { useDispatch } from "react-redux";
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import Select from "react-select";
import Validator from "simple-react-validator";
import { useForceUpdate } from "ubs-framework/v2/hooks/useForceUpdate";
import { notificationToast, numberWithComaToFixed } from "ubs-framework/v2/common/function";
import { walletEntryCreate, walletEntryUpdate } from "../../../../../store/action/billing-wallet";
import AttachmentPicker from "./attachment-picker";
import AttachmentThumbs from "./attachment-thumbs";

const round2 = (n) => Number(Number(n).toFixed(2));

const CURRENCY_OPTIONS = [
    { value: "INR", label: "INR (₹)" },
    { value: "USD", label: "USD ($)" },
];

const TYPE_OPTIONS = [
    { value: "credit", label: "Credit" },
    { value: "debit", label: "Debit" },
    { value: "refund", label: "Refund" },
];

const DIRECTION_META = {
    credit: { title: "Credit Wallet", button: "Credit", toast: "credited", moneyOut: false },
    debit: { title: "Debit Wallet", button: "Debit", toast: "debited", moneyOut: true },
    refund: { title: "Refund from Wallet", button: "Refund", toast: "refunded", moneyOut: true },
};

// constant.ADMIN.WALLET_LEDGER_TYPE (backend) — display label for a locked (edit-mode) type
const LEDGER_TYPE_LABEL = { 1: 'Razorpay Top-up', 2: 'Credit', 3: 'Debit', 4: 'Invoice Deduction', 5: 'Adjustment', 6: 'Refund', 7: 'Charge Deduction' };

const ManualEntryModal = ({ direction = "credit", entry = null, dbId, balance = 0, defaultCurrency = "INR", currencyLocked = false, onClose, onSuccess }) => {
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: { forceUpdate }
    }));

    const isEdit = !!entry;
    const originalAmount = Math.abs(entry?.amount ?? 0);
    const isCreditEntry = isEdit && (entry?.amount ?? 0) >= 0;
    const editTypeLabel = LEDGER_TYPE_LABEL[entry?.type] || (isCreditEntry ? 'Credit' : 'Debit');

    // the entry type is chosen INSIDE the modal (single "New Entry" button opens it);
    // in edit mode the type is locked to the entry's own
    const [entryType, setEntryType] = useState(DIRECTION_META[direction] ? direction : "credit");
    const meta = DIRECTION_META[entryType];

    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState(null);
    const [values, setValues] = useState(() => isEdit
        ? { amount: String(originalAmount), reference: entry?.reference || "", note: entry?.note || "", currency: entry?.currency || "INR" }
        : { amount: "", reference: "", note: "", currency: defaultCurrency || "INR" });
    const [files, setFiles] = useState([]);
    // saved-attachment keys staged for removal — applied on Save, restorable till then
    const [removedKeys, setRemovedKeys] = useState([]);
    // keys whose removal has been COMMITTED server-side (edit is two requests: fields+
    // removes as JSON, then adds as multipart; if the upload fails after request 1
    // committed, a retry must not re-send the already-applied changes)
    const [committedKeys, setCommittedKeys] = useState([]);
    // change detection runs against what the SERVER currently holds, not the stale
    // entry prop — the baseline advances when request 1 commits
    const [baseline, setBaseline] = useState(() => ({ amount: originalAmount, reference: entry?.reference || "", note: entry?.note || "" }));
    // one key per modal-open: double-click / retry can never post the entry twice (create only)
    const [idempotencyKey] = useState(() => `manual-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
    const savingRef = useRef(false); // in-flight guard — a fast double-click can beat the disabled re-render

    // same url filter as AttachmentThumbs, so the "(N)" count always matches the visible tiles
    const remainingAttachments = (entry?.attachments || []).filter(a => a?.url && !removedKeys.includes(a?.key) && !committedKeys.includes(a?.key));
    const existingCount = remainingAttachments.length;
    const lockCurrency = isEdit || currencyLocked;
    // refunds move money out for a reason the ledger can't see — the note is the only
    // audit record, so it is mandatory (backend enforces the same; 6 = Manual Refund)
    const isRefund = isEdit ? entry?.type === 6 : entryType === 'refund';

    // money limits — warn BEFORE the server does (backend guards atomically anyway)
    const amountNum = Number(values.amount);
    let limitMessage = null, limitHint = null;
    if (isEdit) {
        // increasing a debit (or shrinking a credit) can use at most the money left in the wallet
        if (isCreditEntry) {
            const spent = round2(Math.max(0, originalAmount - balance));
            if (spent > 0) {
                limitHint = `${numberWithComaToFixed(spent, values.currency)} of this credit is already spent — amount cannot go below ${numberWithComaToFixed(spent, values.currency)}.`;
                if (amountNum < spent) limitMessage = limitHint;
            }
        } else {
            const maxDebit = round2(originalAmount + balance);
            limitHint = `Wallet balance is ${numberWithComaToFixed(balance, values.currency)} — this ${entry?.type === 6 ? 'refund' : 'debit'} can be at most ${numberWithComaToFixed(maxDebit, values.currency)}.`;
            if (amountNum > maxDebit) {
                limitMessage = `Wallet has only ${numberWithComaToFixed(balance, values.currency)} available — this amount can be at most ${numberWithComaToFixed(maxDebit, values.currency)}.`;
            }
        }
    } else if (meta.moneyOut && amountNum > balance) {
        // money-out can never overdraw the wallet
        limitMessage = `Wallet has only ${numberWithComaToFixed(balance, values.currency)} — a ${entryType} cannot exceed the available balance.`;
    }

    const inlineError = limitMessage ?? serverError;
    const inlineErrorLine = inlineError ? <div className="u_error_message">{inlineError}</div> : null;

    const stopSaving = () => { savingRef.current = false; setSaving(false); };

    const saveCreate = () => {
        // multipart form-data — backend busboy flattens fields; empty values must NOT be appended
        const formData = new FormData();
        formData.append('dbId', dbId);
        formData.append('direction', entryType);
        formData.append('amount', Number(values.amount));
        formData.append('currency', values.currency);
        formData.append('idempotencyKey', idempotencyKey);
        if (values.reference?.trim()) formData.append('reference', values.reference.trim());
        if (values.note?.trim()) formData.append('note', values.note.trim());
        files.forEach(f => {
            const rId = Math.random().toString(36).substr(2, 9).toString();
            formData.append(rId, f.fileObj);
        });

        dispatch(walletEntryCreate(formData, (res) => {
            stopSaving();
            if (res?.statusCode && res.statusCode !== 200) {
                // inline red line under the field — not a toast
                setServerError(res?.message ?? res?.error ?? `Could not ${entryType} the wallet — please try again`);
                return;
            }
            notificationToast("success", "Done", `Wallet ${meta.toast} successfully`);
            if (onSuccess) onSuccess(res);
            if (onClose) onClose();
        }));
    };

    const saveEdit = () => {
        const trimmed = { amount: Number(values.amount), reference: values.reference?.trim() || "", note: values.note?.trim() || "" };
        const amountChanged = trimmed.amount !== baseline.amount;
        const referenceChanged = trimmed.reference !== baseline.reference;
        const noteChanged = trimmed.note !== baseline.note;
        if (!amountChanged && !referenceChanged && !noteChanged && !files.length && !removedKeys.length) {
            stopSaving();
            notificationToast("error", "Nothing to update", "Change the amount, reference or note — or add/remove an attachment — then save.");
            return;
        }
        // field changes + attachment removals go as plain JSON (so clearing to empty works —
        // busboy rejects empty multipart fields); NEW attachments go as a separate multipart request
        const hasFieldChanges = amountChanged || referenceChanged || noteChanged || removedKeys.length > 0;
        let fieldPayload = null;
        if (hasFieldChanges) {
            fieldPayload = { dbId, entryId: entry._id };
            if (amountChanged) fieldPayload.amount = trimmed.amount;
            if (referenceChanged) fieldPayload.reference = trimmed.reference;
            if (noteChanged) fieldPayload.note = trimmed.note;
            if (removedKeys.length) fieldPayload.removeAttachments = removedKeys;
        }
        let filePayload = null;
        if (files.length) {
            filePayload = new FormData();
            filePayload.append('dbId', dbId);
            filePayload.append('entryId', entry._id);
            files.forEach(f => {
                const rId = Math.random().toString(36).substr(2, 9).toString();
                filePayload.append(rId, f.fileObj);
            });
        }

        const finish = (res) => {
            stopSaving();
            notificationToast("success", "Updated", "Entry updated successfully");
            if (onSuccess) onSuccess(res);
            if (onClose) onClose();
        };
        const fail = (res) => {
            stopSaving();
            // inline red line under the field — not a toast
            setServerError(res?.message ?? res?.error ?? "Could not update the entry — please try again");
        };
        const uploadFiles = () => dispatch(walletEntryUpdate(filePayload, (res2) => {
            if (res2?.statusCode && res2.statusCode !== 200) return fail(res2);
            finish(res2);
        }));

        if (!fieldPayload) { uploadFiles(); return; }
        dispatch(walletEntryUpdate(fieldPayload, (res) => {
            if (res?.statusCode && res.statusCode !== 200) return fail(res);
            // request 1 is committed on the server — advance the baseline so a retry
            // (if the upload below fails) or a further edit never re-applies it
            setBaseline(trimmed);
            if (removedKeys.length) { setCommittedKeys(prev => [...prev, ...removedKeys]); setRemovedKeys([]); }
            if (filePayload) {
                // fields (and the balance move) are already applied — refresh the parent
                // NOW so a failed upload can't leave the page showing a stale balance
                if (onSuccess) onSuccess(res);
                uploadFiles();
                return;
            }
            finish(res);
        }));
    };

    const handle = {
        type: (value) => { setServerError(null); setEntryType(value || 'credit'); },
        change: (value, name) => { setServerError(null); setValues(v => ({ ...v, [name]: value })); },
        save: () => {
            if (savingRef.current) return; // double-click can beat the disabled re-render
            if (!validator.current.allValid() || limitMessage) {
                validator.current.showMessages();
                return;
            }
            savingRef.current = true;
            setSaving(true);
            if (isEdit) saveEdit();
            else saveCreate();
        },
    };

    return (
        <UModal open onClose={onClose} maxWidth={560}
            header={<h4>{isEdit ? "Edit Wallet Entry" : meta.title}</h4>}
            footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                <UButton cn="u_maxw-120" disabled={saving} variant="white" type="cancel" onClick={onClose} />
                <UButton cn="u_maxw-140" disabled={saving} loading={saving} variant="blue" type={isEdit ? "Save" : meta.button} onClick={handle.save} />
            </div>}>
            <div className="u_p-20">
                <div className="u_row">
                    <div className={`u_col-4 u_mb-20 ${isEdit ? "u_disable" : ""}`}>
                        <UInput label="Entry Type" select asterisk selectValue={isEdit ? editTypeLabel : entryType}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={TYPE_OPTIONS}
                                placeholder=" "
                                name="entryType"
                                isDisabled={isEdit}
                                value={isEdit ? { value: 'locked', label: editTypeLabel } : TYPE_OPTIONS.find(o => o.value === entryType)}
                                onChange={(e) => handle.type(e?.value)}
                                maxMenuHeight={120}
                            />
                        </UInput>
                    </div>
                    <div className="u_col-4 u_mb-20">
                        <UInput label="Amount" asterisk
                            hasError={validator.current.message("amount", values.amount, "required|numeric|min:0.01,num")}>
                            <input
                                min={0}
                                type="number"
                                onWheelCapture={e => e.target.blur()}
                                name="amount"
                                placeholder=" "
                                className="u_login-input"
                                value={values.amount}
                                onChange={(e) => handle.change(e.target.value, 'amount')}
                                onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                autoComplete="off"
                            />
                        </UInput>
                    </div>
                    <div className={`u_col-4 u_mb-20 ${lockCurrency ? "u_disable" : ""}`}>
                        <UInput label="Currency" select asterisk selectValue={values.currency}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={CURRENCY_OPTIONS}
                                placeholder=" "
                                name="currency"
                                isDisabled={lockCurrency}
                                value={CURRENCY_OPTIONS.find(o => o.value === values.currency)}
                                onChange={(e) => handle.change(e?.value, 'currency')}
                                maxMenuHeight={120}
                            />
                        </UInput>
                    </div>
                </div>

                {/* full-width hint / error line — never squeezed inside a column */}
                {inlineErrorLine}
                {!inlineError && !isEdit && meta.moneyOut && (
                    <p className="u_font-12 u_color-font u_mb-15">Balance : {numberWithComaToFixed(balance, values.currency)}</p>
                )}
                {!inlineError && isEdit && (
                    <p className="u_font-12 u_color-font u_mb-15">{limitHint || 'Wallet balance adjusts by the difference automatically.'}</p>
                )}
                {inlineError && <div className="u_mb-15"></div>}
                <div className="u_mb-20">
                    <UInput label="Reference"
                        hasError={validator.current.message("reference", values.reference, "max:200")}>
                        <input
                            type="text"
                            name="reference"
                            placeholder=" "
                            className="u_login-input"
                            value={values.reference}
                            onChange={(e) => handle.change(e.target.value, 'reference')}
                            autoComplete="off"
                        />
                    </UInput>
                </div>
                <div className="u_mb-20">
                    <UInput label="Note" textarea asterisk={isRefund}
                        hasError={validator.current.message("note", values.note, isRefund ? "required|min:3|max:1000" : "max:1000")}>
                        <textarea
                            maxLength={1000}
                            name="note"
                            placeholder=" "
                            className="u_textarea u_textarea-two-rows"
                            value={values.note}
                            onChange={(e) => handle.change(e.target.value, 'note')}
                            autoComplete="off"
                        />
                    </UInput>
                </div>
                {/* existing (saved) attachments — delete stages the removal, applied on Save */}
                {isEdit && (entry?.attachments || []).length > 0 && (
                    <div className="u_mb-15">
                        <p className="u_font-12 u_color-font u_pb-5">Already attached ({existingCount})</p>
                        <AttachmentThumbs attachments={remainingAttachments}
                            onRemove={(file) => { if (!file?.key) return; setServerError(null); setRemovedKeys(prev => [...prev, file.key]); }} />
                        {removedKeys.length > 0 && (
                            <p className="u_font-12 u_color-red u_pt-5">
                                {removedKeys.length} attachment{removedKeys.length > 1 ? 's' : ''} will be removed when you save.
                                <span className="u_color-blue u_cp u_ml-5 u_fw-600" onClick={() => setRemovedKeys([])}>Undo</span>
                            </p>
                        )}
                    </div>
                )}
                <AttachmentPicker files={files} setFiles={setFiles} existingCount={existingCount} disabled={saving} />
            </div>
        </UModal>
    );
};

export default ManualEntryModal;
