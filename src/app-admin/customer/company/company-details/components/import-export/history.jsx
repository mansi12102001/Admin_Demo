import React, {useEffect, useMemo, useState} from 'react';
import SideModal from "../../../../../../common/components/side-modal";
import {FORMAT, PAGINATION} from "../../../../../../common/constant";
import {organizationService} from "../../../../../../store/service";
import {useParams, useRouteMatch} from "react-router-dom"
import * as UTable from "ubs-framework/v2/common/UTable";
import {setDate, getName} from "ubs-framework/v2/common/function";

const ImportExportHistory = (props) => {
    let {orgId} = useParams();
    const {url} = useRouteMatch()
    const [historyResponse, setHistoryResponse] = useState({});
    const [historyFilter, setHistoryFilter] = useState({
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE
    });
    const getActivityLogs = () => {
        organizationService?.getHistoryOfImportExport({
            limit: historyFilter?.limit,
            currentPage: historyFilter?.currentPage,
            orgId: orgId,
            type: `${url?.split('/')[4]}`
        }).then(response => {
            setHistoryResponse(response)
        })
    }
    const table = {
        pagination: (payload) => {
            let params = {limit: payload?.limit, currentPage: payload?.currentPage};
            setHistoryFilter({...params})
        },
    }
    const header = useMemo(() => {
        return [
            {
                title: "Action By",
                param: 'user',
                render: data => data?.user?.firstName && getName(data?.user) || '-'
            }, {
                title: "Module",
                param: 'module',
            }, {
                title: "IP Address",
                param: 'ipAddress',
            }, {
                title: "Date/Time",
                param: 'profileType',
                render: data => setDate(data?.createdAt, FORMAT.DATE_TIME) || '-'
            },
        ]
    }, []);
    useEffect(() => {
        getActivityLogs()
    }, [historyFilter]);
    return (
        <React.Fragment>

            <SideModal
                open={props?.open}
                name={`Activity Logs`}
                onClose={() => props?.onClose(false)}
                header={<h4 className="u_text-c">Activity Logs</h4>}
                footer={<></>}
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

export default ImportExportHistory;

