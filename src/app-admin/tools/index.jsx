import React from 'react';
import {Route, Switch, useRouteMatch} from "react-router-dom";
import BankFormatList from "./bank-format";
import BankFormatDetails from "./bank-format/Bank-Details-Format";
import AppList from "./app-link/app-list";
import BankList from "./bank-list";
import videoURL from "./video-url";
import OtaDashboard from "./ota-dashboard";
import OtaAppPage from "./ota-dashboard/app-page";
import Error403 from "../../common/components/errorPage/error403";
import {useOtaAccess} from "./ota-dashboard/utils";

import useUAC from "ubs-framework/v2/hooks/useUAC";
const Tools = () => {
    const {path} = useRouteMatch()
    const _T_AL = useUAC("tools", "appLink")
    const _T_BF = useUAC("tools", "bankFormat")
    const _T_BL = useUAC("tools", "bankList")
    const _T_VU = useUAC("tools", "videoUrl")
    const _OD_READ = useOtaAccess().read
    return (
        <Switch>
            <Route path={`${path}/bank-format`} component={_T_BF?.read ? BankFormatList : Error403} exact/>
            <Route path={`${path}/bank-list`} component={_T_BL?.read ? BankList : Error403} exact/>
            <Route path={`${path}/add-bank`} component={_T_BF?.create ? BankFormatDetails : Error403} exact/>
            <Route path={`${path}/edit-bank/:id`} component={_T_BF?.update ? BankFormatDetails : Error403} exact/>
            <Route path={`${path}/app-link`} component={_T_AL?.read ? AppList : Error403} exact/>
            <Route path={`${path}/video-url`} component={_T_VU?.read ? videoURL : Error403} exact/>
            <Route path={`${path}/ota-dashboard`} component={_OD_READ ? OtaDashboard : Error403} exact/>
            <Route path={`${path}/ota-dashboard/:appId`} component={_OD_READ ? OtaAppPage : Error403} exact/>
        </Switch>
    );
};

export default Tools;
