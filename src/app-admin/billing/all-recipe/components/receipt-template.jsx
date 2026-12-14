/**
 * =========================================================================================
 * Component - Receipt Template view
 * =========================================================================================
 *
 **/
import React, {useEffect, useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import UPopup from "ubs-framework/v2/UPopup";
import SideModal from "../../../../common/components/side-modal";
import { constant, PAYMENT_MODE } from "../../../../common/constant";
import moment from 'moment';
import {getKeyName} from "ubs-framework/v2/common/function";
import {paymentReceiptView} from "../../../../store/action/organization";

const ReceiptTemplate = ({ viewReceipt, setViewReceipt, receiptData }) => {
    const dispatch = useDispatch();
    const _GIS = useSelector((e) => e.auth.globalInvoiceSetting)
    const [loader, setLoader] = useState(false);
    const [paymentReceipt, setPaymentReceipt] = useState(null);

    // Helper function to convert number to words (simplified placeholder)
    const numberToWords = (num) => {
        return "Indian Rupee Twelve Thousand Three Hundred Ninety Only";
    };

    useEffect(() => {
        dispatch(paymentReceiptView({
          _id:receiptData._id
        }, (res) => {
            setPaymentReceipt(res?.result || []);
        }));

    },[]);

    return (
        <React.Fragment>
            <SideModal
                open={viewReceipt}
                name={"Receipt"}
                maxWidth={900}
                className={'u_sidebar-modal-'}
                onClose={() => setViewReceipt(false)}
                confirmationOnClose
                header={<h4 className="u_flex-1">Payment Receipt</h4>}
                employeeIcon={<>
                    <div className="u_filters u_mr-10">
                        <UPopup params={{ className: 'u_tooltip', nested: true }} desc={<span>Download</span>}>
                            <span className={`u_icon-rollover u_filters-icon u_cp ${loader && 'u_event-none'}`}>
                                <Icon.Download fill={COLOR.u_icon_bg} size={18} />
                                {loader && <div className=""><Icon.Preloader size={30} /></div>}
                            </span>
                        </UPopup>
                    </div>
                </>}
                footer={<></>}
            >
                <div className="u_p-20">
                    <div className="u_bg-white u_br-light u_b-light">
                        {/* ========== HEADER SECTION ========== */}
                        <div className="u_text-center u_pt-20 u_pb-15">
                            <h2 className="u_font-24 u_text-bold u_color-title">
                                PAYMENT RECEIPT
                            </h2>
                        </div>
                        <div className="u_p-20 u_bb-light">
                            <div className="u_flex u_align-start u_content-between">
                                {/* Logo and Company Info */}
                                <div className="u_flex u_align-start">
                                    <div className="u_mr-15">
                                        <img
                                            src={`${constant?.S3_URL}files/admin/EatNuurZr94PRD3p.jfif`}
                                            alt="Company Logo"
                                            className="u_img-inner u_br-light u_w-75"
                                        />
                                    </div>
                                    <div>
                                        <h3 className="u_font-18 u_text-bold u_color-title u_mb-8">
                                            {_GIS?.name ?? "Ultimate Business Systems Pvt. Ltd"}
                                        </h3>
                                        <p className="u_small-font u_color-font u_mb-4">{_GIS?.address1 ?? "Trinity Business Park, 4th floor- 405, Green City Rd,"}</p>
                                        <p className="u_small-font u_color-font u_mb-4">{_GIS?.address2 ?? "Adajan Gam, Adajan"}</p>
                                        <p className="u_small-font u_color-font u_mb-4">{_GIS?.city} {_GIS?.stateName} {_GIS?.zip}</p>
                                        <p className="u_small-font u_color-font u_mb-4">{_GIS?.countryName}</p>
                                        {_GIS?.gst && <p className="u_small-font u_color-title u_text-bold u_mt-8">{`GSTIN ${_GIS?.gst}`}</p>}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ========== PAYMENT DETAILS & AMOUNT SECTION ========== */}
                        <div className="u_p-20 u_bb-light">
                            <div className="u_flex u_content-between u_align-start">
                                {/* Left: Payment Details */}
                                <div className="u_flex-1 u_pr-20">
                                    <div className="u_mb-15">
                                        <div className="u_flex u_align-start u_mb-10">
                                            <span className="u_small-font u_color-font u_text-bold u_w-33">
                                                Payment Date
                                            </span>
                                            <span className="u_small-font u_color-title u_text-bold">
                                                {receiptData?.paymentDate ? moment(receiptData?.paymentDate).format('DD/MM/YYYY') : '-'}
                                            </span>
                                        </div>
                                        <div className="u_flex u_align-start u_mb-10">
                                            <span className="u_small-font u_color-font u_text-bold u_w-33">
                                                Reference Number
                                            </span>
                                            <span className="u_small-font u_color-title u_text-bold">
                                                {receiptData?.referenceNumber || '-'}
                                            </span>
                                        </div>
                                        <div className="u_flex u_align-start u_mb-10">
                                            <span className="u_small-font u_color-font u_text-bold u_w-33">
                                                Payment Mode
                                            </span>
                                            <span className="u_small-font u_color-title u_text-bold">
                                                {/*{receiptData?.mode || '-'}*/}
                                                {getKeyName(PAYMENT_MODE, receiptData?.paymentMode)?.label || '-'}
                                            </span>
                                        </div>
                                        <div className="u_flex u_align-start">
                                            <span className="u_small-font u_color-font u_text-bold u_w-33">
                                                Amount In Words
                                            </span>
                                            <span className="u_small-font u_color-title u_text-bold">
                                                {paymentReceipt?.amountInWords ?? '-'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Right: Amount Received Box */}
                                <div className="u_w-25">
                                    <div className="u_p-20 u_text-center u_br-light u_bg-green u_color-white">
                                        <p className="u_small-font u_mb-8 u_text-bold">
                                            AMOUNT RECEIVED
                                        </p>
                                        <h2 className='u_font-18'>
                                            ₹{receiptData?.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}

                                        </h2>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ========== RECEIVED FROM SECTION ========== */}
                        <div className="u_p-20 u_bb-light">
                            <div className="u_flex u_content-between u_align-start">
                                {/* Left: Customer Details */}
                                <div className="u_flex-1">
                                    <h4 className="u_font-16 u_text-bold u_color-font u_mb-12">Received From</h4>
                                    <h3 className="u_font-18 u_text-bold u_color-title u_mb-10">
                                        {receiptData?.customerName?.toUpperCase() || '-'}
                                    </h3>
                                    {paymentReceipt?.billTo?.address1 && <p className="u_small-font u_color-font u_mb-4">{paymentReceipt?.billTo?.address1}</p>}
                                    {paymentReceipt?.billTo?.city &&<p className="u_small-font u_color-font u_mb-4">{paymentReceipt?.billTo?.city}</p>}
                                    <p className="u_small-font u_color-font u_mb-4"> {paymentReceipt?.billTo?.zip} {paymentReceipt?.billTo?.stateName}</p>
                                    <p className="u_small-font u_color-font">{paymentReceipt?.billTo?.countryName}</p>
                                    {paymentReceipt?.billTo?.gstin&&<p className="u_small-font u_color-font">{`GSTIN ${paymentReceipt?.billTo?.gstin}`}</p>}
                                </div>

                                {/* Right: Authorized Signature */}
                                <div className="u_text-right">
                                    <div className="u_flex u_content-end u_mb-8">
                                        <img
                                            src={`${constant?.S3_URL}files/admin/ksXCxIMgVlauQFki.png`}
                                            alt="Signature"
                                            className="u_img-inner u_h-full u_w-66"
                                        />
                                    </div>
                                    <p className="u_small-font u_color-title u_text-bold">Authorized Signature</p>
                                </div>
                            </div>
                        </div>

                        {/* ========== PAYMENT FOR TABLE ========== */}
                        <div className="u_p-20">
                            <h4 className="u_font-16 u_text-bold u_color-title u_mb-12">Payment for</h4>
                            <div className="u_b-light">
                                <table className="u_w-full">
                                    <thead>
                                        <tr className="u_bg-thead">
                                            <th className="u_small-font u_text-bold u_color-title u_p-10 u_text-left u_br-light">
                                                Invoice Number
                                            </th>
                                            <th className="u_small-font u_text-bold u_color-title u_p-10 u_text-left u_br-light">
                                                Invoice Date
                                            </th>
                                            <th className="u_small-font u_text-bold u_color-title u_p-10 u_text-right u_br-light">
                                                Invoice Amount
                                            </th>
                                            <th className="u_small-font u_text-bold u_color-title u_p-10 u_text-right">
                                                Payment Amount
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                    {paymentReceipt?.invoices?.map((item,index)=> (
                                        <tr key={index} className="u_bt-light">
                                        <td className="u_small-font u_color-title u_p-10 u_br-light">
                                            {item?.invoiceNumber ?? '-'}
                                        </td>
                                        <td className="u_small-font u_color-title u_p-10 u_br-light">
                                            {item?.invoiceDate ? moment(receiptData?.invoiceDate).format('DD/MM/YYYY') : '-'}
                                        </td>
                                        <td className="u_small-font u_color-title u_p-10 u_text-right u_br-light">
                                            ₹{item?.invoiceAmount?.toLocaleString('en-IN', {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2
                                        }) || '0.00'}
                                        </td>
                                        <td className="u_small-font u_color-title u_p-10 u_text-right u_text-bold">
                                            ₹{item?.paymentApplied?.toLocaleString('en-IN', {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2
                                        }) || '0.00'}
                                        </td>
                                    </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </SideModal>
        </React.Fragment>
    );
};

export default ReceiptTemplate;
