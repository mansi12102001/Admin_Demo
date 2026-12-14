import React, {useState} from 'react';
import {useDispatch} from 'react-redux';
import UModal from 'ubs-framework/v2/UModal/NewUModal';
import UButton from 'ubs-framework/v2/UButton';
import UInput from 'ubs-framework/v2/UInput';
import UDatePicker from 'ubs-framework/v2/UDatePicker';
import {notificationToast, numberWithComaToFixed} from 'ubs-framework/v2/common/function';
import AttachmentPicker from '../../../customer/company/wallet/components/attachment-picker';
import AttachmentThumbs from '../../../customer/company/wallet/components/attachment-thumbs';
import {walletTdsClaimPaymentUpdate} from '../../../../store/action/billing-wallet';
import {withCdnUrl} from './constants';

const PayoutEditModal = ({claim, onClose, onDone}) => {
    const dispatch = useDispatch();

    const [referenceNumber, setReferenceNumber] = useState(claim?.payment?.referenceNumber || '');
    const [paidAt, setPaidAt] = useState(claim?.payment?.paidAt ? new Date(claim.payment.paidAt) : null);
    const [note, setNote] = useState(claim?.payment?.note || '');
    const [removedKeys, setRemovedKeys] = useState([]);
    const [newFiles, setNewFiles] = useState([]);
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [saving, setSaving] = useState(false);

    const savedAttachments = (claim?.payment?.attachments || []).filter(a => !removedKeys.includes(String(a?.key)));

    const validate = () => {
        const errors = {};
        if (String(referenceNumber).trim().length < 2) errors.referenceNumber = 'Enter the payout reference number';
        if (!paidAt) errors.paidAt = 'Select the paid date';
        else if (new Date(paidAt).getTime() > Date.now()) errors.paidAt = 'Paid date cannot be in the future';
        if (String(note).trim().length < 2) errors.note = 'Enter a note for the payout record';
        if (savedAttachments.length + newFiles.length < 1) errors.files = 'The payout record must keep at least 1 proof attachment';
        if (savedAttachments.length + newFiles.length > 3) errors.files = 'The payout record can hold up to 3 proof attachments';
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
        if (removedKeys.length) formData.append('removeKeys', JSON.stringify(removedKeys));
        newFiles.forEach(f => {
            const rId = Math.random().toString(36).substr(2, 9).toString();
            formData.append(rId, f.fileObj);
        });
        dispatch(walletTdsClaimPaymentUpdate(formData, (res) => {
            setSaving(false);
            if (res?.result?._id) {
                notificationToast('success', 'Updated', 'Payout record updated');
                if (onDone) onDone(res);
                onClose();
            } else {
                setServerError(res?.message ?? res?.error ?? 'Could not update the payout record - please retry');
            }
        }));
    };

    return (
        <UModal open onClose={() => { if (!saving) onClose(); }} maxWidth={520}
            header={<h4>Edit Payout Record</h4>}
            footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                <UButton cn="u_maxw-120 u_ws-nowrap" variant="white" title="Cancel" disabled={saving} onClick={() => { if (!saving) onClose(); }}/>
                <UButton cn="u_maxw-160 u_ws-nowrap" variant="blue" loading={saving} title={saving ? 'Saving...' : 'Save Changes'} disabled={saving} onClick={submit}/>
            </div>}>
            <div className="u_p-20">
                <p className="u_color-font u_mb-15">
                    Payout record of the <b className="u_color-title">{numberWithComaToFixed(claim?.claimAmount ?? 0, claim?.currency || 'INR')}</b> claim
                    {claim?.companyName ? <> of <b className="u_color-title">{claim.companyName}</b></> : null}.
                    Every change lands in the claim's activity trail.
                </p>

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
                            name="tdsPayoutEditDate"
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

                {savedAttachments.length > 0 && (
                    <div className="u_mb-10">
                        <p className="u_font-12 u_color-font u_pb-5">Saved proofs (delete marks for removal on save)</p>
                        <AttachmentThumbs attachments={savedAttachments.map(withCdnUrl)}
                            onRemove={(file) => { setRemovedKeys(prev => [...prev, String(file?.key)]); setFieldErrors(prev => ({...prev, files: null})); }}/>
                    </div>
                )}

                <div className="u_mb-15">
                    <AttachmentPicker
                        files={newFiles}
                        setFiles={(next) => { setNewFiles(next); setFieldErrors(prev => ({...prev, files: null})); }}
                        existingCount={savedAttachments.length}
                        disabled={saving}
                        label="Add Payout Proof"
                        tooltipText="PNG, JPG or PDF, max 3MB each — the record keeps at most 3 proofs in total."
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

export default PayoutEditModal;
