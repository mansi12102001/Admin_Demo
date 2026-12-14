/**
 * Company Receipt List - Shows receipts for a specific company
 */
import React, { useEffect, useMemo, useState } from 'react';
import SubHeader from "../../../../common/components/sub-header";
import * as UTable from "ubs-framework/v2/common/UTable";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import {COLOR, PAYMENT_MODE, PAYMENT_STATUS_OPTIONS, STATUS_OPTIONS} from "../../../../common/constant";
import UTags from "ubs-framework/v2/UTags";
import { getDateList, getKeyName, numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import { FORMAT } from 'ubs-framework/v2/common/constant';
import moment from 'moment';
import UDateRangePicker from 'ubs-framework/v2/UDateRangePicker';
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import useUAC from "ubs-framework/v2/hooks/useUAC";
import useUAlert from "ubs-framework/v2/UAlert";
import ReceiptTemplate from '../../../billing/all-recipe/components/receipt-template';
import {paymentReceiptList} from "../../../../store/action/organization";
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from "ubs-icons";
import ApproveInvoice from "../invoice-list/components/approve-invoice";

const CompanyReceiptList = () => {
    const alert = useUAlert();
    const dispatch = useDispatch();
    const { orgId } = useParams(); // Get company ID from URL

    const _PRL = useSelector(e => e.auth?.paymentReceipt);
    const _CD = useSelector((e) => e.auth.companyDetail)
    const _P_PR = useUAC("billing", "paymentReceipt")

    const [loader, setLoader] = useState(false);
    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [receiptNumber,setReceiptNumber] = useState("");
    const [viewReceipt, setViewReceipt] = useState(false);
    const [selectedReceipt, setSelectedReceipt] = useState(null);
    const [isAdvancePayment,setIsAdvancePayment]=useState(false);

    const table = {
        pagination: (payload) => {
            dispatch({ type: "PAYMENT_RECEIPT", payload: payload })
        },
    }

    const handle = {
        change: (e, name) => {
            dispatch({type: "PAYMENT_RECEIPT", payload: { [name]: e }})
        },
        date: (date) => {
            if (getDateList(date?.startDate, date?.endDate)?.length <= 365) {
                dispatch({
                    type: "PAYMENT_RECEIPT",
                    payload: {
                        startDate: date?.startDate,
                        endDate: date?.endDate,
                        currentPage: 1
                    }
                });
            } else {
                alert.show({
                    title: 'Oops...!',
                    description: `Maximum 365 dates range are allowed`,
                });
            }
        },
        view: (data) => {
            setSelectedReceipt(data);
            setViewReceipt(true);
        }
    }

    const getPaymentReceipt = () => {
        setLoader(true);
        const params = {
            limit: _PRL.limit,
            currentPage: _PRL.currentPage,
            orgId: orgId,
        };
        if (_PRL?.search) params.search = _PRL.search;
        if (_PRL?.status) params.status = _PRL.status;
        if (_PRL?.products?.length) {
            params.products = _PRL.products;
        }
        if (_PRL?.startDate && _PRL?.endDate) {
            params.startDate = _PRL.startDate;
            params.endDate = _PRL.endDate;
        }
        dispatch(paymentReceiptList(params, (res) => {
            if (res?.statusCode === 200) {
                setList(res?.result || []);
                setTotalRecords(res?.total || 0);
                setReceiptNumber(res?.nextReceiptNumber);
            }
            setLoader(false);
        }));
    };

    useEffect(() => {
        if(orgId){
            getPaymentReceipt();
        }
    }, [orgId, _PRL])

    const header = useMemo(() => {
        return [
            {
                title: "Payment No.#",
                param: 'paymentNumber',
                render: data => <div className="u_table-long-text u_ib u_flex-align u_cp u_color-blue" onClick={() => handle.view(data)}>
                    <span className="u_text-bold">{data?.paymentNumber || '-'}</span>
                    {data?.isAdvance && (
                        <UTags 
                            className='u_ib u_ml-5' 
                            color={COLOR.u_green} 
                            title="Advance" 
                        />
                    )}
                </div>
            },
            {
                title: "TI No.#",
                param: 'taxinvoiceNumber',
                render: data => <div className="u_table-long-text u_ib">
                     <span>
                  {Array.isArray(data?.taxInvoiceNumbers) && data.taxInvoiceNumbers.length
                      ? data.taxInvoiceNumbers.join(", ")
                      : "-"}
                </span>
                </div>
            },
            {
                title: "Ref No.#",
                param: 'referenceNumber',
                render: data => <div className="u_table-long-text u_ib">
                    {data?.referenceNumber || '-'}
                </div>
            },
            {
                title: "Date",
                param: 'date',
                render: data => !!data?.createdAt ? moment(data?.createdAt).format(FORMAT.DATE_TIME) : '-'
            },
            {
                title: "Mode",
                param: 'paymentMode',
                render: data => (
                    <span className="u_text-bold">
                        {getKeyName(PAYMENT_MODE, data?.paymentMode)?.label || '-'}
                     </span>
                )
            },

            {
                title: "Amount",
                param: 'amount',
                render: data => numberWithComaToFixed(data?.amount ?? 0, 'INR')
            },
            {
                title: "Unused Amount",
                param: 'unusedAmount',
                render: data => numberWithComaToFixed(data?.excessAmount ?? 0, 'INR')
            },
            {
                title: "Status",
                param: 'status',
                render: data => <UTags className='u_ib u_mb-5'
                    color={getKeyName(PAYMENT_STATUS_OPTIONS, data?.status ?? 1)?.color}
                    title={getKeyName(PAYMENT_STATUS_OPTIONS, data?.status ?? 1)?.label} />
            },
            {
                title: "Action",
                param: 'action',
                render: (data) => <UTable.Action>
                    {_P_PR?.read && <UTable.ActionItem text="View" type='view' onClick={(e) => handle.view(data)}/>}
                </UTable.Action>
            },
        ];
    }, []);

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters u_bt-light">
                    <SubHeader text={`${totalRecords ?? 0} Receipt${totalRecords !== 1 ? 's' : ''}`} />
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <UFilterSearch search={_PRL?.search} onSearch={(e) => handle.change(e, "search")} />
                            </div>

                            <div className={`u_filter u_filter-daterange`}>
                                <UDateRangePicker
                                    startDate={_PRL?.startDate}
                                    endDate={_PRL?.endDate}
                                    onClose={handle.date}
                                    maxDate={new Date()}
                                    tooltipClass="u_dateRange-tooltip"
                                    clearState={true}
                                    isClearable={true}
                                />
                            </div>

                            {/*<FilterSelect*/}
                            {/*    params={{*/}
                            {/*        options: STATUS_OPTIONS,*/}
                            {/*        value: getKeyName(STATUS_OPTIONS, _PRL?.status),*/}
                            {/*        onChange: (e) => handle.change(e?.value, 'status'),*/}
                            {/*        placeholder: 'Status',*/}
                            {/*        isClearable: true*/}
                            {/*    }}*/}
                            {/*    type="status"*/}
                            {/*/>*/}
                            {_P_PR?.create && <div className="u_flex u_align-center">
                                <UPopup
                                    params={{className: "u_tooltip"}}
                                    desc={<span>Make Advance Payment</span>}
                                ><span className="u_add-btn u_flex u_cp u_ml-5"
                                       onClick={() => setIsAdvancePayment(true)}>
                                    <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white}/></span>
                                </UPopup>
                            </div>}
                        </div>
                    </div>
                </div>
                <UTable.Table
                    header={header}
                    data={list}
                    dataLoading={loader}
                    skeletonColumn={9}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-resource-no-sticky'}
                    onPagination={table.pagination}
                    totalRecords={totalRecords}
                    limit={_PRL?.limit}
                    currentPage={_PRL?.currentPage}
                />
                {viewReceipt && <ReceiptTemplate viewReceipt={viewReceipt} setViewReceipt={setViewReceipt} receiptData={selectedReceipt} />}
                {isAdvancePayment && <ApproveInvoice isAdvancePayment={isAdvancePayment} getPaymentReceipt={getPaymentReceipt} setIsAdvancePayment={setIsAdvancePayment} receiptNumber={receiptNumber} _CD={_CD}/>}
            </div>
        </React.Fragment>
    );
};

export default CompanyReceiptList;
