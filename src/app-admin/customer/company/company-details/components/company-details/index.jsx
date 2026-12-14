/**
 * Company Details Page
 */
import React, {useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import Commonreadonly from "./commonreadonly";
import moment from "moment";
import {getLabelValueFromId} from "ubs-framework/v2/common/function";
import {getCountryInfo} from "../../../../../../store/action/services";
import AccountSalesManager from "./account-sales-manager";
import CompanyContact from "./company-contact";
import UInput from "ubs-framework/v2/UInput";
import {getOrganizationDetail, updateCompanyDetails} from "../../../../../../store/action/organization";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {useParams} from "react-router-dom";
import UButton from "ubs-framework/v2/UButton";
import {notificationToast, errorFocus, getName} from "ubs-framework/v2/common/function";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const CompanyDetails = () => {
    let {orgId} = useParams();

    const _C_CD = useUAC("companyOverview", "companyDetail")
    const _CI = useSelector(e => e?.auth?.countryInfo)
    const _CD = useSelector((e) => e.auth.companyDetail)
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    const [stateValue, setStateValue] = useState({});
    const [allValues, setAllValues] = useState({});
    const [allValuesBackup, setAllValuesBackup] = useState({});
    const [isChange, setIsChange] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (_CD?.country) {
            dispatch(getCountryInfo({country: _CD?.country}, res => {
                setStateValue(getLabelValueFromId(res?.results, _CD?.state))
            }))
        }
    }, [_CD?.country]);

    useEffect(() => {
        if (_CD) {
            const initialData = {
                companyDisplayName: _CD?.companyDisplayName || "",
                monthlyRecurringRevenue: _CD?.monthlyRecurringRevenue || "",
            };
            setAllValues(initialData);
            setAllValuesBackup(initialData);
        }
    }, [_CD]);

    useEffect(() => {
        dispatch(getOrganizationDetail({orgId}, res => {}))
    }, []);

    useEffect(() => {
        if(JSON?.stringify(allValues ?? {}) !== JSON?.stringify(allValuesBackup ?? {})){
            setIsChange(true)
        }else {
            setIsChange(false);
        }
    }, [allValues]);


    const handle = {
        onChange: (e, name) => {
            setAllValues(_ => ({..._, [name]: e?.target?.value}));
        },
        save : () => {
            if (validator?.current?.allValid()) {
                setLoading(true);
                const data = {
                    orgId,
                    companyDisplayName : allValues?.companyDisplayName,
                    monthlyRecurringRevenue : allValues?.monthlyRecurringRevenue,
                }
                dispatch(updateCompanyDetails(data, res => {
                    setLoading(false);
                    if (res?.statusCode === 200) {
                        notificationToast("success", "Update", "Updated Successfully!");
                        setIsChange(false)
                    }
                }))
            } else {
                errorFocus()
                validator?.current?.showMessages();
            }
        },
        discard : () => {
            setIsChange(false);
            setAllValues(allValuesBackup);
        },
    }

    return (
        <React.Fragment>
            <div className="u_header-filters u_content-header">
                <h2>Company Details</h2>
                {isChange && <div className="u_flex">
                    <UButton loading={loading} disable={loading} variant="white" type="cancel" cn="u_ml-10" onClick={() => handle.discard()}/>
                    <UButton loading={loading} disable={loading} variant="blue" type="save" cn="u_ml-10" onClick={() => handle.save()}/>
                </div>}
            </div>
            <div className={"u_overflow-y-auto"} style={{height: 'calc(100% - 100px)'}}>
                <div className={`u_m-20 ${_C_CD?.update ? "":"u_disable"}`}>
                    <div className="u_row u_m-5">
                        <Commonreadonly value={_CD?.company} label={"Company Name"}/>
                        <div className="u_col-4">
                            <UInput className="u_mb-20" label={"Billing Name"} hasError={false}>
                                <input value={allValues?.companyDisplayName ?? "-"} name="companyDisplayName" placeholder=" "  className="u_login-input" onChange={(e) => handle?.onChange(e, "companyDisplayName")}/>
                            </UInput>
                        </div>
                        <Commonreadonly value={_CD?.category} label={"Category"}/>
                        {/*<div className="u_col-4">*/}
                        {/*    <UInput className="u_mb-20" label={"MRR"} hasError={false}>*/}
                        {/*        <input value={allValues?.monthlyRecurringRevenue ?? "-"} name="monthlyRecurringRevenue" placeholder=" "  className="u_login-input" onChange={(e) => handle?.onChange(e, "monthlyRecurringRevenue")}/>*/}
                        {/*    </UInput>*/}
                        {/*</div>*/}
                        <Commonreadonly value={_CD?.orgId} label={"Company ID"}/>
                        <Commonreadonly value={getName(_CD?.owner)} label={"Owner"}/>
                        <Commonreadonly value={_CD?.owner?.email} label={"Email"}/>
                        <Commonreadonly value={_CD?.isEnabled ? "Active" : "Inactive"} label={"Status"}/>
                        <Commonreadonly value={_CD?.createdAt ? moment(_CD?.createdAt).format("DD/MM/YYYY hh:mm:ss A") : '-'} label={"Created Date"}/>
                        <Commonreadonly value={_CD?.address1} label={"Address"}/>
                        <Commonreadonly value={_CD?.city} label={"City"}/>
                        <Commonreadonly value={_CD?.country ? getLabelValueFromId(_CI, _CD?.country, 'value', 'label')?.label : "-"} label={"Country"}/>
                        <Commonreadonly value={stateValue?.label} label={"State"}/>
                        <Commonreadonly value={_CD?.zip} label={"Pincode"}/>
                        <Commonreadonly value={_CD?.startAt ? moment(_CD?.startAt).format("DD/MM/YYYY") : '-'} label={"Company Establishment Date"}/>
                    </div>
                </div>
                {/*<AccountSalesManager/>*/}
                {/*<CompanyContact/>*/}
            </div>

        </React.Fragment>
    );
};

export default CompanyDetails;
