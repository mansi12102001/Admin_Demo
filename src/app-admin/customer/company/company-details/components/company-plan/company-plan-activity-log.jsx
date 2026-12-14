import React, {useEffect, useMemo, useState} from 'react';
import * as UTable from "ubs-framework/v2/common/UTable";
import {setDate, getName} from "ubs-framework/v2/common/function";
import moment from "moment/moment";
import SideModal from "../../../../../../common/components/side-modal";
import {PAGINATION} from "../../../../../../common/constant";
import {getinvoiceSettingHistory} from "../../../../../../store/action/organization";
import {useDispatch} from "react-redux";


const CompanyPlanActivityLog = (props) => {

    const dispatch = useDispatch();
    const [historyResponse, setHistoryResponse] = useState({});
    const [historyFilter, setHistoryFilter] = useState({
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE
    });
    const [loading, setLoading] = useState(false);
    const [totalRecords, setTotalRecords] = useState(0);


    const fetchInvoiceActivityLogs = () => {
        setLoading(true);

        const params = {
            _id: props.orgId,
            currentPage: historyFilter.currentPage,
            limit: historyFilter.limit,
            totalRecords: totalRecords
        };
        dispatch(getinvoiceSettingHistory(params, (res) => {
            setLoading(false);
            if (res?.result) {
                setHistoryResponse(res);
                setTotalRecords(res.totalRecords);
            }
        }));
    };

    const renderLogValue = (changeLogs = [], type = 'old') => {
        if (!Array.isArray(changeLogs) || !changeLogs.length) return '-';

        const filteredLogs = changeLogs.filter(log => {
            if (log.key === 'isDeleted') return false;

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
        if(typeof value === 'boolean') {
            return  value ? 'True' : 'False';
        }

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
        if(props?.invoice){
            fetchInvoiceActivityLogs()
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
                render: data => data?.actionBy?.firstName && getName(data?.actionBy) || '-'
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
                        data={historyResponse?.result}
                        onPagination={table.pagination}
                        totalRecords={totalRecords}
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

export default CompanyPlanActivityLog;