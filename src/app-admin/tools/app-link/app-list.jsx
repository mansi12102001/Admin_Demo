import React, {useEffect, useState} from 'react';
import Header from "../../../common/components/header";
import SubHeader from "../../../common/components/sub-header";
import UInput from "ubs-framework/v2/UInput";
import {buildInfoService} from "../../../store/service";
import {notificationToast} from "ubs-framework/v2/common/function";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const AppList = () => {
    const _T_AL = useUAC("tools", "appLink")
    const [state, setState] = useState({
        desktopWindows32: {name: '', link: ''},
        desktopWindows64: {name: '', link: ''},
        desktopMac: {name: '', link: ''},
        desktopLinux: {name: '', link: ''},

        androidChat: {name: '', link: ''},
        androidPMS: {name: '', link: ''},
        androidHRMS: {name: '', link: ''},

        iosChat: {name: '', link: ''},
        iosPMS: {name: '', link: ''},
        iosHRMS: {name: '', link: ''}
    });
    const [original, setOriginal] = useState([{}]);

    const cancelChange = () => {
        let a = JSON.parse(JSON.stringify(original))
        setState({...a})
    }
    const handleChange = (key, name, value) => {
        const data = {...state}
        data[key][name] = value
        setState({...data})
    }
    const getBuildInfo = () => {
        buildInfoService.read('').then(response => {
            if (Object.keys(response).length !== 0) {
                setOriginal(JSON.parse(JSON.stringify(response)))
                setState(response)
            }
        })
    }
    const updateBuildInfo = () => {
        buildInfoService.update(state).then(response => {
            if (response) {
                notificationToast("success", "Updated", "Applink updated!")
            }
        })
    }
    useEffect(() => {
        getBuildInfo()
    }, [])
    return (
        <React.Fragment>
            <Header text={"App Link"}/>
            <div className="u_layout-list">
                <div className="u_header-filters">
                    <SubHeader text="App Link"/>
                    {_T_AL?.update && <div className="u_content-header">
                        <div className='u_flex'>
                            <button className="u_btn u_btn__white u_btn__smallBtn" onClick={() => cancelChange()}>Cancel
                            </button>
                            <button className="u_btn u_btn__blue u_btn__smallBtn u_ml-10" onClick={() => updateBuildInfo()}>Update
                            </button>
                        </div>
                    </div>}
                </div>
                <div className="u_app u_overflow-auto">

                    <div className="u_app-details">
                        <div className="u_app-heading u_bb-light u_p-10">
                            <h2 className="u_pl-10">Superworks Desktop app</h2>
                        </div>
                        <div className={`u_p-20 ${_T_AL?.update ? "" : "u_disable"}`}>
                            <div className="u_row">
                                <CommonInput value={state} obj={'trackWindows32'} name={'name'}
                                             label={'Windows 32 Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'trackWindows32'} name={'link'}
                                             label={'Windows 32 Link'}
                                             onChange={handleChange}/>
                            </div>
                            <div className="u_row">
                                <CommonInput value={state} obj={'trackWindows64'} name={'name'}
                                             label={'Windows 64 Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'trackWindows64'} name={'link'}
                                             label={'Windows 64 Link'}
                                             onChange={handleChange}/>
                            </div>
                            <div className="u_row">
                                <CommonInput value={state} obj={'trackMac'} name={'name'} label={'Mac Silicon Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'trackMac'} name={'link'} label={'Mac Silicon Link'}
                                             onChange={handleChange}/>
                            </div>
                            <div className="u_row">
                                <CommonInput value={state} obj={'trackMacIntel'} name={'name'} label={'Mac Intel Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'trackMacIntel'} name={'link'} label={'Mac Intel Link'}
                                             onChange={handleChange}/>
                            </div>
                            <div className="u_row">
                                <CommonInput value={state} obj={'trackLinux'} name={'name'} label={'Linux Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'trackLinux'} name={'link'} label={'Linux Link'}
                                             onChange={handleChange}/>
                            </div>
                        </div>
                    </div>

                    <div className="u_app-details">
                        <div className="u_app-heading u_bb-light u_p-10">
                            <h2 className="u_pl-10">Android</h2>
                        </div>
                        <div className={`u_p-20 ${_T_AL?.update ? "" : "u_disable"}`}>
                            <div className="u_row">
                                <CommonInput value={state} obj={'androidChat'} name={'name'} label={'Chat Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'androidChat'} name={'link'} label={'Chat Link'}
                                             onChange={handleChange}/>
                            </div>
                            <div className="u_row">
                                <CommonInput value={state} obj={'androidPMS'} name={'name'} label={'PMS Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'androidPMS'} name={'link'} label={'PMS Link'}
                                             onChange={handleChange}/>
                            </div>
                            <div className="u_row">
                                <CommonInput value={state} obj={'androidHRMS'} name={'name'} label={'HRMS Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'androidHRMS'} name={'link'} label={'HRMS Link'}
                                             onChange={handleChange}/>
                            </div>
                        </div>
                    </div>
                    <div className="u_app-details">
                        <div className="u_app-heading u_bb-light u_p-10">
                            <h2 className="u_pl-10">IOS</h2>
                        </div>
                        <div className={`u_p-20 ${_T_AL?.update ? "" : "u_disable"}`}>
                            <div className="u_row">
                                <CommonInput value={state} obj={'iosChat'} name={'name'} label={'Chat Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'iosChat'} name={'link'} label={'Chat Link'}
                                             onChange={handleChange}/>
                            </div>
                            <div className="u_row">
                                <CommonInput value={state} obj={'iosPMS'} name={'name'} label={'PMS Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'iosPMS'} name={'link'} label={'PMS Link'}
                                             onChange={handleChange}/>
                            </div>
                            <div className="u_row">
                                <CommonInput value={state} obj={'iosHRMS'} name={'name'} label={'HRMS Name'}
                                             onChange={handleChange}/>
                                <CommonInput value={state} obj={'iosHRMS'} name={'link'} label={'HRMS Link'}
                                             onChange={handleChange}/>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </React.Fragment>
    );
};

export default AppList;

const CommonInput = React.memo((props) => {
    return (
        <React.Fragment>
            {props?.value[props?.obj] && <UInput className="u_mb-20 u_col-3" label={props?.label}
                     hasError={false}>
                <input type={'text'} value={props?.value[props?.obj][props?.name] || ""}
                       onChange={(e) => props?.onChange(props?.obj, props?.name, e.target.value)}
                       placeholder=" "/>
            </UInput>}
        </React.Fragment>
    );
});
