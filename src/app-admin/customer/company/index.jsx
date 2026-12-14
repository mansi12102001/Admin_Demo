/**
 * Organization Inner Route - Handles Company, Company Plan, Invoice tabs
 */
import React, {useEffect, useState} from 'react';
import {Route, Switch, useParams, useRouteMatch, NavLink, useHistory} from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import {getOrganizationDetail, getOrganizationList} from "../../../store/action/organization";
import Select, {components} from 'react-select';
import Popup from "reactjs-popup";
import Header from "../../../common/components/header";
import CompanyRoute from "./company-route";
import AddPlan from "../../billing/plan/add-plan";
import Error403 from "../../../common/components/errorPage/error403";
import ReportsRoute from "./reports-route";
import UAvatar from "ubs-framework/v2/UAvatar";
import {constant} from "../../../common/constant";
import { getThumbor} from "ubs-framework/v2/common/function";
import * as Icon from 'ubs-icons';
import {COLOR} from 'ubs-framework/v2/common/constant'
import moment from "moment/moment";
import UPopup from "ubs-framework/v2/UPopup";
import InvoiceList from "./invoice-list";
import TaxInvoiceList from "./tax-invoice-list";
import CompanyReceiptList from "./receipt-list";
import CompanyNotes from "./company-notes";
import {getName} from "ubs-framework/v2/common/function";
import CompanyPlan from "./company-plan";
import CompanyPartner from "./company-partner";
import CronQA from "./cron-qa";
import CompanyBlockControl from "./company-details/components/company-block";
import PlanPricingControl from "./company-details/components/plan-pricing";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import {autoBillingInvoice} from "../../../store/action/organization";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const CompanyDetailsTab = () => {
    const dispatch = useDispatch();
    const {orgId} = useParams();
    const {path, url} = useRouteMatch();
    const history = useHistory();
    const _UR = useSelector((e) => e.auth.uacRole);
    const _CD = useSelector((e) => e.auth.companyDetail);
    const [isAutoInvoice, setIsAutoInvoice] = useState(false);
    const [searchOptions, setSearchOptions] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [inputValue, setInputValue] = useState("");
    const _P_PI = useUAC("billing", "proformaInvoice")
    const _P_TI = useUAC("billing", "taxInvoice")
    const _P_PR = useUAC("billing", "paymentReceipt")
    const _C_CN = useUAC("companyOverview", "notes")
    const _C_CD = useUAC("companyOverview", "companyDashboard")
    const _C_COP = useUAC("companyOverview", "orgPlan")


    const _R_ES = useUAC("reports", "companyemployeeWiseStorage")
    const _C_CBR = useUAC("reports", "companybillingReport")
    const _S_BC = useUAC("settings", "billingConfiguration")
    const _C_W = useUAC("companyOverview", "wallet")
    const _C_PU = useUAC("reports", "companyproductWiseUser")

    useEffect(() => {
        dispatch(getOrganizationDetail({orgId}, res => {}))
    }, [orgId]);

    useEffect(() => {
        if (_CD?.isAutoInvoice !== undefined) {
            setIsAutoInvoice(_CD?.isAutoInvoice);
        }
    }, [_CD?.isAutoInvoice]);

    const handle = {
        autoBilling : (checked) => {
            setIsAutoInvoice(checked);
            const payload = {
                orgId: orgId,
                isAutoInvoice: checked
            };

            dispatch(autoBillingInvoice(payload, (res) => {
                if (res?.statusCode === 200) {
                    dispatch(getOrganizationDetail({orgId}, res => {}));
                } else {
                    setIsAutoInvoice(!checked);
                }
            }));
        }
    }

    const isCompanyTabActive = (match, location) => {
        const pathname = location.pathname;

        return pathname.includes('/company/')

    };

    const handleSearch = (val) => {
        setInputValue(val);
        if (val.length >= 3) {
            setIsSearching(true);
            const actions = ['company', 'orgId', 'companyDisplayName'];
            const requests = actions.map(action => {
                return new Promise((resolve) => {
                    const payload = {
                        search: val,
                        action: action,
                        limit: 20,
                        currentPage: 1
                    };
                    dispatch(getOrganizationList(payload, (res) => {
                        resolve(res?.organizations?.result || []);
                    }));
                });
            });

            Promise.all(requests).then((results) => {
                setIsSearching(false);
                const allResults = results.flat();
                // Filter unique by orgId
                const uniqueResults = [];
                const map = new Map();
                for (const item of allResults) {
                    if (!map.has(item.orgId)) {
                        map.set(item.orgId, true);
                        uniqueResults.push({
                            label: item.company,
                            value: item.orgId,
                            orgId: item.orgId,
                            companyDisplayName: item.companyDisplayName
                        });
                    }
                }
                setSearchOptions(uniqueResults);
            });
        } else {
            setSearchOptions([]);
        }
    };

    const onCompanySelect = (option) => {
        if (option) {
            history.push(`/customer/${option.orgId}/company/dashboard`);
            setInputValue("");
            setSearchOptions([]);
        }
    };

    return (
        <React.Fragment>
            <Header text={`Companies / ${_CD?.company}`} button={true} history={"/customer/company"}/>
            <div className="u_bg-white u_bb-light u_flex u_p-10 u_content-between">
                <div className={"u_flex"}>
                    <div className={"u_flex-align u_br-light"}>
                        <UAvatar
                            name={_CD?.company}
                            width={40}
                            image={_CD?.logo || ""}
                            s3Url={constant.S3_URL}
                            thumbor={getThumbor()}
                        />
                        <div className={"u_mx-10"}>
                            <UPopup params={{className: "u_tooltip"}} desc={<span>Company</span>}>
                                <p className={"u_font-16 u_color-title u_pb-4 u_text-bold"}>{_CD?.company}</p>
                            </UPopup>
                            <UPopup params={{className: "u_tooltip"}} desc={<span>ORG ID</span>}>
                                <p className="u_small-font u_task-name">{_CD?.orgId}</p>
                            </UPopup>
                        </div>
                        <Popup
                            trigger={
                                <div className="u_rollover u_cp u_p-5 u_flex u_mr-10">
                                    <Icon.DownArrow size={18} fill={COLOR.u_icon_bg} />
                                </div>
                            }
                            position="bottom left"
                            on="click"
                            closeOnDocumentClick
                            mouseLeaveDelay={300}
                            mouseEnterDelay={0}
                            contentStyle={{ padding: '0px', border: 'none', background: 'transparent' }}
                            arrow={false}
                        >
                            {(close) => (
                                <div className="u_bg-white u_box-shadow u_br-4 u_p-10" style={{ width: '300px', marginTop: '5px' }}>
                                    <Select
                                        options={searchOptions}
                                        onInputChange={handleSearch}
                                        onChange={(opt) => {
                                            onCompanySelect(opt);
                                            if (opt) close();
                                        }}
                                        isLoading={isSearching}
                                        placeholder="Search..."
                                        isClearable
                                        autoFocus
                                        className="u_select"
                                        classNamePrefix="u_select"
                                        inputValue={inputValue}
                                        components={{
                                            Option: (props) => (
                                                <components.Option {...props}>
                                                    <div className="u_search">
                                                        <p className="u_text-bold u_small-font u_pb-4">Company: {props.data.label}</p>
                                                        <p className="u_font-14 u_color-light u_pb-4">OrgId: {props.data.orgId}</p>
                                                        {props.data.companyDisplayName && <p className="u_font-14 u_color-light">Billing Name: {props.data.companyDisplayName}</p>}
                                                    </div>
                                                </components.Option>
                                            ),
                                            SingleValue: () => null // Don't show selected value in input to allow more typing/searching
                                        }}
                                    />
                                </div>
                            )}
                        </Popup>
                    </div>

                    <UPopup params={{className: "u_tooltip"}} desc={<span>Owner Name</span>}>
                        <div className={"u_flex-align u_br-light "}>
                            <Icon.User className={"u_ml-10"} size={14} fill={COLOR.u_icon_bg}/>
                            <p className="u_small-font u_pl-5 u_mr-10">{`${_CD?.owner?.firstName} ${_CD?.owner?.lastName}`}</p>
                        </div>
                    </UPopup>
                    <UPopup params={{className: "u_tooltip"}} desc={<span>Owner Email</span>}>
                        <div className={"u_flex-align u_br-light "}>
                            <Icon.Mail className={"u_ml-10"} size={14} fill={COLOR.u_icon_bg}/>
                            <p className="u_small-font u_pl-5 u_mr-10">{`${_CD?.owner?.email}`}</p>
                        </div>
                    </UPopup>
                    <UPopup params={{className: "u_tooltip"}} desc={<span>Company Created Date</span>}>
                        <div className={"u_flex-align u_br-light "}>
                            <Icon.Bank className={"u_ml-10"} size={14} fill={COLOR.u_icon_bg}/>
                            <p className="u_small-font u_pl-5 u_mr-10">{_CD?.createdAt ? moment(_CD?.createdAt).format("DD-MM-YYYY") : '-'}</p>
                        </div>
                    </UPopup>
                    <UPopup params={{className: "u_tooltip"}} desc={<span>Company Establishment Date</span>}>
                        <div className={"u_flex-align u_br-light"}>
                            <Icon.Calendar className={"u_ml-10"} size={14} fill={COLOR.u_icon_bg}/>
                            <p className="u_small-font u_pl-5 u_mr-10">{_CD?.startAt ? moment(_CD?.startAt).format("DD-MM-YYYY") : '-'}</p>
                        </div>
                    </UPopup>
                    <UPopup params={{className: "u_tooltip"}} desc={<span>Account Manager</span>}>
                        <div className={"u_flex-align u_br-light"}>
                            <Icon.User className={"u_ml-10"} size={14} fill={COLOR.u_icon_bg}/>
                            <p className="u_small-font u_pl-5 u_mr-10">{_CD?.accountManager ? getName(_CD?.accountManager): '-'}</p>
                        </div>
                    </UPopup>
                    <UPopup params={{className: "u_tooltip"}} desc={<span>Sales Manager</span>}>
                        <div className={"u_flex-align"}>
                            <Icon.User className={"u_ml-10"} size={14} fill={COLOR.u_icon_bg}/>
                            <p className="u_small-font u_pl-5 u_mr-10">{_CD?.salesManager ? getName(_CD?.salesManager): '-'}</p>
                        </div>
                    </UPopup>
                </div>
                <div className="u_flex-align u_mr-30">
                    <PlanPricingControl />
                    {/* ADMIN instant block - any company, any billing method (owner included) */}
                    <CompanyBlockControl />
                    <UCheckBox
                        id={"autoInvoice"}
                        label={'Auto Billing'}
                        checked={isAutoInvoice}
                        onChange={(e) => handle?.autoBilling(e.target.checked)}
                    />
                </div>
            </div>
            <div className="u_bg-white u_tab-container">
                {_C_CD?.read && <NavLink to={`${url}/company/dashboard`} className="u_small-font " activeClassName="active-tab" isActive={isCompanyTabActive}>Overview</NavLink>}
                {_C_CN?.read && <NavLink to={`${url}/company-notes`} className="u_small-font " activeClassName="active-tab">Notes</NavLink>}
                {/*<NavLink to={`${url}/company-plan`} className="u_small-font " activeClassName="active-tab">Plan</NavLink>*/}
                {_C_COP?.read && <NavLink to={`${url}/org-plan`} className="u_small-font " activeClassName="active-tab">Org Plan</NavLink>}
                {_P_PI?.read  && <NavLink to={`${url}/invoice`} className="u_small-font " activeClassName="active-tab">Proforma Invoice</NavLink>}
                {_P_TI?.read && <NavLink to={`${url}/tax-invoice`} className="u_small-font " activeClassName="active-tab">Tax Invoice</NavLink>}
                { _P_PR?.read && <NavLink to={`${url}/receipt`} className="u_small-font " activeClassName="active-tab">Payment Receipt</NavLink>}
                {(_R_ES?.read || _C_PU?.read || _C_CBR?.read ) && <NavLink to={`${url}/reports`} className="u_small-font " activeClassName="active-tab">Reports</NavLink>}
                <NavLink to={`${url}/partner`} className="u_small-font " activeClassName="active-tab">Partner</NavLink>
                {(_S_BC?.read || _C_W?.read) && <NavLink to={`${url}/cron-qa`} className="u_small-font " activeClassName="active-tab">Cron / QA</NavLink>}
                {/*<NavLink to={`${url}/transaction-details`} className="u_small-font " activeClassName="active-tab">Transaction Details</NavLink>*/}
            </div>
            <Switch>
                <Route path={`${path}/company`} component={true ? CompanyRoute : Error403}/>
                <Route path={`${path}/company-notes`} component={_C_CN?.read ? CompanyNotes : Error403} exact />
                {/*<Route path={`${path}/company-plan`} component={_UR?.company?.modules?.companyPlan?.action?.read?.value ? AddPlan : Error403} exact/>*/}
                <Route path={`${path}/org-plan`} component={_C_COP?.read ? CompanyPlan : Error403} exact/>
                <Route path={`${path}/invoice`} component={_P_PI?.read ? InvoiceList : Error403} exact/>
                <Route path={`${path}/tax-invoice`} component={ _P_TI?.read ? TaxInvoiceList : Error403} exact />
                <Route path={`${path}/receipt`} component={_P_PR?.read ? CompanyReceiptList : Error403} exact />
                <Route path={`${path}/reports`} component={(_R_ES?.read || _C_PU?.read || _C_CBR?.read ) ? ReportsRoute : Error403}/>
                <Route path={`${path}/partner`} component={CompanyPartner} exact/>
                <Route path={`${path}/cron-qa`} component={(_S_BC?.read || _C_W?.read) ? CronQA : Error403} exact/>
                {/*<Route path={`${path}/transaction-details`} component={"Transaction"} exact/>*/}
            </Switch>
        </React.Fragment>
    );
};

export default CompanyDetailsTab;