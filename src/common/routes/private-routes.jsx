import React from "react";
import {checkCookie} from "ubs-framework/v2/common/function";
import {Route} from 'react-router-dom';

const ACCOUNT_LOGIN_URL = (process.env.REACT_APP_ACCOUNT_MODULE_URL) + "/login";

const RedirectToAccountLogin = () => {
    if (typeof window !== "undefined") window.location.href = ACCOUNT_LOGIN_URL;
    return null;
};

const PrivateRoute = ({component: Component, restricted, ...rest}) => {
    return (
        <Route {...rest} render={props => (
            checkCookie("ubs_token") ?
                <Component {...props} {...rest} />
                : <RedirectToAccountLogin/>)}/>
    );
};
export default PrivateRoute;
