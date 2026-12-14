import React, {useEffect, useRef, useState} from 'react';
import SideModal from "../../../common/components/side-modal";
import UInput from "ubs-framework/v2/UInput";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import {notificationToast, fixed} from "ubs-framework/v2/common/function";
import {useDispatch, useSelector} from "react-redux";
import {addVersionList, editVersionList, getVersionList} from "../../../store/action/release";
import {useParams} from "react-router-dom"

const AddReleaseComponent = (props) => {
    const dispatch = useDispatch()
    const forceUpdate = useForceUpdate();
    const {module} = useParams()
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const _VF = useSelector((e) => e.auth.versionFilter)
    const [createDetail, setCreateDetail] = useState({
        appName: module.toUpperCase(),
        status: 1,
        version: '',
        date: new Date().getTime(),
    });
    const [error, setError] = useState('');
    const inpEvent = (e) => {
        const {name, value} = e.target;
        setCreateDetail((val) => {
            return {...val, [name]: value}
        })
        setError("")
    }
    const inpDate = (e, name) => {
        setCreateDetail({...createDetail, [name]: new Date(e).getTime()});
    }
    useEffect(() => {
        if (props?.edit?._id) {
            let {edit} = props
            setCreateDetail({
                ...createDetail,
                version: fixed(edit?.versions, 1),
                date: new Date(edit?.date).getTime()
            })
        }
    }, []);
    const sendParams = () => {
        const params = {
            "appName": module?.toUpperCase(),
            "limit": _VF.limit,
            "currentPage": _VF.currentPage,
            status: _VF.status,
        }
        if (_VF?.search) {
            params["search"] = _VF?.search
            params["action"] = 'version'
        }
        dispatch(getVersionList(params, res => {
        }))
    }
    const SubmitRelease = () => {
        if (validator?.current?.allValid()) {
            if (props?.edit?._id) {
                dispatch(editVersionList({...createDetail, id: props?.edit?._id}, res => {
                    if (res?.statusCode === 200) {
                        notificationToast("success", "Updated", "Updated successfully!")
                        props?.onClose(false)
                        sendParams()
                    }
                    if (res?.statusCode === 400) {
                        setError(res?.message)
                    }
                }))
            } else {
                dispatch(addVersionList(createDetail, res => {
                    if (res?.statusCode === 200) {
                        notificationToast("success", "Added", "Added successfully!")
                        props?.onClose(false)
                        sendParams()
                    }
                    if (res?.statusCode === 400) {
                        setError(res?.message)
                    }
                }))
            }
        } else {
            validator?.current?.showMessages()
        }
    }
    return (
        <React.Fragment>
            <SideModal open={props?.openModal} onClose={() => props?.onClose(false)}
                       name={`${props?.edit ? 'Edit ' : 'Add '}` + module.toUpperCase() + " Version"} footer={
                <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">

                    <div className="u_col-2">
                        <button className={`u_btn u_btn__smallBtn u_btn__white`} onClick={() => {
                            props?.onClose(false)
                        }}>Cancel
                        </button>
                    </div>
                    <div className="u_col-2">
                        <button className={`u_btn u_btn__smallBtn u_btn__blue`} onClick={SubmitRelease}
                        >{`${props?.edit ? 'Update' : 'Save'}`}
                        </button>
                    </div>
                </div>}>
                {error && <p className="u_error_message u_pl-20 u_pt-10">{error}</p>}

                <div className={`u_row u_p-15`}>
                    <div className="u_col-6">
                        <UInput className="" label="Version" asterisk
                                hasError={validator?.current?.message("version", createDetail.version, "required")}>
                            <input type='text' onChange={inpEvent} value={createDetail.version}
                                   onInput={(e) => e.target.value = e.target.value.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1')}
                                   autoComplete='off'
                                   name='version'
                                   placeholder=" " className="u_login-input"/>
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput label="Start Date" datepicker selectDate={new Date(createDetail.date)}>
                            <UDatePicker
                                selected={new Date(createDetail.date)}
                                onChange={(e) => inpDate(e, 'date')}
                                showDisabledMonthNavigation
                                name="date"
                                dateFormat="dd/MM/yyyy"
                                popperPlacement="bottom-start"
                            />
                        </UInput>
                    </div>
                </div>
            </SideModal>
        </React.Fragment>
    );
};

export default AddReleaseComponent;
