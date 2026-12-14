import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { COLOR, FORMAT, PAGINATION } from "ubs-framework/v2/common/constant";
import { checkAttachment, getDateList, getKeyName, getName, isMobileDevice, notificationToast, numberWithComaToFixed } from "ubs-framework/v2/common/function";
import * as UTable from "ubs-framework/v2/common/UTable";
import { getCreditHistory, getVerificationHistory } from "../../../../../../../../store/action/adhaar-pan";
import moment from 'moment';
import UDateRangePicker from "ubs-framework/v2/UDateRangePicker";
import { getPaginationCreditHistory, getPaginationOrg } from "../../../../../../../../store/action/auth";
import UTags from "ubs-framework/v2/UTags";
import useUAlert from "ubs-framework/v2/UAlert";
import { useEnable } from "ubs-framework/v2/hooks";
import SubHeader from "../../../../../../../../common/components/sub-header";
import { STATUS, STATUS_OPTIONS } from "../../../../../../../../common/constant";
import CreditRequestModal from '../../../../../../../credit-requests/components/credit-status-modal';
import { updateCreditStatus } from "../../../../../../../../store/action/credit-requests";
import { useParams } from "react-router-dom";
import * as Icon from 'ubs-icons';
import { FilterSelect } from "ubs-framework/v2/common/UFilters/FilterSelect/filter-select";
import { showMoreText } from "ubs-framework/v2/Utooltip";

const CreditHistory = () => {
    const alert = useUAlert();
    const dispatch = useDispatch();
    let {orgId} = useParams();
    const [clearDate, setClearDate] = useEnable();
    const _OD = useSelector(e => e.auth.creditHistory)
    const _OF = useSelector(e => e.auth.creditHistoryFilter)
    const [openStatus, setOpenStatus] = useState(null)

    const getData = () => {
        const params = {
            limit: _OF.limit,
            currentPage: _OF.currentPage,
            orgId: orgId,
        }
        if (_OF?.startDate && _OF?.endDate) {
            params.startDate = _OF?.startDate
            params.endDate = _OF?.endDate
        }
        if(_OF?.status) params.status = _OF?.status
        
        if (_OF.filter) {
            params.filter = _OF.filter
        }

        dispatch(getCreditHistory(params, res => {
        }))
    }

    useEffect(() => {
        getData()
    }, [_OF]);

    const handle = {
        date: (date) => {
            if (getDateList(date?.startDate, date?.endDate)?.length <= 365) {
                dispatch(getPaginationCreditHistory({
                    startDate: date?.startDate,
                    endDate: date?.endDate ,
                    limit: _OF?.limit,
                    currentPage: PAGINATION.CURRENT_PAGE
                }));
            } else {
                alert.show({
                    title: 'Oops...!',
                    description: `Maximum 365 dates range are allowed`,
                })
                setClearDate(false);
            }
        },
        change: (e, name) => {
            dispatch({type: 'CREDIT_HISTORY_FILTER', payload: {[name]: e, currentPage: PAGINATION.CURRENT_PAGE}});
        },
        approve: (data, status) => {
            setOpenStatus({flag: true,data, status: status})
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
                    dispatch(updateCreditStatus({_id: data?._id, status: status, reason: reason}, res => {
                        if (res?.statusCode === 200) {
                            notificationToast('success', 'Updated', 'Reject successfully !')
                            getData();
                        }
                    }))
                }
            })
        },
        view: (data, i) => {
            dispatch({type: 'SET_FILES', payload: {files: data?.files?.filter(item => checkAttachment(item?.url) !== 'pdf'), active: i || 0}});
        },
    }

    const header = [
        {
            title: "Amount",
            param: "date",
            render: data =>(numberWithComaToFixed(data?.amount ?? 0, 'INR') || '-')
        },
        {
            title: "Request By",
            param: 'requestedBy',
            render: data => getName(data?.createdByInfo) ?? '-'
        },
        {
            title: "Requested Date",
            param: "requestedAt",
            render: data => moment(data?.createdAt).format(FORMAT?.DATE_TIME)
        },
        {
            title: "Status",
            param: 'status',
            render: data => <UTags className='u_ib u_mb-5' color={getKeyName(STATUS_OPTIONS, data?.status ?? 1)?.color} title={getKeyName(STATUS_OPTIONS, data?.status ?? 1)?.label}/>
        },
        {
            title: "Reason",
            param: 'comment',
            render: data => <div className={`u_ws-initial ${isMobileDevice() ? 'u_att-request-more' : ''}`}>
                {data?.comment ? showMoreText(data?.comment) : '-'}
            </div>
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
                                        <img src={attachment?.url} alt={'File'}/>}
                                </div>

                                <ul className="u_file-attachment-options">
                                    {checkAttachment(attachment?.key) === 'pdf' ?
                                        <li className="u_mr-10 u_cp">
                                            <a href={attachment?.url} target="_blank" rel="noopener noreferrer"
                                               download>
                                                <Icon.Eye size={16} fill={COLOR.u_white}/>
                                            </a>
                                        </li> :
                                        <li className="u_mr-10 u_cp" onClick={() => handle?.view(data, index)}>
                                            <span><Icon.Eye size={16} fill={COLOR.u_white}/></span>
                                        </li>}
                                </ul>
                            </div>
                        )
                    })} </div>
                : '-'}
            </div>
        },
        {
            title: "Action On",
            param: "actionAt",
            render: data => <div>
                <p className="u_color-title u_mb-4 u_small-font">{getName(data?.actionByInfo)}</p>
                <p className="u_small-font">{moment(data?.actionAt).format(FORMAT?.DATE_TIME)}</p>
            </div>
        },
    ]

    const onChangePagination = (data) => {
        dispatch(getPaginationCreditHistory({
            limit: data?.limit,
            currentPage: data?.currentPage,
        }))
    }

    return (
        <React.Fragment>
            <div className="u_layout-list" style={{ margin: 0 }}>
                <div className="u_header-filters">
                    <SubHeader text={`${_OD?.totalRecords || 0} Credit History`} />
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className={`u_filter u_filter-daterange`}>
                                <UDateRangePicker
                                    startDate={_OF?.startDate}
                                    endDate={_OF?.endDate}
                                    onClose={handle.date}
                                    maxDate={new Date()}
                                    tooltipClass="u_dateRange-tooltip"
                                    clearState={!clearDate}
                                    isClearable={true}
                                />
                            </div>
                            <FilterSelect
                                params={{options: STATUS_OPTIONS, value: getKeyName(STATUS_OPTIONS, _OF?.status), onChange: (e) => handle.change(e?.value, 'status')}}
                                type="status"
                            />
                        </div>
                    </div>
                </div>
                <UTable.Table
                    header={header}
                    data={_OD?.list}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-no-sticky'}
                    onPagination={onChangePagination}
                    totalRecords={_OD?.totalRecords}
                    currentPage={_OF?.currentPage}
                    limit={_OF?.limit}
                    dataLoading={false}
                />
            </div>
            {openStatus?.flag && <CreditRequestModal data={openStatus?.data} close={() => setOpenStatus(null)} getData={getData} />}
        </React.Fragment>
    )
}

export default CreditHistory;