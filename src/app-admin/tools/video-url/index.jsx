import React, {useEffect, useState} from 'react';
import Header from "../../../common/components/header";
import SubHeader from "../../../common/components/sub-header";
import UInput from "ubs-framework/v2/UInput";
import {useDispatch} from "react-redux";
import {useParams} from "react-router-dom";
import {getVideoURL, updateVideoURL} from "../../../store/action/banks";
import {notificationToast} from "ubs-framework/v2/common/function";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const videoURL = () => {
    const {orgId} = useParams();
    const dispatch = useDispatch();
    const _T_VU = useUAC("tools", "videoUrl")
    const [allValues, setAllValues] = useState({});
    useEffect(() => {
        dispatch(getVideoURL({orgId}, res => {
            setAllValues({
                ...allValues,
                hrms: res?.hrms?.link,
                pms: res?.pms?.link,
                chat: res?.chat?.link,
                survey: res?.survey?.link,
                recruit: res?.recruit?.link,
                payroll: res?.payroll?.link,
                assets: res?.assets?.link,
            })
        }))
    }, []);
    const inpEvent = (e,name) => {
        setAllValues({...allValues, [name]: e?.target?.value});
    }

    const cancelChange = () => {
        dispatch(getVideoURL({orgId}, res => {
            setAllValues({
                ...allValues,
                hrms: res?.hrms?.link,
                pms: res?.pms?.link,
                chat: res?.chat?.link,
                survey: res?.survey?.link,
                recruit: res?.recruit?.link,
                payroll: res?.payroll?.link,
                assets: res?.assets?.link,
            })
        }))
    }

    const updateURL = () => {
        const data = {
            orgId,
            hrms: {link: allValues?.hrms},
            pms: {link: allValues?.pms},
            chat: {link: allValues?.chat},
            survey: {link: allValues?.survey},
            recruit: {link: allValues?.recruit},
            payroll: {link: allValues?.payroll},
            assets: {link: allValues?.assets},
        }

        data.hrms.link = allValues?.hrms
        data.pms.link = allValues?.pms
        data.chat.link = allValues?.chat
        data.survey.link = allValues?.survey
        data.recruit.link = allValues?.recruit
        data.payroll.link = allValues?.payroll
        data.assets.link = allValues?.assets
        dispatch(updateVideoURL(data, res => {
            if (res) {
                notificationToast("success", "Updated", "Video URL updated!")
            }
        }))
    }

    return (
        <React.Fragment>
            <Header text={"Video URL"}/>
            <div className="u_layout-list">
                <div className="u_header-filters">
                    <SubHeader text="Video URL"/>
                   <div className="u_content-header">
                        {_T_VU?.update &&<div className='u_flex'>
                            <button className="u_btn u_btn__white u_btn__smallBtn" onClick={()=>cancelChange()}>Cancel
                            </button>
                            <button className="u_btn u_btn__blue u_btn__smallBtn u_ml-10"
                                    onClick={() => updateURL()}>Update
                            </button>
                        </div> }
                    </div>
                </div>
                <div className='u_app-details'>
                    <div className={`u_p-20 ${_T_VU?.update ? "" : "u_disable"}`}>
                        <div className="u_row">
                            <div className="u_input u_mb-20 u_col-3">
                                <UInput className="u_mb-20" label="Super HRMS URL"
                                        hasError={false}>
                                    <input
                                        value={allValues?.hrms}
                                        name="hrms"
                                        onChange={(e)=>inpEvent(e,'hrms')} placeholder=" "
                                        className="u_login-input"/>
                                </UInput>
                            </div>
                        </div>
                        <div className="u_row">
                            <div className="u_input u_mb-20 u_col-3">
                                <UInput className="u_mb-20" label="Super PMS URL"
                                        hasError={false}>
                                    <input
                                        value={allValues?.pms}
                                        name="pms"
                                        onChange={(e)=>inpEvent(e,'pms')} placeholder=" "
                                        className="u_login-input"/>
                                </UInput>
                            </div>
                        </div>
                        <div className="u_row">
                            <div className="u_input u_mb-20 u_col-3">
                                <UInput className="u_mb-20" label="Super Chat URL"
                                        hasError={false}>
                                    <input
                                        value={allValues?.chat}
                                        name="chat"
                                        onChange={(e)=>inpEvent(e,'chat')} placeholder=" "
                                        className="u_login-input"/>
                                </UInput>
                            </div>
                        </div>
                        <div className="u_row">
                            <div className="u_input u_mb-20 u_col-3">
                                <UInput className="u_mb-20" label="Super Survey URL"
                                        hasError={false}>
                                    <input
                                        value={allValues?.survey}
                                        name="survey"
                                        onChange={(e)=>inpEvent(e,'survey')} placeholder=" "
                                        className="u_login-input"/>
                                </UInput>
                            </div>
                        </div>
                        <div className="u_row">
                            <div className="u_input u_mb-20 u_col-3">
                                <UInput className="u_mb-20" label="Super Recruit URL"
                                        hasError={false}>
                                    <input
                                        value={allValues?.recruit}
                                        name="recruit"
                                        onChange={(e)=>inpEvent(e,'recruit')} placeholder=" "
                                        className="u_login-input"/>
                                </UInput>
                            </div>
                        </div>
                        <div className="u_row">
                            <div className="u_input u_mb-20 u_col-3">
                                <UInput className="u_mb-20" label="Super Payroll URL"
                                        hasError={false}>
                                    <input
                                        value={allValues?.payroll}
                                        name="payroll"
                                        onChange={(e)=>inpEvent(e,'payroll')} placeholder=" "
                                        className="u_login-input"/>
                                </UInput>
                            </div>
                        </div>
                        <div className="u_row">
                            <div className="u_input u_mb-20 u_col-3">
                                <UInput className="u_mb-20" label="Super Assets URL"
                                        hasError={false}>
                                    <input
                                        value={allValues?.assets}
                                        name="assets"
                                        onChange={(e)=>inpEvent(e,'assets')} placeholder=" "
                                        className="u_login-input"/>
                                </UInput>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </React.Fragment>
    );
};

export default videoURL;
