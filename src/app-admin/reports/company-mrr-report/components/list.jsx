import React from 'react';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import useAmountDisplay from "../../../../common/components/hooks/useAmountDisplay";
import {COLOR} from "../../../../common/constant";
import UTags from "ubs-framework/v2/UTags";
import UPopup from "ubs-framework/v2/UPopup";

const PAYMENT_DURATION_LABEL = {
    1: "Monthly",
    3: "Quarterly",
    6: "Half Yearly",
    12: "Yearly"
};

const List = ({ list, loader, grandTotal, amountFormat }) => {
    const { renderAmount } = useAmountDisplay();

    const getBillingType = (duration) => {
        if (!duration) return '-';
        return PAYMENT_DURATION_LABEL[duration] || `${duration} Month${duration > 1 ? 's' : ''}`;
    };

    const mrrStyle = { backgroundColor: '#FFF8E1' };
    const mrrGstStyle = { backgroundColor: '#FFF3E0' };
    const revStyle = { backgroundColor: '#F8F8FF' };
    const revGstStyle = { backgroundColor: '#F1F8E9' };
    const summaryStyle = { backgroundColor: '#f3faff' };

    return (
        <div className="u_layout-scrollview">
            <UCustomScrollBar>
                <div className="u_employee-list-section">
                    <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-bordered">
                        <table>
                            <thead className="u_table-resource-header">
                            <tr>
                                <th rowSpan="2">Company Name</th>
                                <th rowSpan="2" className="u_text-center">Category</th>
                                <th rowSpan="2" className="u_text-center">Billing Cycle</th>
                                <th rowSpan="2">Account Manager</th>
                                <th rowSpan="2">Sales Person</th>
                                <th colSpan="2" className="u_text-center" style={mrrStyle}>Monthly MRR</th>
                                <th colSpan="2" className="u_text-center" style={revStyle}>Revenue</th>
                            </tr>
                            <tr>
                                <th className="u_text-center" style={mrrStyle}>Without GST</th>
                                <th className="u_text-center" style={mrrGstStyle}>With GST</th>
                                <th className="u_text-center" style={revStyle}>Without GST</th>
                                <th className="u_text-center" style={revGstStyle}>With GST</th>
                            </tr>
                            </thead>
                            <tbody>
                            {loader ? (
                                <TSkeleton col={9} />
                            ) : list?.length !== 0 ? (
                                <>
                                    {list.map((item, index) => (
                                        <tr key={index}>
                                            <td className="u_text-bold">
                                                <div className="u_flex u_direction-column">
                                                    <UPopup
                                                        params={{className: "u_tooltip"}}
                                                        desc={<span> {item?.companyName || '-'}</span>}>
                                                        <span className="u_one-line u_w-200 u_color-title u_text-bold u_cp u_mb-3">{item?.companyName?.length > 35 ? `${item?.companyName.slice(0,35)}...` : item?.companyName}</span>
                                                    </UPopup>
                                                    <span className="u_small-font u_color-gray">{item?.orgId || '-'}</span>
                                                </div>
                                            </td>
                                            <td className="u_text-bold u_text-center">{item.category || '-'}</td>
                                            <td>
                                                {(() => {
                                                    if (!item?.billingCycle || item?.billingCycle.length === 0) return '-';
                                                    const groupedByDuration = {};

                                                    item?.billingCycle?.forEach(projection => {
                                                        if (typeof projection === 'number') {
                                                            const duration = projection;
                                                            if (!groupedByDuration[duration]) {
                                                                groupedByDuration[duration] = new Set();
                                                            }
                                                        } else if (projection && typeof projection === 'object') {
                                                            const details = projection.details || [];
                                                            if (details.length > 0) {
                                                                details.forEach(detail => {
                                                                    const duration = detail.duration;
                                                                    const productName = detail.name;
                                                                    if (!groupedByDuration[duration]) {
                                                                        groupedByDuration[duration] = new Set();
                                                                    }
                                                                    groupedByDuration[duration].add(productName);
                                                                });
                                                            } else if (projection.duration) {
                                                                const duration = projection.duration;
                                                                if (!groupedByDuration[duration]) {
                                                                    groupedByDuration[duration] = new Set();
                                                                }
                                                            }
                                                        }
                                                    });

                                                    if (Object.keys(groupedByDuration).length === 0) return '-';

                                                    return (
                                                        <div className={"u_flex u_flex-wrap u_content-center"} style={{gap:"7px"}}>
                                                            {Object.entries(groupedByDuration)
                                                                .sort(([a], [b]) => Number(a) - Number(b))
                                                                .map(([duration], index) => {
                                                                    const billingType = getBillingType(Number(duration));
                                                                    return (
                                                                        <span key={index}><UTags title={billingType} color={COLOR.u_green} /></span>
                                                                    );
                                                                })}
                                                        </div>
                                                    );
                                                })()}
                                            </td>
                                            <td>{item.accountManager || '-'}</td>
                                            <td>{item.salesPerson || '-'}</td>
                                            <td className="u_text-center u_text-bold" style={mrrStyle}>
                                                {renderAmount(item.mrrWithoutGST || 0, { format: amountFormat, currency: "INR" })}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={mrrGstStyle}>
                                                <span className="u_color-orange">{renderAmount(item.mrrWithGST || 0, { format: amountFormat, currency: "INR" })}</span>
                                            </td>
                                            <td className="u_text-center u_text-bold" style={revStyle}>
                                                {renderAmount(item.revenueWithoutGST || 0, { format: amountFormat, currency: "INR" })}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={revGstStyle}>
                                                <span className="u_color-green">{renderAmount(item.revenueWithGST || 0, { format: amountFormat, currency: "INR" })}</span>
                                            </td>
                                        </tr>
                                    ))}
                                    {grandTotal && (
                                        <tr className="u_grand-total-sticky">
                                            <td className={"u_color-blue u_text-bold"} style={summaryStyle}>Total</td>
                                            <UPopup params={{ className: "u_tooltip" }} desc={<span>Companies</span>}>
                                                <td colSpan={4} style={{...summaryStyle, textAlign:"right"}} className="u_color-blue u_text-bold">{grandTotal?.totalCompanies || 0}</td>
                                            </UPopup>
                                            <td className="u_text-center u_text-bold" style={{ ...mrrStyle, ...summaryStyle }}>
                                                {renderAmount(grandTotal?.totalMRRWithoutGST || 0, { format: amountFormat, currency: "INR" })}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={{ ...mrrGstStyle, ...summaryStyle }}>
                                                <span className="u_color-orange">{renderAmount(grandTotal?.totalMRRWithGST || 0, { format: amountFormat, currency: "INR" })}</span>
                                            </td>
                                            <td className="u_text-center u_text-bold" style={{ ...revStyle, ...summaryStyle }}>
                                                {renderAmount(grandTotal?.totalRevenueWithoutGST || 0, { format: amountFormat, currency: "INR" })}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={{ ...revGstStyle, ...summaryStyle }}>
                                                <span className="u_color-green">{renderAmount(grandTotal?.totalRevenueWithGST || 0, { format: amountFormat, currency: "INR" })}</span>
                                            </td>
                                        </tr>
                                    )}
                                </>
                            ) : null}
                            </tbody>
                        </table>
                        {!loader && list?.length === 0 && <UNoDataFound image="/images/no-data-found.svg" message="No data to display"/>}
                    </div>
                </div>
            </UCustomScrollBar>
        </div>
    );
};

export default List;
