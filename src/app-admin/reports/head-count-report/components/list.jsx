import React, {useMemo} from 'react';
import moment from 'moment';
import {COLOR} from "../../../../common/constant";
import * as UTable from "ubs-framework/v2/common/UTable";
import * as Icon from 'ubs-icons';
import UTags from "ubs-framework/v2/UTags";
import UPopup from "ubs-framework/v2/UPopup";

const List = ({ list, loader, totalRecords, currentPage, limit, onPagination, showPercentage }) => {

    // Detect view type and dynamic columns
    const { viewType, dynamicColumns } = useMemo(() => {
        if (list.length > 0 && list[0].dailyStats && list[0].dailyStats.length > 0) {
            const firstStat = list[0].dailyStats[0];
            const type = firstStat.week ? 'week' : firstStat.month ? 'month' : 'day';
            const columns = list[0].dailyStats.map(stat => {
                if (type === 'week') {
                    const formattedRange = stat.weekRange ? stat.weekRange.split(' to ').map(d => moment(d).format('DD MMM YYYY')).join(' to ') : '';
                    return { key: stat.week, label: `${stat.week}\n(${formattedRange})` };
                }
                if (type === 'month') return { key: stat.month, label: stat.month };
                return { key: stat.date, label: moment(stat.date).format("ddd , DD MMM YYYY") };
            });
            return { viewType: type, dynamicColumns: columns };
        }
        return { viewType: 'day', dynamicColumns: [] };
    }, [list]);

    // Render employee count with up/down arrow based on change
    const renderCountWithArrow = (dailyStat, type) => {
        if (!dailyStat) {
            return <span className="u_color-gray">-</span>;
        }

        const count = type === 'week' ? dailyStat.beginWeekCount : type === 'month' ? dailyStat.beginMonthCount : dailyStat.beginDayCount;
        const { change, percentage, exitEmp, newAdded } = dailyStat;

        if (count === null || count === undefined) {
            return <span className="u_color-gray">-</span>;
        }

        const hasActivity = newAdded > 0 || exitEmp > 0;
        const showTrend = showPercentage && (change !== 0 || (percentage > 0 && percentage !== 0));

        return (
            <div className="u_head-count-grid">

                {/* TOP: Count (Left) & Activity Tags (Right) */}
                <div className="u_grid_top">
                    {/* Left: Count Text */}
                    <p className="u_pr-5">{count.toString()}</p>

                    {/* Right: Activity Tags */}
                    {hasActivity ? (
                        <div className="u_activity_row">
                            {newAdded > 0 && (
                                <div className="u_mini_badge is-join" title={`New Joins: ${newAdded}`}>
                                    <Icon.UpArrow size={11} fill="currentColor"/> {newAdded}
                                </div>
                            )}
                            {exitEmp > 0 && (
                                <div className="u_mini_badge is-exit" title={`Exits: ${exitEmp}`}>
                                    <Icon.DownArrow size={11} fill="currentColor"/> {exitEmp}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div style={{minHeight: '22px'}}></div>
                    )}
                </div>

                {/* BOTTOM: Footer (% Left ..... Diff Right) */}
                {showTrend && hasActivity && (
                    <div className="u_grid_bottom">
                        {/* Left: Percentage */}
                        <div className="u_trend_group">
                            {(percentage !== undefined && percentage !== null) ? (
                                <span className={`u_val ${percentage >= 0 ? 'pos' : 'neg'}`}>
                                    {Number(percentage).toFixed(1)}%
                                </span>
                            ) : <span>-</span>}
                        </div>

                        {/* Right: Diff */}
                        <div className="u_trend_group">
                            <span className="u_label">Diff</span>
                            <span className={`u_val ${change >= 0 ? 'pos' : 'neg'}`}>
                                {change > 0 ? '+' : ''}{change}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    // Render company summary (last column)
    const renderCompanySummary = (company) => {
        if (!company.summary) {
            return <span className="u_color-gray">-</span>;
        }

        const { currentTotal } = company.summary;
        let joins = 0;
        let exits = 0;

        if (viewType === 'week') {
            joins = company.summary.last4WeeksJoins || 0;
            exits = company.summary.last4WeeksExits || 0;
        } else if (viewType === 'month') {
            joins = company.summary.last3MonthsJoins || 0;
            exits = company.summary.last3MonthsExits || 0;
        } else {
            joins = company.summary.last7DaysJoins || 0;
            exits = company.summary.last7DaysExits || 0;
        }

        return (
            <div className="u_flex u_flex-column u_py-8 u_px-0" style={{ gap: '8px' }}>
                {/* Current Total */}
                <div className="u_flex u_align-center u_flex-column">
                    <span  className={"u_font"}>Total</span>
                    <div
                        className="u_flex u_align-center u_content-center u_flex-column u_ml-8 u_px-8 u_py-4 u_radius-5 u_bg-alice" style={{width:"50px"}}>
                        <span className={"u_small-font u_color-blue"}>{currentTotal?.toString()}</span>
                    </div>
                </div>

                {/* Joins and Exits */}
                <div className="u_flex u_align-center u_content-center" style={{ gap: '8px'}}>
                    {/* Joins */}
                    {joins > 0 && (
                        <div
                            className="u_flex u_align-center u_flex-column u_px-8 u_py-4 u_radius-5" style={{background: '#E8F5E9'}}>
                            <div><Icon.UpArrow size={11} fill={COLOR.u_green} /></div>
                            <span className={"u_small-font u_pl-5 u_color-green"}>{joins}</span>
                        </div>
                    )}

                    {/* Exits */}
                    {exits > 0 && (
                        <div
                            className="u_flex u_align-center u_flex-column u_px-8 u_py-4 u_radius-5" style={{ background: '#FFEBEE'}}>
                            <div ><Icon.DownArrow size={11} fill={COLOR.u_red} /></div>
                            <span className={"u_small-font u_pl-5 u_color-red"}>{exits}</span>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    // Format date for display
    const formatDate = (dateStr) => {
        return moment(dateStr).format('DD MMM YY');
    };

    // Dynamic header generation based on view type
    const header = useMemo(() => {
        const baseHeaders = [
            {
                title: "Company Name",
                param: 'companyName',
                headerClassName: "u_br-light u_headcount-company",
                dataClassName:"u_br-light u_headcount-company",
                render: data => (
                    <div className="u_ac-table-name">
                        <div className="u_ws-initial">
                            <UPopup
                                params={{className: "u_tooltip"}}
                                desc={<span> {data?.companyName || '-'}</span>}>
                                <span  className="u_one-line u_w-full u_cp u_mb-3" >{data?.companyName || '-'}</span>
                            </UPopup>
                            <span>{data?.orgId}</span>
                        </div>
                    </div>
                )
            },
        ];

        // Add dynamic columns (Day, Week, or Month)
        const dynamicHeaders = dynamicColumns?.map((col) => {
            return {
                title:  col.label,
                param: col.key,
                headerClassName: "",
                render: data => {
                    const dailyStat = data?.dailyStats?.find(stat => (stat.date || stat.week || stat.month) === col.key);
                    return renderCountWithArrow(dailyStat, viewType);
                }
            };
        });

        // Add Summary column at the end
        const summaryTitle = viewType === 'day' ? "Summary (7 Days)" : viewType === 'week' ? "Summary (Weeks)" : "Summary (Months)";
        const summaryHeader = {
            title: summaryTitle,
            param: "summary",
            headerClassName:"u_text-left",
            render: data => renderCompanySummary(data)
        };

        return [...baseHeaders, ...dynamicHeaders, summaryHeader];
    }, [dynamicColumns, viewType, showPercentage]);

    return (
        <UTable.Table
            header={header}
            data={list}
            className="u_table-resource u_table-resource-nowrap u_table-resource-no-sticky u_table-resource-hover"
            onPagination={onPagination}
            totalRecords={totalRecords}
            currentPage={currentPage}
            limit={limit}
            dataLoading={loader}
            skeletonColumn={10}
        />
    );
};

export default List;
