import React from 'react';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import moment from "moment/moment";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import useAmountDisplay from "../../../../common/components/hooks/useAmountDisplay";
import UTags from "ubs-framework/v2/UTags";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "../../../../common/constant";

const PAYMENT_DURATION_LABEL = {
    1: "Monthly",
    3: "Quarterly",
    6: "Half Yearly",
    12: "Yearly"
};

const List = ({list, loader, grandTotal, amountFormat = 'full'}) => {
    const {renderAmount} = useAmountDisplay();

    const getBillingType = (duration) => {
        if (!duration) return '-';
        return PAYMENT_DURATION_LABEL[duration] || `${duration} Month${duration > 1 ? 's' : ''}`;
    };

    const summaryStyle = {backgroundColor: '#f3faff'};
    const mrrStyle = {backgroundColor: '#FFF8E1'};
    const mrrGstStyle = {backgroundColor: '#FFF3E0'};
    const revStyle = {backgroundColor: '#F8F8FF'};
    const revGstStyle = {backgroundColor: '#F1F8E9'};

    return (
        <div className="u_layout-scrollview">
            <UCustomScrollBar>
                <div className="u_employee-list-section">
                    <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-bordered">
                        <table>
                            <thead className="u_table-resource-header">
                            <tr>
                                <th rowSpan="2">Company</th>
                                <th rowSpan="2" className="u_text-center">Category</th>
                                <th rowSpan="2" className="u_text-center">Billing Start</th>
                                <th rowSpan="2">Products</th>
                                <th rowSpan="2" className="u_text-center">Billing Cycle</th>
                                <th rowSpan="2" className="u_text-center">Employees</th>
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
                                <TSkeleton col={10}/>
                            ) : list?.length !== 0 ? (
                                <>
                                    {list.map((item, index) => (
                                        <tr key={index}>
                                            <td className="u_text-bold">
                                                <div className="u_flex u_direction-column">
                                                    <UPopup
                                                        params={{className: "u_tooltip"}}
                                                        desc={<span>{item?.companyName || '-'}</span>}>
                                                        <span className="u_one-line u_w-200 u_color-title u_text-bold u_cp u_mb-3">
                                                            {item?.companyName?.length > 35 ? `${item?.companyName.slice(0, 35)}...` : item?.companyName}
                                                        </span>
                                                    </UPopup>
                                                    <span className="u_small-font u_color-gray">{item?.orgId || '-'}</span>
                                                </div>
                                            </td>
                                            <td className="u_text-bold u_text-center">{item.category || '-'}</td>
                                            <td className="u_text-center">
                                                {item.billingStartDate ? moment(item.billingStartDate).format("DD MMM YYYY") : '-'}
                                            </td>
                                            <td>
                                                {item.products && item.products.length > 0 ? (
                                                    <div className="u_flex u_flex-wrap">
                                                        {item.products.map((product, pIdx) => (
                                                            <span key={pIdx} className="u_mr-5 u_mb-3">
                                                                <UTags title={product} color={COLOR.u_blue}/>
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : '-'}
                                            </td>
                                            <td className="u_text-center">
                                                {item.billingCycles && item.billingCycles.length > 0 ? (
                                                    <div className="u_flex u_flex-wrap u_content-center" style={{gap: '5px'}}>
                                                        {[...new Map(item.billingCycles.map(b => [b.duration, b])).values()].map((bc, bIdx) => (
                                                            <UPopup key={bIdx} params={{className: "u_tooltip"}} desc={<span>{bc.name}</span>}>
                                                                <span><UTags title={getBillingType(bc.duration)} color={COLOR.u_green} className="u_cp"/></span>
                                                            </UPopup>
                                                        ))}
                                                    </div>
                                                ) : '-'}
                                            </td>
                                            <td className="u_text-center">{item.employees || 0}</td>
                                            <td className="u_text-center u_text-bold" style={mrrStyle}>
                                                {renderAmount(item.monthlyMRRWithoutGST || 0, {format: amountFormat, currency: "INR"})}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={mrrGstStyle}>
                                                <span className="u_color-orange">{renderAmount(item.monthlyMRRWithGST || 0, {format: amountFormat, currency: "INR"})}</span>
                                            </td>
                                            <td className="u_text-center u_text-bold" style={revStyle}>
                                                {renderAmount(item.revenueWithoutGST || 0, {format: amountFormat, currency: "INR"})}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={revGstStyle}>
                                                <span className="u_color-green">{renderAmount(item.revenueWithGST || 0, {format: amountFormat, currency: "INR"})}</span>
                                            </td>
                                        </tr>
                                    ))}
                                    {grandTotal && (
                                        <tr className="u_grand-total-sticky">
                                            <td className="u_color-blue u_text-bold" style={summaryStyle}>Total</td>
                                            <td style={summaryStyle}></td>
                                            <td style={summaryStyle}></td>
                                            <td style={summaryStyle}></td>
                                            <td style={summaryStyle}></td>
                                            <td className="u_text-center u_text-bold u_color-blue" style={summaryStyle}>
                                                {grandTotal?.totalEmployees || 0}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={mrrStyle}>
                                                {renderAmount(grandTotal?.totalMRRWithoutGST || 0, {format: amountFormat, currency: "INR"})}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={mrrGstStyle}>
                                                <span className="u_color-orange">{renderAmount(grandTotal?.totalMRRWithGST || 0, {format: amountFormat, currency: "INR"})}</span>
                                            </td>
                                            <td className="u_text-center u_text-bold" style={revStyle}>
                                                {renderAmount(grandTotal?.totalRevenueWithoutGST || 0, {format: amountFormat, currency: "INR"})}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={revGstStyle}>
                                                <span className="u_color-green">{renderAmount(grandTotal?.totalRevenueWithGST || 0, {format: amountFormat, currency: "INR"})}</span>
                                            </td>
                                        </tr>
                                    )}
                                </>
                            ) : null}
                            </tbody>
                        </table>
                        {!loader && list?.length === 0 &&
                            <UNoDataFound image="/images/no-data-found.svg" message="No upcoming billing companies found"/>}
                    </div>
                </div>
            </UCustomScrollBar>
        </div>
    );
};

export default List;
