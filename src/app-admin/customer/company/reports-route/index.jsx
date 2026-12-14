/**
 * set sub-reports page here
 */
import React from 'react';
import {Route, Switch, useRouteMatch} from "react-router-dom"
import {useSelector} from "react-redux";

import Error403 from "../../../../common/components/errorPage/error403";
import Reportslayout from "../company-details/layout/reports-layout";
import ProductEmployees from "../company-details/components/product-employees";
import CompanyStorage from "../company-details/components/storage";
import AttritionList from "../../attrition/attrition-list";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const ReportsRoute = () => {
    const _UR = useSelector((e) => e.auth.uacRole)
    const {path, url} = useRouteMatch()
    const _R_ES = useUAC("reports", "companyemployeeWiseStorage")
    const _C_CBR = useUAC("reports", "companybillingReport")
    const _C_PU = useUAC("reports", "companyproductWiseUser")

    return (
        <React.Fragment>
            <Reportslayout>
                <Switch>
                    <Route path={`${path}/product-wise-user`} component={_C_PU.read ? ProductEmployees : Error403} exact/>

                    <Route path={`${path}/billing-report`} component={_C_CBR?.read ? AttritionList : Error403} exact/>

                    <Route path={`${path}/storage`}
                           component={_R_ES?.read ? CompanyStorage : Error403}
                           exact/>
                </Switch>
            </Reportslayout>
        </React.Fragment>
    );
};
export default ReportsRoute;
