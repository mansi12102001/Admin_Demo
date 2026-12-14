import React, {useEffect, useMemo, useState} from 'react';
import SubHeader from "../../../common/components/sub-header";
import * as UTable from "ubs-framework/v2/common/UTable";
import {useDispatch, useSelector} from "react-redux";
import {STATUS, STATUS_OPTIONS} from "../../../common/constant";
import UTags from "ubs-framework/v2/UTags";
import useUAlert from "ubs-framework/v2/UAlert";
import {getList, updateCreditStatus} from "../../../store/action/credit-requests";
import { checkAttachment, downloadFile, getDateList, getKeyName, getName, isMobileDevice, notificationToast, numberWithComaToFixed, navigateTo } from 'ubs-framework/v2/common/function';
import { COLOR, FORMAT, PAGINATION } from 'ubs-framework/v2/common/constant';
import CreditRequestModal from './credit-status-modal';
import {useHistory} from "react-router-dom";
import moment from 'moment';
import { getPaginationCreditReq } from '../../../store/action/auth';
import UDateRangePicker from 'ubs-framework/v2/UDateRangePicker';
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import * as Icon from 'ubs-icons';
import {showMoreText} from "ubs-framework/v2/Utooltip";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UPopup from 'ubs-framework/v2/UPopup';
import useUAC from "ubs-framework/v2/hooks/useUAC";
import {constant} from "../../../common/constant";
import UFilePreview from "ubs-framework/v2/UFileView/file-preview";
const CreditRequestList = () => {
    const alert = useUAlert();
    const dispatch = useDispatch();
    const history = useHistory();

    const _P_CR = useUAC("billing", "creditRequest")
    const _C_CP = useUAC("companyOverview", "orgPlan");
    const _OF = useSelector(e => e.auth.creditReqFilter)
    const [search, setSearch] = useState('')
    const [dataLoading, setDataLoading] = useState(true)
    const [list, setList] = useState([])
    const [totalRecords, setTotalRecords] = useState(0)
    const [loader, setLoader] = useState(false)
    const [allValues, setAllValues] = useState({
        currentPage: 1,
        limit: 20
    })
    const [openStatus, setOpenStatus] = useState(null)
    const [previewParams, setPreviewParams] = useState(null)

    const getData = () => {
        setDataLoading(true)
        const params = {
            limit: _OF.limit,
            currentPage: _OF.currentPage,
        }
        if (search?.length > 3) params['companyName'] = search
        if (_OF?.company?.value) params.dbId = _OF?.company?.value
        if (_OF?.status) params.status = _OF?.status
        if (_OF?.startDate && _OF?.endDate) {
            params.startDate = _OF?.startDate
            params.endDate = _OF?.endDate
        }

        dispatch(getList(params, res => {
            setList(res?.list ?? [])
            setTotalRecords(res?.totalRecords ?? 0)
            setDataLoading(false)
        }))
    }

    useEffect(() => {
        getData()
    }, [_OF, search])

    const table = {
        pagination: (payload) => {
            setDataLoading(true);
            setAllValues({...allValues, ...payload})
            dispatch({
                type: "CREDIT_REQ_FILTER",
                payload: payload
            })
        },
    }

    const handle = {
        creditRequest: (data) => {
            setOpenStatus({flag: true, data: null})
        },
        sendCompany: (id) => {
            if (id) history.push(`/customer/company/${id}/dashboard`)
        },
        approve: (data, status) => {
            setOpenStatus({flag: true, data, status: status})
        },
        reject: (data, status) => {
            alert.comment({
                title: `Mention the comment below`,
                fieldName: 'Comment',
                fieldValue: 'Rejected',
                type: 'reject',
                description: `Are you sure you want to reject this Reimbursement?`,
                required: false,
                validator: false,
                onSubmit: (reason) => {
                    dispatch(updateCreditStatus({_id: data?._id, status: status, comment: reason}, res => {
                        if (res?.statusCode === 200) {
                            notificationToast('success', 'Updated', 'Reject successfully !')
                            getData()
                        }
                    }))
                }
            })
        },
        date: (date) => {
            if (getDateList(date?.startDate, date?.endDate)?.length <= 365) {
                dispatch(getPaginationCreditReq({
                    startDate: date?.startDate,
                    endDate: date?.endDate,
                    limit: _OF?.limit,
                    currentPage: _OF?.currentPage
                }));
            } else {
                alert.show({
                    title: 'Oops...!',
                    description: `Maximum 365 dates range are allowed`,
                })
            }
        },
        change: (e, name) => {
            dispatch({
                type: "CREDIT_REQ_FILTER",
                payload: {[name]: e}
            })
        },
        directToCompany: (orgId) => {
            if (orgId) navigateTo(`/customer/${orgId}/company/api-usage/adhaar-pan`)
        },
        view: (data, i) => {
            const previewFiles = data?.files?.map(f => ({
                ...f,
                url: f?.url?.includes(constant?.S3_URL) ? f.url : `${constant?.S3_URL}${f.url}`,
                fileName: f?.fileName || f?.key
            }));
            setPreviewParams({ files: previewFiles, initialIndex: i || 0 });
        },
    }

    const header = useMemo(() => {
        return [
            {
                title: "Companies Name",
                param: 'company',
                render: data => <div className="u_table-long-text u_ib u_cp u_color-blue u_text-bold" onClick={() => handle.directToCompany(data?.companyInfo?.orgId)}>
                    {data?.companyInfo?.company?.length >= 16 ? <UPopup
                        params={{ className: "u_tooltip" }}
                        desc={
                            <span>{data?.companyInfo?.company}</span>}
                    >
                        <span
                            className="u_one-line">{data?.companyInfo?.company}</span>
                    </UPopup> : <>{data?.companyInfo?.company}</>}

                </div>
            },
            {
                title: "Request By",
                param: 'requestedBy',
                render: data => getName(data?.userInfo) ?? '-'
            },
            {
                title: "Request Amount",
                param: 'price',
                visible:_C_CP?.create || _C_CP?.update,
                render: data => numberWithComaToFixed(data?.amount ?? 0, 'INR')
            },
            {
                title: "Request Date",
                param: 'requestedAt',
                 render: data => !!data?.createdAt ? moment(data?.createdAt).format(FORMAT.DATE_TIME) : '-'
            },
            {
                title: "Status",
                param: 'status',
                render: data => <UTags className='u_ib u_mb-5' color={getKeyName(STATUS_OPTIONS, data?.status ?? 1)?.color} title={getKeyName(STATUS_OPTIONS, data?.status ?? 1)?.label}/>
            },
            {
                title: "Attachment",
                param: 'files',
                render: data =>  <div className="u_popover u_attachment">
                    {data?.files?.length ?
                    <div className="u_flex u_align-center u_flex-wrap">
                        {data?.files?.map((attachment, index) => {
                            return (
                                <div className="u_file-attachment preview" style={{height: "52px", width: "52px"}}>
                                    <div className={`u_file-attachment-${checkAttachment(attachment?.key) === 'pdf' ? 'pdf' : 'image'}`}>
                                        {checkAttachment(attachment?.key) === 'pdf' ?
                                            <Icon.PDF size={14} fill={COLOR.u_red}/>
                                            :
                                            <img src={attachment?.url?.includes(constant?.S3_URL) ? attachment?.url : `${constant?.S3_URL}${attachment?.url}`} alt="File"/>}
                                    </div>

                                    <ul className="u_file-attachment-options">
                                        <li className="u_mr-10 u_cp" onClick={() => handle?.view(data, index)}>
                                            <span><Icon.Eye size={16} fill={COLOR.u_white}/></span>
                                        </li>
                                        <li className="u_cp" onClick={(e) => {
                                            e.stopPropagation();
                                            const fullUrl = attachment?.url?.includes(constant?.S3_URL) ? attachment.url : `${constant?.S3_URL}${attachment?.url}`;
                                            downloadFile(fullUrl, attachment?.fileName || attachment?.key);
                                        }}>
                                            <span><Icon.Download size={16} fill={COLOR.u_white}/></span>
                                        </li>
                                    </ul>
                                </div>
                            )
                        })} </div>
                    : '-'}
                </div>
            },
            {
                title: "Reason",
                param: "comment",
                render: data => <div className={`u_ws-initial ${isMobileDevice() ? 'u_att-request-more' : ''}`}>
                {data?.comment ? showMoreText(data?.comment) : '-'}
            </div>
            },
            {
                title: "Action By",
                param: 'actionByInfo',
                render: data => <div>
                    <p className="u_color-title u_mb-4 u_small-font">{getName(data?.actionByInfo)}</p>
                    <p className="u_small-font">{moment(data?.actionAt).format(FORMAT?.DATE_TIME)}</p>
                </div>
            },
            {
                title: "Action",
                param: 'action',
                visible: ((_P_CR?.approve || _P_CR?.reject) ?? false),
                render: (data) => <UTable.Action>
                    {data?.status === 1 && _P_CR?.approve && <UTable.ActionItem text="Approve" type='approve' onClick={(e) => handle.approve(data, STATUS.APPROVED)}/>}
                    {data?.status === 1 && _P_CR?.reject &&<UTable.ActionItem text="Reject" type='close' onClick={(e) => handle.reject(data, STATUS.REJECTED)}/>}
                </UTable.Action>
            },
        ]
    }) 

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader text={`${totalRecords ?? 0} Credit Requests`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <UFilterSearch search={search} onSearch={search => setSearch(search)}/>
                            </div>

                            <div className={`u_filter u_filter-daterange`}>
                                <UDateRangePicker
                                    startDate={_OF?.startDate}
                                    endDate={_OF?.endDate}
                                    onClose={handle.date}
                                    maxDate={new Date()}
                                    tooltipClass="u_dateRange-tooltip"
                                    clearState={true}
                                />
                            </div>

                            <FilterSelect
                                params={{
                                    options: STATUS_OPTIONS,
                                    value: getKeyName(STATUS_OPTIONS, _OF?.status),
                                    onChange: (e) => handle.change(e?.value, 'status'),
                                    placeholder: 'Status'
                                }}
                                type="status"
                            />

                            {_P_CR?.create && <span className="u_add-btn u_flex u_cp u_ml-10" onClick={() => handle.creditRequest()}>
                                <Icon.Plus size={19} className="u_m-auto" fill="#FFFFFF"/>
                            </span>}
                        </div>
                    </div>
                </div>
                <UTable.Table
                    header={header}
                    data={list}
                    dataLoading={dataLoading}
                    skeletonColumn={9}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover'}
                    onPagination={table.pagination}
                    totalRecords={totalRecords}
                    limit={allValues?.limit}
                    currentPage={allValues?.currentPage}
                />
            </div>
            {openStatus?.flag && <CreditRequestModal isRequest={!openStatus?.data} isCompanyWise data={openStatus?.data} status={openStatus?.status} close={() => setOpenStatus(null)} getData={getData} loader={loader} setLoader={setLoader} />}
            {previewParams && <UFilePreview
                files={previewParams.files}
                initialIndex={previewParams.initialIndex}
                onClose={() => setPreviewParams(null)}
            />}
        </React.Fragment>
    );
};

export default CreditRequestList;
