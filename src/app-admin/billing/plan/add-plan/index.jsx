import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useHistory, useParams} from "react-router-dom";
import UInput from "ubs-framework/v2/UInput";
import Select from "react-select";
import Validator from "simple-react-validator";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import {getKeyName} from "ubs-framework/v2/common/function";
import {useDispatch, useSelector} from "react-redux";
import {assignCompanyPlan, createPlans, fetchPlanKeys, getCompanyPlan, planDetails, planList, updateCompanyPlan, updatePlans} from "../../../../store/action/plan";
import ViewPlanNotes from './plan-notes';
import {getDate, mergeObjects, notificationToast, numberWithComaToFixed} from "ubs-framework/v2/common/function";
import PlanProduct from "./plan-product";
import ProductSummary, { TAX_KNOWN } from "./product-summary";
import UButton from "ubs-framework/v2/UButton";
import URadio from "ubs-framework/v2/URadio";
import * as Icon from 'ubs-icons';
import UToggleSwitch from "ubs-framework/v2/UToggleSwitch"
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR, PLAN_CURRENCY} from "../../../../common/constant";
import CompanyActivityLog from "../../../customer/company/company-details/components/company-plan/company-plan-log";
import {PRODUCT_LIST ,PLAN_TYPE} from "../../../../common/constant";
import { dateFormatter } from "ubs-framework/v2/common/function";
import { clearValidation } from "ubs-framework/v2/common/function";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import {useUAlert} from "ubs-framework/v2/UAlert";
import {globalInvoiceSettingFetch} from "../../../../store/action/setting";
import {billingDetailRead} from "../../../../store/action/billing-detail";
import UTags from "ubs-framework/v2/UTags";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const PAYMENT_TYPE = [
    {label: 'Monthly', value: 'monthly'},
    {label: 'Quarterly', value: 'quarterly'},
    {label: 'Half Yearly', value: 'half-yearly'},
    {label: 'Yearly', value: 'yearly'},
    {label: 'Fix Pay', value: 'fix'}
]

