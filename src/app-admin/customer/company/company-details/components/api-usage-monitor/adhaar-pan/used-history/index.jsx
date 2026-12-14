import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { COLOR, FORMAT, PAGINATION } from "ubs-framework/v2/common/constant";
import { getDateList, numberWithComaToFixed } from "ubs-framework/v2/common/function";
import { getUsedHistory } from "../../../../../../../../store/action/adhaar-pan";
import moment from 'moment';
import UDateRangePicker from "ubs-framework/v2/UDateRangePicker";
import { getPaginationUsedHistory } from "../../../../../../../../store/action/auth";
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import useUAlert from "ubs-framework/v2/UAlert";
import { useEnable } from "ubs-framework/v2/hooks";
import SubHeader from "../../../../../../../../common/components/sub-header";
import {useParams} from "react-router-dom";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UPagination from 'ubs-framework/v2/common/UPagination';
import * as Icon from "ubs-icons"

const UsedHistory = (props) => {
    const alert = useUAlert();
    const dispatch = useDispatch();
    let {orgId} = useParams();
    const [clearDate, setClearDate] = useEnable();
    const _OD = useSelector(e => e.auth.usedHistory)
    const _OF = useSelector(e => e.auth.usedHistoryFilter)
    const [dataLoading, setDataLoading] = useState(false)

    const getOrgList = () => {
        setDataLoading(true)
        const params = {
            limit: _OF.limit,
            currentPage: _OF.currentPage,
            orgId: orgId,
            filter: {}
        }
        if (_OF?.startDate && _OF?.endDate) {
            params.filter.startDate = _OF?.startDate
            params.filter.endDate = _OF?.endDate
        }

        dispatch(getUsedHistory(params, res => {
            setDataLoading(false)
            const data = {
                list: res?.list,
                totalRecords: res?.totalRecords,
                statusCode: res?.statusCode,
                summary: res?.currentPage === 1 ? res?.summary : _OD?.summary,
            }
            dispatch({type: "USED_HISTORY", payload: data})
        }))
    }

    useEffect(() => {
        getOrgList()
    }, [_OF]);

    const onChangePagination = (data) => {
        dispatch(getPaginationUsedHistory({
            limit: data?.limit,
            currentPage: data?.currentPage,
        }))
    }

    const handle = {
        date: (date) => {
            if (getDateList(date?.startDate, date?.endDate)?.length <= 365) {
                dispatch(getPaginationUsedHistory({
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
        usageData: (name, e, date) => {
            if(name === 'date') dispatch({type: 'PAGINATION_VERIFICATION', payload: {startDate: new Date(e).getTime(), endDate: new Date(e).getTime(), limit: PAGINATION.LIMIT, currentPage: PAGINATION.CURRENT_PAGE, isUsageData: true}});
            else dispatch({type: 'PAGINATION_VERIFICATION', payload: {[name]: e, startDate: new Date(date).getTime(), endDate: new Date(date).getTime(), limit: PAGINATION.LIMIT, currentPage: PAGINATION.CURRENT_PAGE, isUsageData: true}});
            props?.redirectVerification();
        }
    }

    return (
        <React.Fragment>
            <div className="u_layout-list" style={{ margin: 0 }}>
                <div className="u_header-filters">
                    <SubHeader text={`${_OD?.totalRecords || 0} Usage History`} />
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

                        </div>
                    </div>
                </div>
                <UCustomScrollBar>
                    <div
                        className="u_table-resource u_table-resource-nowrap u_table-resource-no-sticky">
                        <table>
                            <thead className="u_table-resource-header">
                                <tr>
                                    <th>Date</th>
                                    <th>API Usage</th>
                                    <th>Success</th>
                                    <th>Failed</th>
                                    <th className="u_text-left">Charges</th>
                                </tr>
                            </thead>

                            <tbody>

                                {dataLoading && <TSkeleton col={5} />}
                                {
                                    _OD?.list?.map((data, i) => {
                                        return <tr key={i}>
                                            <td>
                                                <div className="u_cp u_hover-text u_color-blue" onClick={() => handle.usageData('date', data?._id)}>
                                                    {moment(data?._id).format(FORMAT?.TICKET_DATE)}
                                                </div>
                                            </td>
                                            <td>{data?.totalUsed ?? 0}</td>
                                            <td>
                                                <div className="u_cp u_hover-text" onClick={() => handle.usageData('status', 1, data?._id)}>
                                                    {data?.success}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="u_cp u_hover-text" onClick={() => handle.usageData('status', 2, data?._id)}>
                                                    {data?.failed}
                                                </div>
                                            </td>
                                            <td className="u_text-left">{numberWithComaToFixed(data?.totalAmount ?? 0, 'INR')}</td>
                                        </tr>
                                    })
                                }
                            </tbody>
                            <tfoot>
                            <tr>
                                    <td>Total:</td>
                                    <td>{_OD?.summary?.totalUsed || 0}</td>
                                    <td>
                                        <div className="u_flex-align">
                                            <Icon.Active fill={COLOR.u_green} size={18}/>
                                            <p className="u_ml-4 u_small-font u_color-title">{_OD?.summary?.success ?? 0}</p>
                                           {<p className="u_ml-4 u_small-font">({numberWithComaToFixed(_OD?.summary?.successAmount || 0, 'INR')})</p>}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="u_flex-align">
                                            <Icon.InActive fill={COLOR.u_red} size={18}/>
                                            <p className="u_ml-4 u_small-font u_color-title">{_OD?.summary?.failed ?? 0}</p>
                                           { <p className="u_ml-4 u_small-font">({numberWithComaToFixed(_OD?.summary?.failedAmount || 0, 'INR')})</p>}
                                        </div>
                                    </td>
                                    <td className="u_text-left">{ numberWithComaToFixed(_OD?.summary?.totalAmount || 0, 'INR')}</td>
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

export default UsedHistory;