import React, {useEffect, useMemo, useState} from 'react';
import SubHeader from "../../../common/components/sub-header";
import * as UTable from "ubs-framework/v2/common/UTable";
import * as Icon from "ubs-icons";
import UToggleSwitch from "ubs-framework/v2/UToggleSwitch"
import {useHistory, useRouteMatch} from "react-router-dom";
import {useDispatch,useSelector} from "react-redux";
import {planList, planStatus} from "../../../store/action/plan";
import {COLOR, SELECT_OPTIONS} from "../../../common/constant";
import {notificationToast} from "ubs-framework/v2/common/function";
import useUAlert from "ubs-framework/v2/UAlert";
import PlanActivityLog from "./add-plan/plan-activity-log";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
const Plan = () => {
    const alert = useUAlert();
    const {path} = useRouteMatch()
    const dispatch = useDispatch()
    const history = useHistory();

    const _P_PT = useUAC("billing", "planTemplate")
    const _PTF = useSelector(e => e.auth.planTemplateFilter)

    const [list, setList] = useState([])
    const [dataLoading, setDataLoading] = useState(false)
    const [openHistory, setOpenHistory] = useState('');
    const [totalRecords, setTotalRecords] = useState(0)

    const getData = () => {
        setDataLoading(true);
        const params = {
            limit: _PTF.limit,
            currentPage: _PTF.currentPage,
            isHistory: false
        }
        if (_PTF?.type) params.type = _PTF?.type
        if (_PTF?.search) params.search = _PTF?.search
        dispatch(planList(params, res => {
            setList(res?.result?.planList ?? [])
            setTotalRecords(res?.result?.totalRecords ?? 0)
            setDataLoading(false)
        }))
    }

    useEffect(() => {
        getData()
    }, [_PTF])

    const table = {
        pagination: (payload) => {
            dispatch({type: "PLAN_TEMPLATE_FILTER", payload: payload})
        },
    }

    const handle = {
        change: (e,name) => {
            dispatch({
                type: "PLAN_TEMPLATE_FILTER",
                payload: {[name]: e}
            })
        },
        edit: (id) => {
            history.push(`${path}/edit/${id}`);
        },
        activityLog: (e, flag) => {
            e?.stopPropagation?.();
            setOpenHistory(flag);
        },

        toggle: (data) => {
            alert.show({
                title: `Update Plan Status`,
                description: `Are you sure you want to <strong>${!data?.isActive ? 'Active' : 'Inactive'}</strong> this <strong>"${data?.plan}"</strong> plan?`,
                icon: <span className={`u_m-auto ${!data?.isActive ? 'u_green-bgicon' : 'u_red-bgicon'}`}>
                    <Icon.ReleaseNote fill={`${!data?.isActive ? '#60B158' : '#FF6961'}`} size={34}/>
                </span>,
                onSubmit: () => {
                    dispatch(planStatus({planId: data?._id, isActive: !data?.isActive}, res => {
                        if (res?.statusCode === 200) {
                            getData()
                            notificationToast('success', 'Updated', 'Plan status updated successfully !')
                        }
                    }))
                }
            })
        }
    }

    const header = useMemo(() => {
        return [
            {
                title: "Plan Name",
                param: 'plan',
                render: (data) => (
                    <div className="u_flex u_align-center u_gap-5">
                        <span>{data?.plan}</span>
                        {data?.isDefault && (
                            <div className="u_badge-label u_badge-label__orange">
                                Default
                            </div>
                        )}
                    </div>
                ),
            },
            {
                title: "Plan Code",
                param: 'planCode',
                render: data => data?.plan_code
            },
            {
                title: "Status",
                param: 'status',
                render: data => <UToggleSwitch id={data?._id} checked={!!data?.isActive} disabled={!_P_PT?.update} onChange={(e) => handle.toggle(data)}
                />
            },
            {
                title: "Action",
                param: 'action',
                render: (data) => <UTable.Action>
                    <UTable.ActionItem text="View Activity Log" type='history' onClick={(e) => handle.activityLog(e, data?._id)}/>
                    {_P_PT?.update &&<UTable.ActionItem text="Edit" type='edit' onClick={(e) => handle.edit(data?._id)}/>}
                </UTable.Action>
            },
        ]
    })

    const addPlan = () => {
        dispatch({type: "SET_PLAN_KEYS", payload: null});
        history?.push(`${path}/add`);
    }

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader text={`${totalRecords?? 0} Plan Template`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <UFilterSearch search={_PTF?.search} onSearch={(e) => handle.change(e, "search")}/>
                            </div>
                            <div>
                                <FilterSelect
                                    params={{
                                        options: SELECT_OPTIONS,
                                        value: SELECT_OPTIONS?.find(_ => _.value === _PTF?.type),
                                        onChange: (e) => handle.change(e?.value, "type"),
                                        placeholder: 'Plan Type'
                                    }}
                                    type="typePlan"
                                />
                            </div>


                            {_P_PT?.create && <span className="u_add-btn u_flex u_cp u_ml-10" onClick={() => addPlan()}>
                            <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white}/>
                        </span>}
                        </div>
                    </div>
                </div>
                <UTable.Table
                    header={header}
                    data={list}
                    dataLoading={dataLoading}
                    onPagination={table.pagination}
                    totalRecords={totalRecords}
                    currentPage={_PTF?.currentPage}
                    limit={_PTF?.limit}
                    skeletonColumn={6}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover'}
                />
            </div>
            {openHistory && <PlanActivityLog id={openHistory} close={(e) => handle.activityLog(e, '')} key={openHistory} />}

        </React.Fragment>
    );
};

export default Plan;
