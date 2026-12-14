/*** invoice list*/
import React, {useState, useEffect, useMemo} from 'react'
import {COLOR,PAYMENT_STATUS_OPTIONS,PRODUCT_ITEMS} from "../../../../common/constant";
import {useDispatch, useSelector} from "react-redux";
import moment from 'moment';
import UPopup from "ubs-framework/v2/UPopup";
import UTags from "ubs-framework/v2/UTags";
import * as UTable from "ubs-framework/v2/common/UTable";
import SubHeader from "../../../../common/components/sub-header";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import InvoiceTemplate from "./components/invoice-template";
import ApproveInvoice from "./components/approve-invoice";
import { getKeyName, notificationToast, numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import {useParams} from "react-router-dom";
import {proformaInvoiceDelete, proformaInvoiceDownload, proformaInvoiceList, proformaInvoiceSendMail} from "../../../../store/action/organization";
import Popup from "reactjs-popup";
import {globalInvoiceSettingFetch} from "../../../../store/action/setting";
import Filters from "./filter";
import useUAlert from "ubs-framework/v2/UAlert";
import * as Icon from "ubs-icons";
import PorformaInvoiceLog from "./components/porforma-invoice-log";
import DeleteInvoice from "./components/delete-invoice";
import UMPopup from "ubs-framework/v2/UMPopup";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const InvoiceList = () => {
    const dispatch = useDispatch();
    const alert = useUAlert();

    const [loader, setLoader] = useState(false);
    const [viewInvoice, setViewInvoice] = useState(null);
    const [activityLog, setActivityLog] = useState(null);
    const [approvedInvoice, setApprovedInvoice] = useState(null);
    const [deleteInvoice, setDeleteInvoice] = useState(null);
    const [companyInfo, setCompanyInfo] = useState("");
    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const { orgId } = useParams();

    const _PIF = useSelector(e => e.auth?.proformaInvoice)
    const _P_PI = useUAC("billing", "proformaInvoice")

    const productLabelSet = new Set(PRODUCT_ITEMS.map(item => item.label.toLowerCase()));
    const productAliasMap = {
        "pms": "Project",
        "recruit": "ATS",
        "hrms+payroll": "HRMS + Payroll"
    };

    const getProductDisplayName = (name) => {
        if (!name) return name;

        const normalized = name.trim().toLowerCase();
        const compact = normalized.replace(/\s+/g, "");

        if (productAliasMap[compact]) return `Super ${productAliasMap[compact]}`;
        if (productLabelSet.has(normalized)) return `Super ${name}`;
        return name;
    };

    const table = {
        pagination: (payload) => {
            dispatch({ type: "PROFORMA_INVOICE", payload: payload })
        },
    }

    const handle = {
        change: (e, name) => {
            dispatch({
                type: "PROFORMA_INVOICE",
                payload: { [name]: e }
            })
        },
        view: (data) => {
            setViewInvoice({ open: true, _id: data?._id ,rounding : true})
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


    }

    const getPorformaInvoice = () => {
        setLoader(true);
        const params = {
            limit: _PIF.limit,
            currentPage: _PIF.currentPage,
            orgId: orgId,
        };
        if (_PIF?.search) params.search = _PIF.search;
        if (_PIF?.paymentStatus) params.paymentStatus = _PIF.paymentStatus;
        if (_PIF?.products?.length) {
            params.products = _PIF.products;
        }
        if (_PIF?.startDate && _PIF?.endDate) {
            params.startDate = _PIF.startDate;
            params.endDate = _PIF.endDate;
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
        if(orgId){
            getPorformaInvoice();
        }
    }, [orgId,_PIF])

    useEffect(() => {
        dispatch(globalInvoiceSettingFetch({ isHistory: false }, res => {
            if (res?.statusCode === 200) {setCompanyInfo(res?.result)}
        }));
    }, []);

    const header = useMemo(() => [
        {
            title: "PI No. #",
            param: 'proformaInvoiceNumber',
            render: data => <div className="u_flex u_align-center u_gap-5">
                <div className="u_table-long-text u_ib u_text-bold u_cp u_color-blue" onClick={() => handle.view(data)}>
                    {data?.proformaInvoiceNumber?.formatted}
                </div>
                {data?.isDryRun === true && <UTags className="u_ib" color={COLOR.u_orange} title="Test Mode" />}
            </div>
        },
        {
            title: "Products",
            param: "products",
            render: data => {
                const items = data?.items || [];
                const uniqueProducts = [...new Set(items.map(item => item?.productName))];
                const firstProduct = uniqueProducts[0];
                const remainingCount = uniqueProducts.length - 1;
                if (!firstProduct) return "-";
                return (
                    <span className="u_ib">
                        <span className="u_font u_color-font">{getProductDisplayName(firstProduct)}</span>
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
                                            <span className="u_font u_color-font u_text-bold">Products: {uniqueProducts.length}</span>
                                        </li>
                                        {uniqueProducts.map((name, index) => (
                                            <li key={index}>
                                                <span className="u_font u_color-font">• {getProductDisplayName(name)}</span>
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
            render: data => <span>{data?.createdAt ? moment(data?.createdAt).format("DD/MM/YYYY hh:mm A") : '-'}</span>
        },
        {
            title: "Due Date",
            param: "dueDate",
            render: data => <span>{data?.dueDate ? moment(data?.dueDate).format("DD MMM YYYY") : '-'}</span>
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
                                    {(data?.status!==1 && data?.status!==3) &&  _P_PI?.update && <li onClick={() => handle.edit(data)}>
                                        <Icon.Edit size={14} fill={COLOR.u_icon_bg}/>
                                        <span>Edit</span>
                                    </li>}
                                    {data?.status!==1 && _P_PI?.approve && data?.isDryRun !== true && <li onClick={() => handle.approve(data)}>
                                        <Icon.CheckMark size={14} fill={COLOR.u_icon_bg}/>
                                        <span>Mark Payment</span>
                                    </li>}
                                    {_P_PI?.read && <li onClick={() => handle.view(data)}>
                                        <Icon.Eye size={14} fill={COLOR.u_icon_bg}/>
                                        <span>View</span>
                                    </li>}
                                    {_P_PI?.read &&<li onClick={() => handle.history(data)}>
                                        <Icon.History size={14} fill={COLOR.u_icon_bg}/>
                                        <span>History</span>
                                    </li>}
                                    {_P_PI?.approve && data?.isDryRun !== true && <li onClick={() => handle.sendMail(data?._id)}>
                                        <Icon.SendMessage size={14} fill={COLOR.u_icon_bg}/>
                                        <span>Sent Mail</span>
                                    </li>}
                                    {_P_PI?.read &&<li onClick={() => handle.download(data)}>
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
            <div className="u_layout-list">
                <div className="u_header-filters u_bt-light">
                    <SubHeader text={`${totalRecords} Proforma Invoice`} />
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <UFilterSearch search={_PIF?.search} onSearch={(e) => handle.change(e, "search")} />
                            </div>
                            <Filters
                                reduxKey="proformaInvoice"
                                actionType="PROFORMA_INVOICE"
                                invoiceList={list}
                                loader={loader}
                            />
                        </div>
                    </div>
                </div>
                <UTable.Table
                    header={header}
                    data={list}
                    className="u_table-resource u_table-resource-nowrap u_table-resource-no-sticky u_table-resource-hover"
                    onPagination={table?.pagination}
                    totalRecords={totalRecords ?? 20}
                    currentPage={_PIF?.currentPage}
                    limit={_PIF?.limit}
                    dataLoading={loader}
                    skeletonColumn={11}
                />
                {viewInvoice && <InvoiceTemplate viewInvoice={viewInvoice} setViewInvoice={setViewInvoice} companyInfo={companyInfo} getPorformaInvoice={getPorformaInvoice}/>}
                {approvedInvoice && <ApproveInvoice approvedInvoice={approvedInvoice} setApprovedInvoice={setApprovedInvoice}  getPorformaInvoice={getPorformaInvoice}/>}
                {activityLog && <PorformaInvoiceLog activityLog={activityLog} proformaInvoice={true} close={()=>setActivityLog(null)}/>}
                {deleteInvoice && <DeleteInvoice deleteInvoice={deleteInvoice} close={()=>setDeleteInvoice(null)} onDeleted={handle.deleted}/>}
            </div>
        </React.Fragment>
    )
}
export default InvoiceList

