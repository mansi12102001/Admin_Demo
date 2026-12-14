import React, {useEffect} from 'react';
import {Redirect, Route, Switch, useHistory, useRouteMatch} from "react-router-dom";
import AffiliateList from "./affiliate-user";
import AffiliateUserDetails from "./affiliate-user/component";
import AffiliateCompany from "./affiliate-company";
import AffiliateInquiry from "./affiliate-lead";

const Affiliate = () => {
    const {path, url} = useRouteMatch()
    const history = useHistory()
    useEffect(() => {
        const url = location?.pathname?.split("/")
        if (url[2] === undefined) {
            history.push(`${path}/affiliate-user`)
        }
    }, [location?.pathname]);

    return (
        <React.Fragment>
            <Switch>
                <Route path={`${path}/affiliate-user`} component={AffiliateList} exact/>
                <Route path={`${path}/affiliate-company`} component={AffiliateCompany} exact/>
                <Route path={`${path}/affiliate-inquiry`} component={AffiliateInquiry} exact/>
                <Redirect from={`${path}/affiliate-lead`} to={`${path}/affiliate-inquiry`} exact/>
                <Route path={`${path}/affiliate-user/:id`} component={AffiliateUserDetails} exact/>
            </Switch>
        </React.Fragment>
    );
};

export default Affiliate;
