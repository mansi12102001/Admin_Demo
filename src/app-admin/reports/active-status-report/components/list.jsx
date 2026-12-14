import React, {useMemo} from 'react';
import {COLOR} from "../../../../common/constant";
import * as UTable from "ubs-framework/v2/common/UTable";
import UTags from "ubs-framework/v2/UTags";
import UPopup from "ubs-framework/v2/UPopup";

const List = ({ list, loader, totalRecords, currentPage, limit, onPagination }) => {
    const renderPercentageStatus = (percentage) => {
        const value = percentage || 0;
        const isGood = value >= 85;
        const isAverage = value >= 70 && value < 85;
        const isPoor = value < 70;

        let statusClass = 'is-good';
        if (isAverage) {
            statusClass = 'is-average';
        } else if (isPoor) {
            statusClass = 'is-poor';
        }

        return (
            <div className="u_progress_wrapper">
                <div className="u_progress_header">
                    <span className={`u_progress_text ${statusClass}`}>
                        {value.toFixed(1)}%
                    </span>
                </div>
                
                <div className={`u_progress_track ${statusClass}`}>
                    <div 
                        className="u_progress_bar"
                        style={{width: `${value}%`}}
                    />
                </div>
            </div>
        );
    };

    // Dynamic header generation
    const header = useMemo(() => {
        return [
            {
                title: "Company Name",
                param: 'company',
                headerClassName: "u_br-light u_w-25",
                dataClassName:"u_br-light u_w-25",
                render: data => (
                    <div className="u_ac-table-name">
                        <div className="u_ws-initial">
                            <UPopup
                                params={{className: "u_tooltip"}}
                                desc={<span> {data?.company || '-'}</span>}>
                                <span  className="u_one-line  u_cp u_mb-3" >{data?.company || '-'}</span>
                            </UPopup>
                            <span>{data?.orgId}</span>
                        </div>
                    </div>
                )
            },
            {
                title: "Total Employees",
                param: "totalEmployees",
                render: data => (
                    <div className="u_text-center">
                        <UTags title={data?.totalUsers || '0'} color={COLOR.u_font} className={"u_text-center"} style={{width:"50px"}}/>
                    </div>
                )
            },
            {
                title: "Clocked In",
                param: "clockInCount",
                render: data => (
                    <div className="u_text-center">
                        <UTags title={data?.clockInCount || '0'} color={COLOR.u_green} className={"u_text-center"} style={{width:"50px"}}/>
                    </div>
                )
            },
            {
                title: "Clocked In Status",
                param: "clockInPercentage",
                render: data => renderPercentageStatus(data?.clockInPercentage)
            },
            {
                title: "Log In",
                param: "loginCount",
                render: data => (
                    <div className="u_text-center">
                        <UTags title={data?.loginCount || '0'} color={COLOR.u_blue} className={"u_text-center"} style={{width:"50px"}}/>
                    </div>
                )
            },
            {
                title: "Log In Status",
                param: "loginPercentage",
                headerClassName: "u_text-left",
                render: data => renderPercentageStatus(data?.loginPercentage)
            },
        ];
    }, []);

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
            skeletonColumn={6}
        />
    );
};

export default List;
