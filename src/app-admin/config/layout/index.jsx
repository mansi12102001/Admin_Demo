/**
 * =========================================================================================
 * Profile - SettingsLayout
 * =========================================================================================
 */

import React from 'react';
import useResizeHeight from "ubs-framework/v2/hooks/useResizeHeight";

const SettingsLayout = (props) => {
    const scrollHeight = useResizeHeight(['u_project-header', 'u_profile-info-header']);

    return (
        <React.Fragment>
            <div className="u_settings-layout u_flex" style={{height: `calc(100vh - ${scrollHeight}px)`}}>
                <div className={`u_settings-content u_content-wpr`}>
                    {props.children}
                </div>
            </div>
        </React.Fragment>
    );
};

export default SettingsLayout;
