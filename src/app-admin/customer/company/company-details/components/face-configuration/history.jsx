/**
 * =========================================================================================
 * Face Configuration — Activity Logs
 * =========================================================================================
 **/

import React, {useEffect, useMemo, useState} from 'react';
import moment from "moment/moment";
import {useParams} from "react-router-dom";
import * as UTable from "ubs-framework/v2/common/UTable";
import {getName} from "ubs-framework/v2/common/function";
import SideModal from "../../../../../../common/components/side-modal";
import {FACE_CONFIG, FACE_CONFIG_LOG_LABELS, PAGINATION} from "../../../../../../common/constant";
import {organizationService} from "../../../../../../store/service";

const FaceConfigurationHistory = (props) => {
    let {orgId} = useParams();

    const [historyResponse, setHistoryResponse] = useState({});
    const [loading, setLoading] = useState(false);
    const [historyFilter, setHistoryFilter] = useState({
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE
    });

    const getActivityLogs = () => {
        setLoading(true);
        organizationService?.getHistoryOfSettings({
            limit: historyFilter?.limit,
            currentPage: historyFilter?.currentPage,
            orgId: orgId,
            type: 'face-configuration'
        }).then(response => {
            setHistoryResponse(response);
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => {
        getActivityLogs();
    }, [historyFilter]);

    const renderValue = (key, value) => {
        if (value === null || value === undefined || value === '') return '-';
        if (typeof value === 'boolean') return value ? 'Yes' : 'No';
        if (key === 'metricToBeUsed') {
            return FACE_CONFIG?.metric_to_be_used?.options?.find(opt => opt.value === value)?.label ?? value;
        }
        if (typeof value === 'string' && /^[0-9.]+[fF]$/.test(value)) {
            return value.replace(/[fF]$/, '');
        }
        return String(value);
    };

    const renderLogValue = (data) => {
        if (!data || typeof data !== 'object' || !Object.keys(data)?.length) return '-';

        return (
            <div>
                {Object.entries(data)?.map(([key, value]) => {
                    if (value && typeof value === 'object') {
                        return Object.entries(value)?.map(([subKey, subValue]) => (
                            <p key={`${key}.${subKey}`} className="u_font u_color-font u_line_height u_mt-4">
                                {FACE_CONFIG_LOG_LABELS?.[key]?.[subKey] ?? subKey}:{' '}
                                <span className="u_text-bold">{renderValue(subKey, subValue)}</span>
                            </p>
                        ));
                    }

                    return (
                        <p key={key} className="u_font u_color-font u_line_height u_mt-4">
                            {FACE_CONFIG_LOG_LABELS?.[key] ?? key}:{' '}
                            <span className="u_text-bold">{renderValue(key, value)}</span>
                        </p>
                    );
                })}
            </div>
        );
    };

    const table = {
        pagination: (payload) => {
            setHistoryFilter({limit: payload?.limit, currentPage: payload?.currentPage});
        }
    };

    const header = useMemo(() => {
        return [
            {
                title: "Date/Time",
                render: data => <span className="u_font u_color-font">
                        {data?.createdAt ? moment(data?.createdAt).format('DD/MM/YYYY hh:mm A') : '-'}
                    </span>
            },
            {
                title: "Module",
                param: 'module'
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
                param: 'ipAddress'
            }
        ];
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
                        dataLoading={loading}
                        skeletonColumn={6}
                        className={'u_table-resource u_table-resource-nowrap u_table-resource-no-sticky'}
                    />
                </div>
            </SideModal>
        </React.Fragment>
    );
};

export default FaceConfigurationHistory;
