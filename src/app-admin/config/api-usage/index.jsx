import React, {useEffect, useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import {ADHAAR_PAN_API_TYPE, API_STATUS, COLOR} from "../../../common/constant";
import * as Icon from 'ubs-icons';
import {apiChargesData, updateAPICharges} from "../../../store/action/api-charges";
import SubHeader from "../../../common/components/sub-header";
import {getKeyName, notificationToast, numberWithComaToFixed} from "ubs-framework/v2/common/function";
import * as UTable from "ubs-framework/v2/common/UTable";
import AddAPICharges from './add-api-charges';
import UToggleSwitch from 'ubs-framework/v2/UToggleSwitch';
import useUAlert from "ubs-framework/v2/UAlert";
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import { LIMIT } from 'ubs-framework/v2/common/constant';
import useDebouncedEffect from "use-debounced-effect";
import { useParams } from 'react-router-dom';
import useUAC from "ubs-framework/v2/hooks/useUAC";

const APIUsageList = (props) => {
    const alert = useUAlert();
    const dispatch = useDispatch()
    const {orgId} = useParams();
    const _S_AUC = useUAC("settings", "apiUsageCharge")
    const _ACD = useSelector((e) => e.auth.apiChargesData)
    const _CF = useSelector(e => e.auth.apiChargesFilter)
    const [openStages, setOpenStages] = useState(null);
    const [search, setSearch] = useState('');
    const [loader, setLoader] = useState(false);

    const getData = () => {
        let data = {
            ...(!!_CF?.search?.length && {search: _CF?.search}),
        }
        if(_CF?.status) data.isActive = _CF?.status === 1
        if(_CF?.apiType) data.apiType = _CF?.apiType
        if(orgId) data.orgId = orgId
        setLoader(true)
        dispatch(apiChargesData(data, res => {
            if(res?.statusCode === 200){
                setLoader(false)
            }
        }))
    }

    useEffect(() => {
        getData();
    }, [_CF, props?.orgId]);

    useDebouncedEffect(() => {
        dispatch({type: 'API_CHARGES_FILTER', payload: {search: search}})
    }, LIMIT?.DE_BOUNCING_TIME_OUT, [search]);

    const handle = {
        edit: (data) => {
            setOpenStages({flag: true, data})
        },
        toggle: (data) => {
            alert.show({
                title: `Update Status`,
                description: `Are you sure you want to <strong>${!data?.isActive ? 'Active' : 'Inactive'}</strong> this?`,
                icon: <span className={`u_m-auto ${!data?.isActive ? 'u_green-bgicon' : 'u_red-bgicon'}`}>
                    <Icon.ReleaseNote fill={`${!data?.isActive ? '#60B158' : '#FF6961'}`} size={34}/>
                </span>,
                onSubmit: () => {
                    dispatch(updateAPICharges({_id: data?._id, isActive: !data?.isActive}, res => {
                        if (res?.statusCode === 200) {
                            getData();
                            notificationToast('success', 'Updated', 'Status updated successfully !')
                        }
                    }))
                }
            })
        },
        change: (e, name) => {
            dispatch(dispatch({type: 'API_CHARGES_FILTER', payload: {[name]: e}}))
        },
    }

    const header = [
        {
            title: "Name",
            param: "name",
            render: data => data?.name ?? '-'
        },
        {
            title: "API Type",
            param: "api",
            render: data =>getKeyName(ADHAAR_PAN_API_TYPE, data?.apiType)?.label ?? '-'
        },
        {
            title: "Admin Charges",
            param: 'charges',
            render: data => (numberWithComaToFixed(data?.adminCharges ?? 0, 'INR'))
        },
        {
            title: "Company Charges",
            param: 'charges',
            render: data => (numberWithComaToFixed(data?.companyCharges ?? 0, 'INR'))
        },
        {
            title: "Status",
            param: 'status',
            render: data => <UToggleSwitch id={data?._id} checked={!!data?.isActive} disabled={!_S_AUC?.update} onChange={(e) => handle.toggle(data)} />
        },
        {
            title: "Description",
            param: 'description',
            render: data  => <div className="u_ws-initial">{data.description ? data.description : '-'}</div>
        },
        {
            title: "Action",
            param: 'action',
            visible: _S_AUC?.update ?? false,
            render: (data) => <UTable.Action>
                <UTable.ActionItem text="Edit" type='edit' onClick={(e) => handle.edit(data)}/>
            </UTable.Action>
        },
    ]

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader
                        text={`${_ACD?.totalRecords || 0} API Usage Charges`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_header-filters-list u_filters-searchbar">
                                <div className="u_form-group u_flex u_align-center u_content-end">
                                    <input type="text" placeholder="Search" value={search}
                                           onChange={(e) => setSearch(e?.target?.value)} autoComplete="off"/>
                                    {
                                        search !== '' &&
                                        <span className="u_delete-icon u_cp" onClick={() => setSearch('')}><Icon.Close
                                            size={14} fill={COLOR.u_icon_bg}/></span>
                                    }
                                </div>
                            </div>
                            <FilterSelect
                                params={{
                                    options: ADHAAR_PAN_API_TYPE,
                                    value: getKeyName(ADHAAR_PAN_API_TYPE, _CF?.apiType),
                                    onChange: (e) => handle.change(e?.value, 'apiType'),
                                    placeholder: 'API Type'
                                }}
                                type="type"
                            />

                            <FilterSelect
                                params={{
                                    options: API_STATUS,
                                    value: getKeyName(API_STATUS, _CF?.status),
                                    onChange: (e) => handle.change(e?.value, 'status'),
                                    placeholder: 'Status'
                                }}
                                type="status"
                            />
                        </div>
                    </div>
                </div>

                <UTable.Table
                    header={header}
                    data={_ACD?.list}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-no-sticky'}
                    dataLoading={loader}
                    skeletonColumn={7}
                />
            </div>

            {openStages?.flag && <AddAPICharges data={openStages?.data} openModal={openStages} getData={() => getData()} onClose={() => {
                setOpenStages(null)
            }}/>}

        </React.Fragment>
    );
};

export default APIUsageList;
