/**
 * =========================================================================================
 * Component - Approve Invoice Popup
 * =========================================================================================
 *
 **/
import React, {useEffect, useRef, useState} from 'react';
import { useDispatch, useSelector } from "react-redux";
import Select from "react-select";
import * as Icon from 'ubs-icons';
import UCheckBox from 'ubs-framework/v2/UCheckBox';
import UPopup from "ubs-framework/v2/UPopup";
import { COLOR } from "../../../../../common/constant";
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import Validator from "simple-react-validator";
import { useForceUpdate } from "ubs-framework/v2/hooks/useForceUpdate";
import SideModal from '../../../../../common/components/side-modal';
import {getAdvancePaymentList, proformaInvoiceApprove,proformaInvoiceView, recordAdvancePayment} from '../../../../../store/action/organization';
import { notificationToast } from 'ubs-framework/v2/common/function';

const ApproveInvoice = ({ approvedInvoice, setApprovedInvoice,getPorformaInvoice, data,isAdvancePayment, getPaymentReceipt, setIsAdvancePayment,receiptNumber, _CD, orgId, customerName }) => {
    const dispatch = useDispatch();
    const [loader, setLoader] = useState(false);
    const forceUpdate = useForceUpdate();

    const [files, setFiles] = useState([]);
    const [fileError, setFileError] = useState(false);
    const [advancePaymentList, setAdvancePaymentList] = useState([]);
    const [advanceBalance, setAdvanceBalance] = useState(null);
    const [useAdvance, setUseAdvance] = useState(false);


    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: { forceUpdate }
    }));

    // Sample invoice data - replace with actual data passed as props
    const invoiceData = data || {
        recieptNo: advancePaymentList?.result?.nextReceiptNumber?.formatted ?? receiptNumber,
        billingName: _CD?.companyDisplayName || approvedInvoice?.data?.billTo?.billingName,
        amount: !isAdvancePayment ? advancePaymentList?.result?.remainingDue : 0,
        dueDate: "2025-01-15",
        status: "Pending Approval",
        referenceNumber: approvedInvoice?.data?.proformaInvoiceNumber?.formatted,
    };

    const [fieldValues, setFieldValues] = useState({
        // Section 1: Customer & Payment Info
        customerName:invoiceData?.billingName || '',
        paymentNumber: invoiceData?.recieptNo || '',
        amount:invoiceData?.amount ||'',
        bankCharges: 0,
        tdsDeducted: false,
        tdsAmount: 0,

        // Section 2: Payment Details
        paymentDate: new Date(),
        paymentMode: null,
        paymentReceivedOn: new Date(),
        referenceNumber: invoiceData?.referenceNumber ||'',
        notes: '',
    });

    useEffect(() => {
        if (isAdvancePayment) {
            setFieldValues(prev => ({
                ...prev,
                amount: 0,
                bankCharges: 0,
                tdsDeducted: false,
                tdsAmount: 0,
                referenceNumber:'',
            }));
        } else {
            setFieldValues(prev => ({
                ...prev,
                amount: approvedInvoice?.data?.netPayable || 0
            }));
        }
    }, [isAdvancePayment, approvedInvoice]);


    const PAYMENT_MODE = [
        { value: 1, label: 'Cash' },
        { value: 2, label: 'UPI' },
        { value: 3, label: 'Card' },
        { value: 4, label: 'Transfer' }
    ];

    const handle = {
        select: (e, field) => {
            setFieldValues({ ...fieldValues, [field]: e });
        },
        change: (value, field) => {
            setFieldValues({ ...fieldValues, [field]: value });
        },
        checkbox: (field) => {
            setFieldValues({ ...fieldValues, [field]: !fieldValues[field] });
        },
        file: (e) => {
            const selectedFiles = Array.from(e.target.files);
            const newFiles = selectedFiles.map(file => ({
                obj: file,
                url: URL.createObjectURL(file)
            }));
            setFiles([...files, ...newFiles]);
        },
        save: (e) => {
            e.preventDefault();
            if (validator.current.allValid()) {
                setLoader(true);
                const formData = new FormData();

                // basic fields
                formData.append("_id", approvedInvoice?.data?._id);
                formData.append("orgId", _CD?.orgId || approvedInvoice?.data?.companyDetails?.orgId);
                formData.append("isAdvance", isAdvancePayment);
                formData.append("applyCredits", useAdvance);

                Object.keys(fieldValues).forEach(key => {
                    const value = fieldValues[key];
                    if (value === "" || value === null || value === undefined) return;

                    if (value instanceof Date) {
                        formData.append(key, value.toISOString());
                    } else if (typeof value === "object" && value?.value) {
                        formData.append(key, value.value);
                    } else {
                        formData.append(key, value);
                    }
                });

                files.forEach((file, index) => {
                    formData.append("files", file.obj);
                });
                if (isAdvancePayment) {
                    dispatch(recordAdvancePayment(formData, (res) => {
                        if (res?.statusCode === 200) {
                            notificationToast('success', 'Updated', 'Make Advance Payment Successfully',);
                            getPaymentReceipt();
                        }
                    }));
                } else {
                    dispatch(proformaInvoiceApprove(formData, (res) => {
                        if (res?.statusCode === 200) {
                            notificationToast('success', 'Updated', 'Invoice Approved Successfully',);
                            getPorformaInvoice();
                        }else if(res?.statusCode === 400) {
                            const message = res?.message;
                            notificationToast('error', 'Error', message);
                        }
                    }));
                }

                setTimeout(() => {
                    setLoader(false);
                    if(isAdvancePayment) {
                        setIsAdvancePayment(false)
                    }else{
                        setApprovedInvoice(false);
                    }
                }, 500);
            } else {
                validator.current.showMessages();
                forceUpdate();
            }
        },
        close: () => {
            if(isAdvancePayment) {
                setIsAdvancePayment(false);
            }else{
                setApprovedInvoice(false);
            }
        },
    };

    useEffect(() => {
        if(approvedInvoice?.data?.companyDetails?.orgId){
            const params = { orgId: approvedInvoice?.data?.companyDetails?.orgId };
            dispatch(getAdvancePaymentList(params, (res) => {
                if (res?.statusCode === 200) {
                    setLoader(false);
                    setAdvancePaymentList(res?.advancePayments);
                    setAdvanceBalance(res?.totalAvailableAdvance);
                }
            }));
            dispatch(proformaInvoiceView({ _id: approvedInvoice?.data?._id }, (res) => {
                if (res?.statusCode === 200) {
                    setLoader(false);
                    setAdvancePaymentList(prev => ({
                        ...prev,
                        result: res?.result ?? null
                    }));
                }
            }));
        }
    },[approvedInvoice?.data?.companyDetails?.orgId]);

    const dueAmount = advancePaymentList?.result?.remainingDue ?? approvedInvoice?.data?.netPayable ?? 0;

    useEffect(() => {
        if (advancePaymentList?.result?.nextReceiptNumber?.formatted) {
            setFieldValues(prev => ({
                ...prev,
                paymentNumber: advancePaymentList?.result?.nextReceiptNumber?.formatted,
                amount: dueAmount
            }));
        }
    }, [advancePaymentList, dueAmount]);

    return (
        <React.Fragment>
            <SideModal
                open={approvedInvoice}
                maxWidth={750}
                onClose={handle.close}
                header={<h4>{!isAdvancePayment ?'Approve Invoice':'Advance Payment Invoice'}</h4>}
            >
                <form>
                    <div className=" u_p-20">

                        {/* SECTION 1: Customer & Payment Info */}
                        <div className="u_row">
                            <div className="u_col-12 u_mb-20 u_flex u_align-center u_content-between">
                                <h5 className="u_semi-large-font u_color-title u_text-bold">Customer & Payment Information</h5>
                                {!isAdvancePayment && advanceBalance !== null && <div className="u_flex u_align-center u_gap-10">
                                    <UCheckBox
                                        id="use-advance-balance"
                                        label={`Use Advance Balance: ₹${advanceBalance}`}
                                        checked={useAdvance}
                                        onChange={() => {
                                            const newUseAdvance = !useAdvance;
                                            setUseAdvance(newUseAdvance);

                                            // Auto-calculate remaining amount
                                            const due = dueAmount;
                                            const advance = advanceBalance || 0;

                                            let newAmount = due;
                                            if (newUseAdvance) {
                                                const advanceUsed = Math.min(due, advance);
                                                newAmount = due - advanceUsed;
                                            }

                                            setFieldValues(prev => ({ ...prev, amount: newAmount }));
                                        }}
                                        disabled={advanceBalance === 0}
                                    />
                                </div>}

                            </div>

                            <div className="u_col-6 u_mb-15">
                                <UInput label="Customer Name" asterisk
                                    hasError={validator.current.message('customerName', fieldValues?.customerName, 'required')}>
                                    <input type="text" placeholder=" " name="customerName" autoComplete="off"
                                        value={fieldValues?.customerName}
                                        onChange={(e) => handle.change(e?.target?.value, 'customerName')}
                                    />
                                </UInput>
                            </div>

                            <div className="u_col-6 u_mb-15">
                                <UInput label="Payment #" asterisk
                                    hasError={validator.current.message('paymentNumber', fieldValues?.paymentNumber, 'required')}>
                                    <input type="text" placeholder=" " name="paymentNumber" autoComplete="off"
                                        value={fieldValues?.paymentNumber}
                                        onChange={(e) => handle.change(e?.target?.value, 'paymentNumber')}
                                    />
                                </UInput>
                            </div>

                            <div className="u_col-6 u_mb-15">
                                <UInput label="Amount" asterisk
                                    hasError={ isAdvancePayment ? validator.current.message('amount', fieldValues?.amount, 'required')
                                        : validator.current.message('amount', fieldValues?.amount, `required|numeric|max:${dueAmount - (useAdvance ? Math.min(dueAmount, advanceBalance || 0) : 0)},num`)
                                    }>
                                    <input type="number" placeholder=" " name="amount" autoComplete="off"
                                        value={fieldValues?.amount}
                                        onChange={(e) => handle.change(e?.target?.value, 'amount')}
                                    />
                                </UInput>
                            </div>

                            {!isAdvancePayment && <div className="u_col-6 u_mb-15">
                                <UInput label="Bank Charges (if any)"
                                    hasError={validator.current.message('bankCharges', fieldValues?.bankCharges, 'numeric')}>
                                    <input type="number" placeholder=" " name="bankCharges" autoComplete="off"
                                        value={fieldValues?.bankCharges}
                                        onChange={(e) => handle.change(e?.target?.value, 'bankCharges')}
                                        onWheelCapture={e => e.target.blur()}
                                        onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                    />
                                </UInput>
                            </div>}

                            {!isAdvancePayment && <>
                                <div className="u_col-12 u_mb-15">
                                    <div className="u_flex u_align-center u_gap-15">
                                        <p className="u_text-14 u_mr-20">TDS Deducted ?</p>
                                        <UCheckBox
                                            id="noTds"
                                            label="No Tax deducted"
                                            name="noTds"
                                            checked={!fieldValues?.tdsDeducted}
                                            onChange={() => handle.checkbox('tdsDeducted')}
                                            className="u_flex-shrink u_mr-20"
                                        />
                                        <UCheckBox
                                            id="yesTds"
                                            label="Yes, TDS (Income Tax)"
                                            name="yesTds"
                                            checked={fieldValues?.tdsDeducted}
                                            onChange={() => handle.checkbox('tdsDeducted')}
                                            className="u_flex-shrink"
                                        />
                                    </div>
                                </div>

                                {fieldValues?.tdsDeducted && (
                                    <div className="u_col-6 u_mb-15">
                                        <UInput label="TDS Amount" asterisk
                                            hasError={validator.current.message('tdsAmount', fieldValues?.tdsAmount, 'required|numeric')}>
                                            <input type="number" placeholder=" " name="tdsAmount" autoComplete="off"
                                                value={fieldValues?.tdsAmount}
                                                onChange={(e) => handle.change(e?.target?.value, 'tdsAmount')}
                                                onWheelCapture={e => e.target.blur()}
                                                onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                            />
                                        </UInput>
                                    </div>
                                )}
                            </>}
                        </div>

                        {/* SECTION 2: Payment Details */}
                        <div className="u_row u_mt-15">
                            <div className="u_col-12 u_mb-20">
                                <h5 className="u_semi-large-font u_color-title u_text-bold">Payment Details</h5>
                            </div>

                            <div className="u_col-6 u_mb-15">
                                <UInput label="Payment Date" asterisk datepicker selectDate={fieldValues?.paymentDate}
                                    hasError={validator.current.message('paymentDate', fieldValues?.paymentDate, 'required')}>
                                    <UDatePicker
                                        showDisabledMonthNavigation
                                        placeholderText=" "
                                        name='paymentDate'
                                        onChange={(e) => handle.change(e, 'paymentDate')}
                                        selected={fieldValues?.paymentDate ? new Date(fieldValues?.paymentDate) : null}
                                        dateFormat="dd/MM/yyyy"
                                        popperPlacement="bottom-start"
                                    />
                                </UInput>
                            </div>

                            <div className="u_col-6 u_mb-15">
                                <UInput label="Payment Mode" select asterisk selectValue={fieldValues?.paymentMode}
                                    hasError={validator.current.message('paymentMode', fieldValues?.paymentMode, 'required')}>
                                    <Select
                                        className="u_input-select-inner"
                                        placeholder={''}
                                        classNamePrefix="u_select"
                                        options={PAYMENT_MODE}
                                        onChange={(e) => handle.select(e, 'paymentMode')}
                                        value={fieldValues?.paymentMode}
                                    />
                                </UInput>
                            </div>

                            <div className="u_col-6 u_mb-15">
                                <UInput label="Payment Received On" asterisk datepicker selectDate={fieldValues?.paymentReceivedOn}
                                    hasError={validator.current.message('paymentReceivedOn', fieldValues?.paymentReceivedOn, 'required')}>
                                    <UDatePicker
                                        showDisabledMonthNavigation
                                        placeholderText=" "
                                        name='paymentReceivedOn'
                                        onChange={(e) => handle.change(e, 'paymentReceivedOn')}
                                        selected={fieldValues?.paymentReceivedOn ? new Date(fieldValues?.paymentReceivedOn) : null}
                                        dateFormat="dd/MM/yyyy"
                                        popperPlacement="bottom-start"
                                    />
                                </UInput>
                            </div>

                            {!isAdvancePayment && <div className="u_col-6 u_mb-15">
                                <UInput label="Reference #" asterisk
                                    hasError={validator.current.message('referenceNumber', fieldValues?.referenceNumber, 'required')}>
                                    <input type="text" placeholder=" " name="referenceNumber" autoComplete="off"
                                        value={fieldValues?.referenceNumber}
                                        onChange={(e) => handle.change(e?.target?.value, 'referenceNumber')}
                                    />
                                </UInput>
                            </div>}

                            <div className="u_col-12 u_mb-15">
                                <UInput label="Notes" asterisk textarea hasError={validator.current.message('notes', fieldValues?.notes, 'required')}>
                                    <textarea className="u_textarea u_textarea-six-rows" name="notes"
                                        value={fieldValues?.notes} placeholder=" " autoComplete='off'
                                        onChange={(e) => handle.change(e?.target?.value, 'notes')}
                                    />
                                </UInput>
                            </div>
                        </div>

                        {/* SECTION 3: Attachment */}
                        <div className="u_row">
                            <div className="u_col-12 u_attachment">
                                <div className="u_flex u_align-center u_mb-15">
                                    <label className="u_label u_mr-5">Attachment</label>
                                    <UPopup params={{ className: "u_tooltip" }} desc={
                                        <span>{`You can only upload 3 files at a time.`}</span>}>
                                        <span className="u_cp u_flex"><Icon.InfoTooltip fill={COLOR.u_icon_bg}
                                            size={18} /></span>
                                    </UPopup>
                                </div>
                                <div className="u_flex u_align-center">
                                    {files?.map((data, index) => {
                                        return <div className="u_release-img-inner u_cp" key={index} onClick={() => {
                                            const newFiles = files.filter((_, i) => i !== index);
                                            setFiles(newFiles);
                                        }}>
                                            <div className="u_img u_ib">
                                                <img src={data?.url} alt="" style={{ height: "60px", width: "80px" }}
                                                    className="u_img-inner" />
                                                <span className="u_img-option"><Icon.Delete size={16}
                                                    fill="#FFFFFF" /></span>
                                            </div>
                                        </div>
                                    })}
                                    {files?.length < 3 && <div className={`u_attach-more ${(fileError && files?.length === 0) ? 'u_error' : ''}`}>
                                        <input type='file' className="u_attach-more-input u_cp" title=""
                                            onClick={(e) => e.target.value = ""}
                                            id={`u_upload`} accept=".png, .jpg, .jpeg"
                                            autoComplete="off" multiple={true} onChange={handle.file} />
                                        <div className="u_file-attachment-btn u_m-auto u_cp">
                                            <Icon.Plus size={24} />
                                        </div>
                                    </div>}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="u_modal-buttons">
                        <UButton type="cancel" variant='white' disabled={loader} className={`u_btn u_btn__smallBtn u_btn__white`}
                            onClick={handle.close}> Cancel
                        </UButton>
                        <UButton type="submit" variant='blue' disabled={loader} loading={loader}
                            className={`u_btn u_btn__smallBtn u_btn__blue`}
                            onClick={handle.save}> Save
                        </UButton>
                    </div>
                </form>
            </SideModal>
        </React.Fragment>
    );
};

export default ApproveInvoice;

