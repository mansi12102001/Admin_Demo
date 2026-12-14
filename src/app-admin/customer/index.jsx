
import React from 'react';
import OrganizationsList from "./company/company-list";
import Error403 from "../../common/components/errorPage/error403";
// import CompanyRoute from "./company/company-route";
import UserList from "./users/user-list";
import userInnerRoute from "./users/user-inner-route";
import InquiryDetailList from "./inquiry/inquiry-list";
import {Route, Switch, useRouteMatch} from "react-router-dom";
import {useSelector} from "react-redux";
import AttritionList from "./attrition/attrition-list";
import CompanyDetailsTab from "./company";

const Customer = () => {
    const {path} = useRouteMatch()
    const _UR = useSelector((e) => e.auth.uacRole);
    return (
        <Switch>
            <Route component={_UR?.companyList?.modules?.companyList?.action?.read?.value ? OrganizationsList : Error403} path={`${path}/company`} exact/>
            <Route component={_UR && _UR?.employeeList?.modules?.users?.action?.read?.value ? UserList : Error403} path={`${path}/employee`} exact/>
            <Route component={userInnerRoute} path={`${path}/employee/:userId`}/>
            <Route component={_UR?.companyInquiry?.modules?.inquiryList?.action?.read?.value ? InquiryDetailList : Error403} path={`${path}/inquiry`}/>
            <Route component={true ? AttritionList : Error403} path={`${path}/billing-report`}/>
            <Route component={CompanyDetailsTab} path={`${path}/:orgId`}/>
        </Switch>
    );
};

export default Customer;