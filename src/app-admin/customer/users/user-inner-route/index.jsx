/**
 * Set Sub-User Page Here
 */
import React from 'react';
import Header from "../../../../common/components/header";
import {Route, Switch, useRouteMatch} from "react-router-dom";
import EmployeeLayout from "../user-details/layout";
import UserView from "../user-details/user-view";
import Error403 from "../../../../common/components/errorPage/error403";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const userInnerRoute = () => {
    const {path, url} = useRouteMatch()
    const _E_ED = useUAC("employeeData", "employeeDetail")

    return (
        <React.Fragment>
            <Header text={`Employee`} button={true} history={"/employee"}/>
            <EmployeeLayout>
                <Switch>
                    <Route path={`${path}/details`}
                           component={_E_ED?.read ? UserView : Error403}
                           exact/>
                </Switch>
            </EmployeeLayout>
        </React.Fragment>
    );
};

export default userInnerRoute;
