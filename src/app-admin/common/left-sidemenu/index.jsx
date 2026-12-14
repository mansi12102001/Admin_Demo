/**
 * =========================================================================================
 * HRMS - Layout
 * =========================================================================================
 */

import React, {useEffect, useRef, useState} from 'react';
import {useHistory, useLocation} from 'react-router-dom';
import {useDispatch, useSelector} from 'react-redux';
import * as Icon from 'ubs-icons';
import USidebarV2 from "ubs-framework/v2/USidebarV2";

const SIDEBAR_COLLAPSE_KEY = 'admin_sidebar_collapsed';
// admin shipped a 90px icon rail before USidebarV2, so an upgrading user with nothing in storage
// still lands on the rail. Their own toggle is what persists from then on.
const SIDEBAR_DEFAULT_COLLAPSED = true;
import UAvatar from "ubs-framework/v2/UAvatar";
import UserInfo from "../user-detail/user-info";
import {readCollapsed, writeCollapsed} from "ubs-framework/v2/USidebarV2/storage";
import {SidebarCollapseContext} from "../../../common/sidebar-context";
import {DownloadsProvider} from "../../../common/downloads";
import {checkCookie,getCookie} from "ubs-framework/v2/common/function";
import {hasAnyMcp} from "../../config/mcp/mcp-access";
import useOutsideClick from "ubs-framework/v2/hooks/useOutsideClick";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import {useOtaAccess} from "../../tools/ota-dashboard/utils";
const LeftSideMenu = (props) => {
    const menuref = useRef();
    const _UR = useSelector((e) => e.auth.uacRole)
    const dispatch = useDispatch()
    const history = useHistory();
    const location = useLocation();
    const _ORG_ID = "123";
    const [profile, setProfile] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => readCollapsed(SIDEBAR_COLLAPSE_KEY, SIDEBAR_DEFAULT_COLLAPSED));
    const [active, setActive] = useState('company');
    const [innerRouteActive, setInnerRouteActive] = useState('');
    const [currentDataMenu, setCurrentDataMenu] = useState('');
    const _UD = useSelector((e) => e.auth.userDetail)

    const _C_CL = useUAC("companyList", "companyList")

    const _E_EL = useUAC("employeeList", "users")
    const _E_ED = useUAC("employeeData", "employeeDetail")
    const _E_EWS = useUAC("employeeData", "employeeWiseStorage")

    const _I_IL = useUAC("companyInquiry", "inquiryList")

    const _P_PT = useUAC("billing", "planTemplate")
    const _P_CR = useUAC("billing", "creditRequest")
    const _P_PI = useUAC("billing", "proformaInvoice")
    const _P_TI = useUAC("billing", "taxInvoice")
    const _P_PR = useUAC("billing", "paymentReceipt")
    const _P_TDS = useUAC("billing", "tdsClaim")

    const _N_PR = useUAC("newRelease", "productReleases")

    const _T_AL = useUAC("tools", "appLink")
    const _T_BF = useUAC("tools", "bankFormat")
    const _T_BL = useUAC("tools", "bankList")
    const _T_VU = useUAC("tools", "videoUrl")
    const _OD_READ = useOtaAccess().read

    const _R_PR = useUAC("reports", "revenueForecast");
    const _R_HR = useUAC("reports", "weeklyHeadCount");
    const _R_AR = useUAC("reports", "dailyAttendanceOverview");
    const _R_WAS = useUAC("reports", "weeklyAttendanceStatus");
    const _R_MRR = useUAC("reports", "mrrOverview");
    const _R_CMR = useUAC("reports", "categoryMrr");
    const _R_PWR = useUAC("reports", "productWiseCompaniesEmployees");
    const _R_BEC = useUAC("reports", "billingEmployeeCount");

    const _S_AU = useUAC("settings", "adminUser")
    const _S_AL = useUAC("settings", "accessLevel")
    const _S_SB = useUAC("settings", "suppressionBounce")
    const _S_AUC = useUAC("settings", "apiUsageCharge")
    const _S_MF = useUAC("settings", "masterFields")
    const _S_GI = useUAC("settings", "invoice");
    const _S_IPR = useUAC("settings", "ipRestrictions");
    const _S_IL = useUAC("settings", "item");
    // platform-wide billing config — gated on the backend-enforced settings.billingConfiguration
    // node, so the item never opens a page that 403s
    const _C_BC = useUAC("settings", "billingConfiguration");

    const list = [
        {
            icon: <Icon.GridView/>,
            name: 'Dashboard',
            route: 'dashboard',
            include_route: true,
            active: false,
            isAccess: _UR?.dashboard?.view
        },
        {
            icon: <Icon.Enterprise/>,
            name: 'Customer',
            route: 'customer',
            include_route: true,
            active: false,
            isAccess: _I_IL?.read || _E_EL?.read || _C_CL?.read,
            inner_menu: [
                {main_route: 'customer', name: 'Company', route: 'company', isAccess: _C_CL?.read,},
                {main_route: 'customer', name: 'Inquiry', route: 'inquiry', isAccess: _I_IL?.read},
                {main_route: 'customer', name: 'Employee', route: 'employee', isAccess: _E_EL?.read},
            ]
        },
        {
            icon: <Icon.Wallet/>,
            name: 'Billing',
            route: 'billing',
            include_route: true,
            active: false,
            isAccess: _P_PT?.read || _P_CR?.read ||_P_PI?.read ||_P_TI?.read || _P_TDS?.read,
            inner_menu: [
                {main_route: 'billing', name: 'Plan Template', route: 'plan', isAccess: _P_PT?.read},
                {main_route: 'billing', name: 'All Invoices', route: 'all-invoices', isAccess: _P_PI?.read ||_P_TI?.read},
                {main_route: 'billing', name: 'All Payment Receipt', route: 'all-recipes', isAccess: _P_PR?.read},
                {main_route: 'billing', name: 'Credit Requests', route: 'credit-requests', isAccess: _P_CR?.read},
                {main_route: 'billing', name: 'TDS Claims', route: 'tds-claims', isAccess: _P_TDS?.read ?? _P_CR?.read},
                {main_route: 'billing', name: 'Plan Renewal', route: 'plan-renewal', isAccess: true},
            ]
        },
        {
            icon: <Icon.Compensatory/>,
            name: 'Partners',
            route: 'affiliate',
            include_route: true,
            active: false,
            isAccess: true
        },
        {
            icon: <Icon.ReleaseNote/>,
            name: 'New Release',
            route: 'release',
            include_route: true,
            active: false,
            isAccess: _N_PR?.read,
            inner_menu: [
                {main_route: 'release', name: 'Super HRMS', route: `hrms`, isAccess: _N_PR?.read,},
                {main_route: 'release', name: 'Super PMS', route: 'pms', isAccess: _N_PR?.read},
                {main_route: 'release', name: 'Super Chat', route: 'chat', isAccess: _N_PR?.read},
                {main_route: 'release', name: 'Super Payroll', route: 'payroll', isAccess: _N_PR?.read},
                {main_route: 'release', name: 'Super Survey', route: 'survey', isAccess: _N_PR?.read},
                {main_route: 'release', name: 'Super Recruit', route: 'recruit', isAccess: _N_PR?.read},
                {main_route: 'release', name: 'Super Assets', route: 'assets', isAccess: _N_PR?.read},
                {main_route: 'release', name: 'Super Performance', route: 'performance', isAccess: _N_PR?.read},
            ]
        },
        {
            icon: <Icon.Dependency/>,
            name: 'Tools',
            route: 'tools',
            include_route: true,
            active: false,
            isAccess: _OD_READ || (_UR?.tools?.modules ? Object.values(_UR.tools.modules).some(e => e?.action?.read?.value) : false),
            inner_menu: [
                {main_route: 'tools', name: 'App Link', route: 'app-link', isAccess: _T_AL?.read},
                {main_route: 'tools', name: 'Bank Format', route: 'bank-format', isAccess: _T_BF?.read},
                {main_route: 'tools', name: 'Bank List', route: 'bank-list', isAccess: _T_BL?.read},
                {main_route: 'tools', name: 'Video URL', route: 'video-url', isAccess: _T_VU?.read},
                {main_route: 'tools', name: 'OTA Dashboard', route: 'ota-dashboard', isAccess: _OD_READ}
            ]
        },
        {
            icon: <Icon.Report/>,
            name: 'Reports',
            route: 'reports',
            include_route: true,
            active: false,
            isAccess: _R_HR?.read || _R_AR?.read || _R_PR?.read || _R_WAS?.read || _R_MRR?.read || _R_CMR?.read || _R_PWR?.read || _R_BEC?.read,
        },
        {
            icon: <Icon.Setting/>,
            name: 'Settings',
            route: 'config',
            include_route: true,
            active: false,
            // MCP lives under Settings, so a role with only MCP pages still gets the Settings menu.
            isAccess: (_UR?.settings?.modules ? Object.values(_UR.settings.modules).some(e => e?.action?.read?.value) : false) || hasAnyMcp(_UR),
            inner_menu: [
                {main_route: 'config', name: 'Admin User', route: 'admin-user', isAccess: _S_AU?.read},
                {main_route: 'config', name: 'Access Level', route: 'access-level', isAccess: _S_AL?.read},
                {main_route: 'config', name: 'Suppression Bounce', route: 'suppression-bounce', isAccess: _S_SB?.read},
                {main_route: 'api-usage', name: 'API Usage Charges', route: 'api-usage', isAccess: _S_AUC?.read},
                {main_route: 'master-fields', name: 'Master Fields', route: 'industry', isAccess: _S_MF?.read},
                {main_route: 'invoice', name: 'Invoice', route: 'invoice', isAccess: _S_GI?.read},
                {main_route: 'config', name: 'Billing', route: 'wallet-billing', isAccess: _C_BC?.read},
                {main_route: 'config', name: 'IP Restrictions', route: 'ip-restrictions', isAccess: _S_IPR?.read},
                {main_route: 'config', name: 'Item', route: 'items', isAccess: _S_IL?.read},
                {main_route: 'config', name: 'MCP', route: 'mcp', isAccess: hasAnyMcp(_UR)}
            ]
        },
    ]

    useOutsideClick(menuref, () => {
        if (currentDataMenu) setCurrentDataMenu('');
    });

    const menuChange = (param, i, e) => {
        if (param?.inner_menu && param?.inner_menu?.length !== 0) {
            let u_menu_item = e?.target?.closest('li');
            setCurrentDataMenu({
                top: u_menu_item?.getBoundingClientRect().top,
                list: param?.inner_menu,
                route: param?.route,
                menu: param
            });
        } else {
            setCurrentDataMenu('');
            if (param?.subRoute) history.push(`/${_ORG_ID}/${param?.route}/${param?.subRoute}`);
            else history.push(`/${param?.route}`);
            setInnerRouteActive('');
        }
        setActive(param?.route);
    };
    const openProfile = () => {
        setProfile(true)
    }
    const innerMenuChange = (e, param, route) => {
        e?.stopPropagation?.();
        const parentMenu = currentDataMenu?.menu || list?.find(_ => _?.route === route);
        let page_route = (parentMenu?.include_route && !param?.include_route) ? `/${route}/${param.route}` : (param?.settings ? `/release/${param.route}` : `/${param.route}`);
        history.push(page_route);
        setActive(route);
        setCurrentDataMenu('');
    }

    const sidebarMenuChange = (param, i, e) => {
        const inner = (param?.inner_menu || []).filter(_ => _?.isAccess);
        if (!inner.length) return menuChange(param, i, e);
        innerMenuChange(e, inner[0], param?.route);
    }

    useEffect(() => {
        const userEmail = getCookie('user_email');
        if (userEmail) {
            dispatch({type: "SET_USER_INFO", payload: { email: userEmail }});
        }
    }, []);
    useEffect(() => {
        const paths = location.pathname.split('/')
        if (paths[1] && paths[1].length !== 0) setActive(paths[1]);
        if (paths[2] && paths[2].length !== 0) setInnerRouteActive(paths[2]);
    }, [location?.pathname]);
    const toggleSidebarCollapse = () => {
        setSidebarCollapsed(prev => {
            const next = !prev;
            writeCollapsed(SIDEBAR_COLLAPSE_KEY, next);
            return next;
        });
    };

    return (
        <SidebarCollapseContext.Provider value={{collapsed: sidebarCollapsed, toggle: toggleSidebarCollapse}}>
            <div className="u_h-full">
                {<div className="u_layout">
                    {checkCookie("ubs_token") &&
                    <USidebarV2
                        className="u_left-sidebar u_active"
                        list={list}
                        active={active}
                        innerActive={innerRouteActive}
                        onClick={sidebarMenuChange}
                        onInnerClick={innerMenuChange}
                        collapsed={sidebarCollapsed}
                        collapsible={false}
                        header={
                            <div className="u_left-sidebar-logo">
                                <img className="u_m-auto" src="/images/ubs-small-logo.svg" alt="Logo"/>
                            </div>
                        }
                        footer={
                            <div className="u_user-detailsview">
                                <div className="u_user-detail u_flex u_align-center u_content-center">
                                    <div className="u_user-view u_flex u_align-center u_cp" onClick={openProfile}>
                                        <UAvatar name={_UD?.email}/>
                                    </div>
                                    <div className="u_user-detail-name">
                                        <span className="u_one-line">{_UD?.email}</span>
                                    </div>
                                </div>
                            </div>
                        }
                    />}

                    <div className="u_content">
                        <DownloadsProvider userId={_UD?._id}>{props.children}</DownloadsProvider>
                    </div>
                </div>}
            </div>
            {profile && checkCookie("ubs_token") && <UserInfo close={() => setProfile(false)}/>}

        </SidebarCollapseContext.Provider>
    )
}

export default LeftSideMenu

