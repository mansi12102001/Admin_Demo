import React, {useEffect, useMemo, useRef, useState} from 'react'
import SubHeader from "../../../../../../common/components/sub-header";
import * as UTable from "ubs-framework/v2/common/UTable";
import {useHistory, useParams} from "react-router-dom";
import {useDispatch} from "react-redux";
import {getName, notificationToast} from "ubs-framework/v2/common/function";
import Select, {components} from "react-select";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {getKeyName} from "ubs-framework/v2/common/function";
import UInput from "ubs-framework/v2/UInput";
import {ATTENDANCE_REPROCESS_OPTION} from "../../../../../../common/constant";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import {fetchFilterData, getActivityLog, reprocess} from "../../../../../../store/action/plan";
import moment from "moment";
import {FORMAT} from "ubs-framework/v2/common/constant";
import Popup from 'reactjs-popup';
import { getDate } from "ubs-framework/v2/common/function";

const AttendanceReprocess = () => {
    const forceUpdate = useForceUpdate();
    const history = useHistory()
    const popupRef = useRef()

    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    let {orgId} = useParams();
    const dispatch = useDispatch()

    const [dataLoading, setDataLoading] = useState(true)
    const [list, setList] = useState([])
    const [search, setSearch] = useState('')
    const [locationList, setLocationList] = useState([])
    const [companyList, setCompanyList] = useState([])
    const [options, setOptions] = useState([])
    const [allValues, setAllValues] = useState({
        type: null,
        startDate: new Date(),
        endDate: new Date(),
        location: null,
        companyId:null,
        users:null,
    })

    const header = useMemo(() => {
        return [
            {
                title: "Reprocess range",
                param: 'startDate',
                render: data => <div>
                    {moment(data?.startDate).format(FORMAT?.DATE)} - {moment(data?.endDate).format(FORMAT?.DATE)}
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
                title: "Reprocess Type",
                param: 'actionByInfo',
                render: data => <div>
                    <p className="u_color-title u_mb-4 u_small-font u_flex-align">{getKeyName(ATTENDANCE_REPROCESS_OPTION, data?.reprocessType)?.label} {
                        [2, 3, 4].includes(data?.reprocessType) && (
                            <>
                                {" : "}
                                {
                                    data?.reprocessType === 2 ? <Popup
                                            ref={popupRef}
                                            trigger={open => (
                                                <div className={'u_more-users-btn u_ml-3'}>
                                                    <p className={'u_small-font'}>+{data?.reprocessedUsersInfo?.length}</p></div>
                                            )}
                                            arrow={false} offsetX={15} offsetY={5} position={`bottom right`}
                                            closeOnDocumentClick contentStyle={{zIndex: 200000}}
                                        >
                                            <div className="u_popover">
                                                <ul className="u_more-member-popover u_scrollview u_scrollbar">
                                                    {data?.reprocessedUsersInfo?.length && data?.reprocessedUsersInfo?.map((id, i) => {
                                                         return (
                                                            <li key={i}>
                                                                <span className="u_font u_color-font">{getName(id) || '-'}</span>
                                                            </li>);
                                                    })}
                                                </ul>
                                            </div>
                                        </Popup> :
                                    data?.reprocessType === 4
                                        ? data?.companyInfo?.name
                                        : data?.reprocessType === 3
                                        ? data?.locationInfo?.name
                                        : ""
                                }
                            </>
                        )
                    }</p>
                </div>
            },
            {
                title: "IP Address",
                param: 'ipAddress',
                dataClassName: 'u_text-left',
                headerClassName: 'u_text-left',
            }
        ]
    })

    const getData = () => {
        const params = {orgId}
        dispatch(getActivityLog(params, res => {
            setList(res?.list)
            setDataLoading(false)
        }))
    }
    const save =  () => {
        if (validator?.current?.allValid()) {
            let param = {
                type: allValues?.type,
                startDate: new Date(getDate(allValues?.startDate))?.getTime(),
                endDate: new Date(getDate(allValues?.endDate, 'end'))?.getTime(),
                orgId: orgId
            }
            if(allValues?.type === 2) param.users = allValues?.users?.map(_ => _?.value)
            if(allValues?.type === 3) param.location = allValues?.location
            if(allValues?.type === 4) param.companyId = allValues?.companyId
            dispatch(reprocess(param, res => {
                if (res.statusCode === 200) {
                    notificationToast("success", "Updated", "Reprocess Attendance Successfully!");
                    getData()
                }
            }))
        } else {
            validator?.current?.showMessages();
        }
    }
    useEffect(() => {
        getData()
    }, [])
    useEffect(() => {
        if((allValues?.type === 2 && search) || [3,4]?.includes(allValues?.type)){
            const param = {
                type: allValues?.type,
                orgId: orgId,
            }
            if(allValues?.type === 2 && search) param.search = search
            dispatch(fetchFilterData(param, res => {
                if (res.statusCode === 200) {
                    const list = res?.list?.map(e => {
                        e.value = allValues?.type === 2 ? e?.user : e?._id
                        e.label = e?.name || e?.company || getName(e)
                        return e
                    })
                    if (allValues?.type === 3) {
                        setLocationList(list)
                    } else if (allValues?.type === 4) {
                        setCompanyList(list)
                    } else if(allValues?.type === 2){
                        setOptions(list)
                    }
                }
            }))
        }
    }, [allValues?.type, search])

    const handle = {
        onChange : (value, name) => {
            setAllValues({...allValues, [name]: value})
        }
    }
    const getProps = () => {
         return {
            MultiValue: (props) => (<components.MultiValue  {...props} >
                    <div className="u_flex u_align-center">
                        <p className={'u_one-line'}>{props?.data?.label}</p>
                    </div>
                </components.MultiValue>
            ),
        }
    }
    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader text={`Attendance Reprocess`}/>
                </div>
                <div className=" u_flex u_h-full">
                    <div className={'u_w-full u_m-20'}>
                        <div className="u_row u_m-5">
                            <div className="u_col-6 u_mb-20">
                                <label className={'u_label u_mb-10'}>Select Command <span>*</span></label>
                                <UInput label="Select Command" select selectValue={allValues?.type}
                                        hasError={validator.current.message('type', allValues?.type, 'required')}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={ATTENDANCE_REPROCESS_OPTION}
                                        placeholder=" "
                                        value={getKeyName(ATTENDANCE_REPROCESS_OPTION, allValues?.type)}
                                        onChange={(e) => handle?.onChange(e?.value, 'type')}
                                        autoComplete='off'
                                    />
                                </UInput>
                            </div>
                        </div>
                        <div className={'u_row'}>
                            {allValues?.type === 2 && <div className="u_col-6 u_mb-25">
                                <label className={'u_label u_mb-10'}>Select Employees <span>*</span></label>
                                <UInput label='Select Employees' selectValue={allValues?.users}
                                        hasError={validator?.current.message('users', allValues?.users, 'required')}>
                                    <Select
                                        name="employee"
                                        isClearable={true}
                                        className={`u_input-select-inner u_multi-select-user`}
                                        classNamePrefix="u_select"
                                        placeholder=" "
                                        value={allValues?.users}
                                        onInputChange={setSearch}
                                        onChange={(e) => handle?.onChange(e, 'users')}
                                        options={options}
                                        filterOption={option => option}
                                        maxMenuHeight={120}
                                        noOptionsMessage={() => search?.length < 3 ? 'Type three character to search employee.' : 'No Record Found'}
                                        defaultOptions={options}
                                        isMulti={true}
                                        menuPosition= "fixed"
                                        components={{
                                            Option: (props) => (
                                                <components.Option {...props} >
                                                    <div className="u_filter-employee-info">
                                                        {props?.data?.label}
                                                    </div>
                                                </components.Option>
                                            ),
                                            ...getProps()
                                        }}
                                    />
                                    </UInput>
                            </div>}
                            {allValues?.type === 3 && <div className="u_col-6 u_mb-25">
                                <label className={'u_label u_mb-10'}>Location <span>*</span></label>
                                <UInput label="Select Location" select selectValue={allValues?.location}
                                        hasError={validator.current.message('location', allValues?.type, 'required')}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={locationList}
                                        placeholder=" "
                                        value={getKeyName(ATTENDANCE_REPROCESS_OPTION, allValues?.location)}
                                        onChange={(e) => handle?.onChange(e?.value, 'location')}
                                        autoComplete='off'
                                    />
                                </UInput>
                            </div>}
                            {allValues?.type === 4 && <div className="u_col-6 u_mb-25">
                                <label className={'u_label u_mb-10'}>Company <span>*</span></label>
                                <UInput label="Select Company" select selectValue={allValues?.companyId}
                                        hasError={validator.current.message('companyId', allValues?.companyId, 'required')}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={companyList}
                                        placeholder=" "
                                        value={getKeyName(ATTENDANCE_REPROCESS_OPTION, allValues?.companyId)}
                                        onChange={(e) => handle?.onChange(e?.value, 'companyId')}
                                        autoComplete='off'
                                    />
                                </UInput>
                            </div>}
                        </div>
                        <div className={'u_row'}>
                            <div className="u_col-6 u_mb-25">
                                <label className={'u_label u_mb-10'}>Start Date <span>*</span></label>
                                <UInput label="Start Date"  datepicker className="u_input-date-picker u_timesheet-datepicker"
                                        selectDate={new Date(allValues?.start)}
                                        hasError={validator.current.message('startDate', allValues.startDate, 'required')}>
                                    <UDatePicker
                                        showDisabledMonthNavigation
                                        placeholderText=" "
                                        name='startDate'
                                        onChange={(e) => handle.onChange(e, 'startDate')}
                                        selected={new Date(allValues?.startDate)}
                                        maxDate={allValues?.endDate}
                                        dateFormat="dd/MM/yyyy"
                                        popperPlacement="bottom-start"
                                    />
                                </UInput>
                            </div>
                            <div className="u_col-6 u_mb-25">
                                <label className={'u_label u_mb-10'}>End Date <span>*</span></label>
                                <UInput label="End Date"  datepicker className="u_input-date-picker u_timesheet-datepicker"
                                        selectDate={new Date(allValues?.end)}
                                        hasError={validator.current.message('endDate', allValues.endDate, 'required')}>
                                    <UDatePicker
                                        showDisabledMonthNavigation
                                        placeholderText=" "
                                        name='endDate'
                                        onChange={(e) => handle.onChange(e, 'endDate')}
                                        selected={new Date(allValues?.endDate)}
                                        minDate={allValues?.startDate}
                                        dateFormat="dd/MM/yyyy"
                                        popperPlacement="bottom-start"
                                    />
                                </UInput>
                            </div>
                            <div className={'u_col-3'}>
                                <button className={`u_btn u_btn__smallBtn u_btn__blue`} onClick={() => save()}>Reprocess</button>
                            </div>
                        </div>
                    </div>
                    <div style={{width: '100%', maxWidth: '700px'}} className={'u_bl-light u_h-full'}>
                        <div className="u_header-filters">
                            <SubHeader text={`Activity Logs`}/>
                        </div>
                        <UTable.Table
                            header={header}
                            data={list}
                            dataLoading={dataLoading}
                            skeletonColumn={3}
                            className={'u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-resource-no-sticky u_first-column-sticky'}
                        />
                    </div>
                </div>

            </div>
        </React.Fragment>
    )
}

export default AttendanceReprocess
