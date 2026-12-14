import React, {useCallback, useEffect, useMemo} from 'react'
import * as Icon from 'ubs-icons';
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import {PRODUCT_LIST} from "../../../../common/constant";
import {numberWithComaToFixed} from "ubs-framework/v2/common/function";
export const TAX_KNOWN = ["CGST_SGST", "IGST", "NO_TAX"];
const TAX_PENDING_TEXT = { MISSING: "Add Billing Details for this company first", UNKNOWN: "Could not load the tax - reload the page" };
const ProductSummary = ({ planKeys, setPlanKeys, globalInvoiceData, taxType, handle, notes, isEdit, setGrandTotal }) => {
    const icon = useCallback((key) => {
        if(key === 'chat') return <Icon.UbsChat size={16} />
        if(key === 'pms') return <Icon.PMS size={16} />
        if(key === 'payroll') return <Icon.PayrollLogo size={16} />
        if(key === 'recruit') return <Icon.ATSLogo size={16} />
        if(key === 'assets') return <Icon.AssetsLogo size={16} />
        if(key === 'performance') return <Icon.Performance size={16} />
        if(key === 'survey') return <Icon.SurveyLogo size={16} />
        if(key === 'track') return <Icon.SuperTrack size={16} />
        if(key === 'hrms') return <Icon.HRMS size={16} />
        if(key === 'vms') return <Icon.VMS size={16} />
        if (key === 'compliance') return <Icon.Compliance size={16} />
        return <Icon.Superworks size={16} />
    }, []);

    const PAYMENT_DURATION_LABEL = {
        1: "Monthly",
        3: "Quarterly",
        6: "Half Yearly",
        12: "Yearly"
    };

    const { productTotals, monthlyProductTotals, subTotal, cgst, sgst, igst, grandTotal } = useMemo(() => {
        const totals = {};
        const monthlyTotals = {};
        let sub = 0;

        PRODUCT_LIST?.forEach((key) => {
            if (key === 'payroll') return;
            const value = planKeys?.[key];
            if (!value || !value.default || !value.default.access) return;

            let productTotal = Number(value.default.price) * Number(value.default.minEmployee);

            Object.entries(value).forEach(([subKey, subValue]) => {
                if (subKey !== 'default' && subValue.value && subValue.price && !['attachmentSize', 'storage', 'employee'].includes(subKey)) {
                    const minEmp = (subValue?.limit == 0 && subValue?.price != 0) ? value.default.minEmployee : subValue?.limit
                    productTotal += subValue?.price * Number(minEmp);
                }
            });

            monthlyTotals[key] = productTotal;
            const paymentDuration = Number(value.default.payment_duration) || 1;
            productTotal = productTotal * paymentDuration;
            totals[key] = productTotal;
            sub += productTotal;
        });

        let cgstAmount = 0;
        let sgstAmount = 0;
        let igstAmount = 0;
        if (taxType === "CGST_SGST") {
            cgstAmount = sub * (globalInvoiceData?.cgst ?? 0) / 100;
            sgstAmount = sub * (globalInvoiceData?.sgst ?? 0) / 100;
        } else if (taxType === "IGST") {
            igstAmount = sub * (globalInvoiceData?.igst ?? 0) / 100;
        }
        const grand = sub + cgstAmount + sgstAmount + igstAmount;

        return {
            productTotals: totals,
            monthlyProductTotals: monthlyTotals,
            subTotal: sub,
            cgst: cgstAmount,
            sgst: sgstAmount,
            igst: igstAmount,
            grandTotal: grand
        };
    }, [planKeys, taxType, globalInvoiceData]);

    useEffect(() => {
        if (setGrandTotal) {
            setGrandTotal(grandTotal);
        }
    }, [grandTotal, setGrandTotal]);

    return (
        <>
            <div className='summary_main'>
                <div className='summary_card'>
                    <div className='card_header u_bb-light u_p-15'>
                        <label className='card_title '>Product Summary</label>
                        {/*<div className='card_notes'>*/}
                        {/*    {isEdit && <label onClick={handle.noteView}>{notes.length} Notes added past</label>}*/}
                        {/*</div>*/}
                    </div>
                    <div className={"u_px-15"}>
                        {planKeys && PRODUCT_LIST?.filter(key => key !== 'payroll').map((key) => {
                            const value = planKeys[key];
                            if (!value || !value.default) return null;

                            return (value.default.access ?
                                <div className={'card_item'} key={key}>
                                    <div className='card_item_header'>
                                        <div className='card_item_header_left'>
                                            <span className='u_plan_icon'>{icon(key)}</span>
                                            <label>Super {value.default.name}</label>
                                        </div>
                                        {/*<div className='card_item_header_right'>*/}
                                        {/*    <label className='border_right'>Total</label>*/}
                                        {/*    <label>₹ {productTotals[key]}</label>*/}
                                        {/*</div>*/}
                                    </div>
                                    <>
                                        {/* Default Product Details */}
                                        <div className='card_item_details'>
                                            <div className='card_item_details_left'>
                                                <div className='circle'></div>
                                                <label>Min Emp Cap and Price</label>
                                            </div>
                                            <div className='card_item_details_right'>
                                                <label className='border_right'>{value.default.minEmployee} Emp.</label>
                                                <label>{numberWithComaToFixed((value.default.price * value.default.minEmployee) || 0, "INR")}</label>
                                            </div>
                                        </div>
                                        {/* Existing add-on products mapping */}
                                        {Object?.entries(value)?.filter(([subKey]) => !['attachmentSize', 'storage', 'employee'].includes(subKey)).map(([subKey, subValue]) => {
                                            const minEmp = (subValue?.limit == 0 && subValue?.price != 0) ? value.default.minEmployee : subValue?.limit
                                            if (subKey !== 'default' && subValue.price && subValue.value) {
                                                return (
                                                    <div className='card_item_details' key={subKey}>
                                                        <div className='card_item_details_left'>
                                                            <div className='circle'></div>
                                                            <label>{subValue.title}</label>
                                                        </div>
                                                        <div className='card_item_details_right'>
                                                            <label className='border_right'>{minEmp} {subValue.unit}</label>
                                                            <label>{numberWithComaToFixed((subValue.price * Number(minEmp)) || 0, "INR")}</label>
                                                        </div>
                                                    </div>
                                                )
                                            }
                                            return null;
                                        })}
                                        <div className='card_item_details'>
                                            <div className='card_item_details_left'>
                                            </div>
                                            <div className='card_item_details_right'>
                                                <label className='border_right u_text-bold'>Monthly Total</label>
                                                <label className={"u_text-bold"}>{numberWithComaToFixed(monthlyProductTotals[key] || 0, "INR")}</label>
                                            </div>
                                        </div>
                                        <div className='card_item_details'>
                                            <div className='card_item_details_left'>
                                                <label className={"u_text-bold"}>Total</label>
                                            </div>
                                            <div className='card_item_details_right'>
                                                <label className='border_right u_text-bold'>{PAYMENT_DURATION_LABEL[value?.default?.payment_duration] || " "}</label>
                                                <label className={"u_text-bold"}>{numberWithComaToFixed(productTotals[key] || 0, "INR")}</label>
                                            </div>
                                        </div>
                                    </>
                                </div>
                                : null)
                        })}

                        {/* Invoice Summary Table */}
                        {grandTotal > 0 && (
                            <div className='card_item summary_total' >
                                <div className=' u_px-15 u_pt-10 u_flex u_flex-align u_content-between'>
                                    <div className='u_small-font'>
                                        <label>Sub Total</label>
                                    </div>
                                    <div className='u_small-font'>
                                        <label> {numberWithComaToFixed(subTotal || 0, "INR")}</label>
                                    </div>
                                </div>
                                {!TAX_KNOWN.includes(taxType) && (
                                    <div className=' u_px-15  u_flex u_flex-align u_content-between'>
                                        <div className='u_small-font'>
                                            <label>Tax</label>
                                        </div>
                                        <div className='u_small-font'>
                                            <label className='u_color-red'>{TAX_PENDING_TEXT[taxType] || "Loading..."}</label>
                                        </div>
                                    </div>
                                )}
                                {cgst > 0 && (
                                    <div className=' u_px-15  u_flex u_flex-align u_content-between'>
                                        <div className='u_small-font'>
                                            <label>CGST {globalInvoiceData?.cgst ?? 0}%</label>
                                        </div>
                                        <div className='u_small-font'>
                                            <label> {numberWithComaToFixed(cgst || 0, "INR")}</label>
                                        </div>
                                    </div>
                                )}
                                {sgst > 0 && (
                                    <div className=' u_px-15  u_flex u_flex-align u_content-between '>
                                        <div className='u_small-font'>
                                            <label>SGST {globalInvoiceData?.sgst ?? 0}%</label>
                                        </div>
                                        <div className='u_small-font'>
                                            <label> {numberWithComaToFixed(sgst || 0, "INR")}
                                            </label>
                                        </div>
                                    </div>
                                )}
                                {igst > 0 && (
                                    <div className=' u_px-15  u_flex u_flex-align u_content-between '>
                                        <div className='u_small-font'>
                                            <label>IGST {globalInvoiceData?.igst ?? 0}%</label>
                                        </div>
                                        <div className='u_small-font'>
                                            <label> {numberWithComaToFixed(igst || 0, "INR")}
                                            </label>
                                        </div>
                                    </div>
                                )}
                                <div className=' u_px-15 u_pt-15 u_flex u_flex-align u_content-between u_bt-light'>
                                    <div className='u_small-font'>
                                        <label>Grand Total</label>
                                    </div>
                                    <div className='u_small-font'>
                                        <label>{TAX_KNOWN.includes(taxType) ? numberWithComaToFixed(grandTotal || 0, "INR") : "-"}</label>
                                    </div>
                                </div>
                            </div>
                        )}

                        {Object.values(planKeys || {}).every(product => !product?.default?.access) && (
                            <div className='u_px-20 u_pb-20  u_text-center'>
                                <UNoDataFound width={170} image="/images/no-data-found.svg" />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}

export default ProductSummary