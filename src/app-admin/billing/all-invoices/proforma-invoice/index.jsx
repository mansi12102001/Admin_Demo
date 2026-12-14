import React, {useEffect, useMemo, useState} from 'react';
import * as UTable from "ubs-framework/v2/common/UTable";
import {useDispatch,useSelector} from "react-redux";
import UTags from "ubs-framework/v2/UTags";
import {getKeyName, notificationToast, numberWithComaToFixed} from 'ubs-framework/v2/common/function';
import moment from 'moment';
import {FilterSelect} from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import Popup from "reactjs-popup";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import SubHeader from "../../../../common/components/sub-header";
import InvoiceTemplate from "../../../customer/company/invoice-list/components/invoice-template";
import {proformaInvoiceDelete, proformaInvoiceDownload, proformaInvoiceList,proformaInvoiceSendMail} from "../../../../store/action/organization";
import {COLOR, PAYMENT_STATUS_OPTIONS} from "../../../../common/constant";
import {globalInvoiceSettingFetch} from "../../../../store/action/setting";
import Filters from '../../../customer/company/invoice-list/filter';
import UMPopup from "ubs-framework/v2/UMPopup";
import * as Icon from "ubs-icons";
import ApproveInvoice from "../../../customer/company/invoice-list/components/approve-invoice";
import PorformaInvoiceLog from "../../../customer/company/invoice-list/components/porforma-invoice-log";
import DeleteInvoice from "../../../customer/company/invoice-list/components/delete-invoice";
import useUAlert from "ubs-framework/v2/UAlert";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import UPopup from "ubs-framework/v2/UPopup";

