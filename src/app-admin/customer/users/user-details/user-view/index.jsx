/**
 * User Settings page
 */

import React, {useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import {useParams} from "react-router-dom"
import {getEmployeeDetail, getUserEdit} from "../../../../../store/action/users";
import Commonreadonly from "../../../company/company-details/components/company-details/commonreadonly";
import moment from "moment";
import UInput from "ubs-framework/v2/UInput";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {notificationToast, getName} from "ubs-framework/v2/common/function";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const UserView = () => {
    const _E_ED = useUAC("employeeData", "employeeDetail")
    const dispatch = useDispatch();
    let {userId} = useParams();
    const [userDetails, setUserDetails] = useState({})
    const [editDetail, setEditDetail] = useState({
        email: "",
        userId: ""
    });
    const [showBtn, setShowBtn] = useState(false);

    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    useEffect(() => {
        dispatch(getEmployeeDetail({userId}, res => {
            setUserDetails(res?.organizations?.result)
            setEditDetail({email: res?.organizations?.result?.email, userId: res?.organizations?.result?.userId})
        }))
    }, [])
    const inpEvent = (e) => {
        let {name, value} = e.target
        value = value.replace(/^\s+/g, '').trim()
        setEditDetail((val) => {
            return {...val, [name]: value}
        })
        setShowBtn(true)
    }
    const onSubmit = () => {
        if (userDetails?.email === editDetail?.email) setShowBtn(false)
        else if (validator?.current?.allValid()) {
            dispatch(getUserEdit({email: editDetail?.email, userId: editDetail?.userId}, res => {
                if (res?.statusCode === 200) {
                    notificationToast("success", "Updated", "Email updated successfully")
                    setEditDetail(() => {
                        return {...editDetail, email: editDetail?.email}
                    })
                    setShowBtn(false)
                }
            }))
        } else {
            validator?.current?.showMessages()
        }
    }
    return (
        <React.Fragment>

            <div className="u_overflow-x-hidden">

                <div className="u_header-filters u_content-header">
                    <h2>Employee Details</h2>
                    {showBtn && <div className="u_content-header">
                        <div className="u_flex">
                            <button className={`u_btn u_btn__smallBtn u_btn__blue`} onClick={onSubmit}>Save</button>
                            <button className={`u_btn u_btn__smallBtn u_btn__white u_ml-10`} onClick={() => {
                                setShowBtn(false), setEditDetail({...editDetail, email: userDetails?.email})
                            }}> Cancel
                            </button>
                        </div>
                    </div>}

                </div>

                <div className="u_m-20">

                    <div className="u_row u_m-5">
                        <Commonreadonly value={getName(userDetails)} label='Name'/>
                        <UInput className="u_col-4 u_mb-20" label='Email' hasError={validator?.current?.message("email", editDetail?.email, "required|email")}>
                            <input value={editDetail?.email} name='email' onChange={inpEvent} disabled={!_E_ED?.update}/>
                        </UInput>
                        <Commonreadonly value={userDetails?.phone ? userDetails?.phone : "-"} label='Phone Number'/>
                        <Commonreadonly value={userDetails?.userId} label='User ID'/>
                        <Commonreadonly value={userDetails?.activated ? "Active" : "Inactive"} label='Status'/>
                        <Commonreadonly value={userDetails?.lastActiveAt ? moment(userDetails?.lastActiveAt).format("DD/MM/YYYY hh:mm:ss A") : "-"} label={"Last Active Date"}/>
                        <Commonreadonly value={moment(userDetails?.createdAt).format("DD/MM/YYYY hh:mm:ss A")} label='Created Date'/>
                        <Commonreadonly value={userDetails?.country} label='Country'/>
                    </div>
                </div>
            </div>
        </React.Fragment>
    );
};
export default UserView;
