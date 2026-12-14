/**
 * Company Settings Page
 */

import React, {useEffect, useRef, useState} from 'react';
import {useParams} from "react-router-dom"
import UDatePicker from "ubs-framework/v2/UDatePicker";
import UInput from "ubs-framework/v2/UInput";
import {useDispatch, useSelector} from "react-redux";
import {changeEmpDate, getSettings} from "../../../../../../store/action/organization";
import {notificationToast} from "ubs-framework/v2/common/function";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import * as Icon from 'ubs-icons';
import {COLOR} from "../../../../../../common/constant";
import UPopup from "ubs-framework/v2/UPopup";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import SettingsHistory from "./history";
import ChangePassword from "./components/change-password";
import CompanyContact from "./components/company-contact";
import AccountSalesManager from "./components/account-sales-manager";
import BillingCorrespondence from "./components/billing-correspondence";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const OrganizationSettings = () => {
    let {orgId} = useParams()
    const dispatch = useDispatch();
    const [viewHistory, setViewHistory] = useState({
        open: false
    });

    const _UR = useSelector((e) => e.auth.uacRole)
    const _C_CSG = useUAC("companyOverview", "companySettinggeneral")
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    const fileValidator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const [allValues, setAllValues] = useState({
        date: new Date(),
        maxFileSizeLimit: null
    });
    const [allValuesCopy, setAllValuesCopy] = useState({
        date: new Date(),
        maxFileSizeLimit: null
    });
    const [empDate, setEmpDate] = useState({
        startDate: null,
        endDate: null
    });
    const [flag, setFlag] = useState(false);
    const [empFlag, setEmpFlag] = useState(false);
    const [fileFlag, setFileFlag] = useState(false);
    const [errorMsg, setErrorMsg] = useState(false);
    const [loadder, setLoadder] = useState(false);

    const convert = {
        bytesToMB: (value = 0) => {
            if (value)
                return value / 1024 / 1024
        },
        MBToBytes: (value = 0) => {
            return value * 1024 * 1024
        }
    }

    const handle = {
        change: e => {
            setAllValues({...allValues, maxFileSizeLimit: e.target.value})
            setFileFlag(true)
        },
        handleChange: (e, name) => {
            setAllValues({[name]: new Date(e).getTime()});
            setFlag(true)
        },
        empChange: (e, name) => {
            setEmpFlag(true)
            setErrorMsg(false)
            setEmpDate({...empDate, [name]: new Date(e).getTime()});
        }
    }
    useEffect(() => {
        dispatch(getSettings({orgId}, res => {
            setAllValues({
                ...allValues,
                date: res?.organizations?.[res?.organizations?.hasOwnProperty('startAt') ? 'startAt' : 'createdAt'] ? new Date(res?.organizations?.[res?.organizations?.hasOwnProperty('startAt') ? 'startAt' : 'createdAt']) : new Date(),
                maxFileSizeLimit: convert.bytesToMB(res?.organizations?.maxFileSizeLimit)
            })
            setAllValuesCopy({
                ...allValuesCopy,
                date: res?.organizations?.[res?.organizations?.hasOwnProperty('startAt') ? 'startAt' : 'createdAt'] ? new Date(res?.organizations?.[res?.organizations?.hasOwnProperty('startAt') ? 'startAt' : 'createdAt']) : new Date(),
                maxFileSizeLimit: convert.bytesToMB(res?.organizations?.maxFileSizeLimit)
            })
        }))
    }, [])

    const onSubmit = () => {
        dispatch(getSettings({
            orgId,
            date: allValues?.date,
            maxFileSizeLimit: convert.MBToBytes(allValues.maxFileSizeLimit),
        }))
        setFlag(false)
        notificationToast("success", "Updated", "Date successfully updated")
    }

    const empSubmit = () => {
        if (validator?.current?.allValid()) {
            const start = new Date(empDate?.startDate)?.getTime()
            const end = new Date(empDate?.endDate)?.getTime()
            if (start !== end) {
                setLoadder(true)
                dispatch(changeEmpDate({
                    orgId: orgId,
                    startDate: new Date(empDate?.startDate)?.getTime(),
                    endDate: new Date(empDate?.endDate)?.getTime()
                }, res => {
                    if (res.statusCode === 200) {
                        setLoadder(false)
                        setEmpFlag(false)
                        notificationToast("success", "Succesfull", "Attendance Data Added")
                        // setEmpDate({startDate: null, endDate: null})
                    }
                }))
            }
            if (start === end) {
                setErrorMsg(true)
            }
        } else {
            validator?.current?.showMessages()
        }
    }

    const fileSubmit = () => {
        if (fileValidator?.current?.allValid()) {
            const data = {
                orgId: orgId,
                maxFileSizeLimit: convert.MBToBytes(allValues.maxFileSizeLimit),
                date: new Date(allValues?.date).getTime()
            }
            dispatch(getSettings(data))
            setFileFlag(false)
            notificationToast("success", "Successful", "Maximum file size limit updated")
        } else {
            fileValidator?.current?.showMessages()
        }
    }

    return (
        <React.Fragment>
            <div className="u_header-filters u_content-header">
                <h2>Company Settings</h2>
                <div className="u_mr-10">
                    <UPopup
                        params={{className: "u_tooltip"}}
                        desc={<span>View Activity Log</span>}
                    >
                        <div className="u_icon-rollover u_filters-icon u_cp"
                             onClick={() => setViewHistory({open: true})}>
                            <Icon.History fill={COLOR.u_icon_bg} size={18}/>
                        </div>
                    </UPopup>
                </div>
            </div>
            <UCustomScrollBar>
            <div
                className={`u_py-20 u_px-10 u_overflow-x-hidden ${!_C_CSG?.update ? "u_disable" : ""}`}>
                <div className="u_flex u_flex-wrap">
                    <div className="u_col-4 u_mb-20">
                        <div className="u_company-setting u_org-details u_bg-white">
                            <div className="u_setting-heading u_bb-light u_p-15 u_flex u_align-center u_content-between">
                                <h2>Maximum File Limit (MB)</h2>
                                    {fileFlag &&
                                <div className="u_flex">
                                    <button className={`u_setting-btn u_btn__blue`}
                                            onClick={fileSubmit}>Save
                                    </button>
                                    <button className={`u_setting-btn u_btn__white u_ml-10`}
                                                onClick={() => {
                                                setFileFlag(false)
                                                setAllValues({...allValuesCopy})
                                            }}>Cancel
                                    </button>
                                </div>}
                            </div>
                            <div className="u_p-15">
                                <UInput className="u_mb-20" label="Attachment Size Limit (MB)"
                                        hasError={fileValidator?.current?.message("maxFileSizeLimit", allValues?.maxFileSizeLimit, "required")}>
                                    <input
                                        min={0}
                                        type="number"
                                        onWheelCapture={e => e.target.blur()}
                                        name="maxFileSizeLimit"
                                        placeholder=" "
                                        className="u_login-input"
                                        value={allValues?.maxFileSizeLimit}
                                        onChange={handle.change}
                                        onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                        autoComplete="off"
                                    />
                                </UInput>
                            </div>
                            {/* <div className="u_p-15 u_flex u_align-center u_content-end">
                                {fileFlag &&
                                <div className="u_flex">
                                    <button className={`u_setting-btn u_btn__blue`}
                                            onClick={fileSubmit}>Save
                                    </button>
                                    <button className={`u_setting-btn u_btn__white u_ml-10`}
                                            onClick={() => {
                                                setFileFlag(false)
                                                setAllValues({...allValuesCopy})
                                            }}>Cancel
                                    </button>
                                </div>}
                            </div> */}
                        </div>
                    </div>

                    <div className="u_col-4 u_mb-20">
                        <div className="u_company-setting u_org-details u_bg-white">

                            <div className={`u_setting-heading u_bb-light u_p-15 u_flex u_align-center u_content-between`}>
                                <h2>Company Start Date</h2>
                                {flag &&
                                <div className="u_flex">
                                    <button className={`u_setting-btn u_btn__blue`}
                                            onClick={onSubmit}>Save
                                    </button>
                                    <button className={`u_setting-btn u_btn__white u_ml-10`}
                                            onClick={() => {
                                                setFlag(false)
                                                setAllValues({...allValuesCopy})
                                            }}>Cancel
                                    </button>
                                </div>}
                            </div>  
                            <div className="u_pt-15 u_px-15">
                                <UInput label="Start Date" datepicker selectDate={new Date(allValues?.date)}>
                                    <UDatePicker
                                        selected={new Date(allValues?.date)}
                                        onChange={(e) => handle.handleChange(e, 'date')}
                                        showDisabledMonthNavigation
                                        name="date"
                                        dateFormat="dd/MM/yyyy"
                                        popperPlacement="bottom-start"
                                    />
                                </UInput>
                            </div>
                            {/* <div className="u_p-15 u_flex u_align-center u_content-end">
                                {
                                    flag &&
                                    <div className="u_flex">
                                        <button className={`u_setting-btn u_btn__blue`}
                                                onClick={onSubmit}>Save
                                        </button>
                                        <button className={`u_setting-btn u_btn__white u_ml-10`}
                                                onClick={() => {
                                                    setFlag(false)
                                                    setAllValues({...allValuesCopy})
                                                }}>Cancel
                                        </button>
                                    </div>
                                }
                            </div> */}
                        </div>
                    </div>

                    <div className="u_col-4 u_mb-20">
                        <div className="u_company-setting u_org-details u_bg-white">
                            <div className={`u_setting-heading u_bb-light u_p-15 u_flex u_align-center u_content-between`}>
                                <h2>Default Attendance Entry For Employees</h2>
                                {empFlag &&
                                <div className="u_flex">
                                    <button className={`u_setting-btn u_btn__blue`}
                                            onClick={empSubmit}>Save
                                    </button>
                                    <button className={`u_setting-btn u_btn__white u_ml-10`} onClick={() => {
                                        setEmpDate(null);
                                        setEmpFlag(false);
                                        setErrorMsg(false)
                                    }}>Cancel
                                    </button>
                                    </div>}
                            </div>
                            <div className="u_block u_relative">
                                <React.Fragment>
                                    <div className="u_flex u_pt-15 u_px-5">
                                        <div className="u_col-6">
                                            <UInput label="Start Date" datepicker
                                                    selectDate={empDate?.startDate ? new Date(empDate?.startDate) : null}
                                                    hasError={validator?.current?.message("text", empDate?.startDate, "required")}>
                                                <UDatePicker
                                                    minDate={new Date(allValues?.date)}
                                                    maxDate={new Date()}
                                                    selected={empDate?.startDate ? new Date(empDate?.startDate) : null}
                                                    onChange={(e) => handle.empChange(e, 'startDate')}
                                                    showDisabledMonthNavigation
                                                    name="startDate"
                                                    dateFormat="dd/MM/yyyy"
                                                    popperPlacement="bottom-end"
                                                />
                                            </UInput>
                                        </div>
                                        <div className="u_col-6">
                                            <UInput label="End Date" datepicker
                                                    selectDate={empDate?.endDate ? new Date(empDate?.endDate) : null}
                                                    hasError={validator?.current?.message("text", empDate?.endDate, "required")}>
                                                <UDatePicker
                                                    maxDate={new Date()}
                                                    selected={empDate?.endDate ? new Date(empDate?.endDate) : null}
                                                    onChange={(e) => handle.empChange(e, 'endDate')}
                                                    minDate={empDate?.startDate}
                                                    showDisabledMonthNavigation
                                                    name="endDate"
                                                    dateFormat="dd/MM/yyyy"
                                                    popperPlacement="bottom-end"
                                                />
                                            </UInput>
                                        </div>
                                    </div>
                                    {errorMsg &&
                                    <span className="u_ml-15 u_error">Please add different end date.</span>}
                                </React.Fragment>
                                {
                                    loadder && <div className="u_btn-loader"><Icon.Preloader/></div>
                                }
                            </div>
                            {/* <div className="u_p-15 u_flex u_align-center u_content-end">
                                {empFlag &&
                                <div className="u_flex">
                                    <button className={`u_setting-btn u_btn__blue`}
                                            onClick={empSubmit}>Save
                                    </button>
                                    <button className={`u_setting-btn u_btn__white u_ml-10`} onClick={() => {
                                        setEmpDate(null);
                                        setEmpFlag(false);
                                        setErrorMsg(false)
                                    }}>Cancel
                                    </button>
                                </div>
                                }
                            </div> */}
                        </div>
                    </div>

                        <div className="u_col-4 u_mb-20">
                            <ChangePassword />
                        </div>
                    </div>

                    {/* Account & Sales Manager Section */}
                    <div className="u_mb-20 u_ml-10">
                        <AccountSalesManager />
                    </div>

                    {/* Company Contact Section */}
                    <div className="u_mb-20 u_ml-10">
                        <CompanyContact />
                    </div>

                    {/* Billing correspondence Section */}
                     <div className="u_pb-30 u_mb-20 u_ml-10">
                        <BillingCorrespondence />
                    </div>

                </div>
            </UCustomScrollBar>
            {
                viewHistory.open && <SettingsHistory open={viewHistory?.open} onClose={() => {
                    setViewHistory({ open: false })
                }} />
            }

        </React.Fragment>
    );
};

export default OrganizationSettings;
