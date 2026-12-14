import React, {useEffect, useState} from 'react';
import Header from "../../../../common/components/header";
import SubHeader from "../../../../common/components/sub-header";
import {useDispatch, useSelector} from "react-redux";
import UPopup from "ubs-framework/v2/UPopup";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import NoDataFound from "ubs-framework/v2/no-data-found";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import {getAttritionList, getAttritionLock, planStatus} from "../../../../store/action/plan";
import {endOfMonth, startOfMonth,} from 'date-fns';
import {billingModuleData, getOrganizationDetail} from "../../../../store/action/organization";
import {useParams} from "react-router-dom";
import {getKeyName} from 'ubs-framework/v2/common/function';
import {COLOR, MONTHS} from "../../../../common/constant";
import * as Icon from 'ubs-icons';
import EmployeeDetail from "./UEmployeeDatalist";
import useUAlert from "ubs-framework/v2/UAlert";
import UInput from "ubs-framework/v2/UInput";
import {notificationToast} from "ubs-framework/v2/common/function";
import useUAC from "ubs-framework/v2/hooks/useUAC";



const AttritionList = () => {
    const alert = useUAlert();
    const dispatch = useDispatch();
    let {orgId} = useParams();
    const _C_CBR = useUAC("reports", "companybillingReport")
    const _AF = useSelector(e => e.auth.attritionFilter)
    const [dbId, setDbId] = useState("");
    const [company, setCompany] = useState("");
    const [showLog, setShowLog] = useState({ flag: false, data: null , year: null });
    const _ID = useSelector((e) => e.memorize.id)
    const [loading, setLoading] = useState(true)
    const [list,setList] = useState([])
    const [filterDates, setFilterDates] = useState([{
        startDate: _AF?.startDate ? new Date(_AF?.startDate) : startOfMonth(new Date()),
        endDate: _AF?.endDate ? new Date(_AF?.endDate) : endOfMonth(new Date()),
        key: 'selection'
    }]);
    const getMonths = list?.monthlyReports?.map(report => report.month);
    let currentYear = new Date()?.getFullYear();

    const handle = {
        getList : () => {
            setLoading(true);
            const params = {
                from: new Date(_AF?.startDate)?.getTime(),
                to: new Date(_AF?.endDate)?.getTime(),
                month: _AF?.month || Number(new Date()?.getMonth() +1),
                limit: _AF.limit || 20,
                currentPage: _AF.currentPage || 1,
                ...(dbId && { dbId }),
                ...(orgId && { orgId }),
            }

            if (_AF?.search) {
                params['search'] = _AF.search
            }

            if (_AF.filter) {
                params.filter = _AF.filter
            }

            dispatch(getAttritionList(params, res => {
                if (res.statusCode === 200) {
                    setList(res?.data || [])
                    setLoading(false);
                }
            }))
        },
        viewDetail: (month, year, type, newEmployeeId, exitUserId, allUserId, variationsId) => {
            setShowLog({ flag: true, data: month, year: year, type, newEmployeeId ,exitUserId, allUserId , variationsId});
        },
        toggle: (data) => {
            const selectedMonth = data?.month;
            const selectedYear = new Date(data?.start).getFullYear();

            const monthStartDate = new Date(selectedYear, selectedMonth - 1, 1);
            const monthEndDate = new Date(selectedYear, selectedMonth, 0);
            const params = {
                    from: monthStartDate.getTime(),
                    to: monthEndDate.getTime(),
                    month: selectedMonth,
                    allUserCount: data.allUserCount || 0,
                    allUserId: data.allUserId || [],
                    actionBy : _ID,
                    ...(dbId && { dbId }),
                    ...(orgId && { orgId }),
            }
            alert.show({
                title: `Locked Month`,
                description: `Do you want to lock billing for this month?`,
                icon: <Icon.Lock fill={COLOR.u_green} size={32}/>,
                onSubmit: () => {
                    dispatch(getAttritionLock( params, res => {
                        if (res?.status === 200) {
                            notificationToast("success", "Locked", "Locked successfully!");
                            handle.getList();
                        }
                    }))
                }
            })
        }
    }

    useEffect(() => {
        dispatch(getOrganizationDetail({orgId}, res => {
            if (res?.statusCode === 200) {
                setDbId(res?.result?._id);
                setCompany(res?.result?.company);
            }
        }))
    }, []);

    useEffect(() => {
        handle?.getList();
    }, [_AF?.month, _AF?.currentPage, _AF?.limit, _AF?.startDate, _AF?.endDate])


    const getCommonOrgParams = () => {
        return {
            from: filterDates[0]?.startDate,
            to: filterDates[0]?.endDate,
            month: _AF?.month || Number(new Date().getMonth() + 1),
            limit: _AF.limit || 20,
            currentPage: _AF.currentPage || 1,
            ...(dbId && { dbId }),
            ...(orgId && { orgId })
        };
    };

    const downloadXLSL = () => {
        setLoading(true);
        const params = getCommonOrgParams();
        dispatch(billingModuleData(params, res => {
            setLoading(false);
            if (res.statusCode === 200 && res?.response?.url) {
                window.open(res?.response?.url, '_blank');
            }
        }));
    };

    return (
        <React.Fragment>
            <div className="u_layout-list">
                <div className="u_header-filters">
                    <SubHeader text={`${list?.monthlyReports?.length || 0} Billing Report`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">

                            <div className={`u_filter u_filter-daterange`}>
                                <div className={`u_filter-content-inner`}>
                                    <UInput label="Start Month/Year" datepicker selectDate={filterDates[0]?.startDate}>
                                    <UDatePicker
                                        dateFormat="MM/yyyy"
                                        placeholderText="Select Month"
                                        selected={filterDates[0]?.startDate || null}
                                        onChange={(date) => {
                                            const newStartDate = new Date(date.getFullYear(), date.getMonth(), 1);
                                            setFilterDates(current => [{
                                                ...current[0],
                                                startDate: newStartDate
                                            }]);
                                            dispatch({
                                                type: 'ATTRITION_FILTER',
                                                payload: {
                                                    startDate: newStartDate.getTime(),
                                                    endDate: (filterDates[0]?.endDate || endOfMonth(newStartDate)).getTime()
                                                }
                                            });
                                        }}
                                        showMonthYearPicker
                                        className="u_month-picker"
                                        popperPlacement="bottom-end"
                                    />
                                    </UInput>
                                </div>
                            </div>
                            <div className={`u_filter u_filter-daterange`}>
                                <div className={`u_filter-content-inner`}>
                                    <UInput label="End Month/Year" datepicker selectDate={filterDates[0]?.endDate}>
                                    <UDatePicker
                                        dateFormat="MM/yyyy"
                                        placeholderText="Select Month"
                                        selected={filterDates[0]?.endDate || null}
                                        onChange={(date) => {
                                            const newEndDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
                                            setFilterDates(current => [{
                                                ...current[0],
                                                endDate: newEndDate
                                            }]);
                                            dispatch({
                                                type: 'ATTRITION_FILTER',
                                                payload: {
                                                    startDate: filterDates[0]?.startDate || startOfMonth(newEndDate).getTime(),
                                                    endDate: newEndDate.getTime()
                                                }
                                            });
                                        }}
                                        showMonthYearPicker
                                        className="u_month-picker"
                                        popperPlacement="bottom-end"
                                        minDate={filterDates[0]?.startDate}

                                    />
                                    </UInput>
                                </div>
                            </div>
                            {_C_CBR?.update && <div className='u_filters '>
                                { <UPopup
                                    params={{className: "u_tooltip"}}
                                    desc={<span>Download As XLS</span>}
                                >
                                    <div className="u_icon-rollover u_filters-icon u_cp" onClick={downloadXLSL}>
                                        {loading ? (
                                            <Icon.Preloader className="u_spin" fill={COLOR.u_icon_bg} size={18} />
                                        ) : (
                                            <Icon.Download fill={COLOR.u_icon_bg} size={18} />
                                        )}
                                    </div>
                                </UPopup>}
                            </div>}

                        </div>
                    </div>
                </div>
                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        {showLog?.flag && <EmployeeDetail dbId={dbId} type={showLog?.type} open={showLog?.flag} filter={_AF} filterYear={currentYear} data={showLog?.data} year={showLog?.year} newEmployeeId={showLog?.newEmployeeId} exitUserId={showLog?.exitUserId} allUserId={showLog?.allUserId} variationsId={showLog?.variationsId} close={() => setShowLog({ flag: false, data: null })} />}
                        <div className="u_employee-list-section">
                            <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_text-left u_first-column-sticky">
                                <table>
                                    <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Month / Year</th>
                                        <th>Company Name</th>
                                        <th>Org ID</th>
                                        <th>Emp. Begin Month</th>
                                        <th>New Joinees</th>
                                        <th>Exit Employee</th>
                                        <th>Variation</th>
                                        <th>Total Employee</th>
                                        <th>Growth Rate (%)</th>
                                        <th>Clock-in Employee</th>
                                        <th>Login In Employee</th>
                                        <th>Payroll Total (Regular + Import)</th>
                                        <th>Skip Payroll Total (Regular + Import)</th>
                                        {_C_CBR?.update && <th>Action</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {(list?.monthlyReports?.length > 0 && !loading) && list?.monthlyReports?.map((data, i) => {
                                        const regularPayroll = Number(data?.payroll?.regular) || 0;
                                        const importPayroll = Number(data?.payroll?.import) || 0;
                                        const importSkip = Number(data?.payroll?.importSkip) || 0;
                                        const regularSkip = Number(data?.payroll?.regularSkip) || 0;
                                        const total = Number(data?.payroll?.total) || 0;
                                        const totalSkip = Number(data?.payroll?.totalSkip) || 0;
                                        return (<tr key={data?._id || i}>
                                            <td>{`${getKeyName(MONTHS, data?.month)?.label} - ${data?.year}`}</td>
                                            <td>
                                                <div className="u_table-long-text">
                                                    <UPopup
                                                        params={{className: "u_tooltip"}}
                                                        desc={<span>{company || "-"}</span>}>
                                                        <span className="u_one-line">{company || "-"}</span>
                                                    </UPopup>
                                                </div>
                                            </td>
                                            <td>{orgId || "-"}</td>
                                            <td>{data?.pastMonthActive || "0"}</td>
                                            <td
                                                className={`u_cp ${data?.newEmployeeCount > 0 ? 'u_color-blue' : ''}`}
                                                onClick={data?.newEmployeeCount > 0 ? () => handle.viewDetail(data?.month, data?.year, "new", data?.newEmployeeId, []) : null}
                                            >
                                                {data?.newEmployeeCount || 0}
                                            </td>
                                            <td className={`u_cp ${data?.exitUserCount > 0 ? 'u_color-blue' : ''}`}
                                                onClick={data?.exitUserCount > 0 ? () => handle.viewDetail(data?.month, data?.year, "exit", [], data?.exitUserId) : null}>
                                                {data?.exitUserCount || 0}
                                            </td>
                                            <td className={`u_cp ${data?.variationsCount > 0 ? 'u_color-blue' : ''}`}
                                                onClick={data?.variationsCount > 0 ? () => handle.viewDetail(data?.month, data?.year,"variations", [], data?.variationsId) : null}>
                                                {data?.variationsCount || 0}
                                            </td>
                                            <td
                                                className={`u_cp ${data?.allUserCount > 0 ? 'u_color-blue' : ''}`}
                                                onClick={data?.allUserCount > 0 ? () => handle.viewDetail(data?.month, data?.year, "all", [], data?.allUserId) : null}
                                            >
                                                {data?.allUserCount || 0}
                                            </td>
                                            <td
                                                className={"u_text-left u_ws-initial"}
                                                style={{
                                                    color: data?.growthRate >= 0 ? '#07b026' : '#FF6961',
                                                    fontWeight: 700
                                                }}>
                                                {data?.growthRate !== undefined ? `${data.growthRate}%` : ""}
                                            </td>
                                            <td>{data?.totalUserClockIn}</td>
                                            <td>{data?.totalUserLogIn}</td>
                                            <td>{(!!total) ? `${total} (${regularPayroll} + ${importPayroll})` : '-'}</td>
                                            <td>{(!!totalSkip) ? `${totalSkip} (${regularSkip} + ${importSkip})` : '-'}</td>
                                            {_C_CBR?.update && <td className="u_ws-initial">
                                                <div className="u_table-resource-action">
                                                    <div className="u_cp u_table-resource-menu">
                                                                <span className="u_more-menu-icon">
                                                                    <Icon.HorizontalMenu size={20} fill={COLOR.u_icon_bg}/>
                                                                </span>
                                                    </div>
                                                    <div className="u_table-resource-buttons">
                                                        <UPopup params={{className: "u_tooltip"}} desc={<span>Lock</span>}>
                                                                    <span className="u_icon-rollover u_cp u_ml-5" onClick={() => {
                                                                        if (data?.isLock) return;
                                                                        handle.toggle(data)
                                                                    }} style={data?.isLock ? { opacity: 0.5, cursor: "not-allowed" } : {}}>
                                                                        <Icon.Lock size={16} fill={COLOR.u_blue}/>
                                                                    </span>
                                                        </UPopup>
                                                    </div>
                                                </div>
                                            </td>}
                                        </tr>)
                                    })
                                    }
                                    {loading && <TSkeleton col={14}/>}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {list?.length === 0 && <NoDataFound/>}
                    </UCustomScrollBar>
                </div>
            </div>

        </React.Fragment>
    );
};
export default AttritionList;
