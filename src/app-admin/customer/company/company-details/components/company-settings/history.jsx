import React, {useEffect, useMemo, useState} from 'react';
import SideModal from "../../../../../../common/components/side-modal";
import * as UTable from "ubs-framework/v2/common/UTable";
import {FORMAT, PAGINATION} from "../../../../../../common/constant";
import {organizationService} from "../../../../../../store/service";
import {useDispatch, useSelector} from "react-redux";
import {useParams} from "react-router-dom";
import {setDate, getName} from "ubs-framework/v2/common/function";
import moment from "moment/moment";

const SettingsHistory = (props) => {
    let {orgId} = useParams();
    const dispatch = useDispatch();
    const _CD = useSelector((e) => e.auth.companyDetail)
    const [historyResponse, setHistoryResponse] = useState({});
    const [historyFilter, setHistoryFilter] = useState({
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE
    });

    const getActivityLogs = () => {
        organizationService?.getHistoryOfSettings({
            limit: historyFilter?.limit,
            currentPage: historyFilter?.currentPage,
            orgId: orgId,
            type: 'settings'
        }).then(response => {
            setHistoryResponse(response)
        })
    }

    const formatLabel = (key) =>
        key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase());

    const resolveUserLabel = (id, cd) => {
        if (!id || !cd) return '-';

        if (cd?.accountManager?._id === id) {
            return cd.accountManager.label;
        }

        if (cd?.salesManager?._id === id) {
            return cd.salesManager.label;
        }

        return '-';
    };

    const renderLogValue = (data) => {
        if (!data) return '-';

        if (typeof data === 'string' && !isNaN(Date.parse(data))) {
            return (
                <span className="u_small-font u_color-font">
            {moment(data).format('DD/MM/YYYY')}
        </span>
            );
        }

        // USER ID (Account Manager / Sales Manager)
        if (typeof data === 'string' && data.length === 24) {
            return (
                <span className="u_text-bold">
                {resolveUserLabel(data, _CD)}
            </span>
            );
        }

        // Case 1: number (Maximum File Limit)
        if (typeof data === 'number') {
            return `${(data / 1024 / 1024).toFixed(2)} MB`;
        }

        // Case 2: array of objects
        if (Array.isArray(data)) {
            if (!data?.length) return '-';
            return (
                <div>
                    {data?.map((item, index) => (
                        <div key={index} className="u_mb-8">
                            {Object?.entries(item ?? {})?.map(([key, value]) => {
                                if (
                                    key === '_id' ||
                                    value === null ||
                                    value === undefined ||
                                    value === ''
                                ) {
                                    return null;
                                }

                                return (
                                    <p
                                        key={key}
                                        className="u_font u_color-font u_line_height u_mt-4"
                                    >
                                        {formatLabel(key)}:{' '}
                                        <span className="u_text-bold">{value}</span>
                                    </p>
                                );
                            })}
                        </div>
                    ))}
                </div>
            );
        }

        // Case 3: plain object
        if (typeof data === 'object') {
            return (
                <div>
                    {Object?.entries(data)?.map(([key, value]) => {
                        if (key === 'password') {
                            return (
                                <div key={key}>
                                    -
                                </div>
                            );
                        }
                        if (
                            value === null ||
                            value === undefined ||
                            value === ''
                        ) {
                            return null;
                        }
                        if (typeof value === 'boolean') {
                            return (
                                <div key={key}>
                                    {value ? 'Yes' : 'No'}
                                </div>
                            );
                        }

                        return (
                            <div key={key}>
                                <p>{formatLabel(key)}:</p> <strong>{value}</strong>
                            </div>
                        );
                    })}
                </div>
            );
        }

        return '-';
    };


    useEffect(() => {
        getActivityLogs()
    }, [historyFilter])
    const table = {
        pagination: (payload) => {
            let params = {limit: payload?.limit, currentPage: payload?.currentPage};
            setHistoryFilter({...params})
        },
    }
    const header = useMemo(() => {
        return [
            {
                title: "Date/Time",
                render: data => <span className="u_font u_color-font">
                                {moment(data?.createdAt).format('DD/MM/YYYY hh:mm A')}
                        </span> || '-'
            },
            {
                title: "Module",
                param: 'module',
            },
            {
                title: "Old Logs",
                param: 'oldLogs',
                render: data => renderLogValue(data?.beforeData)

            },
            {
                title: "New Logs",
                param: 'newLogs',
                render: data => renderLogValue(data?.afterData)

            },
            {
                title: "Action By",
                param: 'user',
                render: data => data?.user?.firstName && getName(data?.user) || '-'
            },
            {
                title: "IP Address",
                param: 'ipAddress',
            },
        ]
    }, []);
    return (
        <React.Fragment>
            <SideModal
                open={props?.open}
                name={`Activity Logs`}
                onClose={() => props?.onClose(false)}
                header={<h4 className="u_text-c">Activity Logs</h4>}
                footer={<></>}
                maxWidth={1100}
            >
                <div className="u_activity-log-details">
                    <UTable.Table
                        header={header}
                        data={historyResponse?.results}
                        onPagination={table.pagination}
                        totalRecords={historyResponse?.totalRecords}
                        currentPage={historyFilter?.currentPage}
                        limit={historyFilter?.limit}
                        dataLoading={false}
                        skeletonColumn={9}
                        className={'u_table-resource u_table-resource-nowrap u_table-resource-no-sticky'}
                    />
                </div>
            </SideModal>
        </React.Fragment>
    );
};

export default SettingsHistory;