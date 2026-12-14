import React, { useEffect, useState } from 'react';
import useResizeHeight from "ubs-framework/v2/hooks/useResizeHeight";
import SideMenu from "../../../common/side-menu";
import {COLOR} from "../../../../common/constant";

const MasterLayout = ( props ) => {
    const scrollHeight = useResizeHeight(['u_project-header', 'u_profile-info-header']);
    const [countRoutes, setCountRoutes] = useState([3, 4]);

    const list = [
        { name: 'Industry', route: 'industry', isAccess: true },
        { name: 'Business Category', route: 'business-category', isAccess: true },
        { name: 'Company Classification', route: 'company-classification', isAccess: true },
        { name: 'Business Model', route: 'business-model', isAccess: true },
        { name: 'Entity Type', route: 'entity-type', isAccess: true },
    ];

    useEffect(() => {
        if (props?.page_route?.includes('employees')) {
            setCountRoutes([3, 4]);
        }
    }, []);

    return (
        <div className="u_settings-layout u_flex" style={{ height: "100%" }}>
            <div className="u_settings-left-sidebar">
                <SideMenu countRoutes={countRoutes} list={list} searchable searchPlaceholder="Search fields..." />
            </div>
            <div className="u_settings-field u_flex-col">
                {props.children}
            </div>
        </div>
    );
};

export default MasterLayout;

