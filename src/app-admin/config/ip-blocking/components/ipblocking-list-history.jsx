import React, {useEffect, useMemo, useState} from 'react';
import * as UTable from "ubs-framework/v2/common/UTable";
import {setDate, getName} from "ubs-framework/v2/common/function";
import moment from "moment/moment";
import {settingsService} from "../../../../store/service";
import SideModal from "../../../../common/components/side-modal";
import {PAGINATION} from "../../../../common/constant";

const IPBlockingListHistory = (props) => {

    const [historyResponse, setHistoryResponse] = useState({});
    const [historyFilter, setHistoryFilter] = useState({
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE
    });
    const [loading, setLoading] = useState(false);
    const LOG_PRIORITY = {
    name: 1,
    ipRanges: 2,
};


    const getAssignHistory = () => {
        if (!props?.ipBlocking) return;

        setLoading(true);

        settingsService
            ?.getIPBlockingHistory({
                limit: historyFilter.limit,
                currentPage: historyFilter.currentPage,
                _id:props?.ipId
            })
            .then((res) => {
                if (res?.statusCode === 200) {
                    setHistoryResponse(res);
                }
            })
            .finally(() => setLoading(false));
    };


    const renderLogValue = (changeLogs = [], type = 'old') => {
        if (!Array.isArray(changeLogs) || !changeLogs.length) return '-';

            const sortedLogs = [...changeLogs].sort((a, b) => {
        const aPriority = LOG_PRIORITY[a.key] || 99;
        const bPriority = LOG_PRIORITY[b.key] || 99;
        return aPriority - bPriority;
    });

        const filteredLogs = sortedLogs?.filter(log => {
            if (log.key === 'isDeleted') return false;
            if (log.desc?.toLowerCase().includes('allow outside range')) return false;

            const value = log[type];
            return !(value === null || value === '' || (Array.isArray(value) && value.length === 0));
        });

        if (!filteredLogs.length) return '-';

        return (
            <div>
                {filteredLogs.map((log, index) => (
                    <div key={index} className="u_mb-8">
                        <p className="u_font u_color-font u_line_height u_mt-4">
                            <strong>{log.desc}:</strong>
                        </p>
                        <p className="u_font u_color-font u_line_height u_mt-2">
                            {formatValue(log[type])}
                        </p>
                    </div>
                ))}
            </div>
        );
    };


// Helper to format value for display
    const formatValue = (value) => {
        if (Array.isArray(value)) {
            return value.map(v => {
                if (typeof v === 'object') {
                    return Object.entries(v)
                        .filter(([k, val]) => k !== '_id')
                        .map(([k, val]) => `${k}: ${val}`)
                        .join(', ');
                }
                return v;
            }).join('; ');
        }

        if (typeof value === 'object') {
            return Object.entries(value)
                .filter(([k, val]) => k !== '_id')
                .map(([k, val]) => `${k}: ${val}`)
                .join(', ');
        }

        return value;
    };


    useEffect(() => {
        if(props?.ipBlocking){
            getAssignHistory()
        }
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
                title: "Activity",
                param: 'activity',
                render: data => data?.activity ?? "-"
            },
            {
                title: "Old Logs",
                param: 'oldLogs',
                render: data => renderLogValue(data?.changeLog, 'old')

            },
            {
                title: "New Logs",
                param: 'newLogs',
                render: data => renderLogValue(data?.changeLog, 'new')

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

export default IPBlockingListHistory;