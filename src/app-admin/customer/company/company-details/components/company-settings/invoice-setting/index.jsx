import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useHistory, useParams, useRouteMatch } from "react-router-dom";
import UInput from "ubs-framework/v2/UInput";
import { useDispatch, useSelector } from "react-redux";
import { useForceUpdate } from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import UPopup from "ubs-framework/v2/UPopup";
import {getCurrency, getSubCompany, invoiceSettingUpdate, invoiceSettingFetch} from "../../../../../../../store/action/organization";
import * as UTable from "ubs-framework/v2/common/UTable";
import Select from "react-select";
import {constant, INVOICE_SETTING_TYPE} from "../../../../../../../common/constant";
import UButton from "ubs-framework/v2/UButton";
import {getKeyName} from "ubs-framework/v2/common/function";
import {showMoreText} from "ubs-framework/v2/ShowMoreText";
import {showToastSuccess} from "ubs-framework/v2/common/function";
import {listTooltip} from "../../../../../../../common/components/tooltip";
import CompanyActivityLog from "../../company-plan/company-plan-log";
import InvoiceEmailSelect from "../../../../../../../common/components/email-select";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import {getCountryInfo} from "../../../../../../../store/action/services";
import CompanyPlanActivityLog from "../../company-plan/company-plan-activity-log";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const InvoiceSetting = (props) => {
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    let {orgId} = useParams();
    const dispatch = useDispatch();
    const _UR = useSelector((e) => e.auth.uacRole);
    const _CD = useSelector((e) => e.auth.companyDetail)
    const _IS = useSelector((e) => e.auth.invoiceSetting)
    const _C_CSI = useUAC("companyOverview", "companySettinginvoice")
    const history = useHistory();
    const {url} = useRouteMatch();
    const moved = !props?.readonly;
    const noEdit = props?.readonly || moved || !_C_CSI?.update;

    const [viewHistory, setViewHistory] = useState("");
    const [currencyList, setCurrencyList] = useState([]);
    const [loader, setLoader] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isChange, setIsChange] = useState(false);
    const [typeChanged, setTypeChanged] = useState(false);
    const [totalRecords, setTotalRecords] = useState(0);
    const [gstErrors, setGstErrors] = useState({});
    const [panErrors, setPanErrors] = useState({});
    const [countryList, setCountryList] = useState([])
    const [stateList, setStateList] = useState([])
    const GST_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

    const [allValues, setAllValues] = useState({
        visibilityType: "",
        list: [],
        originalData: null,
        emails: [],
        isNonEssEnabled: false,
    });
    useEffect(() => {
        dispatch(getCountryInfo({}, res => {
            setCountryList(res?.results || [])
        }))
    }, [dispatch]);

    const countryIds = useMemo(() => {
        if (allValues?.list?.length > 0) {
            return [...new Set(allValues?.list?.map(company => company?.country).filter(Boolean))];
        }
        return [];
    }, [allValues?.list?.map(company => company?.country).join(',')]);

    useEffect(() => {
        if (countryIds.length > 0) {
            const newStateList = {};
            let fetchCount = 0;

            countryIds?.forEach(countryId => {
                dispatch(getCountryInfo({ country: countryId }, res => {
                    newStateList[countryId] = res?.results || [];
                    fetchCount++;

                    if (fetchCount === countryIds?.length) {
                        setStateList(newStateList);
                    }
                }));
            });
        }
    }, [countryIds, dispatch]);

    useEffect(() => {
        if(!props?.readonly) fetchInvoiceSettings();
        fetchCurrencyList();
    }, [_IS?.currentPage, _IS?.limit]);

    const fetchCurrencyList = () => {
        dispatch(
            getCurrency({currency: true}, (res) => {
                const List = res?.currency?.map(c => ({
                    ...c,
                    label: `${c?.value}-${c?.obj?.code}-${c?.label}`
                })) ?? [];
                setCurrencyList(List);
            })
        );
    };

    useEffect(() => {
        if (typeChanged) {
            fetchSubCompanies();
        }
        setTypeChanged(false);
    }, [typeChanged]);

    const fetchSubCompanies = () => {
        setLoader(true);
        const params = {
            _id: _CD?._id,
            visibilityType: allValues.visibilityType,
            limit: _IS?.limit,
            currentPage: _IS?.currentPage,
            totalRecords: totalRecords
        };
        dispatch(getSubCompany(params, (res) => {
            setLoader(false);
            if (res?.result?.length > 0) {
                setAllValues(prev => ({
                    ...prev,
                    list: res?.result?.map(company => ({
                        ...company,
                        companyDisplayName: company?.companyDisplayName
                    }))
                }));
            }
        }));
    };
    const fetchInvoiceSettings = () => {
        const params = {
            orgId: orgId,
            limit: _IS?.limit,
            currentPage: _IS?.currentPage,
            totalRecords: totalRecords
        };
        dispatch(invoiceSettingFetch(params, (res) => {
            if (res?.statusCode === 200 && res?.result) {
                setLoader(false);
                const result = res.result[0];
                const isNonEssEnabled = result?.invoiceSetting?.isNonEssEnabled ?? false;
                setAllValues({
                    visibilityType: result?.invoiceSetting?.visibilityType ?? "",
                    list: res.result,
                    originalData: res.result,
                    emails: result?.invoiceEmail || [],
                    isNonEssEnabled: isNonEssEnabled,
                });
                dispatch({ type: 'INVOICE_SETTING', payload: { isNonEssEnabled } });
                setTotalRecords(res?.result?.length)
            }
        }));
    };
    const prepareApiData = () => {
        const baseData = {
            orgId: orgId,
            visibilityType: allValues?.visibilityType,
            currentPage: _IS?.currentPage,
        };
        const originalInvoiceSetting = allValues.originalData?.[0]?.invoiceSetting;
        if (allValues.isNonEssEnabled !== (originalInvoiceSetting?.isNonEssEnabled ?? false)) {
            baseData.isNonEssEnabled = allValues.isNonEssEnabled;
        }

        if (allValues.visibilityType === 1) {
            const mainCompany = allValues.list[0];
            const originalCompany = allValues.originalData?.[0];

            // Check for billing name change
            if (mainCompany?.companyDisplayName !== originalCompany?.companyDisplayName) {
                baseData.companyDisplayName = mainCompany?.companyDisplayName || null;
            }

            //check for register company
            if(mainCompany?.register !== originalCompany?.register) {
                baseData.register = mainCompany?.register;
            }

            //check for rounding company
            if(mainCompany?.rounding !== originalCompany?.rounding) {
                baseData.rounding = mainCompany?.rounding;
            }

            // Check for currency change
            if (mainCompany?.invoiceSetting?.currency !== originalCompany?.invoiceSetting?.currency) {
                baseData.currency = mainCompany?.invoiceSetting?.currency;
                baseData.currencyCode = mainCompany?.invoiceSetting?.currencyCode;
            }

            // check for GST change
            if(mainCompany?.GSTNumber !== originalCompany?.GSTNumber){
                baseData.GSTNumber = mainCompany?.GSTNumber || null;
            }

            //check for PAN change
            if(mainCompany?.pan !==originalCompany?.pan){
                baseData.pan = mainCompany?.pan  || null;
            }

            // Check for emails change
            if (JSON.stringify(allValues?.emails) !== JSON.stringify(originalCompany?.invoiceEmail)) {
                baseData.emails = allValues?.emails || [];
            }
            return baseData;
        }

        if (allValues.visibilityType === 2) {
            const mainCompany = allValues.list[0];
            const subCompanies = allValues.list.slice(1);
            const originalMainCompany = allValues.originalData?.[0];

            const mainNameChanged = mainCompany?.companyDisplayName !== originalMainCompany?.companyDisplayName;
            const mainCurrencyChanged = mainCompany?.invoiceSetting?.currency !== originalMainCompany?.invoiceSetting?.currency;
            const mainGstChanged = mainCompany?.GSTNumber !== originalMainCompany?.GSTNumber;
            const mainPanChanged = mainCompany?.pan !== originalMainCompany?.pan;
            const mainRegisterChanged = mainCompany?.register !== originalMainCompany?.register;
            const mainRoundingChanged = mainCompany?.rounding !== originalMainCompany?.rounding;
            // Collect changed subcompanies
            const changedSubCompanies = subCompanies
                .map((company, index) => {
                    const originalCompany = allValues.originalData?.[index + 1];
                    const nameChanged = company.companyDisplayName !== originalCompany?.companyDisplayName;
                    const currencyChanged = company.invoiceSetting?.currency !== originalCompany?.invoiceSetting?.currency;
                    const gstChanged = company?.GSTNumber !== originalCompany?.GSTNumber;
                    const panChanged = company?.pan !== originalCompany?.pan;
                    const registerChanged = company?.register !== originalCompany?.register;
                    const roundingChanged = company?.rounding !== originalCompany?.rounding;

                   if (nameChanged || registerChanged || roundingChanged || currencyChanged || gstChanged || panChanged) {
                        const changes = {
                              _id: company._id,
                        };
                        if (nameChanged) {
                            changes.billingName = company.companyDisplayName;
                        }
                        if (registerChanged){
                            changes.register = company.register;
                        }
                       if (roundingChanged){
                           changes.rounding = company.rounding;
                       }
                        if (currencyChanged) {
                            changes.currency = company.invoiceSetting?.currency;
                            changes.currencyCode = company.invoiceSetting?.currencyCode;
                        }
                        if (gstChanged) {
                            changes.GSTNumber = company.GSTNumber;
                        }
                        if (panChanged) {
                            changes.pan = company.pan;
                        }
                        return changes;
                    }
                    return null;
                }).filter(Boolean);

            // Add main company changes
            if (mainNameChanged) {
                baseData.companyDisplayName = mainCompany?.companyDisplayName;
            }

            if (mainCurrencyChanged) {
                baseData.currency = mainCompany?.invoiceSetting?.currency;
                baseData.currencyCode = mainCompany?.invoiceSetting?.currencyCode;
            }

            // Add subcompany changes
            if (changedSubCompanies.length > 0) {
                baseData.subCompanies = changedSubCompanies;
            }

            if (mainRegisterChanged) {
                baseData.register = mainCompany?.register;
            }
            if (mainRoundingChanged) {
                baseData.rounding = mainCompany?.rounding;
            }

            if (mainGstChanged) {
                baseData.GSTNumber = mainCompany?.GSTNumber;
            }

            if(mainPanChanged) {
                baseData.pan = mainCompany?.pan;
            }

            if (JSON.stringify(allValues?.emails) !== JSON.stringify(originalMainCompany?.invoiceEmail)) {
                baseData.emails = allValues?.emails || [];
            }

            return baseData;
        }

        return baseData;
    };
    useEffect(() => {
        if (props?.invoiceData) {

            let listData = [];
            let result = null;
            if (Array.isArray(props.invoiceData)) {
                listData = props.invoiceData;
                result = props.invoiceData[0];
            }else if(props.invoiceData.company) {
                listData = [props.invoiceData.company];
                result = props.invoiceData.company;
            }
            setAllValues({
                visibilityType: result?.invoiceSetting?.visibilityType ?? "",
                list: listData,
                originalData: listData,
                emails: result?.invoiceEmail || [],
                isNonEssEnabled: result?.invoiceSetting?.isNonEssEnabled ?? false,
            });
            setLoader(false);
        }
    }, [props?.invoiceData]);

    const table = {
        pagination: (payload) => {
            dispatch({type: "INVOICE_SETTING", payload: payload})
        },
    }

    const handle = {
        change: (value, name) => {
            setIsChange(true);

            if (name === 'visibilityType') {
                setTypeChanged(true);
                setAllValues(prev => ({...prev, [name]: value}));
            } else {
                setAllValues(prev => ({...prev, [name]: value}));
            }
        },

        billingNameChange: (value, index) => {
            setIsChange(true);
            setAllValues(prev => {
                const updatedList = [...prev.list];
                updatedList[index] = {
                    ...updatedList[index],
                    companyDisplayName: value
                };
                return {
                    ...prev,
                    list: updatedList
                };
            });
        },

        currencyChange: (value, index) => {
            setIsChange(true);
            const selectedCurrency = currencyList?.find(currency => currency.value === value);

            setAllValues(prev => {
                const updatedList = [...prev.list];
                updatedList[index] = {
                    ...updatedList[index],
                    invoiceSetting: {
                        ...updatedList[index].invoiceSetting,
                        currency: value,
                        currencyCode: selectedCurrency?.obj?.code || ""
                    }
                };
                return {
                    ...prev,
                    list: updatedList
                };
            });
        },
        gstChange: (value, index) => {
            setIsChange(true);

            const isValid = value === "" || GST_PATTERN.test(value);

            setGstErrors(prev => ({
                ...prev,
                [index]: !isValid
            }));

            setAllValues(prev => {
                const updatedList = [...prev.list];
                updatedList[index] = {
                    ...updatedList[index],
                    GSTNumber: value
                };
                return {
                    ...prev,
                    list: updatedList
                };
            })
        },
        panChange: (value, index) => {
            setIsChange(true);

            const isValid = value === "" || PAN_PATTERN.test(value);

            setPanErrors(prev => ({
                ...prev,
                [index]: !isValid
            }));

            setAllValues(prev => {
                const updatedList = [...prev.list];
                updatedList[index] = {
                    ...updatedList[index],
                    pan: value
                };
                return {
                    ...prev,
                    list: updatedList
                };
            })
        },
        registerChange: (value, index) => {
            setIsChange(true);
            setAllValues(prev => {
                const updatedList = [...prev.list];
                updatedList[index] = {
                    ...updatedList[index],
                    register: value
                };
                return {
                    ...prev,
                    list: updatedList
                };
            })
        },
        roundingChange: (value, index) => {
            setIsChange(true);
            setAllValues(prev => {
                const updatedList = [...prev.list];
                updatedList[index] = {
                    ...updatedList[index],
                    rounding: value
                };
                return {
                    ...prev,
                    list: updatedList
                };
            })
        },

        save: () => {
            let hasError = false;
            const newGstErrors = {};
            const newPanErrors = {};

            allValues.list.forEach((company, index) => {
                // Validate GST
                if (company.GSTNumber && company.GSTNumber.trim() !== "") {
                    if (!GST_PATTERN.test(company.GSTNumber)) {
                        newGstErrors[index] = true;
                        hasError = true;
                    }
                }

                // Validate PAN
                if (company.pan && company.pan.trim() !== "") {
                    if (!PAN_PATTERN.test(company.pan)) {
                        newPanErrors[index] = true;
                        hasError = true;
                    }
                }
            });

            if (hasError) {
                setGstErrors(newGstErrors);
                setPanErrors(newPanErrors);
                return; // Don't proceed with save
            }

            // Validate all fields before saving
            if (!validator.current.allValid()) {
                validator.current.showMessages();
                forceUpdate();
                return;
            }

            setSaving(true);
            const apiData = prepareApiData();
            dispatch(invoiceSettingUpdate(apiData, (res) => {
                setSaving(false);
                if (res?.statusCode === 200) {
                    setIsChange(false);
                    showToastSuccess(res?.msg);
                    fetchInvoiceSettings();
                }
            }));
        },

        cancel: () => {
            setIsChange(false);
            setGstErrors({});
            setPanErrors({});
            const original = allValues.originalData;
            const invoiceSetting = original?.[0]?.invoiceSetting;
            setAllValues({
                visibilityType: invoiceSetting?.visibilityType ?? "",
                list: original,
                originalData: original,
                emails: original?.[0]?.invoiceEmail || [],
                isNonEssEnabled: invoiceSetting?.isNonEssEnabled ?? false,
            });
        },
        activityLog: (e) => {
            e?.stopPropagation?.();
            setViewHistory({open: true});
        },
        closeHistory: () => {
            setViewHistory(null);
        },
        changeEmails: (emailArray) => {
            setIsChange(true);
            const emails = emailArray?.map(item => item.value) || [];
            setAllValues(prev => ({
                ...prev,
                emails: emails
            }));
        },
    };

    const header = useMemo(() => [
        {
            title: "Company Name",
            param: "company",
            render: (row, index) => {
                const isMainCompany = allValues?.visibilityType === 2 && index === 0;
                return (
                    <div className="u_flex u_align-center u_gap-5">
                        <span>{row?.company || "-"}</span>
                        {isMainCompany && (<div className="u_badge-label u_badge-label__orange">Main Company</div>)}
                    </div>
                );
            },
        },
        {
            title: "Registered",
            param: "registered",
            render: (row, index) => {
                const isMainCompany = allValues?.visibilityType === 2 && index === 0;
                return (
                    <div className="u_flex u_align-center u_gap-5">
                        <UCheckBox
                            id={`registered${index}`}
                            label=''
                            checked={row?.register ?? false}
                            onChange={(e) => handle.registerChange(e.target.checked, index)}
                            disableClass={noEdit}
                        />
                    </div>
                );
            },
        },
        // {
        //     title: "Rounding",
        //     param: "rounding",
        //     render: (row, index) => {
        //         const isMainCompany = allValues?.visibilityType === 2 && index === 0;
        //         return (
        //             <div className="u_flex u_align-center u_gap-5">
        //                 <UCheckBox
        //                     id={`rounding${index}`}
        //                     label=''
        //                     checked={row?.rounding ?? false}
        //                     onChange={(e) => handle.roundingChange(e.target.checked, index)}
        //                     disableClass={props?.readonly}
        //                 />
        //             </div>
        //         );
        //     },
        // },
        {
            title: "Billing Name",
            param: "billingName",
            render: (row, index) => (
                <div style={{width:"300px"}}>
                    <UInput hasError={false}>
                        <input
                            className="u_input-small u_cp"
                            type="text"
                            placeholder="Enter billing name"
                            value={(row?.companyDisplayName ?? row?.billingName) ?? ""}
                            onChange={(e) => handle.billingNameChange(e.target.value, index)}
                            onBlur={() => validator.current.showMessages()}
                            disabled={noEdit}
                        />
                    </UInput>
                </div>
            ),
        },
        {
            title: "Currency",
            param: "currencyName",
            render: (row, index) => (
                <div style={{width:"300px"}} className={`${noEdit ? "u_disable" : ""}`}>
                    <UInput select asterisk hasError={false} selectValue={row?.invoiceSetting?.currency}>
                        <Select
                            className="u_input-select-inner u_input-small"
                            classNamePrefix="u_select"
                            options={currencyList}
                            placeholder=" "
                            value={getKeyName(currencyList, row?.invoiceSetting?.currency)}
                            name='currency'
                            maxMenuHeight={120}
                            onChange={e => handle.currencyChange(e?.value, index)}
                            onBlur={() => validator.current.showMessages()}
                        />
                    </UInput>
                </div>
            ),
        },
        {
            title: "GST",
            param: "gst",
            render: (row, index) => (
                <div style={{width: "300px"}}>
                    <UInput hasError={gstErrors[index] ? <div className="u_error_message">GST format: 27ABCDE1234F1Z5</div> : false}>
                        <input
                            className='u_input-small'
                            type="text"
                            placeholder="Enter GST Number"
                            value={row?.GSTNumber ?? ""}
                            onChange={(e) => handle.gstChange(e.target.value.trim().toUpperCase(), index)}
                            onBlur={() => validator.current.showMessages()}
                            disabled={noEdit}
                            maxLength={15}
                        />
                    </UInput>
                </div>
            )
        },
        {
            title: "PAN",
            param: "pan",
            render: (row, index) => (
                <div style={{width: "300px"}}>
                    <UInput hasError={panErrors[index] ? <div className="u_error_message">PAN format: AAAPK1234A</div> : false}>
                        <input
                            className='u_input-small'
                            type="text"
                            placeholder="Enter PAN Number"
                            value={row?.pan ?? ""}
                            onChange={(e) => handle.panChange(e.target.value.trim().toUpperCase(), index)}
                            onBlur={() => validator.current.showMessages()}
                            disabled={noEdit}
                            maxLength={10}
                        />
                    </UInput>
                </div>
            )
        },
        {
            title: "Owner Name",
            param: "ownerDetails",
            render: (row) => {
                const owners = Array.isArray(row?.ownerDetails) ? row.ownerDetails : row?.ownerDetails ? [row.ownerDetails] : [];
                return owners.length ? listTooltip(owners, constant.S3_URL) : "-";
            }
        },
        {
            title: "Owner Email",
            param: "owneremail",
            render: (row) => row?.ownerDetails?.email ?? "-",
        },
        {
            title: "Owner Contact Number",
            param: "primaryPhone",
            render: (row) => row?.primaryPhone ?? "-",
        },
        {
            title: "Alternate Number",
            param: "secondaryPhone",
            render: (row) => row?.secondaryPhone ?? "-",
        },
        {
            title: "Address",
            param: "address",
            headerClassName: "u_w-25",
            dataClassName: "u_w-25",
            render: (row) => {
                const address = row?.address1 ?? "-";
                return (
                    <div>{address ? showMoreText(address, 30) : "-"}</div>
                );
            }
        },
        {
            title: "Country",
            param: "Country",
            render: (row) => {
                const country = countryList?.find(c => c._id === row?.country);
                return country?.name ?? "-";
            },
        },
        {
            title: "State",
            param: "State",
            render: (row) => {
                const countryStates = stateList[row?.country] || [];
                const state = countryStates?.find(s => s._id === row?.state);
                return state?.name ?? "-";
            },
        },
    ], [allValues?.list, allValues?.visibilityType, currencyList, countryList, stateList]);

    return (
        <>
            <div className={"u_layout-storage"}>
                {!props?.readonly && <div className="u_header-filters u_content-header">
                    <h2>Invoice Setting</h2>
                    <div className="u_flex u_align-center u_gap-15">
                        <UPopup params={{className: "u_tooltip"}} desc={<span>View Activity Log</span>}>
                            <div className="u_icon-rollover u_filters-icon u_cp" onClick={() => handle.activityLog()}>
                                <Icon.History fill={COLOR.u_icon_bg} size={18}/>
                            </div>
                        </UPopup>

                        {isChange && !moved && (<div className="u_flex u_gap-10">
                            <UButton disable={saving} variant="white" type="cancel" cn="u_ml-10" onClick={handle.cancel}/>
                            <UButton disable={saving} variant="blue" type="Save" cn="u_ml-10" onClick={handle.save}/>
                        </div>)}
                    </div>
                </div>}
                {moved && (
                    <div className="u_flex u_align-center u_content-between u_gap-10 u_p-10 u_bg-orange-1 u_radius-4 u_m-10">
                        <p className="u_font-12 u_color-font">Billing details moved. Edit them under Billing &gt; Billing Details. This page is read-only and will be removed.</p>
                        <UButton variant="white" cn="u_ws-nowrap" title="Open Billing Details" onClick={() => history.push(url.replace(/\/settings\/invoice\/?$/, "/billing/details"))}>Open Billing Details</UButton>
                    </div>
                )}
                <div className="u_m-20">
                    <div className="u_row">
                        <div className={`u_col-3 ${noEdit ? "u_disable" : ""}`}>
                            <UInput label="Billing Type" select asterisk hasError={validator?.current.message('visibilityType', allValues?.visibilityType, 'required')} selectValue={allValues?.visibilityType}>
                                <Select
                                    className="u_input-select-inner"
                                    classNamePrefix="u_select"
                                    options={INVOICE_SETTING_TYPE}
                                    placeholder=" "
                                    name='Billing Type'
                                    value={INVOICE_SETTING_TYPE?.find(option => option.value === allValues?.visibilityType)}
                                    onChange={(e) => handle.change(e.value, 'visibilityType')}
                                    maxMenuHeight={120}
                                />
                            </UInput>
                        </div>
                        <div className={`u_col-3 ${noEdit ? "u_disable" : ""}`}>
                            <UInput label="Email" hasError={false}  selectValue={allValues?.emails?.length > 0}>
                                <InvoiceEmailSelect
                                    className={"u_w-full"}
                                    placeholder=""
                                    value={allValues?.emails?.filter(email => email.trim() !== "")?.map(email => ({label: email, value: email})) || []}
                                    onChange={(e) => handle.changeEmails(e)}
                                    params={{isMulti: true, menuPlacement: 'auto'}}
                                    isDisabled={noEdit}
                                />
                            </UInput>
                        </div>
                        <div className={`u_col-3 u_mt-15 ${noEdit ? "u_disable" : ""}`}>
                            <UCheckBox
                                id={`nonESS`}
                                label='Enable Non-ESS Employee'
                                checked={allValues.isNonEssEnabled ?? false}
                                onChange={(e) => handle.change(e.target.checked, 'isNonEssEnabled')}
                                isDisabled={noEdit}
                                disableClass={noEdit}
                            />
                        </div>
                    </div>
                </div>
                <UTable.Table
                    header={header}
                    data={allValues?.list}
                    skeletonColumn={11}
                    dataLoading={loader}
                    onPagination={!props?.invoiceData ? table.pagination : undefined}
                    totalRecords={totalRecords}
                    currentPage={_IS?.currentPage}
                    limit={_IS?.limit}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-resource-no-sticky u_first-column-sticky'}
                />
            </div>
            {viewHistory?.open && <CompanyPlanActivityLog orgId={_CD?._id} invoice={true} onClose={handle.closeHistory}/>}
        </>
    );
}

export default InvoiceSetting;