/**
 * Set Main Page & Main Route Here
 */
import React, {Suspense, useEffect, useState} from 'react'
import {Redirect, Route, Switch, useHistory} from "react-router-dom";

import LeftSideMenu from "./common/left-sidemenu";
import {checkCookie, eraseCookie, getCookie} from "ubs-framework/v2/common/function";
import {useDispatch, useSelector} from "react-redux";
import {getUserDetail, loginSuccess} from "../store/action/auth";

import PrivateRoute from "../common/routes/private-routes";

import Config from "./config";
import Dashboard from "./dashboard";
import {getCountryInfo} from "../store/action/services";
import Billing from "./billing";
import Customer from "./customer";
import Tools from "./tools";
import Affiliate from "./affiliate";
import ShowRelease from "./release/show-release-detail";
import NewRelease from "./release/release-list";
import Error403 from "../common/components/errorPage/error403";
import Reports from "./reports";

const ACCOUNT_LOGIN_URL = (process.env.REACT_APP_ACCOUNT_MODULE_URL) + "/login";

const AppAdmin = () => {
    const history = useHistory();
    const dispatch = useDispatch()
    const [loader, setLoader] = useState(false);
    const _UR = useSelector((e) => e.auth.uacRole);
    useEffect(() => {
        if (checkCookie('ubs_token')) {
            dispatch(loginSuccess({token: getCookie('ubs_token')}))
            // user/me now returns the user profile AND uacRole in one call —
            // it dispatches SET_USER_INFO + UACROLE itself, replacing the
            // previous two-call boot (user/me + setting/uacrole).
            dispatch(getUserDetail())
            dispatch(getCountryInfo({}, res => {
            }))
        } else {
            window.location.href = ACCOUNT_LOGIN_URL;
        }

    }, [])

    useEffect(() => {
        if (_UR?.statusCode) {
            setLoader(_UR?.statusCode === 200)
        }
        if (_UR?.statusCode === 400 || _UR?.statusCode === 401) {
            eraseCookie("ubs_token")
            eraseCookie("user_email");
            window.location.href = ACCOUNT_LOGIN_URL;
        }
    }, [_UR]);

    return (
        <React.Fragment>
            <Suspense>
                <Switch>
                    {loader && <LeftSideMenu>
                        <PrivateRoute component={_UR?.dashboard?.view ? Dashboard : Error403} path="/dashboard" exact/>
                        <PrivateRoute component={Customer} path="/customer"/>
                        <PrivateRoute component={Billing} path="/billing"/>
                        <PrivateRoute component={Affiliate} path="/affiliate"/>
                        <PrivateRoute component={Tools} path="/tools"/>
                        <PrivateRoute component={Reports} path="/reports"/>
                        <PrivateRoute component={Config} path="/config"/>
                        <PrivateRoute component={_UR?.newRelease?.modules?.productReleases?.action?.read?.value ? NewRelease : Error403} path="/release/:module" exact/>
                        <PrivateRoute component={_UR?.newRelease?.modules?.productReleases?.action?.read?.value ? ShowRelease : Error403} path="/release/:module/:id" exact/>
                    </LeftSideMenu>}
                    <Route exact path="/"><Redirect to="/dashboard"/></Route>
                </Switch>
            </Suspense>
        </React.Fragment>
    )
}
export default AppAdmin
