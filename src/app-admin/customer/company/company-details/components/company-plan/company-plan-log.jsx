import React, { useEffect, useMemo, useState } from 'react';
import SideModal from "../../../../../../common/components/side-modal";
import moment from "moment";
import { getName } from "ubs-framework/v2/common/function";
import {PAGINATION} from "ubs-framework/v2/common/constant";
import * as UTable from "ubs-framework/v2/common/UTable";
import { useDispatch } from "react-redux";
import {getCompanyPlan} from "../../../../../../store/action/plan";
import AddPlan from "../../../../../billing/plan/add-plan";
import {globalInvoiceSettingFetch, invoiceSettingList} from "../../../../../../store/action/setting";
import Invoice from "../../../../../config/invoice";

const CompanyActivityLog = (props) => {
    const dispatch = useDispatch();
    const [planId, setPlanId] = useState('');
    const [activityLogs, setActivityLogs] = useState([]);
    const [dataLoading, setDataLoading] = useState(true);
    const [viewData, setViewData] = useState(null);
    const [globalInvoiceData, setGlobalInvoiceData] = useState(null);
    const [totalRecords, setTotalRecords] = useState(0);
    const [filters, setFilters] = useState({
        currentPage: PAGINATION.CURRENT_PAGE,
        limit: PAGINATION.LIMIT,
        updateByDetail: '',
    });

    useEffect(() => {
        setActivityLogs(props.logs || []);
        setDataLoading(false);
    }, [props.logs]);

    useEffect(() => {
        if (props.globalInvoice) {
            fetchGlobalInvoiceActivityLogs();
        }
    }, [filters.currentPage, filters.limit ]);

    const fetchGlobalInvoiceActivityLogs = () => {
        setDataLoading(true);

        const params = {
            currentPage: filters.currentPage,
            limit: filters.limit,
        };
        dispatch(invoiceSettingList(params, (res) => {
            setDataLoading(false);
            if (res?.result) {
                setActivityLogs(res.result);
                setTotalRecords(res?.result?.length);
            }
        }));
    };

    const table = {
        pagination: (payload) => {
            setFilters(payload)
        },
    }
    const close = () => {
        props.close()
    }

    const view = (props,data) => {
        if(props?.companyPlan) {
            dispatch(getCompanyPlan({orgId: props?.orgId,_id: data?._id, isHistory : true }, (res) => {
                if (!res) return;
                const payload = { _id: data?._id };
                Object.keys(res).forEach((key) => {
                    if (!payload.hasOwnProperty(key)) {
                        payload[key] = res[key];
                    }
                });
                setViewData(res);
                setPlanId( data?._id );
            }));
        }else if(props?.globalInvoice) {
            dispatch(globalInvoiceSettingFetch({_id: data?._id, isHistory: true }, (res) => {
                if(res?.statusCode===200){
                    setGlobalInvoiceData(res?.result);
                    setTotalRecords(res?.result?.length);
                }
            }))
        }
    };

    const header = useMemo(() => [
        {
            title: "Updated At",
            param: "updatedAt",
            render: (data) => (
                <div>{data?.updatedAt ? moment(data.updatedAt).format('DD/MM/YYYY hh:mm A') : '-'}</div>
            )
        },
        {
            title: "Action By",
            param: "actionBy",
            render: (data) => (
                <div>{data?.actionBy ? getName(data.actionBy) : '-'}</div>
            )
        },
        {
            title: "IP Address",
            param: "ip",
            render: (data) => (
                <div>{data?.ip || '-'}</div>
            )
        },
        {
            title: "Action",
            param: "action",
            dataClassName: 'u_table-grid-user__action',
            render: (data) => (
                <UTable.Action>
                    <UTable.ActionItem text={props?.companyPlan ? "View Company Plan" : props?.globalInvoice ?"View Global Invoice": "View"} type="view" onClick={() => view(props, data)}/>
                </UTable.Action>
            ),
        },
    ], []);
    return (
        <React.Fragment>
            <SideModal
                open={true}
                maxWidth={1000}
                name={props?.companyPlan ? "Company Plan History" : props?.globalInvoice ? "View Global Invoice" : "" }
                onClose={close}
                footer={''}
            >
                <div className="u_activity-log-details">
                    <UTable.Table
                        header={header}
                        data={activityLogs}
                        dataLoading={dataLoading}
                        skeletonColumn={5}
                        onPagination={!props.companyPlan ? table.pagination : undefined}
                        totalRecords={!props.companyPlan ? totalRecords : undefined}
                        currentPage={!props.companyPlan ? filters?.currentPage : undefined}
                        limit={!props.companyPlan ? filters?.limit : undefined}
                        className={'u_table-resource u_table-resource-nowrap u_table-resource-no-sticky'}
                    />
                </div>
            </SideModal>
            {viewData && (
                <SideModal
                    open={!!viewData}
                    name="Company Plan Details"
                    maxWidth={1200}
                    onClose={() => {
                        setPlanId('');
                        setViewData(null);
                    }}
                >
                    <div className="u_leave-details u_pt-0">
                        <AddPlan readonly={true} planId={planId} planData={viewData} />
                    </div>
                </SideModal>
            )}
            {globalInvoiceData && (
                <SideModal
                    open={!!globalInvoiceData}
                    name="Invoice Setting Details"
                    maxWidth={1200}
                    onClose={() => {
                        setGlobalInvoiceData(null);
                    }}
                >
                    <div className="u_leave-details u_pt-0">
                        <Invoice readonly={true} name={"termsAndConditions"}  globalInvoiceData={globalInvoiceData}/>
                    </div>
                </SideModal>
            )}
        </React.Fragment>
    );
};

export default CompanyActivityLog;
