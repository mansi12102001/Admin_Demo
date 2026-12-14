/**
 * set sub-company page here
 */
import React from 'react';
import {Route, Switch, useRouteMatch} from "react-router-dom"
import CompanyLayout from "../company-details/layout";
import CompanyDashboard from "../company-details/components/company-dashboard";
import CompanyDetails from "../company-details/components/company-details";
import {useSelector} from "react-redux";
import OrganizationSettings from "../company-details/components/company-settings";
import Error403 from "../../../../common/components/errorPage/error403";
import ImportExport from "../company-details/components/import-export";
import BiometricsDevice from "../company-details/components/biometrics-device";
import APIKeys from "../company-details/components/api-keys";
import AttendanceReprocess from "../company-details/components/attendance-reprocess";
import PaymentBar from "../company-details/components/payment-bar";
import AdhaarPan from '../company-details/components/api-usage-monitor/adhaar-pan';
import SelectAPIs from '../company-details/components/api-usage-monitor/select-apis';
import APIUsageList from '../../../config/api-usage';
import BillingSetting from "../company-details/components/company-settings/billing-setting";
import FaceConfiguration from "../company-details/components/face-configuration";
import McpConfig from "../company-details/components/ai-services/mcp";
import AiUsage from "../company-details/components/ai-services/usage";
import {canMcpIn} from "../../../config/mcp/mcp-access";
import BillingHome from "../invoice-billing/billing-home";
import PaymentLinks from "../wallet/payment-links";
import BillingDetails from "../company-details/components/billing-details";

