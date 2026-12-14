import React from 'react';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import moment from "moment/moment";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import useAmountDisplay from "../../../../common/components/hooks/useAmountDisplay";

const List = ({ list, loader, amountFormat }) => {
    const { renderAmount } = useAmountDisplay();

    const getMonthYear = (month, year) => {
        return moment(`${year}-${month}`, "YYYY-M").format("MMM YYYY");
    };

    const sortedList = [...list].sort(
        (a, b) => new Date(b.year, b.month - 1) - new Date(a.year, a.month - 1)
    );

    return (
        <div className="u_layout-scrollview">
            <UCustomScrollBar>
                <div className="u_employee-list-section">
                    <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_first-column-sticky u_table-resource-no-sticky u_table-bordered u_table-projection">
                        <table>
                            <thead className="u_table-resource-header">
                            <tr>
                                <th rowSpan={2}>Metrics</th>
                                {sortedList?.map((item, index) => (
                                    <th key={index} colSpan={2} style={{ textAlign: "center" }}>
                                        {getMonthYear(item.month, item.year)}
                                    </th>
                                ))}
                            </tr>

                            <tr>
                                {sortedList?.map((item, index) => (
                                    <React.Fragment key={index}>
                                        <th>Without GST</th>
                                        <th>With GST</th>
                                    </React.Fragment>
                                ))}
                            </tr>
                            </thead>
                            <tbody>
                            {loader ? (
                                <TSkeleton col={sortedList?.length * 2 + 1} />
                            ) : list?.length !== 0 ? (
                                <>

                                    {/* Payable MRR */}
                                    <tr>
                                        <td className={"u_color-font"}><b>Payable MRR</b></td>
                                        {sortedList.map((item, index) => (
                                            <React.Fragment key={index}>
                                                <td className={"u_color-font u_text-bold u_text-center"}>
                                                    {renderAmount(item.payableMrrWithoutGST || 0, {
                                                        format: amountFormat,
                                                        currency: "INR"
                                                    })}
                                                </td>
                                                <td className={"u_color-font u_text-bold u_text-center"}>
                                                    {renderAmount(item.payableMrrWithGST || 0,{
                                                        format: amountFormat,
                                                        currency: "INR"
                                                    })}
                                                </td>
                                            </React.Fragment>
                                        ))}
                                    </tr>

                                    {/* Pending MRR */}
                                    <tr>
                                        <td className={"u_color-orange"}><b>Pending MRR</b></td>
                                        {sortedList.map((item, index) => (
                                            <React.Fragment key={index}>
                                                <td className="u_text-center u_color-orange u_text-bold ">
                                                    {renderAmount((item.totalPendingWithoutGST || 0) + (item.totalOverdueWithoutGST || 0),{
                                                        format: amountFormat,
                                                        currency: "INR"
                                                    })}
                                                </td>
                                                <td className="u_text-center u_color-orange u_text-bold ">
                                                    {renderAmount((item.totalPendingWithGST || 0) + (item.totalOverdueWithGST || 0),{
                                                        format: amountFormat,
                                                        currency: "INR"
                                                    })}
                                                </td>
                                            </React.Fragment>
                                        ))}
                                    </tr>

                                    {/* OVERDUE MRR*/}
                                    <tr>
                                        <td><b className={"u_color-red"}>Overdue MRR</b></td>
                                        {sortedList.map((item, index) => (
                                            <React.Fragment key={index}>
                                                <td className="u_text-center u_text-bold u_color-red u_text-center">
                                                    {renderAmount(item.totalOverdueWithoutGST || 0,{
                                                        format: amountFormat,
                                                        currency: "INR"
                                                    })}
                                                </td>
                                                <td className="u_text-center u_text-bold u_color-red u_text-center">
                                                    {renderAmount(item.totalOverdueWithGST || 0,{
                                                        format: amountFormat,
                                                        currency: "INR"
                                                    })}
                                                </td>
                                            </React.Fragment>
                                        ))}
                                    </tr>
                                    {/* TOTAL MRR */}
                                    <tr>
                                        <td><b className={"u_color-green"}>Total MRR</b></td>
                                        {sortedList.map((item, index) => (
                                            <React.Fragment key={index}>
                                                <td className="u_text-center u_text-bold u_color-green">
                                                    {renderAmount((item.totalMRRWithoutGST || 0),{
                                                        format: amountFormat,
                                                        currency: "INR"
                                                    })}
                                                </td>
                                                <td className="u_text-center u_text-bold u_color-green">
                                                    {renderAmount((item.totalMRRWithGST || 0),{
                                                        format: amountFormat,
                                                        currency: "INR"
                                                    })}
                                                </td>
                                            </React.Fragment>
                                        ))}
                                    </tr>
                                    <>
                                        {/* Row 1 → Revenue Values */}
                                        <tr >
                                            <td className={"u_color-blue"} style={{backgroundColor:"#f3faff"}}><b>Total Revenue</b></td>

                                            {sortedList.map((item, index) => (
                                                <React.Fragment key={index}>
                                                    <td className={"u_color-blue u_text-bold u_text-center"} style={{backgroundColor:"#f3faff"}}>
                                                        {renderAmount(item.totalRevenueWithoutGST || 0,{
                                                            format: amountFormat,
                                                            currency: "INR"
                                                        })}
                                                    </td>
                                                    <td className={"u_color-blue u_text-bold u_text-center"} style={{backgroundColor:"#f3faff"}}>
                                                        {renderAmount(item.totalRevenueWithGST || 0,{
                                                            format: amountFormat,
                                                            currency: "INR"
                                                        })}
                                                    </td>
                                                </React.Fragment>
                                            ))}
                                        </tr>

                                        {/* Row 2 → Company Count (Centered Across Both Columns) */}
                                        <tr>
                                            <td className={"u_color-blue u_text-bold"} style={{backgroundColor:"#f3faff"}}>Company Count</td>
                                            {sortedList.map((item, index) => (
                                                <td key={index} colSpan={2} className="u_text-center u_color-blue u_text-bold " style={{backgroundColor:"#f3faff"}}>
                                                    {item.payingCompaniesCount ?? 0}
                                                </td>
                                            ))}
                                        </tr>
                                    </>
                                </>
                            ) : null}
                            </tbody>
                        </table>
                        {list?.length === 0 &&  <UNoDataFound image="/images/no-data-found.svg" message="No data to display"/>}

                    </div>
                </div>
            </UCustomScrollBar>
        </div>
    );
};

export default List;
