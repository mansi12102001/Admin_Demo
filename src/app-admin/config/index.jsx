/**
 * Set Sub-User Page Here
 */
import React, {useEffect} from 'react';
import {Route, Switch, useHistory, useRouteMatch} from "react-router-dom";
import {useSelector} from "react-redux";
import Header from "../../common/components/header";
import Error403 from "../../common/components/errorPage/error403";
import SettingsLayout from "./layout";
import AdminUser from "./admin-user";
import AccessLevel from "./access-level";
import SuppressionBounce from "./suppressionbounce";
import APIUsageList from './api-usage';
import Industry from "./master-fields/components/industry";
import MasterLayout from "./master-fields/layout";
import BusinessCategory from "./master-fields/components/business-category";
import CompanyClassification from "./master-fields/components/company-classification";
import CompanySegmentation from "./master-fields/components/company-segmentation";
import EntityType from "./master-fields/components/entity-type";
import Invoice from "./invoice"
import WalletBilling from "./wallet-billing"
import useUAC from "ubs-framework/v2/hooks/useUAC";
import IPBlocking from "./ip-blocking";
import AddIPNetwork from "./ip-blocking/add";
import Item from "./item";
import MCPAdmin from "./mcp";
import {hasAnyMcp} from "./mcp/mcp-access";

const userInnerRoute = () => {
    const {path, url} = useRouteMatch()
    const history = useHistory()
    const _S_AU = useUAC("settings", "adminUser")
    const _S_AL = useUAC("settings", "accessLevel")
    const _S_GI = useUAC("settings", "invoice");
    const _S_SB = useUAC("settings", "suppressionBounce")
    const _S_AUC = useUAC("settings", "apiUsageCharge")
    const _S_MF = useUAC("settings", "masterFields")
    const _S_IPR = useUAC("settings", "ipRestrictions");
    const _S_IL = useUAC("settings", "item");
    const _C_BC = useUAC("settings", "billingConfiguration");
    const _MCP = useSelector(e => hasAnyMcp(e?.auth?.uacRole));
    useEffect(() => {
        const url = location?.pathname?.split("/")
        if (url[2] === undefined) {
            if (_S_AU?.read) {
                history.push(`${path}/admin-user`)
            } else if (_S_AL?.read) {
                history.push(`${path}/access-level`)
            } else if (_MCP) {
                history.push(`${path}/mcp`)
            }
        }
    }, [location?.pathname]);

    return (
        <React.Fragment>
            <Header text={`Settings`}/>
            <SettingsLayout>
                <Switch>
                    <Route path={`${path}/admin-user`} component={ _S_AU?.read ? AdminUser : Error403} exact/>
                    <Route path={`${path}/access-level`} component={ _S_AL?.read ? AccessLevel : Error403} exact/>
                    <Route path={`${path}/suppression-bounce`} component={_S_SB?.read ? SuppressionBounce : Error403} exact/>
                    <Route path={`${path}/api-usage`} component={_S_AUC?.read ? APIUsageList : Error403} exact/>
                    <Route path={`${path}/invoice`} component={_S_GI?.read ? Invoice : Error403} exact/>
                    <Route path={`${path}/wallet-billing`} component={_C_BC?.read ? WalletBilling : Error403} exact/>
                    <Route path={`${path}/ip-restrictions`} component={_S_MF?.read ? IPBlocking : Error403} exact/>
                    <Route path={`${path}/ip-restriction/add`} component={_S_IPR?.create ? AddIPNetwork: Error403 } exact/>
                    <Route path={`${path}/ip-restriction/edit/:id`} component={_S_IPR?.update ? AddIPNetwork: Error403} exact/>
                    <Route path={`${path}/items`} component={_S_IL?.read ? Item : Error403} exact/>
                    <Route path={`${path}/mcp`} component={_MCP ? MCPAdmin : Error403} exact/>
                    <MasterLayout>
                        <switch>
                            <Route path={`${path}/industry`} component={_S_MF?.read ? Industry : Error403} exact/>
                            <Route path={`${path}/business-category`} component={_S_MF?.read ? BusinessCategory : Error403} exact/>
                            <Route path={`${path}/company-classification`} component={_S_MF?.read ? CompanyClassification : Error403} exact/>
                            <Route path={`${path}/business-model`} component={_S_MF?.read ? CompanySegmentation : Error403} exact/>
                            <Route path={`${path}/entity-type`} component={_S_MF?.read ? EntityType : Error403} exact/>
                        </switch>
                    </MasterLayout>
                </Switch>
            </SettingsLayout>
        </React.Fragment>
    );
};

export default userInnerRoute;
