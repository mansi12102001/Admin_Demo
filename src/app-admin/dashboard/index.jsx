import React, {useEffect, useState} from 'react';
import Header from "../../common/components/header";
import CompanyList from "./company";
import {useDispatch, useSelector} from "react-redux";
import Pagination from 'ubs-framework/v2/common/UPagination';
import Select from "react-select";
import {CLOCK_IN, MESSAGE, PAGINATION, PROJECT, TASK, TOTAL_EMPLOYEE} from "../../common/constant";
import {getSplitRange,getKeyName} from "ubs-framework/v2/common/function";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import UInput from "ubs-framework/v2/UInput";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import {analyticsCompanyList} from "../../store/action/dashboard";

const Dashboard = () => {
    const dispatch = useDispatch()
    const _CD = useSelector((e) => e.auth.companyDashboard)
    const _CDF = useSelector((e) => e.auth.companyDashboardFilter)
    const [date, setDate] = useState(new Date((new Date()).valueOf() - 1000 * 60 * 60 * 24))

    const handle = {
        employee: (e) => {
            dispatch({type: "COMPANY_DASHBOARD_FILTER", payload: {employee: e}})
        },
        clockRatio: (e) => {
            dispatch({type: "COMPANY_DASHBOARD_FILTER", payload: {clockRatio: e}})
        },
        task: (e) => {
            dispatch({type: "COMPANY_DASHBOARD_FILTER", payload: {task: e}})
        },
        message: (e) => {
            dispatch({type: "COMPANY_DASHBOARD_FILTER", payload: {message: e}})
        },
        project: (e) => {
            dispatch({type: "COMPANY_DASHBOARD_FILTER", payload: {project: e}})
        },
        changeDate: e => {
            setDate(e)
            dispatch({type: "COMPANY_DASHBOARD_FILTER", payload: {sentDate: e}})
        },
        search: (value) => {
            dispatch({
                type: 'COMPANY_DASHBOARD_FILTER',
                payload: {search: value, currentPage: PAGINATION.CURRENT_PAGE, limit: PAGINATION?.LIMIT}
            });
        },
        stage: (e) => {
            dispatch({type: "COMPANY_DASHBOARD_FILTER", payload: {stageId: e?._id || ''}})
        }
    }
    const dashboardFilter = () => {
        const filter = {
            limit: _CDF?.limit,
            currentPage: _CDF?.currentPage,
            sentDate: date.getTime(),
        }
        if (_CDF?.search) {
            filter["search"] = _CDF?.search
        }
        if (_CDF?.employee) {
            filter['employee'] = getSplitRange(_CDF?.employee?.value)
        }
        if (_CDF?.clockRatio) {
            filter['clockRatio'] = getSplitRange(_CDF?.clockRatio?.value)
        }
        if (_CDF?.task) {
            filter['task'] = getSplitRange(_CDF?.task?.value)
        }
        if (_CDF?.message) {
            filter['message'] = getSplitRange(_CDF?.message?.value)
        }
        if (_CDF?.project) {
            filter['project'] = getSplitRange(_CDF?.project?.value)
        }
        dispatch(analyticsCompanyList(filter, res => {
        }))
    }
    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        dispatch({type: "COMPANY_DASHBOARD_FILTER", payload: {limit: data?.limit, currentPage: data?.currentPage}})
    }
    useEffect(() => {
        dashboardFilter()
    }, [_CDF]);
    return (
        <React.Fragment>
            <Header text={"Dashboard"}/>
            <div className="u_layout-list">
                <div className="u_header-filters">
                    <div className="u_header-filters-title u_flex">
                        <h5 className="u_flex u_align-center "><strong>{_CD?.totalRecords} Companies</strong></h5>
                    </div>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_header-filters-list u_filters-searchbar">
                                <div className="u_form-group u_flex u_align-center u_content-end">
                                    <UFilterSearch
                                        search={_CDF?.search}
                                        onSearch={search => handle.search(search)}
                                    />
                                </div>
                            </div>
                            <div className={`u_filters ${_CDF?.employee?.value ? 'u_filters-select-active' : ''}`}>
                                <Select
                                    classNamePrefix="u_select"
                                    value={getKeyName(TOTAL_EMPLOYEE, _CDF?.employee?.value || '')}
                                    options={TOTAL_EMPLOYEE}
                                    placeholder="Employee"
                                    onChange={(e) => handle.employee(e)}
                                    menuPlacement={'auto'}
                                    isClearable={true}
                                >
                                </Select>
                            </div>
                            <div className={`u_filters ${_CDF?.clockRatio?.value ? 'u_filters-select-active' : ''}`}>
                                <Select
                                    classNamePrefix="u_select"
                                    value={getKeyName(CLOCK_IN, _CDF?.clockRatio?.value || '')}
                                    options={CLOCK_IN}
                                    placeholder="Clock In"
                                    onChange={(e) => handle.clockRatio(e)}
                                    menuPlacement={'auto'}
                                    isClearable={true}
                                >
                                </Select>
                            </div>
                            <div className={`u_filters ${_CDF?.task?.value ? 'u_filters-select-active' : ''}`}>
                                <Select
                                    classNamePrefix="u_select"
                                    value={getKeyName(TASK, _CDF?.task?.value || '')}
                                    options={TASK}
                                    placeholder="Task"
                                    onChange={(e) => handle.task(e)}
                                    menuPlacement={'auto'}
                                    isClearable={true}
                                >
                                </Select>
                            </div>
                            <div className={`u_filters ${_CDF?.message?.value ? 'u_filters-select-active' : ''}`}>
                                <Select
                                    classNamePrefix="u_select"
                                    value={getKeyName(MESSAGE, _CDF?.message?.value || '')}
                                    options={MESSAGE}
                                    placeholder="Message"
                                    onChange={(e) => handle.message(e)}
                                    menuPlacement={'auto'}
                                    isClearable={true}
                                >
                                </Select>
                            </div>
                            <div className={`u_filters ${_CDF?.project?.value ? 'u_filters-select-active' : ''}`}>
                                <Select
                                    classNamePrefix="u_select"
                                    value={getKeyName(PROJECT, _CDF?.project?.value || '')}
                                    options={PROJECT}
                                    placeholder="Project"
                                    onChange={(e) => handle.project(e)}
                                    menuPlacement={'auto'}
                                    isClearable={true}
                                >
                                </Select>
                            </div>
                            <div className={`u_filters u_filters-select-active-`}>
                                <UInput label="Start Date" datepicker selectDate={new Date()}>
                                    <UDatePicker
                                        selected={date}
                                        onChange={handle.changeDate}
                                        showDisabledMonthNavigation
                                        name="date"
                                        dateFormat="dd/MM/yyyy"
                                        maxDate={new Date((new Date()).valueOf() - 1000 * 60 * 60 * 24)}
                                        popperPlacement="bottom-end"
                                    />
                                </UInput>
                            </div>
                        </div>
                    </div>
                </div>
                <CompanyList/>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange} pageCount={_CD?.totalRecords}
                            page={_CDF?.currentPage} limit={_CDF?.limit}/>
            </div>
        </React.Fragment>
    );
};

export default Dashboard;
