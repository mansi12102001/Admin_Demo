import React from 'react';
import {COLOR, FORMAT} from "../../../../common/constant";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import NoDataFound from "ubs-framework/v2/no-data-found";
import UPopup from "ubs-framework/v2/UPopup";
import moment from "moment/moment";
import UTags from "ubs-framework/v2/UTags";
import useAmountDisplay from "../../../../common/components/hooks/useAmountDisplay";
const PAYMENT_DURATION_LABEL = {
    1: "Monthly",
    3: "Quarterly",
    6: "Half Yearly",
    12: "Yearly"
};

const List = ({ list, loader, grandSummary, grandTotalMRR, dynamicMonths, getMonthData, amountFormat }) => {
    const { renderAmount } = useAmountDisplay();
    // Helper function to get billing type based on duration
    const getBillingType = (duration) => {
        if (!duration) return '-';
        return PAYMENT_DURATION_LABEL[duration] || `${duration} Month${duration > 1 ? 's' : ''}`;
    };

    // Helper function to extract billing type from monthlyProjections
    const getCompanyBillingType = (monthlyProjections) => {
        if (!monthlyProjections || monthlyProjections.length === 0) return '-';
        
        // Get the first available projection with details
        const firstProjection = monthlyProjections.find(p => p.details && p.details.length > 0);
        if (!firstProjection || !firstProjection.details || firstProjection.details.length === 0) return '-';
        
        // Group products by duration
        const groupedByDuration = {};
        
        firstProjection.details.forEach(detail => {
            const duration = detail.duration;
            const productName = detail.name;
            
            if (!groupedByDuration[duration]) {
                groupedByDuration[duration] = [];
            }
            groupedByDuration[duration].push(productName);
        });
        
        // Format output: "Quarterly: Project | Monthly: Chat, PMS"
        const formattedParts = Object.entries(groupedByDuration).map(([duration, products]) => {
            const billingType = getBillingType(Number(duration));
            const productList = products.join(', ');
            return `${billingType}: ${productList}`;
        });
        
        return formattedParts.join(' | ');
    };

    const withoutGstStyle = { backgroundColor: '#F8F8FF' };
    const withGstStyle = { backgroundColor: '#F1F8E9' };
    const summaryStyle = { backgroundColor: '#f3faff' };
    const mrrStyle = { backgroundColor: '#FFF8E1' };
    const mrrGstStyle = { backgroundColor: '#FFF3E0' };

    return (
        <div className="u_flex-1 u_overflow-y-auto">
                <div className="u_employee-list-section">
                    <div className="u_table-resource u_table-resource-xnowrap u_table-resource-hover u_first-column-sticky u_table-bordered u_table-projection">
                        <table>
                            <thead className="u_table-resource-header">
                                <tr>
                                    <th rowSpan="2" style={{minWidth: '200px'}}>Company</th>
                                    <th rowSpan="2">Category</th>
                                    <th rowSpan="2" className="u_text-center" style={{minWidth: '130px', ...mrrStyle}}>Monthly MRR</th>
                                    <th rowSpan="2" className="u_text-center" style={{minWidth: '130px', ...mrrGstStyle}}>MRR With GST</th>
                                    <th rowSpan="2">Date of Creation</th>
                                    <th rowSpan="2" style={{minWidth: '200px'}}>Last Payment Date</th>
                                    <th rowSpan="2" style={{minWidth: '100px'}}>Billing Cycle</th>

                                    {dynamicMonths?.map((month, index) => (
                                        <th key={index} colSpan="2" className="u_text-center">{month}</th>
                                    ))}
                                    <th colSpan="2" className="u_text-center" style={summaryStyle}>Total</th>
                                </tr>
                                <tr>
                                    {dynamicMonths?.map((month, index) => (
                                        <React.Fragment key={index}>
                                            <th className="u_text-center" style={{minWidth: '120px', ...withoutGstStyle}}>Without GST</th>
                                            <th className="u_text-center" style={{minWidth: '120px', ...withGstStyle}}>With GST</th>
                                        </React.Fragment>
                                    ))}
                                    <th className="u_text-center u_sticky-total-without" style={{minWidth: '140px', ...summaryStyle}}>Without GST</th>
                                    <th className="u_text-center " style={{minWidth: '140px', ...summaryStyle}}>With GST</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loader ? <TSkeleton col={30} /> :
                                    list?.length !== 0 && list?.map((data, i) => {
                                        return <tr key={i}>
                                            <td className="u_ws-initial">
                                                <UPopup
                                                    params={{className: "u_tooltip"}}
                                                    desc={<span> {data?.company || '-'}</span>}>
                                                    <span  className="u_one-line u_w-200 u_color-title u_text-bold u_cp u_mb-3" >{data?.company || '-'}</span>
                                                </UPopup>
                                                <span>{data?.orgId || '-'}</span>
                                            </td>
                                            <td className="u_text-center">{data?.category || '-'}</td>
                                            <td className="u_text-center u_text-bold" style={mrrStyle}>
                                                {renderAmount(data?.monthlyMRR || 0, { format: amountFormat, currency: "INR" })}
                                            </td>
                                            <td className="u_text-center u_text-bold" style={mrrGstStyle}>
                                                <span className="u_color-orange">{renderAmount(data?.monthlyMRRWithGST || 0, { format: amountFormat, currency: "INR" })}</span>
                                            </td>
                                            <td className="u_text-center">{moment(data?.createdAt).format('DD/MM/YYYY')}</td>
                                            <td style={{minWidth: '250px'}} className={"u_text-left u_p-8 "}>
                                                {(() => {
                                                    if (!data?.monthlyProjections || data.monthlyProjections.length === 0) return '-';

                                                    // Get only the first monthlyProjections entry
                                                    const firstProjection = data.monthlyProjections[0];
                                                    
                                                    if (!firstProjection?.details || firstProjection.details.length === 0) return '-';

                                                    // Collect unique lastBillingDate and their products from first projection only
                                                    const groupedByDate = {};

                                                    firstProjection?.details?.forEach(detail => {
                                                        const billingDate = detail.lastBillingDate;
                                                        const productName = detail.name;

                                                        if (billingDate) {
                                                            if (!groupedByDate[billingDate]) {
                                                                groupedByDate[billingDate] = new Set();
                                                            }
                                                            groupedByDate[billingDate].add(productName);
                                                        }
                                                    });

                                                    if (Object.keys(groupedByDate).length === 0) return '-';

                                                    return (
                                                        <div style={{gap: '8px'}} className={"u_flex u_direction-column"}>
                                                            {Object.entries(groupedByDate)
                                                                .sort(([dateA], [dateB]) => new Date(dateA) - new Date(dateB))
                                                                .map(([date, productsSet], index) => {
                                                                    const formattedDate = moment(date).format('DD/MM/YYYY');
                                                                    const productList = Array.from(productsSet).join(', ');

                                                                    return (
                                                                        <div key={index} className={"u_flex"} style={{ gap: '5px', alignItems: 'flex-start'}}>
                                                                            <span className="u_ws-nowrap">{formattedDate} :-</span>
                                                                            <span className="u_color-gray" style={{flex: 1, wordBreak: 'break-word'}}>{productList}</span>
                                                                        </div>
                                                                    );
                                                                })}
                                                        </div>
                                                    );
                                                })()}
                                            </td>
                                            <td className="u_text-center" style={{minWidth: '100px', padding: '8px'}}>
                                                {(() => {
                                                    if (!data?.monthlyProjections || data.monthlyProjections.length === 0) return '-';

                                                    // Collect ALL unique durations across ALL months, not just first projection
                                                    const groupedByDuration = {};

                                                    data.monthlyProjections.forEach(projection => {
                                                        if (projection.details && projection.details.length > 0) {
                                                            projection.details.forEach(detail => {
                                                                const duration = detail.duration;
                                                                const productName = detail.name;
                                                                if (!groupedByDuration[duration]) {
                                                                    groupedByDuration[duration] = new Set();
                                                                }
                                                                groupedByDuration[duration].add(productName);
                                                            });
                                                        }
                                                    });

                                                    if (Object.keys(groupedByDuration).length === 0) return '-';

                                                    return (
                                                        <div className={"u_flex u_flex-wrap u_content-center"} style={{gap:"7px"}}>
                                                            {Object.entries(groupedByDuration)
                                                                .sort(([a], [b]) => Number(a) - Number(b)) // Sort by duration
                                                                .map(([duration, productsSet], index) => {
                                                                    const billingType = getBillingType(Number(duration));
                                                                    const productList = Array.from(productsSet).join(', ');

                                                                    return (
                                                                        <UPopup key={index} params={{className: "u_tooltip"}} desc={
                                                                            <span>{productList}</span>}
                                                                        >
                                                                            <span><UTags title={billingType} color={COLOR.u_green} className={" u_cp"} /></span>
                                                                        </UPopup>
                                                                    );
                                                                })}
                                                        </div>
                                                    );
                                                })()}
                                            </td>
                                            {dynamicMonths?.map((month, index) => {
                                                const monthData = getMonthData(data?.monthlyProjections, month);
                                                const withoutGST = monthData?.totalAmount || 0;
                                                const withGST = monthData?.totalAmountWithGst || 0;
                                                const groups = monthData?.details || [];

                                                return (
                                                    <React.Fragment key={index}>
                                                        {/* Without GST Column */}
                                                        <td className="u_text-center" style={withoutGstStyle}>
                                                            {withoutGST === 0 || withoutGST === "-" ? (
                                                                <span className="u_color-gray">-</span>
                                                            ) : (
                                                                <span className="u_text-bold">{renderAmount(withoutGST, {
                                                                    format: amountFormat,
                                                                    currency: "INR"
                                                                })}</span>
                                                        )}
                                                        </td>
                                                        {/* With GST Column */}
                                                        <td className="u_text-center" style={withGstStyle}>
                                                            {withGST === 0 || withGST === "-" ? (
                                                                <span className="u_color-gray">-</span>
                                                            ) : (
                                                                <span className="u_text-bold" style={{color: COLOR.u_green}}>{renderAmount(withGST, {
                                                                    format: amountFormat,
                                                                    currency: "INR"
                                                                })}</span>
                                                        )}
                                                        </td>
                                                    </React.Fragment>
                                                );
                                            })}
                                            {/* Total Columns */}
                                            <td className="u_text-center u_sticky-total-without" style={summaryStyle}>
                                                {data?.companyTotalAmount === 0 || data?.companyTotalAmount === "-" ? (
                                                    <span className="u_color-gray">-</span>
                                                ) : (
                                                    <span className="u_text-bold u_color-title">
                                                        {renderAmount(data?.companyTotalAmount || 0, {
                                                            format: amountFormat,
                                                            currency: "INR"
                                                        })}
                                                    </span>
                                            )}
                                            </td>
                                            <td className="u_text-center" style={summaryStyle}>
                                                {data?.companyTotalAmountWithGst === 0 || data?.companyTotalAmountWithGst === "-" ? (
                                                    <span className="u_color-gray">-</span>
                                                ) : (
                                                    <span className="u_text-bold u_color-blue">
                                                        {renderAmount(data?.companyTotalAmountWithGst || 0, {
                                                            format: amountFormat,
                                                            currency: "INR"
                                                        })}
                                                    </span>

                                                )}
                                            </td>
                                        </tr>
                                    })
                                }

                                {/* Grand Total Row */}
                                {!loader && list?.length > 0 && grandSummary && (
                                    <tr className="u_grand-total-sticky">
                                        <td colSpan="1" className="u_text-center u_color-blue" style={{...summaryStyle}}>
                                           All Companies Revenue Forecast
                                        </td>
                                        <td className="u_color-blue" style={{...summaryStyle}}></td>
                                        <td className="u_text-center u_text-bold" style={{...mrrStyle}}>
                                            {renderAmount(grandTotalMRR?.mrr || 0, { format: amountFormat, currency: "INR" })}
                                        </td>
                                        <td className="u_text-center u_text-bold" style={{...mrrGstStyle}}>
                                            <span className="u_color-orange">{renderAmount(grandTotalMRR?.mrrWithGST || 0, { format: amountFormat, currency: "INR" })}</span>
                                        </td>
                                        <td colSpan="3" className="u_color-blue" style={{...summaryStyle}}></td>
                                        {dynamicMonths?.map((month, index) => {
                                            // Use same getMonthData helper as company rows for consistency
                                            const monthData = getMonthData(grandSummary, month);
                                            const withoutGST = monthData?.grandTotalAmount || 0;
                                            const withGST = monthData?.grandTotalAmountWithGst || 0;

                                            return (
                                                <React.Fragment key={index}>
                                                    {/* Without GST Column */}
                                                    <td className="u_text-center" style={{...summaryStyle}}>
                                                        {withoutGST === 0 ? (
                                                            <span className="u_color-gray">-</span>
                                                        ) : (
                                                            <span className="u_text-bold u_color-title">{renderAmount(withoutGST, {
                                                                format: amountFormat,
                                                                currency: "INR"
                                                            })}</span>
                                                        )}
                                                    </td>
                                                    {/* With GST Column */}
                                                    <td className="u_text-center" style={{...summaryStyle}}>
                                                        {withGST === 0 ? (
                                                            <span className="u_color-gray">-</span>
                                                        ) : (
                                                            <span className="u_text-bold u_color-blue">{renderAmount(withGST, {
                                                                format: amountFormat,
                                                                currency: "INR"
                                                            })}</span>
                                                    )}
                                                    </td>
                                                </React.Fragment>
                                            );
                                        })}

                                        {/* Grand Total Summary Columns */}
                                        <td className="u_text-center u_sticky-total-without" style={{minWidth: "147px", ...summaryStyle}}>
                                            <span className="u_text-bold u_color-title">
                                                {renderAmount(grandSummary.reduce((sum, item) => sum + (item.grandTotalAmount || 0), 0), {
                                                    format: amountFormat,
                                                    currency: "INR"
                                                })}
                                            </span>
                                        </td>
                                        <td className="u_text-center" style={{minWidth: "147px", ...summaryStyle}}>
                                            <span className="u_text-bold u_color-blue">
                                                {renderAmount(grandSummary.reduce((sum, item) => sum + (item.grandTotalAmountWithGst || 0), 0), {
                                                    format: amountFormat,
                                                    currency: "INR"
                                                })}
                                            </span>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                        {list?.length === 0 && <NoDataFound />}
                    </div>
                </div>
        </div>
    );
};

export default List;
