import React from 'react';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import moment from "moment/moment";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import useAmountDisplay from "../../../../common/components/hooks/useAmountDisplay";
import UTags from "ubs-framework/v2/UTags";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "../../../../common/constant";

const List = ({list, loader, grandTotal, amountFormat = 'full'}) => {
    const {renderAmount} = useAmountDisplay();

    const summaryStyle = {backgroundColor: '#f3faff'};

    return (
        <div className="u_layout-scrollview">
            <UCustomScrollBar>
                <div className="u_employee-list-section">
                    <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-bordered">
                        <table>
                            <thead className="u_table-resource-header">
                            <tr>
                                <th>Company</th>
                                <th className="u_text-center">Category</th>
                                <th className="u_text-center">Inactive Date</th>
                                <th>Products</th>
                                <th className="u_text-center">MRR (Without GST)</th>
                                <th className="u_text-center">MRR (With GST)</th>
                            </tr>
                            </thead>
                            <tbody>
                            {loader ? (
                                <TSkeleton col={6}/>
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
                                                {item.lastDate ? moment(item.lastDate).format("DD MMM YYYY") : '-'}
                                            </td>
                                            <td>
                                                {item.products && item.products.length > 0 ? (
                                                    <div className="u_flex u_flex-wrap" >
                                                        {item.products.map((product, pIdx) => (
                                                            <span key={pIdx} className="u_mr-5 u_mb-3">
                                                                <UTags title={product} color={COLOR.u_blue}/>
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : '-'}
                                            </td>
                                            <td className="u_text-center">
                                                {renderAmount(item.mrrWithoutGST || 0, {format: amountFormat, currency: "INR"})}
                                            </td>
                                            <td className="u_text-center">
                                                {renderAmount(item.mrrWithGST || 0, {format: amountFormat, currency: "INR"})}
                                            </td>
                                        </tr>
                                    ))}
                                    {grandTotal && (
                                        <tr className="u_grand-total-sticky">
                                            <td className="u_color-blue u_text-bold" style={summaryStyle}>Total</td>
                                            <UPopup params={{className: "u_tooltip"}} desc={<span>Churned Companies</span>}>
                                                <td colSpan={3} className="u_color-blue u_text-bold u_text-right" style={summaryStyle}>
                                                    {grandTotal?.totalChurnedCompanies || 0}
                                                </td>
                                            </UPopup>
                                            <UPopup params={{className: "u_tooltip"}} desc={<span>Total Churned MRR (Without GST)</span>}>
                                                <td className="u_text-center u_text-bold u_color-red" style={summaryStyle}>
                                                    {renderAmount(grandTotal?.totalChurnedMRRWithoutGST || 0, {format: amountFormat, currency: "INR"})}
                                                </td>
                                            </UPopup>
                                            <UPopup params={{className: "u_tooltip"}} desc={<span>Total Churned MRR (With GST)</span>}>
                                                <td className="u_text-center u_text-bold u_color-red" style={summaryStyle}>
                                                    {renderAmount(grandTotal?.totalChurnedMRRWithGST || 0, {format: amountFormat, currency: "INR"})}
                                                </td>
                                            </UPopup>
                                        </tr>
                                    )}
                                </>
                            ) : null}
                            </tbody>
                        </table>
                        {!loader && list?.length === 0 &&
                            <UNoDataFound image="/images/no-data-found.svg" message="No churned companies found"/>}
                    </div>
                </div>
            </UCustomScrollBar>
        </div>
    );
};

export default List;
