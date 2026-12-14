/**
 * Organization List Page || Company List
 */
import React, {useEffect, useRef, useState} from 'react'
import {getPaginationVerification} from "../../../../../../../../store/action/auth";
import {
    getVerificationHistory,
} from "../../../../../../../../store/action/adhaar-pan";
import UPopup from "ubs-framework/v2/UPopup";
import {getDateList, getName, getThumbor, numberWithComaToFixed} from "ubs-framework/v2/common/function";
import {constant, FORMAT, VERIFICATION_STATUS} from "../../../../../../../../common/constant";
import {useDispatch, useSelector} from "react-redux";
import moment from 'moment';
import {useHistory, useParams} from "react-router-dom"
import UDateRangePicker from "ubs-framework/v2/UDateRangePicker"
import SubHeader from "../../../../../../../../common/components/sub-header";
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import UTags from "ubs-framework/v2/UTags";
import UAvatar from "ubs-framework/v2/UAvatar";
import useUAlert from "ubs-framework/v2/UAlert";
import {getKeyName, getLabelValue} from "ubs-framework/v2/common/function";
import {useEnable} from "ubs-framework/v2/hooks";
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import { apiChargesData } from '../../../../../../../../store/action/api-charges';
import UPagination from 'ubs-framework/v2/common/UPagination';
import TSkeleton from 'ubs-framework/v2/skeleton/table-skeleton';
import * as Icon from 'ubs-icons';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import { COLOR, PAGINATION } from 'ubs-framework/v2/common/constant';

