import React, { useMemo } from "react";
import moment from "moment";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import * as Icon from 'ubs-icons';
import {COLOR} from "../../../../common/constant";

const List = ({ list, loader }) => {

    const headerDates = useMemo(() => {
        if (loader) {
            return Array.from({ length: 7 }).map((_, index) =>
                moment().subtract(6 - index, "days").format("DD MMM YYYY")
            );
        }

        return list?.map(item =>
            moment(item?.date).format("ddd , DD MMM YYYY")
        );
    }, [loader, list]);

    return (
        <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_first-column-sticky u_mb-20">
            <table>
                <thead className="u_table-resource-header">
                <tr>
                    <th>Metrics</th>
                    {headerDates?.map((date, i) => (
                        <th key={i} className={"u_text-center"}>{date}</th>
                    ))}
                </tr>
                </thead>
                <tbody>
                {loader ? (
                    <TSkeleton col={headerDates?.length + 1} />
                ) : (
                    list?.length > 0 && (
                        <>
                            <tr>
                                <td className={"u_text-left u_color-title"}>Total Active Users</td>
                                {list?.map((item, i) => (
                                    <td key={i} className={"u_text-center"}>
                                        <span className="u_color-title">{item.totalActiveUsers}</span>
                                    </td>
                                ))}
                            </tr>

                            <tr>
                                <td className={"u_text-left u_color-title u_flex-align"}><Icon.Clock size={16} fill={COLOR.u_green}/><span className={"u_pl-8"}>Clock In Users</span></td>
                                {list?.map((item, i) => (
                                    <td key={i}>
                                        <div className="u_flex u_align-center u_content-center u_mb-5 ">
                                            <div className="u_flex-align u_pr-8 u_br-light">
                                                <Icon.MultiUser fill={COLOR.u_blue} size={"16"} />
                                                <span className={"u_color-title u_fw-500 u_ml-4"}>{item.totalClockInUsers}</span>
                                            </div>
                                            <div className="u_flex-align u_pl-8 u_bl-light">
                                                <span className={"u_color-title u_fw-500"}>{item.clockInPercentage}%</span>
                                            </div>
                                        </div>
                                        <div className="u_progress_wrapper">
                                            <div className="u_progress_track is-good">
                                                <div className="u_progress_bar" style={{ width: `${item.clockInPercentage}%` }}></div>
                                            </div>
                                        </div>
                                    </td>
                                ))}
                            </tr>
                            <tr>
                                <td className={"u_text-left u_color-title u_flex-align"}><Icon.Warning size={16} fill={COLOR.u_red}/><span className={"u_pl-8"}>Missing Users</span></td>
                                {list?.map((item, i) => (
                                    <td key={i} className={"u_text-center"}>
                                        <div className="u_flex u_align-center u_content-center u_mb-5 ">
                                            <div className="u_flex-align u_pr-8 u_br-light">
                                                <Icon.MultiUser fill={COLOR.u_blue} size={"16"} />
                                                <span className={"u_color-title u_fw-500 u_ml-4"}>{item.totalMissingUsers}</span>
                                            </div>
                                            <div className="u_flex-align u_pl-8 u_bl-light">
                                                <span className={"u_color-title u_fw-500"}>{item.missingPercentage}%</span>
                                            </div>
                                        </div>
                                        <div className="u_progress_wrapper ">
                                            <div className="u_progress_track is-poor">
                                                <div className="u_progress_bar" style={{ width: `${item.missingPercentage}%` }}></div>
                                            </div>
                                        </div>
                                    </td>
                                ))}
                            </tr>
                        </>
                    )
                )}
                </tbody>
            </table>
            {!loader && list?.length === 0 && (
                <UNoDataFound image="/images/no-data-found.svg" message="No data to display"/>
            )}
        </div>
    );
};

export default List;