const CompanyRoute = () => {
    const _UR = useSelector((e) => e.auth.uacRole)
    const {path, url} = useRouteMatch()

    // dedicated Wallet UAC; roles not yet synced (updateUACObjectAdmin script) fall back to the billing-setting gate
    const walletModule = _UR?.companyOverview?.modules?.wallet;
    const walletRead = walletModule ? walletModule?.action?.read?.value : _UR?.companyOverview?.modules?.companySettinggeneral?.action?.read?.value;
    return (
        <React.Fragment>
            <CompanyLayout>
                <Switch>
                    <Route path={`${path}/dashboard`}
                           component={_UR?.companyOverview?.modules?.companyDashboard?.action?.read?.value ? CompanyDashboard : Error403}
                           exact/>
                    <Route path={`${path}/details`}
                           component={_UR?.companyOverview?.modules?.companyDetail?.action?.read?.value ? CompanyDetails : Error403}
                           exact/>


                    <Route path={`${path}/import-export/employee`}
                           render={() => true ?
                               <ImportExport name="Employee"
                                             exportEndPoint="admin/auth/employee/export"
                                             importEvent="hrms|master|employee|import"/> :
                               <Error403/>}
                    />

                    <Route path={`${path}/import-export/leave`}
                           render={() => true ?
                               <ImportExport name="Leave"
                                             exportEndPoint="admin/auth/employee/leaveExport"
                                             importEvent="hrms|master|employee|leave|import"/> :
                               <Error403/>}
                    />

                    <Route path={`${path}/import-export/holiday`}
                           render={() => true ?
                               <ImportExport name="Holiday"
                                             exportEndPoint="admin/auth/employee/holidayExport"
                                             importEvent="hrms|master|employee|holiday|import"/> :
                               <Error403/>}
                    />

                    <Route path={`${path}/import-export/salary`}
                           render={() => true ?
                               <ImportExport name="Salary"
                                             exportEndPoint="admin/auth/employee/salary/export"
                                             importEvent="hrms|master|employee|salary|import"/> :
                               <Error403/>}
                    />

                    <Route path={`${path}/import-export/leave-consume`}
                           render={() => true ?
                               <ImportExport name="Leave Consume"
                                             exportEndPoint="admin/auth/employee/leaveConsumExport"
                                             importEvent="hrms|master|employee|leaveConsume|import"/> :
                               <Error403/>}
                    />

                    <Route path={`${path}/import-export/previous`}
                           render={() => true ?
                               <ImportExport name="Previous Salary"
                                             exportEndPoint="admin/auth/employee/prevSalaryExport"
                                             importEvent="hrms|master|employee|prevsalary|import"/> :
                               <Error403/>}
                    />
                    <Route path={`${path}/import-export/agreement`}
                           render={() => true ?
                               <ImportExport
                                   name="Agreement"
                                   exportEndPoint="admin/auth/employee/agreement/export"
                                   importEvent="hrms|master|employee|agreement|import"
                               /> :
                               <Error403/>}
                    />
                    <Route path={`${path}/import-export/job-information`}
                           render={() => true ?
                               <ImportExport
                                   name="Job Information"
                                   exportEndPoint="admin/auth/employee/jobinfo/export"
                                   importEvent="hrms|master|employee|jobinfo|import"
                               /> :
                               <Error403/>}
                    />
                    <Route path={`${path}/import-export/compensation`}
                           render={() => true ?
                               <ImportExport
                                   name="Compensation"
                                   exportEndPoint="admin/auth/employee/salaryinfo/export"
                                   importEvent="hrms|master|employee|salaryinfo|import"
                               /> :
                               <Error403/>}
                    />
                    <Route path={`${path}/import-export/attendance`}
                           render={() => true ?
                               <ImportExport
                                   name="Attendance"
                                   exportEndPoint="admin/auth/employee/attendance/export"
                                   importEvent="hrms|master|employee|attendance|import"
                               /> :
                               <Error403/>}
                    />

                    <Route path={`${path}/settings/general`}
                           component={_UR?.companyOverview?.modules?.companySettinggeneral?.action?.read?.value ? OrganizationSettings : Error403}
                           exact/>

                    <Route path={`${path}/billing/details`}
                           component={_UR?.companyOverview?.modules?.companySettinginvoice?.action?.read?.value ? BillingDetails : Error403}
                           exact/>
                    <Route path={`${path}/billing/settings`}
                           component={_UR?.companyOverview?.modules?.companySettinggeneral?.action?.read?.value ? BillingSetting : Error403}
                           exact/>
                    <Route path={`${path}/billing/wallet`}
                           component={walletRead ? BillingHome : Error403}
                           exact/>
                    <Route path={`${path}/billing/payment-links`}
                           component={walletRead ? PaymentLinks : Error403}
                           exact/>
                    <Route path={`${path}/biometrics-device`} component={_UR?.companyOverview?.modules?.biometricsDevice?.action?.read?.value ? BiometricsDevice : Error403} exact/>
                    <Route path={`${path}/api-keys`} component={_UR?.companyOverview?.modules?.attendanceServerApiKeys?.action?.read?.value ? APIKeys : Error403} exact/>
                    <Route path={`${path}/payment-bar`} component={_UR?.companyOverview?.modules?.paymentBar?.action?.read?.value ? PaymentBar : Error403} exact/>
                    <Route path={`${path}/api-usage/charges`} component={_UR?.companyOverview?.modules?.attendanceServerApiKeys?.action?.read?.value ? APIUsageList : Error403} exact/>
                    <Route path={`${path}/api-usage/adhaar-pan`} component={_UR?.companyOverview?.modules?.attendanceServerApiKeys?.action?.read?.value ? AdhaarPan : Error403} exact/>
                    <Route path={`${path}/ai-services/mcp`} component={canMcpIn(_UR, 'companies') ? McpConfig : Error403} exact/>
                    <Route path={`${path}/ai-services/usage`} component={canMcpIn(_UR, 'analytics') ? AiUsage : Error403} exact/>
                    <Route path={`${path}/api-usage/select-apis`} component={_UR?.companyOverview?.modules?.attendanceServerApiKeys?.action?.read?.value ? SelectAPIs : Error403} exact/>
                    <Route path={`${path}/attendance-reprocess`} component={AttendanceReprocess} exact/>
                    <Route path={`${path}/face-configuration`} component={_UR?.companyOverview?.modules?.faceConfiguration?.action?.read?.value ? FaceConfiguration : Error403} exact/>

                </Switch>
            </CompanyLayout>
        </React.Fragment>
    );
};
export default CompanyRoute;
