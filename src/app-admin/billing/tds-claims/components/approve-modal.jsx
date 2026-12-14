import React, {useState} from 'react';
import {useDispatch} from 'react-redux';
import UModal from 'ubs-framework/v2/UModal/NewUModal';
import UButton from 'ubs-framework/v2/UButton';
import UInput from 'ubs-framework/v2/UInput';
import UDatePicker from 'ubs-framework/v2/UDatePicker';
import {notificationToast, numberWithComaToFixed} from 'ubs-framework/v2/common/function';
import AttachmentPicker from '../../../customer/company/wallet/components/attachment-picker';
import {walletTdsClaimApprove} from '../../../../store/action/billing-wallet';

const ApproveModal = ({claim, onClose, onDone}) => {
    const dispatch = useDispatch();

    const [referenceNumber, setReferenceNumber] = useState('');
    const [paidAt, setPaidAt] = useState(null);
    const [note, setNote] = useState('');
    const [files, setFiles] = useState([]);
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [saving, setSaving] = useState(false);

    const validate = () => {
        const errors = {};
        if (String(referenceNumber).trim().length < 2) errors.referenceNumber = 'Enter the payout reference number';
        if (!paidAt) errors.paidAt = 'Select the paid date';
        else if (new Date(paidAt).getTime() > Date.now()) errors.paidAt = 'Paid date cannot be in the future';
        if (String(note).trim().length < 2) errors.note = 'Enter a note for the payout record';
        if (!files.length) errors.files = 'Attach the payout proof (bank advice / payment screenshot) — at least 1 file is required';
        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const submit = () => {
        if (saving || !validate()) return;
        setSaving(true);
        setServerError('');
        const formData = new FormData();
        formData.append('claimId', String(claim?._id));
        formData.append('referenceNumber', String(referenceNumber).trim());
        formData.append('paidAt', new Date(paidAt).toISOString());
        formData.append('note', String(note).trim());
        files.forEach(f => {
            const rId = Math.random().toString(36).substr(2, 9).toString();
            formData.append(rId, f.fileObj);
        });
        dispatch(walletTdsClaimApprove(formData, (res) => {
            setSaving(false);
            if (res?.result?._id) {
                notificationToast('success', 'Approved', 'Claim approved and marked as paid');
                if (onDone) onDone(res);
                onClose();
            } else {
                setServerError(res?.message ?? res?.error ?? 'Could not approve the claim - please retry');
            }
        }));
    };

    return (
        <UModal open onClose={() => { if (!saving) onClose(); }} maxWidth={520}
            header={<h4>Approve as Paid</h4>}
            footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                <UButton cn="u_maxw-120 u_ws-nowrap" variant="white" title="Cancel" disabled={saving} onClick={() => { if (!saving) onClose(); }}/>
                <UButton cn="u_maxw-200 u_ws-nowrap" variant="blue" loading={saving} title={saving ? 'Approving...' : 'Approve & Mark Paid'} disabled={saving} onClick={submit}/>
            </div>}>
            <div className="u_p-20">
                <p className="u_color-font u_mb-15">
                    Record the payout you have already made for this claim of{' '}
                    <b className="u_color-title">{numberWithComaToFixed(claim?.claimAmount ?? 0, claim?.currency || 'INR')}</b>
                    {claim?.receiptNumber ? <> against receipt <b className="u_color-title">{claim.receiptNumber}</b></> : null}.
                </p>

                {!claim?.receiptId && (
                    <div className="u_bg-thead u_radius-4 u_p-10 u_mb-15">
                        <p className="u_font-12 u_fw-600 u_color-orange">
                            Direct payment claim — there is no receipt behind it. Verify the client's
                            reference ({claim?.settlementReference || '-'}) against the certificate before approving.
                        </p>
                    </div>
                )}

                <div className="u_mb-15">
                    <UInput label="Payout Reference Number" asterisk hasError={fieldErrors.referenceNumber}>
                        <input type="text" value={referenceNumber}
                            placeholder="NEFT / UTR / cheque number"
                            onChange={(e) => { setReferenceNumber(e.target.value); setFieldErrors(prev => ({...prev, referenceNumber: null})); }}/>
                    </UInput>
                </div>

                <div className="u_mb-15">
                    <UInput label="Paid Date" datepicker asterisk selectDate={paidAt} hasError={fieldErrors.paidAt}>
                        <UDatePicker
                            selected={paidAt}
                            onChange={(e) => { setPaidAt(e); setFieldErrors(prev => ({...prev, paidAt: null})); }}
                            name="tdsPaidAt"
                            dateFormat="dd/MM/yyyy"
                            maxDate={new Date()}
                            popperPlacement="bottom-start"
                        />
                    </UInput>
                </div>

                <div className="u_mb-15">
                    <UInput label="Note" textarea asterisk hasError={fieldErrors.note}>
                        <textarea className="u_textarea u_textarea-two-rows" value={note}
                            placeholder=" "
                            onChange={(e) => { setNote(e.target.value); setFieldErrors(prev => ({...prev, note: null})); }}/>
                    </UInput>
                </div>

                <div className="u_mb-15">
                    <AttachmentPicker
                        files={files}
                        setFiles={(next) => { setFiles(next); setFieldErrors(prev => ({...prev, files: null})); }}
                        disabled={saving}
                        label="Payout Proof"
                        asterisk
                        tooltipText="Mandatory — attach the bank advice / payment screenshot (1 to 3 files: PNG, JPG or PDF, max 3MB each)."
                    />
                    {fieldErrors.files && <p className="u_small-font u_color-red u_mt-4">{fieldErrors.files}</p>}
                </div>

                {serverError && (
                    <div className="u_bg-red-1 u_radius-4 u_p-10 u_mb-10">
                        <p className="u_font-12 u_fw-700 u_color-red">{serverError}</p>
                    </div>
                )}
            </div>
        </UModal>
    );
};

export default ApproveModal;
