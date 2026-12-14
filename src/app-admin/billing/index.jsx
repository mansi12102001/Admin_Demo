import React, {useEffect} from 'react';
import {Route, Switch, useHistory, useRouteMatch} from "react-router-dom";
import Plan from "./plan";
import Header from "../../common/components/header";
import AddPlan from "./plan/add-plan";
import CreditRequestList from '../credit-requests/components/list';
import TdsClaimsList from './tds-claims';
import AllInvoicesList from './all-invoices';
import AllRecipeList from './all-recipe';
import PlanRenewal from './plan-renewal';
import useUAC from "ubs-framework/v2/hooks/useUAC";
import Error403 from "../../common/components/errorPage/error403";
import {useSelector} from "react-redux";

const Billing = () => {

    const {path} = useRouteMatch()
    const history = useHistory()
    const _UR = useSelector((e) => e.auth.uacRole)
    const _P_PT = useUAC("billing", "planTemplate")
    const _P_CR = useUAC("billing", "creditRequest")
    const _P_PI = useUAC("billing", "proformaInvoice")
    const _P_TI = useUAC("billing", "taxInvoice")
    const _P_PR = useUAC("billing", "paymentReceipt")
    const _P_TDS = useUAC("billing", "tdsClaim")

    useEffect(() => {
        const url = location?.pathname?.split("/")
        if (url[2] === undefined) {
            history.push(`${path}/plan`)
        }
    }, [location?.pathname]);

    return (
        <React.Fragment>
            <Header text={`Billing`}/>
            <div className="u_settings-layout u_row-layout">
                <div className={`u_settings-plan u_content-wpr`}>
                    <Switch>
                        <Route component={_P_PT?.read ? Plan : Error403} path={`${path}/plan`} exact/>
                        <Route component={_P_PT?.create ? AddPlan : Error403} path={`${path}/plan/add`} exact/>
                        <Route component={_P_PT?.update ? AddPlan : Error403} path={`${path}/plan/edit/:id`} exact/>

                        <Route component={_P_CR?.read ? CreditRequestList : Error403} path={`${path}/credit-requests`} exact/>
                        <Route component={(_P_TDS?.read ?? _P_CR?.read) ? TdsClaimsList : Error403} path={`${path}/tds-claims`} exact/>
                        <Route component={_P_PI?.read || _P_TI?.read ? AllInvoicesList : Error403} path={`${path}/all-invoices`} exact/>
                        <Route component={_P_PR?.read? AllRecipeList : Error403} path={`${path}/all-recipes`} exact/>
                        <Route component={PlanRenewal} path={`${path}/plan-renewal`} exact/>
                    </Switch>
                </div>
            </div>
        </React.Fragment>
);
};

export default Billing;
