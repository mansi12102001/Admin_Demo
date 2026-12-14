import React, {useRef, useState} from 'react';
import UInput from "ubs-framework/v2/UInput";
import UPopup from "ubs-framework/v2/UPopup";
import {checkLowercase, checkMinLength, checkNumeric, checkSpecialCharacter, checkUppercase, isMobileDevice, notificationToast} from "ubs-framework/v2/common/function";
import {COLOR, REGEX} from "../../../../../../../common/constant";
import Validator from "simple-react-validator";
import {useDispatch} from "react-redux";
import {useParams} from "react-router-dom";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import {changeOrgPassword} from "../../../../../../../store/action/organization";
import * as Icon from 'ubs-icons';

const ChangePassword = React.memo((props) => {
    let {orgId} = useParams()
    const dispatch = useDispatch();
    const [resetDetail, setResetDetail] = useState({newPassword: "", password: ""});
    const [hide, setHide] = useState(false);
    const [passwordEye, setPasswordEye] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [disabledBtn, setDisabledBtn] = useState(false);
    const [flag, setFlag] = useState(false);
    const forceUpdate = useForceUpdate();

    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate},
        validators: {
            uppercase: {  // name the rule
                message: 'Please use uppercase.',
                rule: (val, params, validator) => {
                    return validator.helpers.testRegex(val, REGEX.upperCase) && params.indexOf(val) === -1
                },
            },
            lowercase: {  // name the rule
                message: 'Please use lowercase.',
                rule: (val, params, validator) => {
                    return validator.helpers.testRegex(val, REGEX.lowerCase) && params.indexOf(val) === -1
                },
            },
            specialcase: {  // name the rule
                message: 'Please use one special character.',
                rule: (val, params, validator) => {
                    return validator.helpers.testRegex(val, REGEX.specialChar) && params.indexOf(val) === -1
                },
            },
            number: {  // name the rule
                message: 'Please use one number.',
                rule: (val, params, validator) => {
                    return validator.helpers.testRegex(val, REGEX.number) && params.indexOf(val) === -1
                },
            },
        }
    }));
    const inputEvent = (e) => {
        let {name, value} = e.target;
        value = value.replace(/^\s+/g, '').trim()
        setResetDetail((val) => {
            return {...val, [name]: value}
        })
        setFlag(true)
    }

    const handleReset = (e) => {
        setResetDetail({newPassword: "", password: ""})
        validator?.current?.hideMessages();
        setErrorMsg("")
        setFlag(false)
        setPasswordEye(false)
        setHide(false)
        setDisabledBtn(false)
    }
    const handleSubmit = (e) => {
        e.preventDefault();
        setDisabledBtn(true)
        if (validator?.current?.allValid()) {
            if (resetDetail.newPassword === resetDetail.password) {
                const data = {orgId, password: resetDetail.password}
                dispatch(changeOrgPassword(data, res => {
                    setDisabledBtn(false)
                    if (res.statusCode === 200) {
                        notificationToast("success", "Updated", "Password updated Successfully");
                        handleReset()
                    } else if (res.statusCode === 400 || res.statusCode === 404) setErrorMsg(res?.message);
                     else if (res.statusCode === 500) setErrorMsg(res?.message);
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
    const onKeyUp = e => {
        if (e.key === "Enter") handleSubmit(e)
    }

    return (
        <React.Fragment>
            <div className="u_company-setting u_org-details u_bg-white">
                <div className="u_setting-heading u_bb-light u_p-15 u_flex u_align-center u_content-between">
    <h2>Change Owner's Password</h2>
    {flag &&
    <div className="u_flex">
        <button className={`u_setting-btn u_btn__blue`} onClick={handleSubmit} disabled={disabledBtn}>Save</button>
        <button className={`u_setting-btn u_btn__white u_ml-10`} onClick={handleReset}>Cancel</button>
    </div>}
</div>
                <div className="u_p-15">
                    <UInput label="New Password" password asterisk
                            hasError={validator?.current?.message("newPassword", resetDetail?.newPassword, "required|min:8|uppercase|lowercase|specialcase|number")}>
                        <input onKeyUp={onKeyUp} value={resetDetail.newPassword} onChange={inputEvent} autoComplete="off" name="newPassword" placeholder=" "
                               type={`${hide ? "text" : "password"}`} className="u_login-input"/>
                        <div className="u_input-note u_ib">
                            <UPopup params={{className: "u_tooltip u_tooltip-full", disabled: isMobileDevice()}} desc={<span>{!hide ? "Show Password" : "Hide Password"} </span>}>

                                <span className="u_icon-rollover u_cp u_flex" onClick={() => setHide(!hide)}>{!hide ?
                                    <Icon.HideEye size={16} fill={COLOR.u_icon_bg}/> :
                                    <Icon.Eye size={16} fill={COLOR.u_icon_bg}/>}
                                </span>
                            </UPopup>
                        </div>
                    </UInput>
                </div>
                <div className="u_p-15">
                    <UInput label="Confirm Password" password asterisk
                            hasError={validator?.current?.message("Confirm Password", resetDetail?.password, "required|min:8|uppercase|lowercase|specialcase|number")}>
                        <input onKeyUp={onKeyUp} value={resetDetail.password} onChange={inputEvent} autoComplete="off" name="password" type={`${passwordEye ? "text" : "password"}`}
                               placeholder=" " className="u_login-input"/>
                        <div className="u_input-note u_ib">
                            <UPopup params={{className: "u_tooltip u_tooltip-full", disabled: isMobileDevice()}}
                                    desc={<span>{!passwordEye ? "Show Password" : "Hide Password"} </span>}>
                                <span className="u_icon-rollover u_cp u_flex" onClick={() => setPasswordEye(!passwordEye)}>{!passwordEye ?
                                    <Icon.HideEye size={16} fill={COLOR.u_icon_bg}/> :
                                    <Icon.Eye size={16} fill={COLOR.u_icon_bg}/>}</span>
                            </UPopup>
                        </div>
                    </UInput>
                </div>
                <div className="u_p-15">
                    <div className={`u_reset-content ${errorMsg ? 'u_mb-0' : 'u_mb-10'}`}>
                        <ul className="u_flex u_flex-wrap">
                            <li style={{color: `${checkMinLength(resetDetail.newPassword, 8) ? '#60B158' : '#8F95A6'}`}}>
                                <Icon.DoubleTick size={16} className="u_mr-10 u_ib u_align-middle"
                                                 fill={`${checkMinLength(resetDetail.newPassword, 8) ? '#60B158' : '#8F95A6'} `}/>Minimum
                                8 Characters
                            </li>
                            <li style={{color: `${checkUppercase(resetDetail.newPassword) ? '#60B158' : '#8F95A6'} `}}>
                                <Icon.DoubleTick size={16} className="u_mr-10 u_ib u_align-middle"
                                                 fill={`${checkUppercase(resetDetail.newPassword) ? '#60B158' : '#8F95A6'} `}/>Uppercase
                            </li>
                            <li style={{color: `${checkLowercase(resetDetail.newPassword) ? '#60B158' : '#8F95A6'} `}}>
                                <Icon.DoubleTick size={16} className="u_mr-10 u_ib u_align-middle"
                                                 fill={`${checkLowercase(resetDetail.newPassword) ? '#60B158' : '#8F95A6'} `}/>Lowercase
                            </li>
                            <li style={{color: `${checkNumeric(resetDetail.newPassword) ? '#60B158' : '#8F95A6'} `}}>
                                <Icon.DoubleTick size={16} className="u_mr-10 u_ib u_align-middle"
                                                 fill={`${checkNumeric(resetDetail.newPassword) ? '#60B158' : '#8F95A6'} `}/>1
                                Numeric Number
                            </li>
                            <li style={{color: `${checkSpecialCharacter(resetDetail.newPassword) ? '#60B158' : '#8F95A6'} `}}>
                                <Icon.DoubleTick size={16} className="u_mr-10 u_ib u_align-middle"
                                                 fill={`${checkSpecialCharacter(resetDetail.newPassword) ? '#60B158' : '#8F95A6'} `}/>1
                                Special Character
                            </li>
                        </ul>
                    </div>
                </div>
                {errorMsg.length !== 0 && <div className="u_p-15"><p className="u_error_message u_mb-15">{errorMsg}</p></div>}
                {/* <div className="u_p-15 u_flex u_align-center u_content-end">
                    {flag &&
                    <div className="u_flex">
                        <button className={`u_setting-btn u_btn__blue`} onClick={handleSubmit} disabled={disabledBtn}>Save</button>
                        <button className={`u_setting-btn u_btn__white u_ml-10`} onClick={handleReset}>Cancel</button>
                    </div>}
                </div> */}
            </div>
        </React.Fragment>
    );
});

export default ChangePassword;
