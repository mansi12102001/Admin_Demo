import React, { useEffect, useMemo, useState } from 'react';
import moment from "moment";
import { getName } from "ubs-framework/v2/common/function";
import {PAGINATION} from "ubs-framework/v2/common/constant";
import * as UTable from "ubs-framework/v2/common/UTable";
import { useDispatch } from "react-redux";
import SideModal from "../../../../../common/components/side-modal";
import {proformaInvoiceLogsList, proformaInvoiceLogView} from "../../../../../store/action/organization";
import InvoiceTemplate from "./invoice-template";
import {globalInvoiceSettingFetch} from "../../../../../store/action/setting";


const PorformaInvoiceLog = (props) => {
    const dispatch = useDispatch();
    const [activityLogs, setActivityLogs] = useState([]);
    const [dataLoading, setDataLoading] = useState(true);
    const [viewData, setViewData] = useState(null);
    const [viewInvoice, setViewInvoice] = useState(null);
    const [companyInfo, setCompanyInfo] = useState("");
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
        if (props?.proformaInvoice) {
            fetchProformaInvoiceActivityLogs();
        }else if(props?.taxInvoice){
            fetchProformaInvoiceActivityLogs();
        }
    }, [filters.currentPage, filters.limit ]);

    useEffect(() => {
        dispatch(globalInvoiceSettingFetch({ isHistory: false }, res => {
            if (res?.statusCode === 200) {setCompanyInfo(res?.result)}
        }));
    }, []);

    const fetchProformaInvoiceActivityLogs = () => {
        setDataLoading(true);

        const params = {
            _id: props.activityLog?._id,
            currentPage: filters.currentPage,
            limit: filters.limit,
            totalRecords: totalRecords,
            type:props?.taxInvoice?2:1,
        };
        dispatch(proformaInvoiceLogsList(params, (res) => {
            setDataLoading(false);
            if (res?.result) {
                setActivityLogs(res.result);
                setTotalRecords(res.totalRecords);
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
        if(props?.proformaInvoice) {
            setViewInvoice({_id: data?._id, rounding: true});
        }else if(props?.taxInvoice) {
            setViewInvoice({_id: data?._id, rounding: true,});
        }
    };

    const header = useMemo(() => [
        {
            title: "Action By",
            param: "actionBy",
            render: (data) => (
                <div>{data?.actionBy ? getName(data.actionBy) : '-'}</div>
            )
        },
        {
            title: "Action",
            param: "action",
            render: (data) => (
                <div>{data?.action ?? '-'}</div>
            )
        },
        {
            title: "Time and Date",
            param: "actionAt",
            render: (data) => (
                <div>{data?.actionAt ? moment(data?.actionAt).format('DD/MM/YYYY hh:mm A') : '-'}</div>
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
            title: "View",
            param: "view",
            dataClassName: 'u_table-grid-user__action',
            render: (data) => (
                <UTable.Action>
                    <UTable.ActionItem text={props?.proformaInvoice ? "View Invoice":props?.taxInvoice ? "View Tax Invoice" : "View"} type="view" onClick={() => view(props, data)}/>
                </UTable.Action>
            ),
        },
    ], []);
    return (
        <React.Fragment>
            <SideModal
                open={true}
                maxWidth={1000}
                name={props?.proformaInvoice ? "Proforma Invoice History":props?.taxInvoice ? "Tax Invoice History": "" }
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
                {viewInvoice && <InvoiceTemplate viewInvoice={viewInvoice} setViewInvoice={setViewInvoice} companyInfo={companyInfo} proformaLogView={props?.proformaInvoice} TaxLogView={props?.taxInvoice} invoiceType={props?.taxInvoice&&"Tax Invoice"} />}
            </SideModal>
        </React.Fragment>
    );
};

export default PorformaInvoiceLog;
