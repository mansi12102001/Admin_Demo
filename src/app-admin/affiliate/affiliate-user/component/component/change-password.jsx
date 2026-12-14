import React, {useRef, useState} from 'react';
import UInput from "ubs-framework/v2/UInput";
import {useDispatch} from "react-redux";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {isMobileDevice} from "ubs-framework/v2/common/function";
import UButton from "ubs-framework/v2/UButton";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import * as Icon from 'ubs-icons';
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "../../../../../common/constant";
import {adminUpdatePassword} from "../../../../../store/action/affiliate";

const ChangePassword = React.memo((props) => {
    const dispatch = useDispatch()
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    const [loader, setLoader] = useState(false);
    const [flag, setFlag] = useState(true);
    const [hide, setHide] = useState(false);
    const [passwordEye, setPasswordEye] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [disabledBtn, setDisabledBtn] = useState(false);
    const [resetDetail, setResetDetail] = useState({
        newPassword: "",
        password: "",
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const path = location.pathname.split('/')
        setDisabledBtn(true)
        if (validator?.current?.allValid()) {
            if (resetDetail.newPassword === resetDetail.password) {
                delete resetDetail.newPassword
                resetDetail.user = path[3]
                dispatch(adminUpdatePassword(resetDetail, res => {
                    setDisabledBtn(false)
                    if (res.statusCode == 200) {
                        setFlag(!flag)
                        props?.close()
                    }
                }));
            } else {
                setDisabledBtn(false)
                setErrorMsg("Password and confirm password does not match!!");
            }
        } else {
            setDisabledBtn(false)
            validator?.current?.showMessages();
        }
    }

    const inputEvent = (e) => {
        let {name, value} = e.target;
        value = value.replace(/^\s+/g, '').trim()
        setResetDetail((val) => {
            return {...val, [name]: value}
        })
    }

    const onKeyUp = e => {
        if (e.key === "Enter") {
            handleSubmit(e)
        }
    }
    return (
        <React.Fragment>
            <UModal
                open={true}
                header={<h4>Change Password</h4>}
                onClose={() => props?.close()}
                maxWidth={500}
            >
                <div className="u_p-20">
                    <div className="u_row">
                        <div className="u_col-12 u_mb-15">
                            <UInput label="New Password" password asterisk hasError={validator?.current?.message("newPassword", resetDetail?.newPassword, "required")}>
                                <input onKeyUp={onKeyUp} value={resetDetail.newPassword} onChange={inputEvent} autoComplete="off" name="newPassword" placeholder=" "
                                       type={`${hide ? "text" : "password"}`} className="u_login-input"/>
                                <div className="u_input-note u_ib">
                                    <UPopup params={{className: "u_tooltip u_tooltip-full", disabled: isMobileDevice()}}
                                            desc={<span>{!hide ? "Show Password" : "Hide Password"} </span>}>
                                        <span className="u_icon-rollover u_cp u_flex" onClick={() => setHide(!hide)}>{!hide ?
                                            <Icon.HideEye size={16} fill={COLOR.u_icon_bg}/> :
                                            <Icon.Eye size={16} fill={COLOR.u_icon_bg}/>}
                                        </span>
                                    </UPopup>
                                </div>
                            </UInput>
                        </div>

                        <div className="u_col-12 u_mb-15">
                            <UInput label="Confirm Password" password asterisk hasError={validator?.current?.message("Confirm Password", resetDetail?.password, "required")}>
                                <input onKeyUp={onKeyUp} value={resetDetail.password} onChange={inputEvent} autoComplete="off" name="password"
                                       type={`${passwordEye ? "text" : "password"}`} placeholder=" " className="u_login-input"/>
                                <div className="u_input-note u_ib">
                                    <UPopup params={{className: "u_tooltip u_tooltip-full", disabled: isMobileDevice()}}
                                            desc={<span>{!passwordEye ? "Show Password" : "Hide Password"} </span>}>
                                        <span className="u_icon-rollover u_cp u_flex"
                                              onClick={() => setPasswordEye(!passwordEye)}>{!passwordEye ?
                                            <Icon.HideEye size={16} fill={COLOR.u_icon_bg}/> :
                                            <Icon.Eye size={16} fill={COLOR.u_icon_bg}/>}</span>
                                    </UPopup>
                                </div>
                            </UInput>
                        </div>

                        {errorMsg.length !== 0 && <div className="u_col-12">
                            <p className="u_error_message u_mb-15">{errorMsg}</p>
                        </div>}
                    </div>
                </div>

                <div className="u_modal-buttons">
                    <UButton variant="white" type="cancel" cn="u_text-c" onClick={() => props?.close()}/>
                    <div className="u_relative">
                        <button className={`u_btn u_btn__smallBtn u_btn__blue  ${loader ? 'u_btn__loading' : ''}`}
                                onClick={handleSubmit}>Save
                        </button>
                        {loader &&
                        <div className="u_btn-loader"><Icon.Preloader size={46} color1="#FFFFFF" color2="#FFFFFF"/>
                        </div>}
                    </div>
                </div>
            </UModal>
        </React.Fragment>
    );
});

export default ChangePassword;
