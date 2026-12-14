/**
 * Company Storage Page
 */
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useDispatch} from "react-redux";
import {useParams} from "react-router-dom"
import SubHeader from "../../../../../../common/components/sub-header";
import {createBiometricsDeviceQueue, getBiometricsDevice, getBiometricsDeviceQueue} from "../../../../../../store/action/organization";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import * as UTable from "ubs-framework/v2/common/UTable";
import moment from "moment";
import {BIOMETRIC_DEVICE, FORMAT} from "../../../../../../common/constant";
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import SideModal from "../../../../../../common/components/side-modal";
import {getDate, notificationToast} from "ubs-framework/v2/common/function";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import Popup from 'reactjs-popup';

const BiometricsDevice = () => {
    let {orgId} = useParams();
    const dispatch = useDispatch()
    const [list, setList] = useState([])
    const [dataLoading, setDataLoading] = useState(true);
    const [totalRecords, setTotalRecords] = useState(0);
    const [search, setSearch] = useState('')
    const [allValues, setAllValues] = useState({
        currentPage: 1,
        limit: 20
    })

    const getParams = () => {
        setDataLoading(true)
        const params = {...allValues}
        params.orgId = orgId
        if (search?.length) params['search'] = search
        dispatch(getBiometricsDevice(params, res => {
            setList(res?.rows)
            if (typeof res?.totalRecords === 'number') setTotalRecords(res?.totalRecords)
            setDataLoading(false)
        }))
    }

    useEffect(() => {
        getParams()
    }, [allValues, search])

    const check = (date) => new Date() - new Date(date) < (5 * 60 * 1000)

    const header = useMemo(() => {
        return [
            {
                title: "Name",
                param: 'name',
                render: data => <div className="u_flex"><span
                    className={`u_dot u_mr-10 ${(!!data?.health?.lastActive && check(data?.health?.lastActive)) ? 'u_bg-green' : 'u_bg-pastelred'}`}/> {data?.name}</div>
            },
            {
                title: "Device Company",
                param: 'deviceCompany',
                render: data => BIOMETRIC_DEVICE.find(e => e.value === data.deviceCompany)?.label
            },
            {
                title: "Last Scan",
                param: "lastScan",
                render: data => !!data?.health?.lastScan ? moment(data?.health?.lastScan).format(FORMAT.DATE_TIME) : '-'
            },
            {
                title: "Last Ping",
                param: "health",
                render: data => !!data?.health?.lastActive ? moment(data?.health?.lastActive).format(FORMAT.DATE_TIME) : '-'
            },
            {
                title: "Active Employees",
                param: "activeCount",
            },
            {
                title: "Serial Number",
                param: 'hardwareId',
            },
            {
                title: "Device Number",
                param: "deviceCode",
            },

            {
                title: "Action",
                param: "action",
                dataClassName: 'u_table-grid-user__action',
                render: (data) => <ListItem
                    data={data}
                />
            }
        ]
    }, []);

    const table = {
        pagination: (payload) => {
            setDataLoading(true);
            setAllValues({...allValues, ...payload})
        },
    }

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader text={`${totalRecords} Biometrics Device`}/>
                    <div className="u_header-filters-list u_filters-search">
                        <div className="u_form-group u_flex u_align-center u_content-end">
                            <UFilterSearch search={search} onSearch={search => setSearch(search)}/>
                        </div>
                    </div>
                </div>
                <UTable.Table
                    header={header}
                    data={list}
                    onPagination={table.pagination}
                    totalRecords={totalRecords}
                    currentPage={allValues?.currentPage}
                    limit={allValues?.limit}
                    dataLoading={dataLoading}
                    skeletonColumn={8}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover'}
                />
            </div>
        </React.Fragment>
    );
};

