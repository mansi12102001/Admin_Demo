/**
 * Tax Invoice list
 */
import React, {useState, useEffect, useMemo} from 'react'
import {COLOR, FIELDS, FORMAT, LIMIT, PAGINATION, CATEGORY_LIST, STATUS_OPTIONS, PAYMENT_STATUS_OPTIONS} from "../../../../common/constant";
import {useDispatch, useSelector} from "react-redux";
import moment from 'moment';
import UPopup from "ubs-framework/v2/UPopup";
import UTags from "ubs-framework/v2/UTags";
import * as UTable from "ubs-framework/v2/common/UTable";
import SubHeader from "../../../../common/components/sub-header";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import InvoiceTemplate from "../invoice-list/components/invoice-template";
import { getKeyName, notificationToast, numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import {useParams} from "react-router-dom";
import { taxInvoiceList } from "../../../../store/action/organization";
import Popup from "reactjs-popup";
import {globalInvoiceSettingFetch} from "../../../../store/action/setting";
import Filters from "../invoice-list/filter";
import useUAlert from "ubs-framework/v2/UAlert";
import * as Icon from "ubs-icons";
import PorformaInvoiceLog from "../invoice-list/components/porforma-invoice-log";
import UMPopup from "ubs-framework/v2/UMPopup";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const TaxInvoiceList = () => {
    const dispatch = useDispatch();
    const alert = useUAlert();

    const [loader, setLoader] = useState(false);
    const [viewInvoice, setViewInvoice] = useState(null);
    const [activityLog, setActivityLog] = useState(null);
    const [companyInfo, setCompanyInfo] = useState("");
    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const { orgId } = useParams();

    const _TIF = useSelector(e => e.auth?.taxInvoice)
    const _P_TI = useUAC("billing", "taxInvoice")

    const table = {
        pagination: (payload) => {
            dispatch({ type: "TAX_INVOICE", payload: payload })
        },
    }

    const handle = {
        change: (e, name) => {
            dispatch({
                type: "TAX_INVOICE",
                payload: { [name]: e }
            })
        },
        view: (data) => {
            setViewInvoice({ open: true, _id: data?._id, rounding: true,taxInvoice:true })
        },
        edit: (data) => {
            setViewInvoice({ open: true, _id: data?._id ,rounding : true,isTaxEdit:true,taxInvoice:true})
        },
        history:(data)=>{
            setActivityLog({ open: true, _id: data?._id })
        },
    }

    const getTaxInvoice = () => {
        setLoader(true);
        const params = {
            limit: _TIF.limit,
            currentPage: _TIF.currentPage,
            orgId: orgId,
        };
        if (_TIF?.search) params.search = _TIF.search;
        if (_TIF?.paymentStatus) params.paymentStatus = _TIF.paymentStatus;
        if (_TIF?.products?.length) {
            params.products = _TIF.products;
        }
        if (_TIF?.startDate && _TIF?.endDate) {
            params.startDate = _TIF.startDate;
            params.endDate = _TIF.endDate;
        }
        dispatch(taxInvoiceList(params, (res) => {
            if (res?.statusCode === 200) {
                setLoader(false);
                setList(res?.result);
                setTotalRecords(res?.total);
            } else {
                setLoader(false);
            }
        }));
    };

    useEffect(() => {
        if(orgId){
            getTaxInvoice();
        }
    }, [orgId, _TIF])

    useEffect(() => {
        dispatch(globalInvoiceSettingFetch({ isHistory: false }, res => {
            if (res?.statusCode === 200) {
                setCompanyInfo(res?.result)
            }
        }));
    }, []);

    const header = useMemo(() => [
        {
            title: "TI No.#",
            param: 'taxInvoiceNumber',
            render: data => <div className="u_table-long-text u_ib u_text-bold u_cp u_color-blue" onClick={() => handle.view(data)}>
                {data?.invoiceNumber?.formatted}
            </div>
        },
        {
            title: "PI No.#",
            param: 'proformaInvoiceNumber',
            render: data => <div className="u_table-long-text u_ib u_text-bold">
                {data?.proformaInvoiceNumber}
            </div>
        },
        {
            title: "Amount",
            param: "amount",
            render: data => (<span>{data?.netPayable || data?.netPayable === 0 ? `${numberWithComaToFixed(data.netPayable, data?.billTo?.currencyToShow)}` : '-'}</span>)
        },
        {
            title: "Paid Amount",
            param: "amount",
            render: data => (<span>{data?.totalPaid  ? `${numberWithComaToFixed(data.totalPaid, data?.billTo?.currencyToShow)}` : '-'}</span>)
        },
        {
            title: "Remaining Amount",
            param: "amount",
            render: data => (<span>{data?.remainingAmount ? `${numberWithComaToFixed(data.remainingAmount, data?.billTo?.currencyToShow)}` : '-'}</span>)
        },
        {
            title: "Receipt No.#",
            param: "receiptNumbers",
            render: (data) => (
                <span>
                  {Array.isArray(data?.receiptNumbers) && data.receiptNumbers.length
                    ? data.receiptNumbers.join(", ")
                  : "-"}
                </span>
            )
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
                                    {_P_TI?.update && <li onClick={() => handle.edit(data)}>
                                        <Icon.Edit size={14} fill={COLOR.u_icon_bg}/>
                                        <span>Edit</span>
                                    </li>}
                                    {_P_TI?.read && <li onClick={() => handle.view(data)}>
                                        <Icon.Eye size={14} fill={COLOR.u_icon_bg}/>
                                        <span>View</span>
                                    </li>}
                                    {_P_TI?.read && <li onClick={() => handle.history(data)}>
                                        <Icon.History size={14} fill={COLOR.u_icon_bg}/>
                                        <span>History</span>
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
                    <SubHeader text={`${totalRecords} Tax Invoice`} />
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <UFilterSearch search={_TIF?.search} onSearch={(e) => handle.change(e, "search")} />
                            </div>
                            <Filters
                                reduxKey="taxInvoice"
                                actionType="TAX_INVOICE"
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
                    currentPage={_TIF?.currentPage}
                    limit={_TIF?.limit}
                    dataLoading={loader}
                    skeletonColumn={10}
                />
                {viewInvoice && <InvoiceTemplate viewInvoice={viewInvoice} setViewInvoice={setViewInvoice} companyInfo={companyInfo} invoiceType="Tax Invoice" getTaxInvoice={getTaxInvoice} />}
                {activityLog && <PorformaInvoiceLog activityLog={activityLog} taxInvoice={true} close={()=>setActivityLog(null)}/>}
            </div>
        </React.Fragment>
    )
}
export default TaxInvoiceList
