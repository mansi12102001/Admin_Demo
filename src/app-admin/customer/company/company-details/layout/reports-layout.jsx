/**
 * =========================================================================================
 * Profile >> company >> reports Layout
 * =========================================================================================
 */

import React, {useEffect, useState} from 'react';
import useResizeHeight from "ubs-framework/v2/hooks/useResizeHeight";
import SideMenu from "../../../../common/side-menu";
import {useSelector} from "react-redux";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const ReportsLayout = (props) => {
    const _UR = useSelector((e) => e.auth.uacRole)
    const scrollHeight = useResizeHeight(['u_project-header', 'u_profile-info-header']);
    const [countRoutes, setCountRoutes] = useState([3, 4]);
    const _R_ES = useUAC("reports", "companyemployeeWiseStorage")
    const _C_CBR = useUAC("reports", "companybillingReport")
    const _C_PU = useUAC("reports", "companyproductWiseUser")

    const list = [
        {
            name: 'Billing Report',
            route: 'billing-report',
            isAccess: _C_CBR?.read,
        },
        {
            name: 'Product Wise Users',
            route: 'product-wise-user',
            isAccess: _C_PU?.read
        },
        {
            name: 'Employee-wise Storage',
            route: 'storage',
            isAccess: _R_ES?.read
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
                    <SideMenu countRoutes={countRoutes} list={list} searchable searchPlaceholder="Search reports..."/>
                </div>
                <div className={`u_settings-content  u_flex-col`}>
                    {props.children}
                </div>
            </div>
        </React.Fragment>
    );
};

export default ReportsLayout;
