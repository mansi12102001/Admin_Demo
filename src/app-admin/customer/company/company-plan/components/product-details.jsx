import React, {useCallback, useEffect, useRef, useState} from 'react'
import UCheckBox from "ubs-framework/v2/UCheckBox";
import * as Icon from 'ubs-icons';
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import {useParams} from "react-router-dom";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import {COLOR, PAYMENT_DURATION} from "../../../../../common/constant";
import Select from "react-select";
import UButton from "ubs-framework/v2/UButton";
import ProductFeatureCheckbox from "./product-feature-checkbox";
import {updateCompanyPlan} from "../../../../../store/action/plan";
import {useDispatch, useSelector} from "react-redux";
import {notificationToast} from "ubs-framework/v2/common/function";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import { dateFormatter } from "ubs-framework/v2/common/function";
import URadio from "ubs-framework/v2/URadio";
import UAlertMessage from 'ubs-framework/v2/UAlertMessage';
import UPopup from "ubs-framework/v2/UPopup";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import CopyToAllModal from "./copy-to-all-modal";
import {billingDetailRead} from "../../../../../store/action/billing-detail";
import {istDayToPicker, pickerToIstDay, planBillingFieldsOf, planBillingPayloadOf} from "../../../../config/wallet-billing";

const ProductDetails = ({open, onClose, productDetail, currentPlanData, isEditingCurrentPlan, upcomingPlanData, validator, readonly, companyAutoInvoice, onSave, loading, existingPlans, isAssign, hrmsTemplateDetails, availableProducts, onCopyToAll, onSaveSuccess }) => {
    const {orgId} = useParams();
    const [search, setSearch] = useState('')
    const [allModuleSelect, setAllModuleSelect] = useState(false)
    const [dateOverlapError, setDateOverlapError] = useState(''); // Track date overlap errors
    const [saveError, setSaveError] = useState('');
    const [productDetails, setProductDetails] = useState({
        ...productDetail,
        minNonEssEmp: productDetail?.minNonEssEmp || 0,
        nonEssEmpPrice: productDetail?.nonEssEmpPrice || 0});
    const [isChange, setIsChange] = useState(false);
    const [pricingRule, setPricingRule] = useState(productDetail?.isPricingRule || 1);
    const [applyFromToday, setApplyFromToday] = useState(true);
    const [changeType, setChangeType] = useState(null);
    const [applyToUpcoming, setApplyToUpcoming] = useState(false);
    const [originalProductDetails, setOriginalProductDetails] = useState(productDetail);
    const [copyModalOpen, setCopyModalOpen] = useState(false);
    const _P_PI = useUAC("billing", "proformaInvoice")
    const dispatch = useDispatch();

    const _IS = useSelector((e) => e.auth.invoiceSetting)
    const companyDbId = useSelector((e) => e.auth.companyDetail?._id)
    const companyDbIdRef = useRef(companyDbId)
    companyDbIdRef.current = companyDbId

    useEffect(() => {
        if (companyDbId && _IS?.dbId !== companyDbId) {
            dispatch({ type: 'INVOICE_SETTING', payload: { dbId: companyDbId, isNonEssEnabled: undefined } });
            const requestedFor = companyDbId;
            dispatch(billingDetailRead({ dbId: requestedFor }, (res) => {
                if (companyDbIdRef.current !== requestedFor) return;
                if (res?.statusCode === 200 && res?.result) {
                    dispatch({ type: 'INVOICE_SETTING', payload: { dbId: requestedFor, isNonEssEnabled: res.result.isNonEssEnabled === true } });
                } else {
                    dispatch({ type: 'INVOICE_SETTING', payload: { dbId: null, isNonEssEnabled: undefined } });
                }
            }));
        }
    }, [companyDbId]);

    // Update local state when productDetail prop changes
    useEffect(() => {
        //setProductDetails(productDetail);
        setProductDetails({
            ...productDetail,
            minNonEssEmp: productDetail?.minNonEssEmp || 0,
            nonEssEmpPrice: productDetail?.nonEssEmpPrice || 0,
            billingFieldsOriginal: planBillingFieldsOf(productDetail)
        });
        setOriginalProductDetails(productDetail);
        setPricingRule(productDetail?.isPricingRule || 1);
        setDateOverlapError('');
    }, [productDetail]);

    const selectedProduct = productDetails?.appName;
    const isPayroll = selectedProduct === 'payroll';
    
    // For payroll, use HRMS values if available
    useEffect(() => {
        if (isPayroll && hrmsTemplateDetails) {
            setProductDetails(prev => ({
                ...prev,
                minEmployee: hrmsTemplateDetails.minEmployee,
                price: hrmsTemplateDetails.price,
                payment_duration: hrmsTemplateDetails.payment_duration,
                start: hrmsTemplateDetails.start,
                end: hrmsTemplateDetails.end
            }));
        }
    }, [isPayroll, hrmsTemplateDetails]);

    // Helper function to format date as DD/MM/YYYY
    const formatDateForError = (date) => {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const getMinAllowedDate = () => {
        if (!existingPlans || existingPlans.length === 0) return null;
        
        let earliestDate = null;
        existingPlans.forEach(plan => {
            if (plan.start) {
                const planStart = new Date(plan.start);
                if (!earliestDate || planStart < earliestDate) {
                    earliestDate = planStart;
                }
            }
        });
        
        return earliestDate;
    };

    // Validate date overlap whenever start or end date changes
    useEffect(() => {
        if (productDetails.start) {
            const newStartDate = new Date(productDetails.start);
            const newEndDate = productDetails.end ? new Date(productDetails.end) : null;
            
            //Check overlap with current plan (originalStart/originalEnd) if they exist
            if (productDetails.originalStart && productDetails.originalEnd) {
                const currentStart = new Date(productDetails.originalStart);
                const currentEnd = new Date(productDetails.originalEnd);
                
                // Check if new start date falls within current plan's date range
                if (newStartDate >= currentStart && newStartDate <= currentEnd) {
                    setDateOverlapError(`Start date must not fall within current plan period (${formatDateForError(currentStart)} - ${formatDateForError(currentEnd)})`);
                    return;
                }
                
                // Check if new end date falls within current plan's date range
                if (newEndDate && newEndDate >= currentStart && newEndDate <= currentEnd) {
                    setDateOverlapError(`End date must not fall within current plan period (${formatDateForError(currentStart)} - ${formatDateForError(currentEnd)})`);
                    return;
                }
                
                // Check if new plan completely encompasses current plan
                if (newEndDate && newStartDate <= currentStart && newEndDate >= currentEnd) {
                    setDateOverlapError(`Plan period cannot overlap with current plan (${formatDateForError(currentStart)} - ${formatDateForError(currentEnd)})`);
                    return;
                }
            }
            
            // Check overlap with existing plans
            if (existingPlans && existingPlans.length > 0) {
                for (const plan of existingPlans) {
                    if (plan.start) {
                        const planStart = new Date(plan.start);
                        const planEnd = plan.end ? new Date(plan.end) : null;
                        
                        // If existing plan has no end date, validate that new date must be > existing start date
                        if (!planEnd) {
                            // Normalize dates to compare only date parts (ignore time)
                            const normalizedNewStart = new Date(newStartDate);
                            normalizedNewStart.setHours(0, 0, 0, 0);
                            const normalizedPlanStart = new Date(planStart);
                            normalizedPlanStart.setHours(0, 0, 0, 0);
                            
                            // Check if new start date is less than or equal to existing start date
                            if (normalizedNewStart <= normalizedPlanStart) {
                                setDateOverlapError(`Start date must be after ${formatDateForError(planStart)}`);
                                return;
                            }
                        } else {
                            // Check if new start date falls within existing plan's date range
                            if (newStartDate >= planStart && newStartDate <= planEnd) {
                                setDateOverlapError(`Start date must not fall within existing plan period (${formatDateForError(planStart)} - ${formatDateForError(planEnd)})`);
                                return;
                            }
                            
                            // Check if new end date falls within existing plan's date range
                            if (newEndDate && newEndDate >= planStart && newEndDate <= planEnd) {
                                setDateOverlapError(`End date must not fall within existing plan period (${formatDateForError(planStart)} - ${formatDateForError(planEnd)})`);
                                return;
                            }
                            
                            // Check if new plan completely encompasses existing plan
                            if (newEndDate && newStartDate <= planStart && newEndDate >= planEnd) {
                                setDateOverlapError(`Plan period cannot overlap with existing plan (${formatDateForError(planStart)} - ${formatDateForError(planEnd)})`);
                                return;
                            }
                        }
                    }
                }
            }
            // No overlap found
            setDateOverlapError('');
        } else {
            setDateOverlapError('');
        }
    }, [productDetails.start, productDetails.end, productDetails.originalStart, productDetails.originalEnd, existingPlans]);


    // Check if any pricing-related fields have increased
    const hasPricingIncrease = () => {
        if (!originalProductDetails || !productDetails) return false;
        
        const minEmployeeIncreased = Number(productDetails.minEmployee) > Number(originalProductDetails.minEmployee);
        
        const priceIncreased = Number(productDetails.price) > Number(originalProductDetails.price);
        
        const paymentDurationIncreased = Number(productDetails.payment_duration) > Number(originalProductDetails.payment_duration);
        
        let endDateIncreased = false;
        
        // Case 1: Both original and new have end dates - compare directly
        if (productDetails.end && originalProductDetails.end) {
            const newEndDate = new Date(productDetails.end);
            const originalEndDate = new Date(originalProductDetails.end);
            endDateIncreased = newEndDate > originalEndDate;
        } 
        // Case 2: Original has no end date, but new one does
        // Calculate expected end date based on original start date + billing cycle
        else if (productDetails.end && !originalProductDetails.end && originalProductDetails.start && originalProductDetails.payment_duration) {
            const originalStartDate = new Date(originalProductDetails.start);
            const billingCycleMonths = Number(originalProductDetails.payment_duration);
            
            // Calculate expected end date (start date + billing cycle - 1 day)
            const expectedEndDate = new Date(originalStartDate);
            expectedEndDate.setMonth(expectedEndDate.getMonth() + billingCycleMonths);
            expectedEndDate.setDate(expectedEndDate.getDate() - 1);
            
            // Check if new end date is after expected end date
            const newEndDate = new Date(productDetails.end);
            endDateIncreased = newEndDate > expectedEndDate;
        }
        
        // Check if any module checkbox has increased limit or price AND is checked
        let moduleIncreased = false;
        Object.keys(productDetails).forEach(key => {
            // Filter out non-module keys
            if (key !== 'default' && key !== '_id' && key !== 'dbId' && key !== 'orgPlanId' &&
                key !== 'createdAt' && key !== 'updatedAt' && key !== '__v' &&
                key !== 'isDeleted' && key !== 'appName' && key !== 'access' &&
                key !== 'minEmployee' && key !== 'maxEmployee' && key !== 'price' && key !== 'logo' &&
                key !== 'name' && key !== 'note' && key !== 'start' &&
                key !== 'end' && key !== 'payment_duration') {
                
                const currentModule = productDetails[key];
                const originalModule = originalProductDetails[key];
                
                // Check if this is a module with title (valid module)
                if (currentModule?.title && originalModule) {
                    // Check if checkbox is checked (value = true)
                    if (currentModule.value === true) {
                        // Check if limit increased
                        const limitIncreased = Number(currentModule.limit || 0) > Number(originalModule.limit || 0);
                        
                        // Check if price increased
                        const modulePriceIncreased = Number(currentModule.price || 0) > Number(originalModule.price || 0);
                        
                        if (limitIncreased || modulePriceIncreased) {
                            moduleIncreased = true;
                        }
                    }
                }
            }
        });
        
        return minEmployeeIncreased || priceIncreased || paymentDurationIncreased || endDateIncreased || moduleIncreased;
    };

    const searchByFiltersChange = (value) => {
        if (!selectedProduct) return;
        setSearch(value)

        setProductDetails(prev => {
            const updated = {...prev};
            Object.keys(updated).forEach(key => {
                if (key !== 'default' && key !== '_id' && key !== 'dbId' && key !== 'orgPlanId' &&
                    key !== 'createdAt' && key !== 'updatedAt' && key !== '__v' &&
                    key !== 'isDeleted' && key !== 'appName' && key !== 'access' &&
                    key !== 'minEmployee' && key !== 'maxEmployee' && key !== 'price' && key !== 'logo' &&
                    key !== 'name' && key !== 'note' && key !== 'start' &&
                    key !== 'end' && key !== 'payment_duration' && updated[key]?.title) {
                    if (!updated[key].title?.toLowerCase()?.includes(value?.toLowerCase())) {
                        updated[key].hide = true;
                    } else {
                        updated[key].hide = false;
                    }
                }
            });
            return updated;
        });
    }

    const handle = {
        selectAllModel: (e) => {
            if (readonly || !selectedProduct) return;
            const {checked} = e.target;

            setProductDetails(prev => {
                const updated = {...prev};
                Object.keys(updated).forEach(key => {
                    if (key !== 'default' && key !== '_id' && key !== 'dbId' && key !== 'orgPlanId' &&
                        key !== 'createdAt' && key !== 'updatedAt' && key !== '__v' &&
                        key !== 'isDeleted' && key !== 'appName' && key !== 'access' &&
                        key !== 'minEmployee' && key !== 'maxEmployee' && key !== 'price' && key !== 'logo' &&
                        key !== 'name' && key !== 'note' && key !== 'start' &&
                        key !== 'end' && key !== 'payment_duration' && updated[key]?.title && !updated[key]?.disabled) {
                        updated[key].value = checked;
                    }
                });
                return updated;
            });
            setIsChange(true);
            setChangeType('checkbox');
        },
        selectOneModel: (e, moduleKey) => {
            if (readonly || !selectedProduct) return;
            const {checked} = e.target;

            setProductDetails(prev => ({
                ...prev,
                [moduleKey]: {
                    ...prev[moduleKey],
                    value: checked
                }
            }));
            setIsChange(true);
            setChangeType('checkbox');
        },
        change: (val, name) => {
            setProductDetails(prev => {
                const updated = {...prev};
                
                // Handle date fields
                if (name === 'start' || name === 'end') {
                    updated[name] = val ? (val instanceof Date ? val.toISOString() : new Date(val).toISOString()) : null;
                } else {
                    updated[name] = val;
                }


                return updated;
            });
            setIsChange(true);
            if (changeType !== 'checkbox') {
                setChangeType('input');
            }
        },
        inputChange: (e, moduleKey) => {
            if (!selectedProduct) return;
            const {name, value} = e.target;

            setProductDetails(prev => ({
                ...prev,
                [moduleKey]: {
                    ...prev[moduleKey],
                    [name]: value === "" ? 0 : Number(value)
                }
            }));
            setIsChange(true);
            if (changeType !== 'checkbox') {
                setChangeType('input');
            }
        },
        delete: (moduleKey) => {
            if (!selectedProduct) return;
            setIsChange(true);
            setProductDetails(prev => ({
                ...prev,
                [moduleKey]: {
                    ...prev[moduleKey],
                    limit: 0,
                    price: 0
                }
            }));
        },
        changePricingRule: (value) => {
            setPricingRule(value);
            setIsChange(true);
        },
        save: () => {

            validator?.current?.showMessages();
            setSaveError('');

            const startDateValid = !!productDetails?.start;
            const paymentDurationValid = !!productDetails?.payment_duration;
            const minEmployeeValid = !!productDetails?.minEmployee;
            const priceValid = productDetails?.price !== null && productDetails?.price !== undefined;

            const errors = [];
            if (!startDateValid) errors.push("Please select plan start date");
            if (!paymentDurationValid) errors.push("Please select payment duration");
            if (!minEmployeeValid) errors.push("Please enter minimum employees");
            if (!priceValid && (_P_PI?.read)) errors.push("Please enter price");

            if (errors.length > 0) {
                return;
            }
            if (dateOverlapError) {
                setSaveError(dateOverlapError);
                return;
            }

            if (productDetails?.appName === 'hrms') {
                let linkedPayroll;
                if (isEditingCurrentPlan) {
                    linkedPayroll = currentPlanData?.find(plan => plan.appName === 'payroll');
                } else {
                    const hrmsIdx = upcomingPlanData?.filter(plan => plan.appName === 'hrms')?.findIndex(plan => plan._id === productDetails._id);
                    linkedPayroll = (upcomingPlanData?.filter(plan => plan.appName === 'payroll'))?.[hrmsIdx];
                }
                const payrollCap = Number(linkedPayroll?.maxEmployee);
                if (linkedPayroll && Number.isFinite(payrollCap) && payrollCap > 0 && Number(productDetails.minEmployee) > payrollCap) {
                    setSaveError(`Payroll plan's max employees (${payrollCap}) is below the new minimum (${productDetails.minEmployee}). Increase the Payroll max first.`);
                    return;
                }
            }

            const newCap = (productDetails?.maxEmployee ?? '') === '' ? null : Number(productDetails.maxEmployee);
            const assignedNow = Number(productDetail?.assignedUsers) || 0;
            if (newCap !== null && assignedNow > newCap) {
                setSaveError(`${productDetails?.name || productDetails?.appName} already has ${assignedNow} employees with access. Set the maximum to ${assignedNow} or more, or remove access from some employees first.`);
                return;
            }

            if(isAssign){
                onSave && onSave({...productDetails, pricingRule}, onClose);
            } else if (isEditingCurrentPlan) {
                onSave && onSave({
                    ...productDetails,
                    pricingRule,
                    applyUpcoming: applyToUpcoming,
                    applyFromToday: applyFromToday,
                    changeType: changeType
                }, onClose);
            } else {
                if (!productDetails) return;

                const isPrevious = currentPlanData?.some(
                    item => item.appName === productDetails.appName
                );
                const upcoming = upcomingPlanData.filter(
                    item => item.appName === productDetails.appName
                );

                const indices = upcoming.reduce((acc, item, idx) => {
                    acc.push(idx);
                    return acc;
                }, []);

                if (indices.length === 0) {
                    onSave(
                        {
                            ...productDetails,
                            pricingRule: pricingRule,
                            changesOnUpcoming: false,
                            hasNextPlan: false,
                            hasPreviousPlan: isPrevious
                        },
                        onClose
                    );
                    return;
                }

                const lastIndex = indices[indices.length - 1];

                onSave(
                    {
                        ...productDetails,
                        pricingRule: pricingRule,
                        changesOnUpcoming: false,
                        hasNextPlan: lastIndex < upcoming.length - 1,
                        hasPreviousPlan: isPrevious
                    },
                    onClose
                );
            }
        },
        copyToAll: (selectedFields, selectedProductIds, productSpecificData) => {
            const productsToUpdate = isEditingCurrentPlan
                ? currentPlanData?.filter(p => selectedProductIds.includes(p._id))
                : upcomingPlanData?.filter(p => selectedProductIds.includes(p._id));

            if (!productsToUpdate || productsToUpdate.length === 0) {
                notificationToast("error", "Error", "No products selected to update");
                return;
            }

            let updatedCount = 0;
            const totalProducts = productsToUpdate.length;

            productsToUpdate.forEach((product) => {
                const updatedProduct = { ...product };
                const specificData = productSpecificData?.[product._id];

                if (specificData) {
                    // Apply selected fields from specific data
                    if (selectedFields.pricingRule) {
                        if (typeof updatedProduct.isPricingRule === 'object') {
                            updatedProduct.isPricingRule = { ...updatedProduct.isPricingRule, value: specificData.pricingRule };
                        } else {
                            updatedProduct.isPricingRule = specificData.pricingRule;
                        }
                    }
                    if (selectedFields.billingCycle) {
                        updatedProduct.payment_duration = specificData.billingCycle;
                    }
                    if (selectedFields.startDate) {
                        updatedProduct.start = specificData.startDate;
                    }
                    if (selectedFields.endDate) {
                        updatedProduct.end = specificData.endDate;
                    }
                    if (selectedFields.minEmployee) {
                        updatedProduct.minEmployee = specificData.minEmployee;
                    }
                    if (selectedFields.price) {
                        updatedProduct.price = specificData.price;
                    }
                }

                // Prepare update payload
                const param = {
                    orgId: orgId,
                    _id: updatedProduct._id,
                    dbId: updatedProduct.dbId,
                    orgPlanId: updatedProduct.orgPlanId,
                    appName: updatedProduct.appName,
                    access: updatedProduct.access,
                    minEmployee: updatedProduct.minEmployee,
                    maxEmployee: (updatedProduct.maxEmployee ?? '') === '' ? null : Number(updatedProduct.maxEmployee),
                    price: updatedProduct.price,
                    minNonEssEmp: updatedProduct.minNonEssEmp,
                    nonEssEmpPrice: updatedProduct.nonEssEmpPrice,
                    logo: updatedProduct.logo,
                    name: updatedProduct.name,
                    note: updatedProduct.note || '',
                    start: updatedProduct.start,
                    end: updatedProduct.end,
                    payment_duration: updatedProduct.payment_duration,
                    isDeleted: false,
                    isCurrent: isEditingCurrentPlan,
                };

                // Add pricing rule if selected
                if (specificData && selectedFields.pricingRule) {
                    param.pricingRule = specificData.pricingRule;
                }

                if (specificData && (selectedFields.lastBillingFrom || selectedFields.lastBillingDate || selectedFields.lastBilledEmployees)) {
                    Object.assign(param, planBillingPayloadOf({
                        ...product,
                        ...(selectedFields.lastBillingFrom ? { lastBillingFrom: specificData.lastBillingFrom } : {}),
                        ...(selectedFields.lastBillingDate ? { lastBillingDate: specificData.lastBillingDate } : {}),
                        ...(selectedFields.lastBilledEmployees ? { lastBilledEmployees: specificData.lastBilledEmployees } : {}),
                        billingFieldsOriginal: planBillingFieldsOf(product),
                    }));
                }

                // Copy module features
                Object.keys(updatedProduct).forEach(key => {
                    if (key !== '_id' && key !== 'dbId' && key !== 'orgPlanId' &&
                        key !== 'createdAt' && key !== 'updatedAt' && key !== '__v' &&
                        key !== 'isDeleted' && key !== 'appName' && key !== 'access' &&
                        key !== 'minEmployee' && key !== 'maxEmployee' && key !== 'price' && key !== 'logo' &&
                        key !== 'name' && key !== 'note' && key !== 'start' &&
                        key !== 'end' && key !== 'payment_duration' && key !== 'isPricingRule' &&
                        typeof updatedProduct[key] === 'object' && updatedProduct[key]?.title) {
                        param[key] = updatedProduct[key];
                    }
                });

                // Update the product
                dispatch(updateCompanyPlan(param, res => {
                    if (res.statusCode === 200) {
                        updatedCount++;
                        if (updatedCount === totalProducts) {
                            notificationToast("success", "Success", `Configuration copied to ${totalProducts} product(s) successfully!`);

                            //Also save the source product details when copying to others is complete
                            if (onSave) {
                                const sourceData = { ...productDetails, pricingRule };
                                if (isEditingCurrentPlan) {
                                    sourceData.applyUpcoming = applyToUpcoming;
                                    sourceData.applyFromToday = applyFromToday;
                                    sourceData.changeType = changeType;
                                }
                                // Pass a dummy function for onClose to keep the modal open as requested
                                onSave(sourceData, onClose);
                            } else {
                                onSaveSuccess && onSaveSuccess(res);
                            }
                        }
                    }
                }));
            });
        }
    }

    const handleCopyToAll = (selectedFields, selectedProductIds, productSpecificData) => {
        if (onCopyToAll) {
            onCopyToAll(selectedFields, selectedProductIds, productDetails, productSpecificData);
            //For Add On/Assign (local state), we also want to save the current edited product to local state
            onSave && onSave({ ...productDetails, pricingRule }, onClose);
        } else {
            handle.copyToAll(selectedFields, selectedProductIds, productSpecificData);
        }
    };

    const calculateEndDate = (startDate, durationMonths) => {
        if (!startDate || !durationMonths) return null;
        const date = new Date(startDate);
        date.setMonth(date.getMonth() + parseInt(durationMonths));
        date.setDate(date.getDate() - 1);
        return date;
    };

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
        return <Icon.Superworks size={18}/>
    }, []);

    // Update allModuleSelect based on productDetails
    useEffect(() => {
        if (selectedProduct && productDetails) {
            const features = Object.keys(productDetails).filter(key =>
                key !== '_id' && key !== 'dbId' && key !== 'orgPlanId' &&
                key !== 'createdAt' && key !== 'updatedAt' && key !== '__v' &&
                key !== 'isDeleted' && key !== 'appName' && key !== 'access' &&
                key !== 'minEmployee' && key !== 'maxEmployee' && key !== 'price' && key !== 'logo' &&
                key !== 'name' && key !== 'note' && key !== 'start' &&
                key !== 'end' && key !== 'payment_duration' &&
                productDetails[key]?.title
            );
            
            let isModuleTrue = features.filter(key => !productDetails[key].value && !productDetails[key].disabled);
            setAllModuleSelect(isModuleTrue.length === 0 && features.length > 0);
        }
    }, [selectedProduct, productDetails])

    if (!selectedProduct || !productDetails) {
        return null;
    }
    return (
        <>
            <UModal
                open={open}
                onClose={onClose}
                header={
                    <div className='u_flex-align'>
                        <span className='u_plan_view_icon u_mr-10'>{icon(selectedProduct)}</span>
                        <h4 className='u_semilarge-font u_text-bold'>{`${readonly ? "View" : "Update"} Super ${productDetails.name}`}</h4>
                    </div>
                }
                maxWidth={700}
                style={{zIndex: 100}}
            >
                <div className='u_plan_add'>
                    <div className='org_main'>
                        <div className='org_section'>
                            {/* Product Configuration */}
                            {/* Hide input fields for payroll, only show for other products */}
                            <div className={"u_m-15 u_b-light u_radius-8"}>
                                <div className={"u_flex-align u_w-full u_p-15 u_content-between"}>
                                    {/* Standard Option */}
                                    <div className={"u_w-25"}>
                                        <p className={"u_font-large u_color-title"}>Pricing Rule :- </p>
                                    </div>
                                    <div className={"u_flex-align u_w-full"}>
                                        <div
                                            style={{ backgroundColor: pricingRule === 1 ? '#ebf2fc' : '#FFFFFF' }}
                                            className={`  u_b-light u_w-50 u_p-10 u_mr-10 ${pricingRule === 1 ? "u_b-blue" : "u_b-light"} u_radius-5 u_flex u_cp`}
                                            onClick={() => { !readonly && handle.changePricingRule(1) }}
                                        >
                                            <URadio
                                                id="pricing_standard"
                                                name="pricingRule"
                                                checked={pricingRule === 1}
                                                onChange={() => !readonly && handle.changePricingRule(1)}
                                            />
                                            <div className={""}>
                                                <p className="u_small-font u_color-title u_mb-5">Standard</p>
                                            </div>
                                        </div>

                                        {/* Up To Free Option */}
                                        <div
                                            style={{ backgroundColor: pricingRule === 2 ? '#ebf2fc' : '#FFFFFF' }}
                                            className={`  u_b-light u_w-50 u_p-10 u_ml-10 ${pricingRule === 2 ? "u_b-blue" : "u_b-light"} u_radius-5 u_flex u_cp`}
                                            onClick={() => !readonly && handle.changePricingRule(2)}
                                        >
                                            <URadio
                                                id="pricing_up_to_free"
                                                name="pricingRule"
                                                checked={pricingRule === 2}
                                                onChange={() => !readonly && handle.changePricingRule(2)}
                                            />
                                            <div className={""}>
                                                <p className="u_small-font u_color-title u_mb-5">Up To Free</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {!isPayroll && (
                                <div className='org_filter u_pt-15'>
                                    <div className='u_row u_px-10' style={{ columnGap: "15px" }}>
                                        {/* Date overlap error */}
                                        {dateOverlapError && (
                                            <div className="u_error_message u_pb-10 u_flex-align u_w-full">

                                                <UAlertMessage
                                                    icon={<Icon.Warning fill={COLOR.u_red} size={18} />}
                                                    className="u_p-10 u_mb-20 u_alert-message-danger"
                                                >
                                                    <span className="u_font">
                                                        Error : {dateOverlapError}
                                                    </span>

                                                </UAlertMessage>
                                            </div>

                                        )}
                                        <div className={`${dateOverlapError ? "u_mb-8" : "u_mb-15"}`}>
                                            <UInput label="Billing Cycle" asterisk select
                                                selectValue={productDetails?.payment_duration}
                                                hasError={validator?.current?.message(`${selectedProduct}_payment_duration`, productDetails?.payment_duration, "required")}>
                                                <Select
                                                    className="u_input-select-inner"
                                                    classNamePrefix="u_select"
                                                    options={PAYMENT_DURATION}
                                                    placeholder=" "
                                                    name='paymentDuration'
                                                    value={PAYMENT_DURATION?.find(option => option.value === productDetails?.payment_duration) || null}
                                                    onChange={(e) => handle.change(e?.value ?? null, 'payment_duration')}
                                                    isDisabled={readonly}
                                                    isClearable={true}
                                                />
                                            </UInput>
                                        </div>
                                        <div>
                                            <div className={"u_flex"} style={{ columnGap: "15px" }}>
                                                <div className={`${dateOverlapError ? "u_mb-8" : "u_mb-15"}`}>
                                                    <UInput label="Invoice Start Date" asterisk datepicker
                                                        hasError={validator?.current?.message(`${selectedProduct}_start`, productDetails?.start, "required")}
                                                        selectDate={productDetails?.start}>
                                                        <UDatePicker
                                                            selected={productDetails?.start ? new Date(productDetails?.start) : null}
                                                            onChange={(e) => handle.change(e, 'start')}
                                                            name="startDate"
                                                            dateFormat="dd-MM-yyyy"
                                                            popperPlacement="bottom-start"
                                                            disabled={readonly}
                                                            minDate={getMinAllowedDate()}
                                                            showYearDropdown
                                                            scrollableYearDropdown
                                                            yearDropdownItemNumber={100}
                                                        />
                                                    </UInput>
                                                </div>
                                                <div className={`${dateOverlapError ? "u_mb-8" : "u_mb-15"}`}>
                                                    <UInput label="Invoice End Date" datepicker
                                                        hasError={false}
                                                        selectDate={productDetails?.end}>
                                                        <UDatePicker
                                                            selected={productDetails?.end ? new Date(productDetails.end) : null}
                                                            onChange={(e) => handle.change(e, 'end')}
                                                            name="endDate"
                                                            dateFormat="dd-MM-yyyy"
                                                            popperPlacement="bottom-start"
                                                            disabled={readonly || companyAutoInvoice}
                                                            minDate={productDetails?.start ? new Date(new Date(productDetails.start).setDate(new Date(productDetails.start).getDate() + 1)) : new Date()}
                                                            showYearDropdown
                                                            scrollableYearDropdown
                                                            yearDropdownItemNumber={100}
                                                            minYear={productDetails?.start ? new Date(productDetails.start).getFullYear() : new Date().getFullYear()}
                                                            maxYear={new Date().getFullYear() + 50}
                                                        />
                                                    </UInput>
                                                </div>
                                            </div>

                                        </div>
                                    </div>
                                    <div className='u_row u_px-10' style={{ columnGap: "15px" }}>
                                        <div className='u_mb-15'>
                                            <UInput label="Min. Employee" asterisk
                                                hasError={validator?.current?.message(`${selectedProduct}_minEmployee`, productDetails?.minEmployee, "required|min:1,num")}>
                                                <input type="number" name="minEmployee" placeholder=" "
                                                    value={productDetails?.minEmployee ?? ''}
                                                    onWheel={(e) => e.target.blur()}
                                                    onChange={(e) => handle.change(e?.target?.value, 'minEmployee')}
                                                    className="u_login-input" disabled={readonly}
                                                />
                                            </UInput>
                                        </div>
                                        <div className='u_mb-15'>
                                            <UInput label="Max. Employee" note="Highest number of active employees allowed on this product. Leave blank for unlimited."
                                                hasError={validator?.current?.message(`${selectedProduct}_maxEmployee`, productDetails?.maxEmployee, `integer|min:${Math.max(Number(productDetails?.minEmployee) || 0, 1)},num`)}>
                                                <input type="number" name="maxEmployee" placeholder=" " step="1" min="1"
                                                    value={productDetails?.maxEmployee ?? ''}
                                                    onWheel={(e) => e.target.blur()}
                                                    onChange={(e) => handle.change(e?.target?.value, 'maxEmployee')}
                                                    className="u_login-input" disabled={readonly}
                                                />
                                            </UInput>
                                        </div>
                                        <div className='u_mb-15'>
                                            <UInput label="Last Billing From" datepicker hasError={false}
                                                note="First day of the last term already billed (e.g. in Zoho)."
                                                selectDate={productDetails?.lastBillingFrom}>
                                                <UDatePicker
                                                    selected={istDayToPicker(productDetails?.lastBillingFrom)}
                                                    onChange={(e) => handle.change(pickerToIstDay(e), 'lastBillingFrom')}
                                                    name="lastBillingFrom"
                                                    dateFormat="dd-MM-yyyy"
                                                    popperPlacement="bottom-start"
                                                    disabled={readonly}
                                                />
                                            </UInput>
                                        </div>
                                        <div className='u_mb-15'>
                                            <UInput label="Last Billing To" datepicker hasError={false}
                                                note="Last day already billed. The next term starts the day after."
                                                selectDate={productDetails?.lastBillingDate}>
                                                <UDatePicker
                                                    selected={istDayToPicker(productDetails?.lastBillingDate)}
                                                    onChange={(e) => handle.change(pickerToIstDay(e), 'lastBillingDate')}
                                                    name="lastBillingDate"
                                                    dateFormat="dd-MM-yyyy"
                                                    popperPlacement="bottom-start"
                                                    disabled={readonly}
                                                />
                                            </UInput>
                                        </div>
                                        <div className='u_mb-15'>
                                            <UInput label="Last Invoice Employees" note="Employees billed on that last term. Additional employees are counted above this."
                                                hasError={validator?.current?.message(`${selectedProduct}_lastBilledEmployees`, productDetails?.lastBilledEmployees, 'integer|min:0,num')}>
                                                <input type="number" name="lastBilledEmployees" placeholder=" " step="1" min="0"
                                                    value={productDetails?.lastBilledEmployees ?? ''}
                                                    onWheel={(e) => e.target.blur()}
                                                    onChange={(e) => handle.change(e?.target?.value === '' ? null : e?.target?.value, 'lastBilledEmployees')}
                                                    className="u_login-input" disabled={readonly}
                                                />
                                            </UInput>
                                        </div>
                                        {_P_PI?.read && <div className='u_mb-15'>
                                            <UInput label="Price" asterisk
                                                hasError={validator?.current?.message(`${selectedProduct}_price`, productDetails?.price, "required")}>
                                                <input type="number" name="price" placeholder=" "
                                                    value={productDetails?.price ?? ''}
                                                    onWheel={(e) => e.target.blur()}
                                                    onChange={(e) => handle.change(e?.target?.value, 'price')}
                                                    className="u_login-input" disabled={readonly}
                                                />
                                            </UInput>
                                        </div>}
                                        {_IS?.isNonEssEnabled && <div className='u_mb-15'>
                                            <UInput label="Min Non-ESS Employee"
                                                    hasError={false}>
                                                <input type="number" name="minNonEssEmp" placeholder=" "
                                                       value={productDetails?.minNonEssEmp ?? ''}
                                                       onWheel={(e) => e.target.blur()}
                                                       onChange={(e) => handle.change(e?.target?.value, 'minNonEssEmp')}
                                                       className="u_login-input" disabled={readonly}
                                                />
                                            </UInput>
                                        </div>}
                                        {_IS?.isNonEssEnabled && _P_PI?.read && <div className='u_mb-15'>
                                            <UInput label="Non-ESS Employee Price"
                                                    hasError={false}>
                                                <input type="number" name="nonEssEmpPrice" placeholder=" "
                                                       value={productDetails?.nonEssEmpPrice ?? ''}
                                                       onWheel={(e) => e.target.blur()}
                                                       onChange={(e) => handle.change(e?.target?.value, 'nonEssEmpPrice')}
                                                       className="u_login-input" disabled={readonly}
                                                />
                                            </UInput>
                                        </div>}

                                        {/* Copy to All Icon */}
                                        {!readonly && (
                                            <div className="u_mb-10 u_flex u_content-end" style={{ width: '100%' }}>
                                                <div className="u_flex-align u_cp" onClick={() => setCopyModalOpen(true)}>
                                                    <Icon.Copy size={16} fill={COLOR.u_blue} />
                                                    <span className="u_ml-6 u_font-12 u_fw-600 u_color-blue">Copy to all products</span>
                                                </div>
                                            </div>
                                        )}
                                        {/*<div className='u_mb-15'>*/}
                                        {/*    <UInput label="Last billing date" datepicker*/}
                                        {/*            hasError={false}*/}
                                        {/*            selectDate={productDetails?.lastBillingDate}>*/}
                                        {/*            <UDatePicker*/}
                                        {/*                selected={productDetails?.lastBillingDate ? new Date(productDetails?.lastBillingDate) : null}*/}
                                        {/*                onChange={(e) => handle.change(e, 'lastBillingDate')}*/}
                                        {/*                showDisabledMonthNavigation*/}
                                        {/*                name="date"*/}
                                        {/*                dateFormat="dd-MM-yyyy"*/}
                                        {/*                popperPlacement="bottom-start"*/}
                                        {/*            />*/}
                                        {/*    </UInput>*/}
                                        {/*</div>*/}
                                        {orgId && <div className='u_mb-15'>
                                            <UInput label="Product Notes" textarea hasError={false}>
                                                <textarea maxLength={500}
                                                    onChange={(e) => handle.change(e?.target?.value, 'note')}
                                                    value={productDetails?.note || ''}
                                                    className="u_textarea u_textarea-six-rows" name="note"
                                                    placeholder=""
                                                    disabled={readonly} />
                                            </UInput>
                                        </div>}
                                    </div>
                                </div>
                            )}

                            {/* Show Notes section for payroll */}
                            {isPayroll && orgId && (
                                <div className='org_filter u_pt-15'>
                                    <div className='u_row u_px-10' style={{ columnGap: "15px" }}>
                                        <div className='u_mb-15' style={{ width: '100%' }}>
                                            <UInput label="Product Notes" textarea hasError={false}>
                                                <textarea maxLength={500}
                                                    onChange={(e) => handle.change(e?.target?.value, 'note')}
                                                    value={productDetails?.note || ''}
                                                    className="u_textarea u_textarea-six-rows" name="note"
                                                    placeholder=""
                                                    disabled={readonly} />
                                            </UInput>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {isEditingCurrentPlan && upcomingPlanData?.some(item => item.appName === productDetails?.appName) && (
                                <div className="u_px-15 u_pb-15 u_flex-align">
                                    <UCheckBox
                                        id='apply-to-upcoming-checkbox'
                                        label='Apply changes to upcoming plan?'
                                        className=''
                                        checked={applyToUpcoming}
                                        onChange={(e) => setApplyToUpcoming(e.target.checked)}
                                        disableClass={readonly}
                                    />
                                    <UPopup params={{ className: "u_tooltip u_tooltip-full " }}
                                        desc={<span>Not applicable for notes changes</span>}>
                                        <div className="u_cp u_ml-10" >
                                            <Icon.InfoTooltip size={16} /></div>
                                    </UPopup>
                                </div>
                            )}

                            {/* Generate Invoice Section - Only show when pricing-related fields increased */}
                            {isEditingCurrentPlan && hasPricingIncrease() && <div className="u_mx-15 u_mb-15 u_p-15 u_b-light u_radius-8 u_flex-align u_content-between">
                                <div className={"u_w-33"}>
                                    <p className={"u_font-large u_color-title"}>Generate Invoice :- </p>
                                </div>

                                <div className={"u_flex u_w-full"}>
                                    {/* Generate invoice for current period */}
                                    <div
                                        style={{ backgroundColor: applyFromToday === true ? '#ebf2fc' : '#FFFFFF' }}
                                        className={`u_b-light u_w-50 u_p-10 u_mr-10 ${applyFromToday === true ? "u_b-blue" : "u_b-light"} u_radius-5 u_flex u_cp`}
                                        onClick={() => { !readonly && setApplyFromToday(true) }}
                                    >
                                        <URadio
                                            id="generate-invoice-yes"
                                            name="generateInvoice"
                                            checked={applyFromToday === true}
                                            onChange={() => !readonly && setApplyFromToday(true)}
                                        />
                                        <div className={""}>
                                            <p className="u_small-font u_color-title u_mb-5">current period</p>
                                        </div>
                                    </div>

                                    {/* Generate invoice for next billing cycle */}
                                    <div
                                        style={{ backgroundColor: applyFromToday === false ? '#ebf2fc' : '#FFFFFF' }}
                                        className={`u_b-light u_w-50 u_p-10 u_ml-10 ${applyFromToday === false ? "u_b-blue" : "u_b-light"} u_radius-5 u_flex u_cp`}
                                        onClick={() => !readonly && setApplyFromToday(false)}
                                    >
                                        <URadio
                                            id="generate-invoice-no"
                                            name="generateInvoice"
                                            checked={applyFromToday === false}
                                            onChange={() => !readonly && setApplyFromToday(false)}
                                        />
                                        <div className={""}>
                                            <p className="u_small-font u_color-title u_mb-5"> next billing cycle</p>
                                        </div>
                                    </div>
                                </div>
                            </div>}

                            {/* Modules Section */}
                            <div className='org_item u_flex u_flex-wrap'>
                                <div className={`u_col-12 u_flex ${isPayroll ? "u_pt-15" : ""}`}>
                                    <UCheckBox
                                        id={productDetails + 'Module'}
                                        label='Select All'
                                        className='u_plan_card_all'
                                        checked={allModuleSelect}
                                        onChange={(e) => handle.selectAllModel(e)}
                                        disableClass={readonly}
                                    />
                                    <div className={"u_ml-10"}>
                                        <UFilterSearch
                                            search={search}
                                            onSearch={searchByFiltersChange}
                                            placeholder="Search modules..."
                                        />
                                    </div>
                                </div>
                                {Object.entries(productDetails)?.filter(([key]) => key !== 'default' && key !== '_id' && key !== 'dbId' && key !== 'orgPlanId' && key !== 'createdAt' && key !== 'updatedAt' && key !== '__v' && key !== 'isDeleted' && key !== 'appName' && key !== 'access' && key !== 'minEmployee' && key !== 'maxEmployee' && key !== 'price' && key !== 'logo' && key !== 'name' && key !== 'note' && key !== 'start' && key !== 'end' && key !== 'payment_duration')?.sort(([aKey], [bKey]) => aKey.localeCompare(bKey))?.map(([mKey, mValue]) => {
                                    return (mValue?.title && !mValue?.hide) ?
                                        <ProductFeatureCheckbox
                                            key={mKey}
                                            moduleKey={mKey}
                                            value={mValue}
                                            handle={handle}
                                            readonly={readonly}
                                            selectedProduct={selectedProduct}
                                            _P_PI={_P_PI}
                                        /> : null
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {!readonly && isChange && <div className="u_modal-buttons u_flex-col u_align-end">
                    {saveError && (
                        <div className="u_bg-red-1 u_radius-4 u_p-10 u_mb-10 u_w-full">
                            <p className="u_font-12 u_fw-600 u_color-red">{saveError}</p>
                        </div>
                    )}
                    <div className="u_flex u_align-center u_gap-10">
                        <UButton variant="white" type="Cancel" onClick={onClose} disabled={loading} />
                        <UButton variant="blue" type="Save" onClick={handle.save} loading={loading} disabled={loading} />
                    </div>
                </div>}
            </UModal>

            {/* Copy to All Modal */}
            {copyModalOpen && <CopyToAllModal
                open={copyModalOpen}
                onClose={() => setCopyModalOpen(false)}
                sourceProduct={productDetails}
                currentPlanData={currentPlanData}
                upcomingPlanData={upcomingPlanData}
                isEditingCurrentPlan={isEditingCurrentPlan}
                availableProducts={availableProducts}
                onApply={handleCopyToAll}
            />}
        </>
    )
}

export default ProductDetails
