import React, {useEffect} from "react";
import './index.scss'
import AppAdmin from "./app-admin";
import UToast from "ubs-framework/v2/UToast";
import UForceLogout from "ubs-framework/v2/UForceLogout";
import FilePreview from "./common/components/file-preview";
import {useDispatch, useSelector} from "react-redux";
import UErrorPage from "ubs-framework/v2/UErrorPages/UErrorPage";
import {eraseCookie} from "ubs-framework/v2/common/function";
import {useHistory} from "react-router-dom";
import {UFrameworkProvider} from "ubs-framework/v2/context";


const App = () => {
    const _FILES = useSelector(e => e.admin.files);
    const _ERROR = useSelector(e => e.auth.error);
    const dispatch = useDispatch();
    const history = useHistory();
    const _UR = useSelector((e) => e.auth.uacRole);
    const isIpRestricted = _ERROR?.statusCode === 412;

    const Logout = () => {
        eraseCookie("ubs_token");
        eraseCookie("user_email");
        dispatch({type: "LOGOUT"})
        const accountUrl = process.env.REACT_APP_ACCOUNT_MODULE_URL;
        window.location.href = `${accountUrl}/login`;
    };

    const uac = {
        primaryUac: _UR,
    };

    useEffect(() => {
        if (process.env.NODE_ENV !== 'production') {
            const iframe = document.getElementsByTagName('iframe')[0]
            if (iframe?.classList?.length === 0) iframe.style.display = 'none !important'
        }
    }, [])

    return (
        <UFrameworkProvider value={{ S3_BASE_URL: '',uac }}>
        <React.Fragment>
            {isIpRestricted ? (
                <UErrorPage
                    title="Oops! Something Went Wrong!"
                    description={_ERROR?.message}
                    module="admin"
                    onLogout={Logout}
                />
            ) : (
                <>
                    <AppAdmin />
                    <UToast />
                    <UForceLogout />
                    {_FILES?.files && <FilePreview />}
                </>
            )}
        </React.Fragment>
        </UFrameworkProvider>
    )
}
export default App
