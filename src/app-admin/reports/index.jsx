import React, {useEffect} from 'react';
import Header from "../../common/components/header";
import {Route, Switch, useHistory, useRouteMatch} from "react-router-dom";
import ProjectionReport from "./projection-report";
import ReportLayout from "./report-layout";
import HeadCountReport from "./head-count-report";
import ActiveStatusReport from "./active-status-report";
import Error403 from "../../common/components/errorPage/error403";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import AttendanceStatusReport from "./attendance-status-report";
import MrrReport from "./mrr-report";
import ProductUsageReport from "./product-usage-report";
import CategoryMrrReport from "./category-mrr-report";
import CompanyMrrReport from "./company-mrr-report";
import ChurnedCompaniesReport from "./churned-companies-report";
import UpcomingBillingReport from "./upcoming-billing-report";
import BillingEmployeeCountReport from "./billing-employee-count";

const Report = () => {
    const {path, url} = useRouteMatch()
    const history = useHistory()
    const _R_AR = useUAC("reports", "dailyAttendanceOverview");
    const _R_PR = useUAC("reports", "revenueForecast");
    const _R_HR = useUAC("reports", "weeklyHeadCount");
    const _R_WAS = useUAC("reports", "weeklyAttendanceStatus");
    const _R_MRR = useUAC("reports", "mrrOverview");
    const _R_CMR = useUAC("reports", "categoryMrr");
    const _R_PWR = useUAC("reports", "productWiseCompaniesEmployees");
    const _R_BEC = useUAC("reports", "billingEmployeeCount");

    // Landing falls back to the first report the admin has access to (avoids 403 on /revenue-forecast).
    useEffect(() => {
        const url = location?.pathname?.split("/")
        if (url[2] !== undefined) return;
        const firstAccessible =
            _R_PR?.read ? 'revenue-forecast' :
            _R_MRR?.read ? 'mrr-overview' :
            _R_CMR?.read ? 'category-mrr-report' :
            _R_PWR?.read ? 'product-usage-report' :
            _R_HR?.read ? 'weekly-head-count' :
            _R_AR?.read ? 'daily-attendance-overview' :
            _R_WAS?.read ? 'weekly-attendance-status' :
            _R_BEC?.read ? 'billing-employee-count' :
            null;
        if (firstAccessible) history.push(`${path}/${firstAccessible}`)
    }, [location?.pathname, _R_PR?.read, _R_MRR?.read, _R_CMR?.read, _R_PWR?.read, _R_HR?.read, _R_AR?.read, _R_WAS?.read, _R_BEC?.read]);

    return (
        <React.Fragment>
            <Header text={`reports`}/>
            <ReportLayout>
                <Switch>
                    <Route path={`${path}/revenue-forecast`} component={_R_PR?.read ? ProjectionReport : Error403} exact />
                    <Route path={`${path}/weekly-head-count`} component={_R_HR?.read ? HeadCountReport : Error403} exact />
                    <Route path={`${path}/daily-attendance-overview`} component={_R_AR?.read ? ActiveStatusReport : Error403} exact />
                    <Route path={`${path}/weekly-attendance-status`} component={_R_WAS?.read ? AttendanceStatusReport : Error403} exact />
                    <Route path={`${path}/mrr-overview`} component={_R_MRR?.read ? MrrReport : Error403} exact />
                    <Route path={`${path}/company-mrr-report`} component={true ? CompanyMrrReport : Error403} exact />
                    <Route path={`${path}/category-mrr-report`} component={_R_CMR?.read ? CategoryMrrReport : Error403} exact />
                    <Route path={`${path}/product-usage-report`} component={_R_PWR?.read ? ProductUsageReport : Error403} exact />
                    <Route path={`${path}/churned-companies`} component={true ? ChurnedCompaniesReport : Error403} exact />
                    <Route path={`${path}/upcoming-billing`} component={true ? UpcomingBillingReport : Error403} exact />
                    <Route path={`${path}/billing-employee-count`} component={_R_BEC?.read ? BillingEmployeeCountReport : Error403} exact />
                </Switch>
            </ReportLayout>
        </React.Fragment>
    );
};

export default Report;