const VerificationHistory = () => {
    const alert = useUAlert();
    let {orgId} = useParams();
    const dispatch = useDispatch();
    const _ACD = useSelector(e => e.auth.apiChargesData)
    const _OD = useSelector(e => e.auth.verificationHistory)
    const _OF = useSelector(e => e.auth.verificationFilter)
    const [dataLoading, setDataLoading] = useState(false)
    const [clearDate, setClearDate] = useEnable();

    useEffect(() => {
        dispatch(apiChargesData({orgId: orgId}, res => {}))
    }, []);
  
    const handle = {
        change: (e, name) => {
            let data = {
                limit: _OF?.limit,
                currentPage: PAGINATION.CURRENT_PAGE
            }
            if (name === 'apiId') data.apiId = e?.value 
            if (name === 'status') data.status = e?.value 
            dispatch(getPaginationVerification(data))
        },
        date: (date) => {
            if (getDateList(date?.startDate, date?.endDate)?.length <= 365) {
                dispatch(getPaginationVerification({
                    startDate: date?.startDate,
                    endDate: date?.endDate,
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
    }

    const getList = () => {
        setDataLoading(true)
        const params = {
            limit: _OF.limit,
            currentPage: _OF.currentPage,
            orgId: orgId,
            filter: {}
        }
        if (_OF?.apiId) params.filter.apiId = _OF?.apiId
        if (_OF?.status) params.filter.success = _OF?.status === 1
        if (_OF?.startDate && _OF?.endDate) {
            params.filter.startDate = _OF?.startDate
            params.filter.endDate = _OF?.endDate
        }

        dispatch(getVerificationHistory(params, res => {
            setDataLoading(false)
            const data = {
                list: res?.list,
                totalRecords: res?.totalRecords,
                statusCode: res?.statusCode,
                summary: res?.currentPage === 1 ? res?.summary : _OD?.summary,
            }
            dispatch({type: "VERIFICATION_HISTORY", payload: data})
        }))
    }

    const onChangePagination = (data) => {
        dispatch(getPaginationVerification({
            limit: data?.limit,
            currentPage: data?.currentPage,
        }))
    }

    useEffect(() => {
        getList()
    }, [_OF]);

    return (
        <React.Fragment>
            <div className="u_layout-list"  style={{margin: 0}}>
                <div className="u_header-filters">
                    <SubHeader text={`${_OD?.totalRecords || 0} Verification History`}/>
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
                                params={{
                                    options: getLabelValue(_ACD?.list),
                                    value: getKeyName(getLabelValue(_ACD?.list), _OF?.apiId),
                                    onChange: (e) => handle.change(e, 'apiId'),
                                    placeholder: 'Type'
                                }}
                                type="status"
                            />
                            <FilterSelect
                                params={{
                                    options: VERIFICATION_STATUS,
                                    value: getKeyName(VERIFICATION_STATUS, _OF?.status),
                                    onChange: (e) => handle.change(e, 'status'),
                                    placeholder: 'Status'
                                }}
                                type="status"
                            />
                        </div>
                    </div>
                </div>
                <UCustomScrollBar>
                    <div
                        className="u_table-resource u_table-resource-nowrap u_table-resource-no-sticky">
                        <table>
                            <thead className="u_table-resource-header">
                                <tr>
                                    <th>Verification Type</th>
                                    <th>Status</th>
                                    <th>Verification By</th>
                                    <th>Verification For</th>
                                    <th>Verification At</th>
                                    <th className="u_text-left">Charges</th>
                                </tr>
                            </thead>

                            <tbody>

                                {dataLoading && <TSkeleton col={6} />}
                                {
                                    _OD?.list?.map((data, i) => {
                                        return <tr key={i}>
                                            <td>{ _ACD?.list?.find(_ => _?._id === data?.apiId)?.name ?? '-'}</td>
                                            <td><UTags className='u_ib u_mb-5' color={getKeyName(VERIFICATION_STATUS, data?.success ? 1 : 2)?.color} title={getKeyName(VERIFICATION_STATUS, data?.success ? 1 : 2)?.label} /></td>
                                            <td>
                                                <div className='u_flex u_align-center u_pr-15'>
                                                    <UAvatar name={getName(data?.actionByInfo)} width={30}
                                                             thumb={48}
                                                             image={data?.actionByInfo?.profileImage} s3Url={constant.S3_URL}
                                                             thumbor={getThumbor()}/>
                                                    <div className="u_pl-8">
                                                        <p className="u_one-line u_small-font">{getName(data?.actionByInfo) ?? '-'}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                            {(() => { const pmsKey = ['pms_task_assigned', 'pms_task_due_date_updated', 'pms_task_comment_mention'].find(key => data?.data?.request?.includes(key)); const pmsLabels = { pms_task_assigned: 'PMS Task Assigned', pms_task_due_date_updated: 'PMS Task Due Date Updated', pms_task_comment_mention: 'PMS Task Comment Mention' }; return pmsKey ? pmsLabels[pmsKey] : null; })()
                                                || ((!data?.user && data?.isNewUser) ? 'Recruit/Onboarding Candidate' : <div className='u_flex u_align-center u_pr-15'>
                                                    <UAvatar name={getName(data?.userInfo)} width={30}
                                                             thumb={48}
                                                             image={data?.userInfo?.profileImage} s3Url={constant.S3_URL}
                                                             thumbor={getThumbor()}/>
                                                    <div className="u_pl-8">
                                                        <p className="u_one-line u_small-font">{getName(data?.userInfo) || ""}</p>
                                                    </div>
                                                </div>)}
                                            </td>
                                            <td>
                                                {moment(data?.createdAt).format(FORMAT?.DATE_TIME)}
                                            </td>
                                            <td className="u_text-left">{numberWithComaToFixed(data?.amount ?? 0, 'INR')}</td>
                                        </tr>
                                    })
                                }
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colSpan={5}>
                                        <div className="u_flex-align">
                                            Total API Usage : {_OD?.summary?.totalUsed || 0}

                                            <div className="u_flex-align u_mx-16 ">
                                                <UPopup
                                                    params={{className: "u_tooltip u_tooltip-full", on: ['click', 'hover']}}
                                                    desc={
                                                        <span>Success</span>}
                                                >
                                                    <div className="u_rollover u_cp u_flex-align">
                                                        <Icon.Active fill={COLOR.u_green} size={18}/>
                                                        <p className="u_ml-4 u_small-font u_color-title">{_OD?.summary?.success ?? 0}</p>
                                                        {<p className="u_ml-4 u_small-font">({numberWithComaToFixed(_OD?.summary?.successAmount || 0, 'INR')})</p>}
                                                    </div>
                                                </UPopup>
                                            </div>

                                            <div className="u_flex-align">
                                                <UPopup
                                                    params={{className: "u_tooltip u_tooltip-full", on: ['click', 'hover']}}
                                                    desc={
                                                        <span>Failed</span>}
                                                >
                                                    <div className="u_rollover u_cp u_flex-align">
                                                        <Icon.InActive fill={COLOR.u_red} size={18}/>
                                                        <p className="u_ml-4 u_small-font u_color-title">{_OD?.summary?.failed ?? 0}</p>
                                                       {<p className="u_ml-4 u_small-font">({numberWithComaToFixed(_OD?.summary?.failedAmount || 0, 'INR')})</p>}
                                                    </div>
                                                </UPopup>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="u_text-left">Total Charges : {numberWithComaToFixed(_OD?.summary?.totalAmount || 0, 'INR')}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                    {_OD?.list?.length === 0 && !dataLoading && <UNoDataFound width={250} image="/images/no-data-found.svg" message="No data to display"/>}
                </UCustomScrollBar>

                <UPagination onChange={onChangePagination} totalRecords={_OD?.totalRecords}
                             currentPage={_OF?.currentPage} limit={_OF?.limit}/>
            </div>
        </React.Fragment>
    )

}
export default VerificationHistory;

