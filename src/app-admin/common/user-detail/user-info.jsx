import React, {useEffect, useRef} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import * as Icon from 'ubs-icons';
import {useHistory} from "react-router-dom";
import UAvatar from "ubs-framework/v2/UAvatar";
import {eraseCookie} from "ubs-framework/v2/common/function";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "../../../common/constant";

function UserInfo(props) {
    const history = useHistory();

    const dispatch = useDispatch()
    const _UD = useSelector(e => e.auth.userDetail);
    const popupRef = useRef(null)

    useEffect(() => {
        document.addEventListener('keydown', handleESCKey);
        return () => document.removeEventListener('keydown', handleESCKey);
    }, []);
    const close = () => {
        if (popupRef.current) popupRef.current.close();
        props.close()
    };
    const handleESCKey = e => {
        if (e.key === 'Escape') close();
    };
    const Logout = () => {
        eraseCookie("ubs_token");
        eraseCookie("user_email");
        dispatch({type: "LOGOUT"})
        const accountUrl = process.env.REACT_APP_ACCOUNT_MODULE_URL;
        window.location.href = `${accountUrl}/login`;
    };

    const copyToClipboard = str => {
        if (popupRef.current) popupRef.current.close()
        const el = document.createElement('textarea');
        el.value = str;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
    };

    const closePopup = () => {
        if (popupRef.current) popupRef.current.close()
    }
    return (
        <React.Fragment>
            <div className="u_side">
                <div className="u_side-modal-overlay" onClick={() => close()}/>
                <div className="u_side-modal-userinfo u_animate u_slideInRight">
                    <div className=" u_h-full">
                        <div className="u_userinfo-sidebar">
                            <div className="u_userinfo-body">
                                <div className="u_header-bg">
                                    <div className="u_bg-image">
                                        <img src="/images/sidebar-header.jpg"
                                             alt="Chat BG"/></div>
                                    <UPopup params={{className: "u_tooltip u_tooltip-full"}}
                                            desc={<span>Close [Esc]</span>}>
                                        <div className="u_back-arrow u_close-popup" onClick={close}>
                                            <Icon.Close size={14} fill={COLOR.u_white}/></div>
                                    </UPopup>
                                </div>
                                <div className="u_header-info">
                                    {_UD?.email && <React.Fragment>
                                        <div className={`u_user-image`}>
                                            <UAvatar name={_UD.email}
                                                     width={80}/></div>

                                        <div className="u_user-designation">
                                            {_UD?.name && <div className="u_name-section">
                                                <p className="u_name-title u_one-line">{_UD?.name}</p>
                                            </div>}
                                        </div>

                                    </React.Fragment>}
                                </div>

                                <div className="u_header-details">
                                    {_UD?.email && <ul className="u_user-info">
                                        <li className="u_rollover-icon-text">
                                            <Icon.Mail size={18} fill={COLOR.u_blue}/>
                                            <p>{_UD.email}</p>

                                        </li>
                                    </ul>}
                                </div>
                            </div>
                            <div className="u_userinfo-footer">
                                <p className="u_logout-text" onClick={Logout}><Icon.PowerButton size={18} fill={COLOR.u_red}
                                                                                                className="u_mr-10"/> Logout</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

        </React.Fragment>
    );
}

UserInfo.propTypes = {};
export default UserInfo;