const ProformaInvoice = () => {
    const dispatch = useDispatch();
    const alert = useUAlert();

    const _API = useSelector(e => e.auth?.AllProformaInvoice)
    const _P_PI = useUAC("billing", "proformaInvoice")
    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [viewInvoice, setViewInvoice] = useState(null);
    const [activityLog, setActivityLog] = useState(null);
    const [approvedInvoice, setApprovedInvoice] = useState(null);
    const [deleteInvoice, setDeleteInvoice] = useState(null);
    const [companyInfo, setCompanyInfo] = useState("");
    const [loader, setLoader] = useState(false);

    const getPorformaInvoice = () => {
        setLoader(true);
        const params = {
            limit: _API?.limit,
            currentPage: _API?.currentPage,
        };
        if (_API?.search) params.search = _API?.search
        if (_API?.type) params.status = _API?.type
        if (_API?.paymentStatus) params.paymentStatus = _API.paymentStatus;
        if (_API?.products?.length) {
            params.products = _API.products;
        }
        if (_API?.startDate && _API?.endDate) {
            params.startDate = _API.startDate;
            params.endDate = _API.endDate;
        }

        dispatch(proformaInvoiceList(params, (res) => {
            if (res?.statusCode === 200) {
                setLoader(false);
                setList(res?.result);
                setTotalRecords(res?.totalRecords);
            }
        }));
    };

    useEffect(() => {
        getPorformaInvoice();
    }, [_API])

    useEffect(() => {
        dispatch(globalInvoiceSettingFetch({ isHistory: false }, res => {
            if (res?.statusCode === 200) {
                setCompanyInfo(res?.result)
            }
        }));
    }, []);

    const table = {
        pagination: (payload) => {
            dispatch({type: "ALL_PROFORMA_INVOICE", payload: payload})
        },
    }

    const handle = {
        change: (e,name) => {
            dispatch({
                type: "ALL_PROFORMA_INVOICE",
                payload: {[name]: e}
            })
        },
        view: (data) => {
            setViewInvoice({open:true, _id: data?._id})
        },
        approve: (data) => {
            setApprovedInvoice({ open: true, data:data })
        },
        edit: (data) => {
            setViewInvoice({ open: true, _id: data?._id ,rounding : true,isEdit:true})
        },
        history:(data)=>{
            setActivityLog({ open: true, _id: data?._id })
        },
        download:(data)=>{
            if (!data?._id) return;
            setLoader(true)
            dispatch(
                proformaInvoiceDownload(data._id, (res) => {
                    if (res?.url) {
                        notificationToast("success", 'Success', `${res?.message}`)
                        window.open(res.url, "_blank");
                        setLoader(false);
                    }
                })
            );
        },
        sendMail: (id) => {
            if (id) {
                dispatch(proformaInvoiceSendMail({ _id: id }, (res) => {
                    if (res?.statusCode === 200) {
                        notificationToast(
                            'success',
                            'updated',
                            "Email sent successfully",
                        );
                        getPorformaInvoice();
                    }
                }))
            }
        },
        delete: (id) => {
            alert.show({
                title: `Delete Proforma Invoice`,
                description: `Are you sure want to delete Proforma Invoice?`,
                icon: <Icon.Delete fill={COLOR.u_red} size={30} />,
                onSubmit: () => {
                    dispatch(
                        proformaInvoiceDelete({ _id: id }, (res) => {
                            if (res?.statusCode === 200) {
                                handle.deleted(res);
                                return;
                            }
                            if (res?.data?.requiresCascadeConfirm === true) {
                                setDeleteInvoice({ _id: id, impact: res?.data?.impact || {} });
                                return;
                            }
                            notificationToast('error', 'Not deleted', res?.message ?? res?.error ?? "Could not delete this invoice.");
                        })
                    );
                }
            })
        },
        deleted: (res) => {
            getPorformaInvoice();
            notificationToast(
                'success',
                'Deleted',
                "Proforma Invoice Deleted Successfully",
            );
            (res?.warnings || []).forEach(warning => notificationToast('warning', 'Follow-up needed', warning));
        }

    };

    const header = useMemo(() => [
        {
            title: "PI No.",
            param: 'proformaInvoiceNumber',
            render: data => <div className="u_table-long-text u_ib u_text-bold u_cp u_color-blue" onClick={() => handle.view(data)}>
                {data?.proformaInvoiceNumber?.formatted}
            </div>
        },
        {
            title: "Company Name",
            param: 'company',
            render: (data) => {
                const companyName = data?.companyDetails?.company || "";
                return (
                    <div className="u_table-long-text u_ib u_text-bold">
                        <UPopup
                            params={{className: "u_tooltip"}}
                            desc={<span>{companyName}</span>}
                        >
                                <span className="" >
                                    {companyName?.length > 25 ?  `${companyName.slice(0,25)}...` : companyName}
                                </span>
                        </UPopup>
                    </div>
                );
            }
        },
        {
            title: "Products",
            param: "products",
            render: data => {
                const items = data?.items || [];
                const uniqueProducts = [
                    ...new Set(items.map(item => item?.productName))
                ];
                const firstProduct = uniqueProducts[0];
                const remainingCount = uniqueProducts.length - 1;
                if (!firstProduct) return "-";
                return (
                    <span className="u_ib">
                        <span className="u_font u_color-font">{firstProduct}</span>
                        {remainingCount > 0 && (
                            <Popup
                                trigger={open => (
                                    <span className={`u_color-blue u_text-bold u_cp u_ml-4 ${open ? "u_active" : ""}`}>
                                        +{remainingCount}
                                    </span>
                                )}
                                on="hover"
                                arrow={false}
                                offsetX={5}
                                offsetY={5}
                                position="bottom left"
                                contentStyle={{ zIndex: 200000 }}
                            >
                                <div className="u_popover">
                                    <ul className="u_more-member-popover u_scrollview u_scrollbar">
                                        <li>
                                            <span className="u_font u_color-font u_text-bold">
                                                Products: {uniqueProducts?.length}
                                            </span>
                                        </li>

                                        {uniqueProducts?.map((name, index) => (
                                            <li key={index}>
                                                <span className="u_font u_color-font">
                                                    • {name}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </Popup>
                        )}
                    </span>
                );
            }
        },
        {
            title: "Amount",
            param: "amount",
            render: data => (<span>{data?.netPayable ||data?.netPayable===0 ? `${numberWithComaToFixed(data.netPayable,data?.billTo?.currencyToShow)}` : '-'}</span>)
        },
        {
            title: "Paid Amount",
            param: "totalPaid",
            render: data => (<span>{data?.totalPaid ||data?.totalPaid===0 ? `${numberWithComaToFixed(data?.totalPaid,data?.billTo?.currencyToShow)}` : '-'}</span>)
        },
        {
            title: "Remaining Amount",
            param: "remainingAmount",
            render: data => (<span>{data?.remainingAmount ||data?.remainingAmount===0 ? `${numberWithComaToFixed(data?.remainingAmount,data?.billTo?.currencyToShow)}` : '-'}</span>)
        },
        {
            title: "Created Date",
            param: "invoiceDate",
            render: data => <span>{data?.createdAt ? moment(data?.createdAt).format("DD MMM YYYY hh:mm A") : '-'}</span>
        },
        {
            title: "Due Date",
            param: "dueDate",
            render: data => (
                // <span>{moment(data?.createdAt).format("DD MMM YYYY")}</span>
                <span>-</span>
            )
        },
        {
            title: "Status",
            param: "paymentStatus",
            render: data => <UTags className='u_ib u_mb-5'
                color={getKeyName(PAYMENT_STATUS_OPTIONS, data?.status ?? 1)?.color || COLOR.u_gray}
                title={getKeyName(PAYMENT_STATUS_OPTIONS, data?.status ?? 1)?.label || 'N/A'} />
        },
        {
                    title: "Approved By",
                    param: "approvedBy",
                    render: data => (<span>{data?.approvedByDetails ? `${data?.approvedByDetails?.firstName} ${data?.approvedByDetails?.lastName}` : '-'}</span>)
        },
        {
                    title: "Approved Date",
                    param: "approvedAt",
                    render: data => <span>{data?.approvedAt ? moment(data?.approvedAt).format("DD MMM YYYY hh:mm A") : '-'}</span>
        },
        {
            title: 'Actions',
            param: 'action',
            render: data => {
                return <div>
                    <div className="u_table-resource-action">
                        <div className="u_flex u_item-center u_content-center">
                            <UMPopup
                                target={
                                    <span className="u_more-menu-icon u_cp">
                                        <Icon.HorizontalMenu size={18} fill={COLOR.u_icon_bg} />
                                    </span>
                                }
                            >
                                <ul className="u_menu_list">
                                    {data?.status!==1 && _P_PI?.update && <li onClick={() => handle.edit(data)}>
                                        <Icon.Edit size={14} fill={COLOR.u_icon_bg}/>
                                        <span>Edit</span>
                                    </li>}
                                    {data?.status!==1 && _P_PI?.approve  && <li onClick={() => handle.approve(data)}>
                                        <Icon.CheckMark size={14} fill={COLOR.u_icon_bg}/>
                                        <span>Approve</span>
                                    </li>}
                                    {_P_PI?.read && <li onClick={() => handle.view(data)}>
                                        <Icon.Eye size={14} fill={COLOR.u_icon_bg}/>
                                        <span>View</span>
                                    </li>}
                                    <li onClick={() => handle.history(data)}>
                                        <Icon.History size={14} fill={COLOR.u_icon_bg} />
                                        <span>History</span>
                                    </li>
                                    {_P_PI?.approve && <li onClick={() => handle.sendMail(data?._id)}>
                                        <Icon.SendMessage size={14} fill={COLOR.u_icon_bg}/>
                                        <span>Sent Mail</span>
                                    </li>}
                                    {_P_PI?.read && <li onClick={() => handle.download(data)}>
                                        <Icon.Download size={14} fill={COLOR.u_icon_bg}/>
                                        <span>Download</span>
                                    </li>}
                                    {_P_PI?.delete && <li onClick={() => handle.delete(data?._id)}>
                                        <Icon.Delete size={14} fill={COLOR.u_icon_bg}/>
                                        <span>Delete</span>
                                    </li>}
                                </ul>
                            </UMPopup>
                        </div>

                    </div>
                </div>
            }
        },
    ], []);

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader text={`${totalRecords ?? 0} Proforma Invoice${totalRecords !== 1 ? 's' : ''}`} />
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <UFilterSearch search={_API?.search} onSearch={(e) => handle.change(e, "search")} />
                            </div>
                            <Filters
                                reduxKey="AllProformaInvoice"
                                actionType="ALL_PROFORMA_INVOICE"
                                invoiceList={list}
                                loader={loader}
                            />
                        </div>
                    </div>
                </div>
                <UTable.Table
                    header={header}
                    data={list}
                    dataLoading={loader}
                    skeletonColumn={10}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-resource-no-sticky'}
                    onPagination={table.pagination}
                    totalRecords={totalRecords}
                    limit={_API?.limit}
                    currentPage={_API?.currentPage}
                />
            </div>
            {viewInvoice && <InvoiceTemplate viewInvoice={viewInvoice} setViewInvoice={setViewInvoice} companyInfo={companyInfo} getPorformaInvoice={getPorformaInvoice}/>}
            {approvedInvoice && <ApproveInvoice approvedInvoice={approvedInvoice} setApprovedInvoice={setApprovedInvoice}  getPorformaInvoice={getPorformaInvoice}/>}
            {activityLog && <PorformaInvoiceLog activityLog={activityLog} proformaInvoice={true} close={()=>setActivityLog(null)}/>}
            {deleteInvoice && <DeleteInvoice deleteInvoice={deleteInvoice} close={()=>setDeleteInvoice(null)} onDeleted={handle.deleted}/>}
        </React.Fragment>
    );
};

export default ProformaInvoice;