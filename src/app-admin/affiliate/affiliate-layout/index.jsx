/**
 * =========================================================================================
 * Profile - SettingsLayout
 * =========================================================================================
 */

import React, {lazy, Suspense, useEffect} from 'react';

const USideMenu = lazy(() => import("ubs-framework/v2/USideMenu"));

const AffiliateLayout = (props) => {

    const list = [
        {
            name: 'Partners',
            route: 'affiliate-user',
            isAccess: true
        },
        {
            name: 'Referred Companies',
            route: 'affiliate-company',
            isAccess: true
        },
        {
            name: 'Inquiry',
            route: 'affiliate-inquiry',
            isAccess: true
        },
    ];

    useEffect(() => {
        const url = location?.pathname?.split('/')

    }, [location?.pathname]);

    return (
        <React.Fragment>
            <Suspense fallback={''}>
                <div className="u_settings-layout u_row-layout">
                    <div className={`u_settings-left-sidebar`}>
                        <USideMenu route={'referral'} list={list} searchable searchPlaceholder="Search options..."/>
                    </div>
                    <div className={`u_settings-content u_content-wpr`}>
                        {props.children}
                    </div>
                </div>
            </Suspense>
        </React.Fragment>
    );
};

export default AffiliateLayout;
