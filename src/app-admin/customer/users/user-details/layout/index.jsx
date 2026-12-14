/**
 * =========================================================================================
 * Profile - EmployeeLayout
 * =========================================================================================
 */

import React, {useEffect, useState} from 'react';
import useResizeHeight from "ubs-framework/v2/hooks/useResizeHeight";
import SideMenu from "../../../../common/side-menu";

const EmployeeLayout = (props) => {
    // Scroll bar height - Hook
    const scrollHeight = useResizeHeight(['u_project-header', 'u_profile-info-header']);
    const [countRoutes, setCountRoutes] = useState([3, 4]);


    const [list, setList] = useState([
        {
            name: 'Details',
            route: 'details',
            isAccess: true
        },
    ]);

    // Set Active Paths
    useEffect(() => {
        if (props?.page_route?.includes('employees')) {
            setCountRoutes([4, 5]);
        }
    }, [props?.page_route]);

    return (
        <React.Fragment>
            <div className="u_settings-layout u_flex" style={{height: `calc(100vh - ${scrollHeight}px)`}}>
                <div className={`u_settings-left-sidebar`}>
                    <SideMenu route={props?.page_route} countRoutes={countRoutes} list={list} searchable searchPlaceholder="Search options..."/>
                </div>
                <div className={`u_settings-content u_content-wpr`}>
                    {props.children}
                </div>

            </div>
        </React.Fragment>
    );
};

export default EmployeeLayout;
