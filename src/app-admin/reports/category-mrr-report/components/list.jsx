import React from 'react';
import { useSelector } from 'react-redux';
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import NoDataFound from "ubs-framework/v2/no-data-found";
import useAmountDisplay from "../../../../common/components/hooks/useAmountDisplay";
import UPopup from "ubs-framework/v2/UPopup";
import Popup from "reactjs-popup";

const List = ({ list, loader, grandTotal, amountFormat }) => {
    const { renderAmount } = useAmountDisplay();
    
    const withoutGstStyle = { backgroundColor: '#F8F8FF !important' };
    const withGstStyle = { backgroundColor: '#F1F8E9 !important' };
    const summaryStyle = { backgroundColor: '#f3faff' };

    const renderCell = (data, value, type, format = amountFormat) => {
        if (type === 'amount') {
            return (
                <span>{renderAmount(value || 0, {format: format, currency: "INR"})}</span>
            );
        }
        return <span>{value !== undefined && value !== null ? value : '-'}</span>;
    };

    const renderRange = (value) => {
        if (!value) return '-';
        if (value.includes(' - ')) {
            const parts = value.split(' - ');
            return (
                <span className="u_text-bold u_color-title">
                    {parts.map((p, idx) => (
                        <React.Fragment key={idx}>
                            {renderAmount(parseFloat(p) || 0, { format: amountFormat, currency: "INR" })}
                            {idx === 0 ? ' - ' : ''}
                        </React.Fragment>
                    ))}
                </span>
            );
        }
        if (value.includes('+')) {
            const num = parseFloat(value.replace('+', '')) || 0;
            return (
                <span className="u_text-bold u_color-title">{renderAmount(num, { format: amountFormat, currency: "INR" })}+</span>
            );
        }
        return <span className="u_text-bold u_color-title">{value}</span>;
    };

    return (
        <div className="u_flex-1 u_overflow-y-auto">
            <div className="u_employee-list-section">
                <div className="u_table-resource u_table-resource-xnowrap u_table-resource-hover u_table-bordered u_first-column-sticky">
                    <table>
                        <thead className="u_table-resource-header">
                            <tr>
                                <th rowSpan="2">Amount Range</th>
                                <th rowSpan="2">Category</th>
                                <th rowSpan="2" className="u_text-center">Companies</th>
                                <th colSpan="2" className="u_text-center" style={{ backgroundColor: '#E3F2FD' }}>MRR Sum</th>
                                <th colSpan="2" className="u_text-center" style={{ backgroundColor: '#FFF3E0' }}>Avg MRR</th>
                                <th rowSpan="2" className="u_text-center" style={withGstStyle}>Employees</th>
                            </tr>
                            <tr>
                                <th className="u_text-center" style={withoutGstStyle}>Without GST</th>
                                <th className="u_text-center" style={withGstStyle}>With GST</th>
                                <th className="u_text-center" style={withoutGstStyle}>Without GST</th>
                                <th className="u_text-center" style={withGstStyle}>With GST</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loader ? <TSkeleton col={7} /> :
                                <>
                                    {list?.length !== 0 ? list?.map((data, i) => (
                                        <tr key={i}>
                                            <td className="u_ws-initial">{renderRange(data?.mrrRange)}</td>
                                            <td className="u_text-center u_text-bold">{data?.category ?? '-'}</td>
                                            <td className="u_text-center u_text-bold">
                                                {data?.companies?.length > 0 ? (
                                                    <Popup
                                                        trigger={open => (
                                                            <span className={`u_color-font u_cp ${open ? "u_active" : ""}`}>{data?.companiesCount || 0}</span>
                                                        )}
                                                        on="hover"
                                                        arrow={false}
                                                        offsetX={5}
                                                        offsetY={5}
                                                        position="bottom center"
                                                        contentStyle={{ zIndex: 200000 }}
                                                    >
                                                        <div className="u_popover">
                                                            <ul className="u_more-member-popover u_scrollview u_scrollbar">
                                                                <li>
                                                                    <span className="u_font u_color-font u_text-bold">
                                                                        Companies: {data?.companies?.length}
                                                                    </span>
                                                                </li>
                                                                 {data?.companies?.map((item, index) => (
                                                                    <li key={index}>
                                                                        <span className="u_font u_color-font">
                                                                            • {item?.companyName || item || '-'}
                                                                        </span>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    </Popup>
                                                ) : (
                                                    <span>{data?.companiesCount || 0}</span>
                                                )}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={withoutGstStyle}>{renderCell(data, data?.totalMRRWithoutGST, 'amount')}</td>
                                            <td className="u_text-center u_text-bold u_color-green" style={withGstStyle}>{renderCell(data, data?.totalMRRWithGST, 'amount')}</td>
                                            <td className="u_text-center u_text-bold" style={withoutGstStyle}>{renderCell(data, data?.avgMRRWithoutGST, 'amount')}</td>
                                            <td className="u_text-center u_text-bold u_color-green" style={withGstStyle}>{renderCell(data, data?.avgMRRWithGST, 'amount')}</td>
                                            <td className="u_text-center u_text-bold">{data?.totalUsers || 0}</td>
                                        </tr>
                                    )) : null}
                                    {!loader && list?.length !== 0 && grandTotal && (
                                        <tr className="u_grand-total-sticky">
                                            <td className={"u_color-blue"} style={summaryStyle}><b>Total</b></td>
                                            <td className={"u_color-title u_text-bold u_text-center"} style={summaryStyle}>{'-'}</td>
                                            <UPopup params={{ className: "u_tooltip" }} desc={<span>Total Companies</span>}>
                                               <td className={"u_color-title u_text-bold u_text-center"} style={summaryStyle}>{grandTotal?.totalCompanies || '-'}</td>
                                            </UPopup>

                                            <UPopup params={{ className: "u_tooltip" }} desc={<span>Total MRR (Without GST)</span>}>
                                              <td className={"u_color-title u_text-bold u_text-center"} style={summaryStyle}>
                                                {renderAmount(grandTotal?.totalMRRWithoutGST || 0, { format: amountFormat, currency: "INR" })}
                                              </td>
                                            </UPopup>
                                            <UPopup params={{ className: "u_tooltip" }} desc={<span>Total MRR (With GST)</span>}>
                                              <td className={"u_color-blue u_text-bold u_text-center"} style={summaryStyle}>
                                                {renderAmount(grandTotal?.totalMRRWithGST || 0, { format: amountFormat, currency: "INR" })}
                                              </td>
                                            </UPopup>
                                            <UPopup params={{ className: "u_tooltip" }} desc={<span>Total Avg MRR (Without GST)</span>}>
                                              <td className={"u_color-title u_text-bold u_text-center"} style={summaryStyle}>
                                                  {renderAmount(grandTotal?.avgMRRWithoutGST || 0, { format: amountFormat, currency: "INR" })}
                                              </td>
                                            </UPopup>
                                            <UPopup params={{ className: "u_tooltip" }} desc={<span>Total Avg MRR (With GST)</span>}>
                                              <td className={"u_color-blue u_text-bold u_text-center"} style={summaryStyle}>
                                                  {renderAmount(grandTotal?.avgMRRWithGST || 0, { format: amountFormat, currency: "INR" })}
                                              </td>
                                            </UPopup>
                                            <UPopup params={{ className: "u_tooltip" }} desc={<span>Total Employees</span>}>
                                               <td className={"u_color-title u_text-bold u_text-center"} style={summaryStyle}>{grandTotal?.totalUsers || '-'}</td>
                                            </UPopup>
                                        </tr>
                                    )}
                                </>
                            }
                        </tbody>
                    </table>
                    {!loader && list?.length === 0 && <NoDataFound />}
                </div>
            </div>
        </div>
    );
};

export default List;