const AddPlan = (props) => {
    const {id, orgId} = useParams();
    const history = useHistory();
    const dispatch = useDispatch()
    const alert = useUAlert();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const allPlanKeys = useSelector(state => state.auth.planKeys);
    const companyDetail = useSelector(state => state.auth.companyDetail);
    const companyDbId = orgId && companyDetail?.orgId === orgId ? companyDetail?._id : undefined;
    const _P_PI = useUAC("billing", "proformaInvoice");

    const [loading,setLoading] = useState(false)
    const [actualKeys, setActualKeys] = useState(null)
    const [planKeys, setPlanKeys] = useState(props?.planData?.result?.planKeys || {});
    const [list, setList] = useState(null);
    const [planId, setplanId] = useState("")
    const [openHistory, setOpenHistory] = useState('');
    const [showProductErrors, setShowProductErrors] = useState(false);
    const [isChange, setIsChange] = useState(false)
    const [selectedProduct, setSelectedProduct] = useState(null)
    const [activeProducts, setActiveProducts] = useState([])
    const [openViewModal, setOpenViewModal] = useState(false)
    const [openModal, setOpenModal] = useState(false);
    const [allValues, setAllValues] = useState(props?.planData?.result || {
        plan: '',
        minimumEmp: 0,
        price: 0,
        plan_code: '',
        attachment_size_limit_mb: 0,
        plan_type: '',
        currency: null,
        planDays: '',
        plan_note: [],
        notes: "",
        isVisibleOnWebsite: false,
        type: "",
        isFree: true,
        isAutoInvoice: false,
        applyFromToday: true,
        discount: { MONTHLY: 0, QUARTERLY: 0, HALF_YEARLY: 0, YEARLY: 0 }
    });
    const [assignValue, setAssignValue] = useState(props?.planData?.result || {
        planId: null,
        start: new Date()
    });
    const [globalInvoiceData, setGlobalInvoiceData] = useState("");
    const [taxType, setTaxType] = useState(orgId ? null : "CGST_SGST");
    const [grandTotal, setGrandTotal] = useState(0);
    const validateAllActiveProducts = () => {
        let isValid = true;

        if (validator?.current?.fields) {
            Object.keys(validator.current.fields).forEach(field => {
                if (field.includes('_minEmployee') || field.includes('_price') || field.includes('_start') || field.includes('_end')) {
                    clearValidation(validator,[field])
                }
            });
        }

        Object.entries(planKeys).forEach(([productKey, productData]) => {
            if (productKey === 'payroll') {
                return;
            }
            if (productData.default?.access) {
                if (!Number(productData.default?.minEmployee)) {
                    validator.current.showMessageFor(`${productKey}_minEmployee`);
                    isValid = false;
                }
                if (productData.default.price === null  || productData.default.price === "") {
                    validator.current.showMessageFor(`${productKey}_price`);
                    isValid = false;
                }
                if (orgId) {
                    if (!productData.default?.start) {
                        validator.current.showMessageFor(`${productKey}_start`);
                        isValid = false;
                    }
                    if (!productData.default?.end) {
                        validator.current.showMessageFor(`${productKey}_end`);
                        isValid = false;
                    }
                    // Only validate payment_duration if auto invoice is enabled
                    if (allValues?.isAutoInvoice && !productData.default?.payment_duration) {
                        validator.current.showMessageFor(`${productKey}_payment_duration`);
                        isValid = false;
                    }
                }
            }
        });

        return isValid;
    };
    const handle = {
        response: (res) => {
            let notes = [];
            if (Array.isArray(res?.plan_note)) {
                if (res.plan_note.length && typeof res.plan_note[0] === 'object') {
                    notes = res.plan_note;
                } else {
                    notes = res.plan_note.map(n => ({ note: n }));
                }
            } else if (typeof res?.plan_note === "string") {
                notes = res.plan_note;
            }
            setAllValues({
                plan: res?.plan || '',
                minimumEmp: res?.minimumEmp || 0,
                price: res?.price || 0,
                plan_code: res?.plan_code || '',
                attachment_size_limit_mb: res?.attachment_size_limit_mb || 0,
                plan_type: getKeyName(PAYMENT_TYPE, res?.plan_type) || '',
                currency: res?.currency || null,
                plan_note: notes,
                notes:  notes[0]?.note ?? notes,
                isVisibleOnWebsite: res?.isVisibleOnWebsite,
                isVisibleOnApp: res?.isVisibleOnApp,
                type: res?.type,
                planDays: res?.planDays,
                isFree: res?.isFree ?? true,
                isAutoInvoice: res?.isAutoInvoice ?? false,
                discount: res?.discount || { MONTHLY: 0, QUARTERLY: 0, HALF_YEARLY: 0, YEARLY: 0 }
            });
            const baseKeys = props?.planData?.result?.planKeys || actualKeys || {};
            let activeKeys = Object.keys(res)
                Object.keys(actualKeys).forEach(planKey => {
                    if (!activeKeys.includes(planKey)) {
                        actualKeys[planKey].default.access = false
                    }
                })
            const merged = JSON.parse(JSON.stringify(baseKeys));
            Object.keys(res).forEach(productKey => {
                if (merged[productKey] && typeof res[productKey] === 'object') {
                    Object.keys(res[productKey]).forEach(moduleKey => {
                        if (merged[productKey][moduleKey] && typeof res[productKey][moduleKey] === 'object') {
                            merged[productKey][moduleKey] = {
                                ...merged[productKey][moduleKey],
                                ...res[productKey][moduleKey],
                                limit: res[productKey][moduleKey]?.limit ?? 0
                            };
                        } else {
                            merged[productKey][moduleKey] = res[productKey][moduleKey];
                        }
                    });
                }
            });
            Object.keys(res).forEach(productKey => {
                if (merged[productKey]?.default) {
                    if (merged[productKey].default.minEmployee === null) {
                        merged[productKey].default.minEmployee = '';
                    }
                    if (merged[productKey].default.maxEmployee === null || merged[productKey].default.maxEmployee === undefined) {
                        merged[productKey].default.maxEmployee = '';
                    }
                    if (merged[productKey].default.price === null) {
                        merged[productKey].default.price = '';
                    }
                }
            });
            setPlanKeys(JSON.parse(JSON.stringify(merged)));

        },
        change: (e, name) => {
            setIsChange(true)
            setAllValues({...allValues, [name]: e});
        },
        discountChange: (value, key) => {
            setIsChange(true);
            const numVal = value === '' ? '' : Math.min(100, Math.max(0, Number(value)));
            setAllValues(prev => ({
                ...prev,
                discount: { ...prev.discount, [key]: numVal }
            }));
        },
        changeAssign: (e, name) => {
            setIsChange(true)
            setAssignValue({...assignValue, [name]: e});
            if (name === 'planId') get.planDetails(e)
        },
        save: () => {
            const productsValid = validateAllActiveProducts();
            if (validator?.current?.allValid() && productsValid) {
                if (!orgId) {
                    handle.savePlan();
                } else {
                    setAllValues(prev => ({ ...prev, applyFromToday: true }));
                    setOpenModal(true);
                }
                setShowProductErrors(false);
            } else {
                validator?.current?.showMessages();
                setShowProductErrors(true);
            }
        },
        savePlan: () => {
            let param = {
                plan: allValues?.plan,
                minimumEmp: allValues?.minimumEmp,
                price: allValues?.price,
                plan_type: allValues.plan_type.value,
                currency: allValues.currency || null,
                plan_code: allValues.plan_code,
                attachment_size_limit_mb: allValues.attachment_size_limit_mb,
                plan_note: allValues.notes,
                isVisibleOnWebsite : allValues?.isVisibleOnWebsite ?? false,
                isVisibleOnApp: allValues?.isVisibleOnApp ?? false,
                isFree: allValues?.isFree,
                discount: {
                    MONTHLY: Number(allValues?.discount?.MONTHLY) || 0,
                    QUARTERLY: Number(allValues?.discount?.QUARTERLY) || 0,
                    HALF_YEARLY: Number(allValues?.discount?.HALF_YEARLY) || 0,
                    YEARLY: Number(allValues?.discount?.YEARLY) || 0,
                },
            }

            Object.entries(planKeys).forEach(([key, val]) => {
                if (val?.default) {
                    val.default.minEmployee = (val.default.minEmployee ?? '') === '' ? null : Number(val.default.minEmployee);
                    val.default.maxEmployee = (val.default.maxEmployee ?? '') === '' ? null : Number(val.default.maxEmployee);
                    val.default.price = (val.default.price ?? '') === '' ? null : Number(val.default.price);
                }
                
                // Convert all module limits to numbers, empty values become 0
                Object.keys(val).forEach(moduleKey => {
                    if (moduleKey !== 'default' && val[moduleKey]) {
                        // Convert limit to number
                        if (val[moduleKey].limit !== undefined) {
                            val[moduleKey].limit = val[moduleKey].limit === '' || val[moduleKey].limit === null || val[moduleKey].limit === undefined ? 0 : Number(val[moduleKey].limit);
                        }
                        // Convert price to number
                        if (val[moduleKey].price !== undefined) {
                            val[moduleKey].price = val[moduleKey].price === '' || val[moduleKey].price === null || val[moduleKey].price === undefined ? 0 : Number(val[moduleKey].price);
                        }
                    }
                });
                param[key] = val;
            });

            if (orgId) {
                if (planId) {
                    param._id = planId;
                    param.isAutoInvoice = allValues?.isAutoInvoice;
                    param.applyFromToday = allValues?.isFree ? false : allValues?.applyFromToday;
                    setLoading(true)
                    dispatch(updateCompanyPlan(param, res => {
                        setLoading(false)
                        if (res?.statusCode === 200) {
                            notificationToast("success", "Updated", "Company Plan Updated Successfully!");
                            setIsChange(false)
                            setOpenModal(false)
                        }
                    }))
                } else {
                    setLoading(true)
                    param.orgId = orgId
                    param.planId = assignValue?.planId
                    param.start = new Date(getDate(assignValue?.start)).getTime()
                    param.isAutoInvoice = allValues?.isAutoInvoice;
                    param.applyFromToday = allValues?.isFree ? false : allValues?.applyFromToday;
                    dispatch(assignCompanyPlan(param, res => {
                        setLoading(false)
                        if (res?.statusCode === 200) {
                            notificationToast("success", "Updated", "Company Plan Assigned Successfully!");
                            setplanId(res?.result?._id)
                            setIsChange(false)
                            setOpenModal(false)
                        }
                    }))
                }
            } else {
                if (id) {
                    setLoading(true)
                    param.planId = id;
                    param.isDefault = false;
                    param.type = allValues?.type
                    param.planDays = allValues?.planDays ?? false
                    dispatch(updatePlans(param, res => {
                        if (res?.statusCode === 200) {
                            notificationToast("success", "Updated", "Plan Updated Successfully!");
                            setOpenModal(false);
                            history?.goBack();
                        } else {
                            setLoading(false);
                            setOpenModal(false);
                        }
                    }))

                } else {
                    param.isDefault = false;
                    param.type = allValues?.type,
                    param.planDays = allValues?.planDays ?? false,
                    setLoading(true)
                    dispatch(createPlans(param, res => {
                        if (res.statusCode === 200) {
                            notificationToast("success", "Added", "Plan Added Successfully!");
                            setOpenModal(false);
                            history?.goBack();
                        } else {
                            notificationToast("error", "Error", res?.error || res?.message);
                        }
                        setLoading(false)
                        setOpenModal(false);
                    }))
                }
            }
        },
        reset: () => {
            validator.current.hideMessages();
            if (orgId) {
                if (planId) {
                    get.companyPlan();
                } else {
                    setAssignValue({
                        planId: null,
                        start: new Date()
                    });
                    setAllValues({
                        plan: '',
                        minimumEmp: 0,
                        price: 0,
                        plan_code: '',
                        attachment_size_limit_mb: 0,
                        plan_type: '',
                        currency: null,
                        plan_note: [],
                        notes: "",
                        isAutoInvoice: false,
                        discount: { MONTHLY: 0, QUARTERLY: 0, HALF_YEARLY: 0, YEARLY: 0 }
                    });
                    if (actualKeys) {
                        setPlanKeys(JSON.parse(JSON.stringify(actualKeys)));
                    }
                    setSelectedProduct(null);
                }
            }
            setShowProductErrors(false);
            setIsChange(false)
        },
        noteView: () => {
            setOpenViewModal(true)
        },
        productSelect: (productKey) => {
            if (planKeys[productKey]?.default?.access) {
                setSelectedProduct(productKey);
            }
        },
        productStatusChange: (e, productKey) => {
            setIsChange(true)
            const { checked } = e.target;
            let newData = JSON.parse(JSON.stringify(planKeys));
            if (newData[productKey]?.default) {

                newData[productKey].default.access = checked;

                // Sync payroll with HRMS
                if (productKey === 'hrms' && newData['payroll']?.default) {
                    newData['payroll'].default.access = checked;
                }

                let newSelectedProduct = selectedProduct;

                if (!checked && selectedProduct === productKey) {
                    const nextActiveProduct = PRODUCT_LIST?.find(
                        key => key !== productKey && key !== 'payroll' && newData[key]?.default?.access === true
                    );

                    newSelectedProduct = nextActiveProduct || null;
                } else if (checked && !selectedProduct) {
                    newSelectedProduct = productKey;
                }

                // If payroll was selected and gets deactivated via HRMS toggle, switch to HRMS or another product
                if (productKey === 'hrms' && !checked && selectedProduct === 'payroll') {
                    const nextActiveProduct = PRODUCT_LIST?.find(
                        key => key !== 'hrms' && key !== 'payroll' && newData[key]?.default?.access === true
                    );
                    newSelectedProduct = nextActiveProduct || null;
                }

                setPlanKeys(newData);
                setSelectedProduct(newSelectedProduct);
            }
            if (validator?.current?.fields && !checked) {
                Object.keys(validator?.current?.fields).forEach(field => {
                    if (field.includes(`${productKey}_`)) {
                        clearValidation(validator,[field])
                    }
                });
            }
        },
        activityLog: (e, _id) => {

        },
        autoBilling: (newValue) => {
            if (props?.readonly) return;
            
            setIsChange(true);
            setAllValues({ ...allValues, isAutoInvoice: newValue });

            // Clear payment_duration validation errors when unchecking
            if (!newValue && validator?.current?.fields) {
                Object.keys(validator.current.fields).forEach(field => {
                    if (field.includes('_payment_duration')) {
                        clearValidation(validator, [field]);
                    }
                });
            }
    
            // Show payment_duration validation errors when checking
            if (newValue) {
                Object.entries(planKeys).forEach(([productKey, productData]) => {
                    if (productData.default?.access && !productData.default?.payment_duration) {
                        validator.current.showMessageFor(`${productKey}_payment_duration`);
                    }
                });
            }
        },
        closeHistory: () => {
            setOpenHistory(null);
        },
    }

    const get = {
        planDetails: (planId) => {
            dispatch(planDetails({planId: planId, isHistory: false}, res => {
                handle.response(res)
            }))
        },
        companyPlan: () => {
            dispatch(getCompanyPlan({orgId:orgId, isHistory: false}, res => {
                handle.response(res)
                setAssignValue({
                    planId: res?._id || '',
                    start: res?.start ? new Date(res?.start) : new Date(),
                    companyDbId: res?.dbId,
                })
                setAllValues(prev => ({ ...prev, isAutoInvoice: res?.isAutoInvoice ?? false }))
                setplanId(res?._id)
            }))
        },
        allPlan: () => {
            dispatch(planList({type: "active"}, res => {
                const arr = []
                const plans = res?.result?.planList?.length > 0 ? res?.result?.planList : res?.result
                plans.map(e => {
                    arr.push({...e, label: e?.plan, value: e?._id})
                })
                setList(arr)
            }))
        }
    }

    useEffect(() => {
        if (props?.planData?.result?.planKeys) {
            setActualKeys(props.planData.result.planKeys);
            setPlanKeys(JSON.parse(JSON.stringify(props.planData.result.planKeys)));
        } else if (allPlanKeys) {
            setActualKeys(allPlanKeys);
            setPlanKeys(JSON.parse(JSON.stringify(allPlanKeys)));
        } else {
            dispatch(fetchPlanKeys(res => {
                setActualKeys(res?.result || null);
                setPlanKeys(JSON.parse(JSON.stringify(res?.result)));
            }));
        }
    }, [props?.planData, allPlanKeys, dispatch]);

    useEffect(() => {
        if (!actualKeys) return;
        let incomingData = null;
        if (props?.planData?.result) {
            incomingData = props.planData.result;
        }
        else if (props?.planData && Object.keys(props.planData).length) {
            incomingData = props.planData;
        }
        if (incomingData) {
            handle.response(incomingData);
            return;
        }
        if (id) {get.planDetails(id);
        } else if (orgId) {
            get.companyPlan();
            get.allPlan();
        }
    }, [actualKeys, props?.planData, orgId, id]);
    useEffect(() => {
        if (!selectedProduct || !planKeys[selectedProduct]?.default?.access) {
            const firstActiveProduct = PRODUCT_LIST?.find(key => planKeys[key]?.default?.access === true);
            if (firstActiveProduct) {
                setSelectedProduct(firstActiveProduct);
            } else {
                setSelectedProduct(null);
            }
        }
    }, [planKeys]);

    // Sync payroll with HRMS status on load and updates
    useEffect(() => {
        if (planKeys && planKeys.hrms?.default && planKeys.payroll?.default) {
            const hrmsActive = planKeys.hrms.default.access;
            const payrollActive = planKeys.payroll.default.access;
            
            // If HRMS and payroll status don't match, sync payroll to HRMS
            if (hrmsActive !== payrollActive) {
                let newData = JSON.parse(JSON.stringify(planKeys));
                newData.payroll.default.access = hrmsActive;
                setPlanKeys(newData);
            }
        }
    }, [planKeys.hrms?.default?.access]);

    //get products name
    useEffect(() => {
        if (!planKeys || typeof planKeys !== 'object') return;

        const activePlans = Object.entries(planKeys)
            .filter(([_, value]) => value?.default?.access === true)
            .map(([planName]) => planName);

        setActiveProducts(activePlans);
    }, [planKeys]);


    useEffect(() => {
        dispatch(globalInvoiceSettingFetch({ isHistory: false }, res => {
            if (res?.statusCode === 200) {
                setGlobalInvoiceData(prev => ({
                    ...prev,
                    igst: res?.result?.igst,
                    cgst: res?.result?.cgst,
                    sgst: res?.result?.sgst
                }));
            }
        }));
    }, []);

    useEffect(() => {
        if (!orgId) return undefined;
        setTaxType(null);
        if (!companyDbId) return undefined;
        let current = true;
        dispatch(billingDetailRead({ dbId: companyDbId }, (res) => {
            if (!current) return;
            const known = res?.statusCode === 200 ? res?.result?.company?.tax?.taxType : null;
            setTaxType(known || (res?.statusCode === 200 && res?.result?.company?.source === "NONE" ? "MISSING" : "UNKNOWN"));
        }));
        return () => { current = false; };
    }, [orgId, companyDbId]);

    useEffect(() => {
        let unblock = null;
        unblock = history.block((location) => {
            if (isChange && orgId && location.pathname !== history.location.pathname) {
                alert.show({
                    title: 'Unsaved Changes',
                    description: 'You have unsaved changes. Do you want to leave this page? Your changes will be lost if you leave without saving.',
                    icon: <Icon.Warning fill={COLOR.u_red} size={30}/>,
                    close: 'Stay on Page',
                    submit: 'Leave Page',
                    onClose: () => {},
                    onSubmit: () => {
                        setIsChange(false);
                        if (unblock) {
                            unblock();
                            unblock = null;
                        }
                        setTimeout(() => {
                            history.push(location.pathname);
                        }, 0);
                    }
                });
                return false;
            }
            return true;
        });
        return () => {
            if (unblock) unblock();
        };
    }, [isChange, orgId, history, alert]);

    const icon = useCallback((key) => {
        if (key === 'chat') return <Icon.UbsChat size={18}/>
        if (key === 'pms') return <Icon.PMS size={18}/>
        if (key === 'hrms') return <Icon.HRMS size={18}/>
        if (key === 'payroll') return <Icon.PayrollLogo size={18}/>
        if (key === 'recruit') return <Icon.ATSLogo size={18}/>
        if (key === 'assets') return <Icon.AssetsLogo size={18}/>
        if (key === 'performance') return <Icon.Performance size={18}/>
        if (key === 'survey') return <Icon.SurveyLogo size={18}/>
        if (key === 'track') return <Icon.SuperTrack size={18}/>
        if (key === 'vms') return <Icon.VMS size={18}/>
        if (key === 'compliance') return <Icon.Compliance size={18} />
        return <Icon.Superworks size={16}/>
    }, []);

    const productEntries = Object.entries(planKeys).filter(([key]) => PRODUCT_LIST.includes(key))
        .sort(([keyA], [keyB]) => {
            const indexA = PRODUCT_LIST.indexOf(keyA);
            const indexB = PRODUCT_LIST.indexOf(keyB);
            return indexA - indexB;
        }).sort(([keyA, valueA], [keyB, valueB]) => {
            const isActiveA = valueA.default?.access ? 1 : 0;
            const isActiveB = valueB.default?.access ? 1 : 0;
            return isActiveB - isActiveA;
        });

    return (
        <React.Fragment>
            <div className={`${assignValue?.planId ? "u_overflow-y-auto": ""}`}>
                <div className="u_header-filters u_content-header u_bt-light">
                    <h2>{(!!orgId ? (!!planId || props.readonly )? '' : 'Assign Company' : id ? 'Edit' : 'Add')} Plan</h2>
                    <div>
                        {!props.readonly && (
                            <div className="u_flex">
                                {orgId && planId && <div className="u_mr-10">
                                    <UPopup params={{className: "u_tooltip"}} desc={<span>Activity Log</span>}>
                                        <div
                                            className="u_icon-rollover u_filters-icon u_cp"
                                            onClick={() => handle.activityLog()}
                                        >
                                            <Icon.History fill={COLOR.u_icon_bg} size={18}/>
                                        </div>
                                    </UPopup>
                                </div>}
                                {(!orgId || id) ? (
                                    <>
                                        <UButton disable={loading} variant="white" type="cancel" cn="" onClick={() => history?.goBack()}/>
                                        <UButton disable={loading} loading={loading} variant="blue" type={`${id ? 'Update' : 'Save'}`} cn="u_ml-10" onClick={() => handle?.save()}/>
                                    </>
                                ) : (
                                    isChange && (
                                        <>
                                            <UButton disable={loading} variant="white" type="cancel" cn="" onClick={()=> handle?.reset()}/>
                                            <UButton disable={loading} loading={loading} variant="blue" type="Save" cn="u_ml-10" onClick={() => handle?.save()}/>
                                        </>
                                    )
                                )}
                            </div>)}
                    </div>
                </div>
                <div className={"u_flex"} style={{height: `calc(100% - 60px)`}}>
                    <div className='add_plan_w'>
                        <div className="u_p-15 u_w-full u_bb-light u_bg-white">
                            <div className="u_row u_flex-align">
                                {/* If Company Plan */}
                                {orgId && (
                                    <>
                                        {!planId && !props.readonly && (
                                            <div className="u_col-3">
                                                <UInput label="Select Plan" asterisk select password selectValue={list?.find(_ => _?.value === assignValue?.planId)} hasError={false}>
                                                    <Select
                                                        className="u_input-select-inner"
                                                        classNamePrefix="u_select"
                                                        options={list}
                                                        placeholder=" "
                                                        name='plan'
                                                        value={list?.find(_ => _?.value === assignValue?.planId) || null}
                                                        onChange={(e) => handle.changeAssign(e?.value, 'planId')}
                                                        maxMenuHeight={120}
                                                        isDisabled={!!planId || props?.readonly}
                                                    />
                                                </UInput>
                                            </div>
                                        )}
                                    </>
                                )}
                                {(orgId ? (props?.planId || planId || assignValue?.planId) : true) && (
                                    <>
                                        <div className={`u_col-3 ${orgId ? "" : "u_mb-10"}`}>
                                            <UInput label="Plan Name" asterisk hasError={validator?.current?.message("plan", allValues?.plan, "required")}>
                                                <input
                                                    type="text"
                                                    name="plan"
                                                    placeholder=" "
                                                    value={allValues?.plan}
                                                    onChange={(e) => handle?.change(e?.target?.value, 'plan')}
                                                    className="u_login-input"
                                                    disabled={props?.readonly}
                                                />
                                            </UInput>
                                        </div>

                                        <div className={`u_col-3 ${orgId ? "" : "u_mb-10"}`}>
                                            <UInput label="Plan Code" asterisk hasError={validator?.current?.message("plan_code", allValues?.plan_code, "required")}>
                                                <input
                                                    type="text"
                                                    name="plan_code"
                                                    placeholder=" "
                                                    value={allValues?.plan_code}
                                                    onChange={(e) => handle?.change(e?.target?.value, 'plan_code')}
                                                    className="u_login-input"
                                                    disabled={!!orgId || props?.readonly}
                                                />
                                            </UInput>
                                        </div>
                                        {orgId && (props?.planId || planId || assignValue?.planId) && (
                                            <div className='u_ml-10'>
                                                <div className="u_ib">
                                                    <UCheckBox
                                                        id={"autoInvoice"}
                                                        label={'Auto Billing'}
                                                        checked={allValues?.isAutoInvoice}
                                                        onChange={(e) => handle.autoBilling(e.target.checked)}
                                                        disableClass={props?.readonly}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {!orgId && <div className="u_col-3 u_mb-10">
                                            <UInput label="Select Plan" asterisk select  selectValue={getKeyName(PLAN_TYPE, allValues?.type)}
                                                    hasError={validator?.current?.message("plan_type", allValues?.type, "required")}>
                                                <Select
                                                    className="u_input-select-inner"
                                                    classNamePrefix="u_select"
                                                    options={PLAN_TYPE}
                                                    placeholder=" "
                                                    name='planType'
                                                    value={getKeyName(PLAN_TYPE, allValues?.type)}
                                                    onChange={(e) => handle.change(e?.value, 'type')}
                                                    maxMenuHeight={120}
                                                    isDisabled={props?.readonly}
                                                />
                                            </UInput>
                                        </div>}
                                        {!orgId && <div className="u_col-3 u_mb-10">
                                            <UInput label="Day" asterisk hasError={validator?.current?.message("plan_code", allValues?.planDays, "required|min:1,num")}>
                                                <input
                                                    type="Number"
                                                    name="planDays"
                                                    placeholder=" "
                                                    value={allValues?.planDays}
                                                    onChange={(e) => handle?.change(e?.target?.value, 'planDays')}
                                                    className="u_login-input"
                                                    disabled={props?.readonly}
                                                />
                                            </UInput>
                                        </div>}
                                        {!orgId && <div className="u_col-3 u_mb-10">
                                            <UInput label="Currency" select  selectValue={getKeyName(PLAN_CURRENCY, allValues?.currency)}
                                                    hasError={false}>
                                                <Select
                                                    className="u_input-select-inner"
                                                    classNamePrefix="u_select"
                                                    options={PLAN_CURRENCY}
                                                    placeholder=" "
                                                    name='currency'
                                                    value={getKeyName(PLAN_CURRENCY, allValues?.currency)}
                                                    onChange={(e) => handle.change(e?.value, 'currency')}
                                                    maxMenuHeight={120}
                                                    isDisabled={props?.readonly}
                                                    isClearable={true}
                                                />
                                            </UInput>
                                        </div>}
                                    </>
                                )}
                            </div>
                            {!orgId && (
                                <div className="u_flex u_flex-align">
                                    <div className={"u_mr-10"}>
                                        <UCheckBox
                                            id={"webDesktop"}
                                            label={'Visible on Web & Desktop'}
                                            checked={allValues?.isVisibleOnWebsite}
                                            onChange={(e) => setAllValues({...allValues, isVisibleOnWebsite: e.target.checked})}
                                        />
                                    </div>
                                    <div>
                                        <UCheckBox
                                            id={"app"}
                                            label={'Visible on Mobile App'}
                                            checked={allValues?.isVisibleOnApp}
                                            onChange={(e) => setAllValues({...allValues, isVisibleOnApp: e.target.checked})}
                                        />
                                    </div>
                                </div>
                            )}
                            {!orgId && (
                                <div className="u_row u_mt-24">
                                    <div className="u_small-font u_fw-700 u_mb-16 u_col-12">Billing Cycle Discount (%)</div>
                                    <div className="u_col-3 u_mb-10">
                                        <UInput label="Monthly">
                                            <input
                                                type="number"
                                                name="discount_MONTHLY"
                                                placeholder=" "
                                                min={0}
                                                max={100}
                                                value={allValues?.discount?.MONTHLY}
                                                onChange={(e) => handle.discountChange(e.target.value, 'MONTHLY')}
                                                className="u_login-input"
                                                disabled={props?.readonly}
                                            />
                                        </UInput>
                                    </div>
                                    <div className="u_col-3">
                                        <UInput label="Quarterly">
                                            <input
                                                type="number"
                                                name="discount_QUARTERLY"
                                                placeholder=" "
                                                min={0}
                                                max={100}
                                                value={allValues?.discount?.QUARTERLY}
                                                onChange={(e) => handle.discountChange(e.target.value, 'QUARTERLY')}
                                                className="u_login-input"
                                                disabled={props?.readonly}
                                            />
                                        </UInput>
                                    </div>
                                    <div className="u_col-3">
                                        <UInput label="Half Yearly">
                                            <input
                                                type="number"
                                                name="discount_HALF_YEARLY"
                                                placeholder=" "
                                                min={0}
                                                max={100}
                                                value={allValues?.discount?.HALF_YEARLY}
                                                onChange={(e) => handle.discountChange(e.target.value, 'HALF_YEARLY')}
                                                className="u_login-input"
                                                disabled={props?.readonly}
                                            />
                                        </UInput>
                                    </div>
                                    <div className="u_col-3">
                                        <UInput label="Yearly">
                                            <input
                                                type="number"
                                                name="discount_YEARLY"
                                                placeholder=" "
                                                min={0}
                                                max={100}
                                                value={allValues?.discount?.YEARLY}
                                                onChange={(e) => handle.discountChange(e.target.value, 'YEARLY')}
                                                className="u_login-input"
                                                disabled={props?.readonly}
                                            />
                                        </UInput>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className={'u_flex'}>
                            {(orgId ? (props?.planId || planId || assignValue?.planId) : true) &&
                                <div className={"u_bg-white u_b-light u_my-15 u_px-0"}>
                                <div className={"u_py-15 u_px-15 u_bb-light"}>
                                    <span className={"u_font-14 u_text-bold"}>Product List</span>
                                </div>
                                <div className={"u_w-380 u_p-15"}>
                                    {productEntries.map(([key, value], index) => {
                                        if (!value.default) return null;

                                        const isProductActive = value.default?.access;
                                        const isProductSelected = selectedProduct === key;
                                        const hasMissingFields =  key !== 'payroll' && showProductErrors && isProductActive && (
                                            value.default?.minEmployee < 1 || value.default?.price === "" || (orgId && (!value.default?.start || !value.default?.end ||  (allValues?.isAutoInvoice && !value?.default?.payment_duration)))
                                        );
                                        return (
                                            <div className={'u_pb-15'} key={key}>
                                                <div
                                                    className={`u_product-list ${isProductActive ? 'product-active' : 'product-inactive'} ${isProductSelected ? 'product-selected' : ''} ${hasMissingFields ? 'product-alert' : ''}`} // Add product-alert class here
                                                    onClick={() => isProductActive && handle?.productSelect(key)}
                                                >
                                                    <div className=''>
                                                        <div className={"u_flex u_flex-align u_content-between u_pb-15 u_bb-light"}>
                                                            <div className={"u_flex-align"}>
                                                                <span className='u_plan_view_icon'>{icon(key)}</span>
                                                                <div>
                                                                    <div className={`u_font-14 u_pl-10 u_pb-7 u_text-bold ${isProductSelected ? "u_color-blue" :isProductActive ? "u_color-title" : "u_color-icon"} `}>
                                                                        Super {value.default.name}
                                                                    </div>
                                                                    {value.default.start && value.default.end && orgId && (
                                                                        <span className="u_font u_pl-10">{dateFormatter({ date: new Date(value.default.start), format: 'DD MMM YYYY' })}{" "}-{" "}
                                                                            {dateFormatter({ date: new Date(value.default.end), format: 'DD MMM YYYY' })}</span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {/* Hide toggle for payroll - it's controlled by HRMS */}
                                                            {key !== 'payroll' ? (
                                                                <div>
                                                                    <UToggleSwitch
                                                                        id={`toggle-${key}`}
                                                                        checked={isProductActive}
                                                                        onChange={(e) => handle?.productStatusChange(e, key)}
                                                                        disabled={props?.readonly}
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <div className="u_flex-align">
                                                                    <span className="u_font-12 u_color-icon">Linked with HRMS</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className={"u_flex u_content-between u_pt-10"}>
                                                            <span className='u_font'>{value.default.minEmployee || 0} Employee</span>
                                                            <span className='u_font'>{_P_PI?.read && `₹ ${value.default.price  ?? 0}`}</span>
                                                        </div>
                                                    </div>

                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>}
                            {/* Plan Product Details */}
                            {(orgId ? (props?.planId || planId || assignValue?.planId) : true) &&
                                <div className={"u_bg-white u_col-6 u_px-0 u_my-15 u_mx-15 u_flex-1 u_b-light"}>
                                    <PlanProduct setIsChange={setIsChange} planKeys={planKeys} setPlanKeys={setPlanKeys} selectedProduct={selectedProduct} validator={validator} readonly={props?.readonly} companyAutoInvoice={allValues?.isAutoInvoice} _P_PI={_P_PI}/>
                                </div>}
                            {/* Product Summary */}
                            {_P_PI?.read &&<div className={"u_my-15 u_col-4  u_px-0"}>
                                {(orgId ? (props?.planId || planId || assignValue?.planId) : true) &&
                                    <ProductSummary planKeys={planKeys} globalInvoiceData={globalInvoiceData} taxType={taxType} setPlanKeys={setPlanKeys} handle={handle} notes={allValues.plan_note} isEdit={id} readonly={props?.readonly} setGrandTotal={setGrandTotal}/>}
                            </div>}
                        </div>
                    </div>
                </div>
            </div>
            {openViewModal && <ViewPlanNotes handleClose={setOpenViewModal} data={allValues?.plan_note}/>}
            {openHistory && (<CompanyActivityLog id={openHistory?.id} companyPlan={true} orgId={openHistory?.orgId} logs={openHistory?.logs} close={handle.closeHistory} key={openHistory?.id}/>)}
            {openModal &&
                <UModal
                    open={openModal}
                    header={'Confirm Invoice Plan'}
                    maxWidth={500}
                    onClose={() => {
                        setOpenModal(false)
                    }}
                >
                    <div className="u_px-20 u_pt-20 u_flex u_direction-column">
                        <p className="u_small-font u_color-font">Enabling features for:</p>
                        <div className=" u_flex u_flex-wrap u_mt-10">
                            {activeProducts?.map((product) => (
                                <UTags
                                    key={product}
                                    className="u_ib u_mr-10"
                                    color="#007aff"
                                    title={product}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="u_p-20">
                        <div className={"u_row "}>
                            <div className={"u_col-6 u_mt-4"}>
                                <div style={{ backgroundColor: allValues?.isFree ? '#ebf2fc' : '#FFFFFF',}} className={`${allValues.isFree ? "u_b-blue" : "u_b-light"} u_radius-5 u_cp `} onClick={(e) => handle.change(true, "isFree")}>
                                    <div className="u_text-center u_p-10 u_flex u_direction-column u_items-center u_content-center" >
                                        <div className="u_mb-10">
                                           <Icon.Bonus size={32} fill={COLOR?.u_blue}/>
                                        </div>
                                        <p className="u_color-title u_font-large">Free Plan</p>
                                        <p className={"u_font u_mt-4"}>We Generate <strong>₹0</strong> Invoice</p>
                                    </div>
                                </div>
                            </div>
                            <div className={"u_col-6 u_mt-4"}>
                                <div style={{ backgroundColor: !allValues?.isFree ? '#ebf2fc' : '#FFFFFF',}} className={`${allValues?.isFree ? "u_b-light" : "u_b-blue"} u_radius-5 u_cp `}  onClick={(e) => handle.change(false, "isFree")}>
                                    <div className="u_text-center u_p-10 u_flex u_direction-column u_items-center u_content-center" >
                                        <div className="u_mb-10">
                                            <Icon.Rupees size={32} fill={COLOR?.u_blue}/>
                                        </div>
                                        <p className="u_color-title u_font-large">Paid Plan</p>
                                        <p className={"u_font u_mt-4"}>We Generate <strong>{TAX_KNOWN.includes(taxType) ? numberWithComaToFixed(grandTotal || 0, "INR") : "-"}</strong> Invoice</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        {!allValues.isFree && (
                            <div className="u_mt-15">
                                <p className="u_font-14 u_text-bold u_mb-15">Choose Period:</p>
                                <div style={{ backgroundColor: !allValues?.isFree && allValues.applyFromToday  ? '#ebf2fc' : '#FFFFFF',}} className={`u_mb-10 u_b-light u_col-12 u_p-20 ${!allValues?.isFree && allValues.applyFromToday ? "u_b-blue" : "u_b-light"} u_radius-5 u_flex u_cp`} onClick={()=>handle.change(true, 'applyFromToday')}>
                                    <URadio
                                        id="current_period"
                                       // label="Current Period"
                                        name="applyPeriod"
                                        checked={allValues.applyFromToday === true}
                                        onChange={() => handle.change(true, 'applyFromToday')}
                                    />
                                    <div className={""}>
                                        <p className="u_small-font u_color-title u_mb-5">Current Period</p>
                                        <p className="u_font u_color-font u_mt-5">Pro-rated charges from today until end of cycle</p>
                                    </div>

                                </div>
                                <div style={{ backgroundColor:  !allValues.applyFromToday  ? '#ebf2fc' : '#FFFFFF',}} className={`u_mb-10 u_b-light u_col-12 u_p-20 ${allValues.applyFromToday ? "u_b-light" : "u_b-blue"} u_radius-5 u_flex u_cp`} onClick={()=>handle.change(false, 'applyFromToday')}>
                                    <URadio
                                        id="next_period"
                                        //label="Next Period"
                                        name="applyPeriod"
                                        checked={allValues.applyFromToday === false}
                                        onChange={() => handle.change(false, 'applyFromToday')}
                                    />
                                    <div className={""}>
                                        <p className="u_small-font u_color-title u_mb-5">Next Period</p>
                                        <p className="u_font u_color-font u_mt-5"> Access and Billing starts from next cycle.</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {allValues.isFree && <div className={"u_px-20 u_mb-20"}>
                        <div className={"u_row u_px-10"}>
                            <div  className="u_col-12 u_py-10 u_b-light u_bg-lightgray u_flex u_items-center u_radius-5">
                                   <span className="u_icon u_mr-10">
                                        <Icon.InfoTooltip fill={COLOR.u_dark_gray} size={18}/>
                                    </span>
                                <div className="">
                                    <p className="u_small-font u_text-bold u_color-title u_mb-4">Free Plan Policy:</p>
                                    <ul className="u_small-font u_color-font u_mb-15 u_ml-15">
                                        <li className="u_mt-6">Invoice will be created with <span className="u_color-title">₹0 / $0 amount</span>.</li>
                                        <li className="u_mt-6">Features access becomes <span className="u_color-green">active immediately</span>.</li>
                                        <li className="u_mt-6">No changes applied for current or future billing cycles.</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>}

                   {/*current period*/}
                    {!allValues.isFree && allValues.applyFromToday && <div className={"u_px-20 u_mb-10"}>
                        <div className={"u_row u_px-10"}>
                            <div style={{ border: !allValues?.isFree && allValues.applyFromToday  ? '1px solid #ebf2fc' : '1px solid #e0e0e0',
                                backgroundColor: !allValues?.isFree && allValues.applyFromToday  ? '#ebf2fc' : '#FFFFFF',}} className="u_col-12 u_py-10 u_b-blue u_flex u_items-center u_radius-5">
                                   <span className="u_icon u_mr-10">
                                        <Icon.Rupees fill={COLOR.u_dark_gray} size={18}/>
                                    </span>
                                <div className="">
                                    <p className="u_font u_text-bold u_color-title u_mb-4 u_mt-2">Current Period Charging:</p>
                                    <ul className="u_font u_color-font u_ml-15">
                                        <li className="u_mt-6">Update plan immediately.</li>
                                        <li className="u_mt-6">From today to cycle end.</li>
                                        <li className="u_mt-6"> Charges calculated pro-rata<span className="u_color-green u_font"> ACCESS ENABLED NOW</span>.</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>}

                    {/*next period*/}
                    {!allValues.isFree && !allValues.applyFromToday && <div className={"u_px-20 u_mb-10"}>
                        <div className={"u_row u_px-10"}>
                            <div style={{ border: !allValues?.isFree && !allValues.applyFromToday  ? '1px solid #ebf2fc' : '1px solid #e0e0e0',
                                backgroundColor: !allValues?.isFree && !allValues.applyFromToday  ? '#ebf2fc' : '#FFFFFF',}} className="u_col-12 u_py-10 u_b-blue u_flex u_items-center u_radius-5">
                                   <span className="u_icon u_mr-10">
                                        <Icon.Rupees fill={COLOR.u_dark_gray} size={18}/>
                                    </span>
                                <div className="">
                                    <p className="u_font u_text-bold u_color-title u_mb-4 u_mt-3">Next Period Scheduling:</p>
                                    <ul className="u_font u_color-font u_ml-15">
                                        <li className="u_mt-6">No immediate charges.</li>
                                        <li className="u_mt-6">Full cycle amount will be invoiced on next cycle start.</li>
                                        <li className="u_mt-6"><span className="u_color-blue u_font"> ACCESS SCHEDULED FOR NEXT CYCLE</span>.</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>}

                    <div className="u_modal-buttons">
                        <UButton variant="white" type="Cancel" onClick={() => {
                            setOpenModal(false)
                        }}/>
                        <UButton
                            variant="blue"
                            type="Generate"
                            onClick={() => handle.savePlan()}
                            loading={loading}
                        />
                    </div>
                </UModal>
            }
        </React.Fragment>
    );
};

export default AddPlan;