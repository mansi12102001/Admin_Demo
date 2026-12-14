/**
 * =========================================================================================
 * Profile - CompanyLayout
 * =========================================================================================
 */

import React, {useEffect, useState} from 'react';
import useResizeHeight from "ubs-framework/v2/hooks/useResizeHeight";
import SideMenu from "../../../../common/side-menu";
import {useSelector} from "react-redux";
import {useParams} from "react-router-dom";
import { ALLOCATION } from '../../../../../common/constant';
import {canMcpIn} from '../../../../config/mcp/mcp-access';

const CompanyLayout = (props) => {
    let {orgId} = useParams();

    const _UR = useSelector((e) => e.auth.uacRole)
    const scrollHeight = useResizeHeight(['u_project-header', 'u_profile-info-header']);
    const [countRoutes, setCountRoutes] = useState([3, 4]);

    // dedicated Wallet UAC; roles not yet synced (updateUACObjectAdmin script) fall back to the billing-setting gate
    const settingsRead = _UR?.companyOverview?.modules?.companySettinggeneral?.action?.read?.value;
    const walletModule = _UR?.companyOverview?.modules?.wallet;
    const walletRead = walletModule ? walletModule?.action?.read?.value : settingsRead;
    const invoiceRead = _UR?.companyOverview?.modules?.companySettinginvoice?.action?.read?.value;


    const list = [
        {
            name: 'Dashboard',
            route: 'dashboard',
            isAccess: _UR?.companyOverview?.modules?.companyDashboard?.action?.read?.value

        },
        {
            name: 'Details',
            route: 'details',
            isAccess: _UR?.companyOverview?.modules?.companyDetail?.action?.read?.value
        },
        {
            name: 'Import/Export',
            route: 'import-export',
            isAccess: true,
            inner_list: [
                {name: "Employee", route: "employee", isAccess: true},
                {name: "Leave ", route: "leave", isAccess: true},
                {name: "Holiday ", route: "holiday", isAccess: true},
                {name: "Salary ", route: "salary", isAccess: true},
                {name: "Leave Consume", route: "leave-consume", isAccess: true},
                {name: "Previous Salary", route: "previous", isAccess: true},
                {name: "Agreement", route: "agreement", isAccess: true},
                {name: "Job Information", route: "job-information", isAccess: true},
                {name: "Compensation", route: "compensation", isAccess: true},
                {name: "Attendance", route: "attendance", isAccess: true},
            ]
        },
        {
            name: 'Company Settings',
            route: 'settings',
            isAccess: _UR?.companyOverview?.modules?.companySettinggeneral?.action?.read?.value,
            inner_list: [
                {name: "General", route: "general", isAccess: _UR?.companyOverview?.modules?.companySettinggeneral?.action?.read?.value},
            ]
        },
        {
            name: 'Billing',
            route: 'billing',
            isAccess: settingsRead || walletRead || invoiceRead,
            inner_list: [
                {name: "Billing Details", route: "details", isAccess: invoiceRead},
                {name: "Wallet", route: "wallet", isAccess: walletRead},
                {name: "Payment Links", route: "payment-links", isAccess: walletRead},
                {name: "Settings", route: "settings", isAccess: settingsRead},
            ]
        },
        {
            name: 'Biometrics Device',
            route: 'biometrics-device',
            isAccess: _UR?.companyOverview?.modules?.biometricsDevice?.action?.read?.value,
        },
        {
            name: 'API Keys',
            route: 'api-keys',
            isAccess: _UR?.companyOverview?.modules?.attendanceServerApiKeys?.action?.read?.value,
        },
        {
            name: 'Payment Bar',
            route: 'payment-bar',
            isAccess: _UR?.companyOverview?.modules?.paymentBar?.action?.read?.value,
        },
        {
            name: 'API Usage',
            route: 'api-usage',
            isAccess: _UR?.companyOverview?.modules?.attendanceServerApiKeys?.action?.read?.value,
            inner_list: [
                {name: "charges", route: "charges", isAccess: _UR?.companyOverview?.modules?.attendanceServerApiKeys?.action?.read?.value},
                {name: "Aadhaar & PAN", route: "adhaar-pan", isAccess: _UR?.companyOverview?.modules?.attendanceServerApiKeys?.action?.read?.value},
                {name: "Select APIs", route: "select-apis", isAccess: _UR?.companyOverview?.modules?.attendanceServerApiKeys?.action?.read?.value},
            ]
        },
        {
            name: 'AI Services',
            route: 'ai-services',
            // MCP tab: MCP > Companies View; Usage tab: MCP > Analytics View.
            isAccess: canMcpIn(_UR, 'companies') || canMcpIn(_UR, 'analytics'),
            inner_list: [
                {name: "MCP", route: "mcp", isAccess: canMcpIn(_UR, 'companies')},
                {name: "Usage", route: "usage", isAccess: canMcpIn(_UR, 'analytics')},
            ]
        },
        {
            name: 'Attendance Reprocess',
            route: 'attendance-reprocess',
            isAccess: ALLOCATION?.ATTENDANCE_REPROCESS?.includes(orgId)
        },
        {
            name: 'Face Configuration ',
            route: 'face-configuration',
            isAccess: _UR?.companyOverview?.modules?.faceConfiguration?.action?.read?.value,
        },
    ]

    useEffect(() => {
        if (props?.page_route?.includes('employees')) {
            setCountRoutes([3, 4]);
        }
    }, [props?.page_route]);

    return (
        <React.Fragment>
            <div className="u_settings-layout u_flex " style={{height: `calc(100vh - ${scrollHeight}px)` , padding:"0px"}}>
                <div className={`u_settings-left-sidebar`} style={{paddingRight:"0px"}}>
                    <SideMenu countRoutes={countRoutes} list={list} searchable searchPlaceholder="Search options..."/>
                </div>
                <div className={`u_settings-content  u_flex-col`}>
                    {props.children}
                </div>

            </div>
        </React.Fragment>
    );
};

export default CompanyLayout;