const ListItem = React.memo((props) => {
    const dispatch = useDispatch()
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(false)
    const [open, setOpen] = useState(false)
    const [allValues, setAllValues] = useState({
        start: new Date().getTime(),
        end: new Date().getTime()
    })

    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    const handle = {
        change: (e, name) => {
            const date = new Date(getDate(e, name)).getTime()
            const end = new Date(allValues?.end).getTime()
            const data = {[name]: date}
            if (name === 'start' && end < date) {
                data.end = null
            }
            setAllValues({...allValues, ...data})
        },
        create: () => {
            setOpen(true)
        },
        save: () => {
            if (validator?.current?.allValid()) {
                setLoading(true)
                const params = {
                    ...allValues,
                    "hardwareId": props?.data?.hardwareId,
                    "deviceId": props?.data?._id,
                }
                dispatch(createBiometricsDeviceQueue(params, res => {
                    if (!res?.error) {
                        notificationToast("success", 'Success', `Queue created successfully!`)
                        handle.close()
                    }
                    setLoading(false)
                }))
            } else {
                validator?.current?.showMessages();
            }
        },
        close: () => {
            validator?.current?.hideMessages()
            setAllValues({start: new Date().getTime(), end: new Date().getTime()})
            setOpen(false)
        }
    }

    return <React.Fragment><UTable.Action>
        <UTable.ActionItem text="Create Queue" type='revoke' onClick={handle.create}/>
        <UTable.ActionItem text="Queue List" type='activity' onClick={() => setData(props?.data)}/>
    </UTable.Action>

        {open && <Popup
            open={true}
            trigger={<></>}
        >
            <SideModal open={open} onClose={handle.close} name="Create Queue" footer={
                <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                    <div className="u_col-2">
                        <button className={`u_btn u_btn__smallBtn u_btn__white`} onClick={handle.close}>Cancel</button>
                    </div>
                    <div className="u_col-2">
                        <button className={`u_btn u_btn__smallBtn u_btn__blue`} onClick={handle.save} disabled={loading}>Create</button>
                    </div>
                </div>}>

                <div className="u_p-20">
                    <div className="u_row">
                        <div className="u_col-6">
                            <UInput className="u_mb-20" label="Name" hasError={false}>
                                <input value={props?.data?.name} name="" placeholder=" " readOnly className="u_login-input" disabled={true}/>
                            </UInput>
                        </div>
                        <div className="u_col-6">
                            <UInput className="u_mb-20" label="Serial Number" hasError={false}>
                                <input value={props?.data?.hardwareId} name="" placeholder=" " readOnly className="u_login-input" disabled={true}/>
                            </UInput>
                        </div>
                        <div className="u_col-6">
                            <UInput className="u_mb-20" label="Start Date" datepicker selectDate={new Date(allValues.start)}
                                    hasError={validator?.current?.message("start", allValues.start, "required")}>
                                <UDatePicker
                                    selected={allValues.start ? new Date(allValues.start) : null}
                                    maxDate={new Date()}
                                    onChange={(e) => handle.change(e, 'start')}
                                    showDisabledMonthNavigation
                                    name="date"
                                    dateFormat="dd/MM/yyyy"
                                    popperPlacement="bottom-start"
                                />
                            </UInput>
                        </div>
                        <div className="u_col-6">
                            <UInput label="End Date" datepicker selectDate={new Date(allValues.end)} hasError={validator?.current?.message("end", allValues.end, "required")}>
                                <UDatePicker
                                    selected={allValues.end ? new Date(allValues.end) : null}
                                    minDate={new Date(allValues.start)}
                                    maxDate={new Date()}
                                    onChange={(e) => handle.change(e, 'end')}
                                    showDisabledMonthNavigation
                                    name="date"
                                    dateFormat="dd/MM/yyyy"
                                    popperPlacement="bottom-start"
                                />
                            </UInput>
                        </div>
                    </div>
                </div>
            </SideModal>
        </Popup>}
        {!!data && <QueueList
            data={data}
            onClose={() => setData(null)}
        />}
    </React.Fragment>
})

const QueueList = React.memo((props) => {
    const dispatch = useDispatch()
    const [list, setList] = useState([])
    const [dataLoading, setDataLoading] = useState(true);
    const [totalRecords, setTotalRecords] = useState(0);
    const [allValues, setAllValues] = useState({
        currentPage: 1,
        limit: 20
    })

    useEffect(() => {
        if (props?.data?._id) {
            const params = {...allValues, deviceId: props?.data?._id, status: 1}
            dispatch(getBiometricsDeviceQueue(params, res => {
                setList(res?.result?.rows)
                if (typeof res?.result?.totalRecords === 'number') setTotalRecords(res?.result?.totalRecords)
                setDataLoading(false)
            }))
        }
    }, [allValues])
    const dataaa = {
        "_id": {"$oid": "62b97b40b66b3c60f07d596e"},
        "status": 3,
        "isAdminQueue": true,
        "deviceId": {"$oid": "62b2fc7566a8e9442458fd53"},
        "hardwareId": "BJ2C183961330",
        "type": 3,
        "command": "C:62b97b40b66b3c60f07d596e:DATA QUERY ATTLOG StartTime=2022-04-27 00:00:00    EndTime=2022-06-27 23:59:59\n",
        "createdAt": {"$date": {"$numberLong": "1656322880589"}},
        "updatedAt": {"$date": {"$numberLong": "1656322928804"}},
        "__v": 0,
        "actionAt": {"$date": {"$numberLong": "1656322928759"}}
    }
    const header = useMemo(() => {
        return [
            {
                title: "Created Date",
                param: "createdAt",
                render: data => !!data?.createdAt ? moment(data?.createdAt).format(FORMAT.DATE_TIME) : '-'
            },
            {
                title: "Updated Date",
                param: "updatedAt",
                render: data => !!data?.updatedAt ? moment(data?.updatedAt).format(FORMAT.DATE_TIME) : '-'
            },
            {
                title: "Command",
                param: "command",
            },
            {
                title: "Admin Queue",
                param: 'isAdminQueue',
                render: data => data?.isAdminQueue ? 'Yes' : 'No'
            }
        ]
    }, []);

    const table = {
        pagination: (payload) => {
            setDataLoading(true);
            setAllValues({...allValues, ...payload})
        },
    }

    return <Popup
        open={true}
        trigger={<></>}
    >
        <SideModal open={true} onClose={props.onClose} name={`${props?.data?.name} | ${totalRecords} Queue`} footer={<></>}>
            <UTable.Table
                header={header}
                data={list}
                onPagination={table.pagination}
                totalRecords={totalRecords}
                currentPage={allValues?.currentPage}
                limit={allValues?.limit}
                dataLoading={dataLoading}
                skeletonColumn={8}
                className={'u_table-resource u_table-resource-nowrap u_table-resource-hover'}
                customScroll={false}
            />
        </SideModal>
    </Popup>
})
export default BiometricsDevice;
