import React, { useState } from 'react';
import { useDispatch } from "react-redux";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UButton from "ubs-framework/v2/UButton";
import UInput from "ubs-framework/v2/UInput";
import { numberWithComaToFixed } from "ubs-framework/v2/common/function";
import { proformaInvoiceDelete } from "../../../../../store/action/organization";

const PAYMENT_MODE_LABEL = {
    1: 'Cash',
    2: 'UPI',
    3: 'Card',
    4: 'Bank Transfer',
    5: 'Razorpay',
    6: 'Wallet',
};

const DeleteInvoice = ({ deleteInvoice, close, onDeleted }) => {
    const dispatch = useDispatch();

    const impact = deleteInvoice?.impact || {};
    const currency = impact.currency || 'INR';

    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");
    const [typed, setTyped] = useState("");

    const expected = String(impact.invoiceNumber || '').trim();
    const canConfirm = expected.length > 0 && typed.trim().toUpperCase() === expected.toUpperCase();

    const confirm = () => {
        if (!canConfirm || deleting) return;
        setDeleting(true);
        setError("");
        dispatch(proformaInvoiceDelete({ _id: deleteInvoice._id, confirmCascade: true }, (res) => {
            setDeleting(false);
            if (res?.statusCode !== 200) {
                setError(res?.message ?? res?.error ?? "Could not delete this invoice — refresh the list and try again.");
                return;
            }
            onDeleted(res);
            close();
        }));
    };

    return (
        <UModal
            open
            onClose={() => !deleting && close()}
            maxWidth={620}
            header={<h4>Delete Invoice {impact.invoiceNumber}?</h4>}
            footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                <UButton cn="u_maxw-120" disabled={deleting} variant="white" type="cancel" onClick={close} />
                <UButton cn="u_maxw-220" disabled={deleting || !canConfirm} loading={deleting} variant="red"
                    type="Delete invoice & tax invoice" onClick={confirm} />
            </div>}
        >
            <div className="u_p-20">
                <p className="u_font-14 u_color-title u_mb-10">
                    This invoice has {numberWithComaToFixed(impact.totalPaid ?? 0, currency)} recorded against it.
                    Deleting it also removes everything below — this cannot be undone from the panel.
                </p>

                <p className="u_font-12 u_color-font u_mb-5">
                    • Proforma invoice <span className="u_text-bold">{impact.invoiceNumber}</span> — {numberWithComaToFixed(impact.netPayable ?? 0, currency)}
                </p>
                {impact.taxInvoiceNumber ? (
                    <p className="u_font-12 u_color-font u_mb-5">
                        • Tax invoice <span className="u_text-bold">{impact.taxInvoiceNumber}</span>
                    </p>
                ) : null}
                {(impact.receipts || []).map((receipt, index) => (
                    <p key={`${receipt.receiptNumber}-${index}`} className="u_font-12 u_color-font u_mb-5">
                        • Receipt <span className="u_text-bold">{receipt.receiptNumber || '(no number)'}</span> — {numberWithComaToFixed(receipt.amount ?? 0, currency)}
                        {receipt.paymentMode ? ` (${PAYMENT_MODE_LABEL[receipt.paymentMode] || 'Other'})` : ''}
                    </p>
                ))}
                {impact.pendingClaims > 0 ? (
                    <p className="u_font-12 u_color-font u_mb-5">
                        • {impact.pendingClaims} open TDS claim{impact.pendingClaims === 1 ? '' : 's'} raised on that receipt
                    </p>
                ) : null}

                <p className="u_font-12 u_color-font u_mt-10">
                    The invoice, receipt and tax invoice numbers go back into the numbering pool and are reused by the next document.
                </p>
                {impact.creditReleased > 0 ? (
                    <p className="u_font-12 u_color-font u_mt-5">
                        {numberWithComaToFixed(impact.creditReleased, currency)} of advance credit returns to this customer's balance and can be applied to another invoice.
                    </p>
                ) : null}

                {impact.onlineCollected > 0 ? (
                    <div className="u_p-10 u_bg-red-1 u_radius-4 u_mt-10">
                        <p className="u_font-12 u_color-red">
                            {impact.onlineCollected} payment link{impact.onlineCollected === 1 ? ' was' : 's were'} actually paid online.
                            The money stays with the payment gateway — refund or re-book it manually, deleting the invoice does not return it.
                        </p>
                    </div>
                ) : null}

                <div className="u_mt-15">
                    <UInput label={`Type ${expected} to confirm`} asterisk hasError={!!error}>
                        <input
                            type="text"
                            name="confirmInvoiceNumber"
                            placeholder=" "
                            className="u_login-input"
                            autoComplete="off"
                            value={typed}
                            disabled={deleting}
                            onChange={(e) => { setTyped(e.target.value); if (error) setError(""); }}
                        />
                    </UInput>
                </div>

                {error ? <div className="u_error_message u_mt-5">{error}</div> : null}
            </div>
        </UModal>
    );
};

export default DeleteInvoice;
