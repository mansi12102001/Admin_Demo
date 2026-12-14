/**
 * =========================================================================================
 *  Report Layout
 * =========================================================================================
 */

import React, {lazy, Suspense, useEffect, useState} from 'react';
import SideMenu from "../../common/side-menu";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const reportLayout = (props) => {
    const _R_AR = useUAC("reports", "dailyAttendanceOverview");
    const _R_PR = useUAC("reports", "revenueForecast");
    const _R_HR = useUAC("reports", "weeklyHeadCount");
    const _R_WAS = useUAC("reports", "weeklyAttendanceStatus");
    const _R_MRR = useUAC("reports", "mrrOverview");
    const _R_CMR = useUAC("reports", "categoryMrr");
    const _R_PWR = useUAC("reports", "productWiseCompaniesEmployees");
    const _R_BEC = useUAC("reports", "billingEmployeeCount");
    const [countRoutes, setCountRoutes] = useState([4, 6, 7]);

    const list = [
        // â”€â”€ Revenue & MRR â”€â”€
        {
            name: 'Revenue Forecast',
            route: 'revenue-forecast',
            isAccess: _R_PR?.read
        },
        {
            name: 'New Company Onboarding MRR',
            route: 'company-mrr-report',
            isAccess: true
        },
        {
            name: 'MRR & Revenue Trend',
            route: 'mrr-overview',
            isAccess: _R_MRR?.read
        },
        {
            name: 'MRR Distribution by Range',
            route: 'category-mrr-report',
            isAccess: _R_CMR?.read
        },
        {
            name: 'Upcoming Plan Renewals',
            route: 'upcoming-billing',
            isAccess: true
        },
        {
            name: 'Churned & Deactivated Companies',
            route: 'churned-companies',
            isAccess: true
        },
        // â”€â”€ Product & Usage â”€â”€
        {
            name: 'Product Usage Report',
            route: 'product-usage-report',
            isAccess: _R_PWR?.read
        },
        // â”€â”€ Workforce â”€â”€
        {
            name: 'Weekly Head Count Trend',
            route: 'weekly-head-count',
            isAccess: _R_HR?.read
        },
        {
            name: 'Daily Attendance Summary',
            route: 'daily-attendance-overview',
            isAccess: _R_AR?.read
        },
        {
            name: 'Weekly Attendance Trend',
            route: 'weekly-attendance-status',
            isAccess: _R_WAS?.read
        },
        {
            name: 'Billing Employee Count',
            route: 'billing-employee-count',
            isAccess: _R_BEC?.read
        },
    ];


    return (
        <React.Fragment>
            <Suspense fallback={''}>
                <div className="u_settings-layout u_row-layout">
                    <div className={`u_settings-left-sidebar`}>
                        <SideMenu countRoutes={countRoutes} list={list} searchable searchPlaceholder="Search reports..." />
                    </div>
                    <div className={`u_settings-content u_content-wpr`}>
                        {props.children}
                    </div>
                </div>
            </Suspense>
        </React.Fragment>
    );
};

export default reportLayout;
