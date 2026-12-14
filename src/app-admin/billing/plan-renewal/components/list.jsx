import React from 'react';
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import NoDataFound from "ubs-framework/v2/no-data-found";
import UPopup from "ubs-framework/v2/UPopup";
import UTags from "ubs-framework/v2/UTags";
import { COLOR } from "ubs-framework/v2/common/constant";
import moment from "moment/moment";
import * as Icon from 'ubs-icons';
import useAmountDisplay from "../../../../common/components/hooks/useAmountDisplay";

const BILLING_CYCLE_COLOR = {
    1: COLOR.u_blue,
    3: COLOR.u_green,
    6: COLOR.u_orange,
    12: COLOR.u_purple || '#9C27B0'
};

const List = ({ list, grandTotal, loader, onGenerateInvoice, generatingId, onViewInvoice }) => {
    const { renderAmount } = useAmountDisplay();
    const withoutGstStyle = { backgroundColor: '#F8F8FF' };
    const withGstStyle = { backgroundColor: '#F1F8E9' };
    const summaryStyle = { backgroundColor: '#f3faff' };

    return (
        <div className="u_flex-1 u_overflow-y-auto">
            <div className="u_employee-list-section">
                <div className="u_table-resource u_table-resource-xnowrap u_table-resource-hover u_table-bordered u_table-projection">
                    <table>
                        <thead className="u_table-resource-header">
                            <tr>
                                <th style={{ minWidth: '200px' }}>Company</th>
                                <th style={{ minWidth: '160px' }}>Billing Name</th>
                                <th>Category</th>
                                <th>Date of Creation</th>
                                <th style={{ minWidth: '220px' }}>Product</th>
                                <th style={{ minWidth: '120px' }}>Billing Cycle</th>
                                <th style={{ minWidth: '120px' }}>Last Payment Date</th>
                                <th className="u_text-center" style={{ minWidth: '130px', ...withoutGstStyle }}>Without GST</th>
                                <th className="u_text-center" style={{ minWidth: '130px', ...withGstStyle }}>With GST</th>
                                <th className="u_text-center" style={{ minWidth: '130px' }}>Invoice</th>
                                <th className="u_text-center" style={{ minWidth: '80px' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loader ? <TSkeleton col={11} /> :
                                list?.length !== 0 && list?.map((company, ci) => {
                                    const rows = company.products || [];
                                    return rows.map((row, ri) => (
                                        <tr key={`${ci}-${ri}`}>
                                            {ri === 0 && (
                                                <>
                                                    <td rowSpan={rows.length} className="u_ws-initial">
                                                        <UPopup
                                                            params={{ className: "u_tooltip" }}
                                                            desc={<span>{company?.company || '-'}</span>}
                                                        >
                                                            <span className="u_one-line u_w-200 u_color-title u_text-bold u_cp u_mb-3">
                                                                {company?.company || '-'}
                                                            </span>
                                                        </UPopup>
                                                        <span>{company?.orgId || '-'}</span>
                                                    </td>
                                                    <td rowSpan={rows.length} className="u_ws-initial" style={{ verticalAlign: 'middle' }}>
                                                        <UPopup
                                                            params={{ className: "u_tooltip" }}
                                                            desc={<span>{company?.billingName || '-'}</span>}
                                                        >
                                                            <span className="u_one-line u_w-160">
                                                                {company?.billingName || '-'}
                                                            </span>
                                                        </UPopup>
                                                    </td>
                                                    <td rowSpan={rows.length} className="u_text-center" style={{ verticalAlign: 'middle' }}>
                                                        {company?.category || '-'}
                                                    </td>
                                                    <td rowSpan={rows.length} className="u_text-center" style={{ verticalAlign: 'middle' }}>
                                                        {moment(company?.createdAt).format('DD/MM/YYYY')}
                                                    </td>
                                                </>
                                            )}
                                            <td>
                                                <div className="u_flex u_content-between u_align-center" style={{ gap: '8px' }}>
                                                    <span>{row.product}</span>
                                                    <span className="u_color-gray u_font">
                                                        {renderAmount(row.withGst, { format: 'full', currency: 'INR' })}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="u_text-center">
                                                <UTags
                                                    title={row.billingCycleLabel}
                                                    color={BILLING_CYCLE_COLOR[row.billingCycle] || COLOR.u_green}
                                                    className="u_cp"
                                                />
                                            </td>
                                            <td className="u_text-center">
                                                {row.lastPaymentDate
                                                    ? moment(row.lastPaymentDate).format('DD/MM/YYYY')
                                                    : '-'
                                                }
                                            </td>
                                            {ri === 0 && (
                                                <td rowSpan={rows.length} className="u_text-center" style={{ ...withoutGstStyle, verticalAlign: 'middle' }}>
                                                    <span className="u_text-bold u_color-title">
                                                        {renderAmount(company.companyTotal?.withoutGst || 0, { format: 'full', currency: 'INR' })}
                                                    </span>
                                                </td>
                                            )}
                                            {ri === 0 && (
                                                <td rowSpan={rows.length} className="u_text-center" style={{ ...withGstStyle, verticalAlign: 'middle' }}>
                                                    <span className="u_text-bold u_color-blue">
                                                        {renderAmount(company.companyTotal?.withGst || 0, { format: 'full', currency: 'INR' })}
                                                    </span>
                                                </td>
                                            )}
                                            {ri === 0 && (
                                                <td rowSpan={rows.length} className="u_text-center" style={{ verticalAlign: 'middle' }}>
                                                    {company.invoiceNumber ? (
                                                        <span
                                                            className="u_color-blue u_text-bold u_cp"
                                                            style={{ textDecoration: 'underline' }}
                                                            onClick={() => onViewInvoice && onViewInvoice(company)}
                                                        >
                                                            {company.invoiceNumber}
                                                        </span>
                                                    ) : (
                                                        <UTags title="Not Generated" color={COLOR.u_red || '#FF6961'} />
                                                    )}
                                                </td>
                                            )}
                                            {ri === 0 && (
                                                <td rowSpan={rows.length} className="u_text-center" style={{ verticalAlign: 'middle' }}>
                                                    <UPopup
                                                        params={{ className: "u_tooltip" }}
                                                        desc={<span>Generate Invoice</span>}
                                                    >
                                                        <span
                                                            className={`u_icon u_cp ${generatingId === company._id ? 'u_disabled' : ''}`}
                                                            onClick={() => onGenerateInvoice(company)}
                                                        >
                                                            <Icon.AddFile
                                                                fill={COLOR.u_blue}
                                                                size={18}
                                                            />
                                                        </span>
                                                    </UPopup>
                                                </td>
                                            )}
                                        </tr>
                                    ));
                                })
                            }

                            {/* Grand Total Row */}
                            {!loader && list?.length > 0 && (
                                <tr className="u_grand-total-sticky">
                                    <td colSpan="1" className="u_color-blue" style={summaryStyle}>
                                        <strong>Grand Total</strong>
                                    </td>
                                    <td colSpan="6" style={summaryStyle}></td>
                                    <td className="u_text-center" style={summaryStyle}>
                                        <span className="u_text-bold u_color-title">
                                            {renderAmount(grandTotal?.withoutGst || 0, { format: 'full', currency: 'INR' })}
                                        </span>
                                    </td>
                                    <td className="u_text-center" style={summaryStyle}>
                                        <span className="u_text-bold u_color-blue">
                                            {renderAmount(grandTotal?.withGst || 0, { format: 'full', currency: 'INR' })}
                                        </span>
                                    </td>
                                    <td colSpan="2" style={summaryStyle}></td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                    {!loader && list?.length === 0 && <NoDataFound />}
                </div>
            </div>
        </div>
    );
};

export default List;
