import React, {useCallback, useEffect, useRef, useState} from 'react'
import * as Icon from 'ubs-icons';
import UInput from "ubs-framework/v2/UInput";
import {useParams, useHistory, useLocation} from "react-router-dom";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "ubs-framework/v2/common/constant";
import Select from "react-select";
import { dateFormatter } from "ubs-framework/v2/common/function";
import ProductDetails from "./product-details";
import {useDispatch, useSelector} from "react-redux";
import Validator from "simple-react-validator";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import UButton from "ubs-framework/v2/UButton";
import {assignCompanyPlan, planDetails, planList} from "../../../../../store/action/plan";
import {clearValidation, notificationToast} from 'ubs-framework/v2/common/function';
import UpgradeModel from "./upgrade-model";
import UTags from "ubs-framework/v2/UTags";
import useUAlert from "ubs-framework/v2/UAlert";

const AddOnProduct = ({openModal, setOpenModal, refreshCompanyPlan, currentPlan, upcomingPlan, previousPlan, selectedPlanType }) => {
    const dispatch = useDispatch();
    const {orgId} = useParams();
    const forceUpdate = useForceUpdate();
    const alert = useUAlert();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const allPlanKeys = useSelector(state => state.auth.planKeys);

    const [templateList, setTemplateList] = useState(null);
    const [globalTemplate, setGlobalTemplate] = useState(null); // Global template for all products
    const [selectedTemplates, setSelectedTemplates] = useState({});
    const [templateDetails, setTemplateDetails] = useState({}); // Current template details
    const [upcomingTemplateDetails, setUpcomingTemplateDetails] = useState({}); // Upcoming/Upgraded template details - Array of plans per module
    const [openProductDetails, setOpenProductDetails] = useState(null); // Store moduleKey when opening
    const [openUpgradeModal, setOpenUpgradeModal] = useState(false);
    const [upgradingModuleKey, setUpgradingModuleKey] = useState(null); // Track which module is being upgraded
    const [isChange, setIsChange] = useState(false);
    const [loading, setLoading] = useState(false);
    const history = useHistory();
    const location = useLocation();

    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (isChange) {
                e.preventDefault();
                e.returnValue = '';
            }
        };

        const unblock = history.block((tx) => {
            if (isChange) {
                alert.show({
                    title: 'Unsaved Changes',
                    description: 'You have unsaved changes. Do you want to leave this page? Your changes will be lost if you leave without saving.',
                    icon: <Icon.Warning fill={COLOR.u_red} size={30} />,
                    close: 'Stay on Page',
                    submit: 'Leave Page',
                    onClose: () => {
                        // Stay
                    },
                    onSubmit: () => {
                        setIsChange(false);
                        unblock();
                        setTimeout(() => {
                            history.push(tx);
                        }, 10);
                    }
                });
                return false;
            }
        });
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => {
            unblock();
            window.removeEventListener('beforeunload', handleBeforeUnload);
        }

    }, [isChange, history, alert]);
    
    // Initialize data when 'continue' is selected
    useEffect(() => {
        if (selectedPlanType === 'continue') {
            //  Use the LATEST plan for each module (last upcoming if exists, else current)
            const initialTemplateDetails = {};
            const initialSelectedTemplates = {};
            
            // Get all unique module keys from both current and upcoming plans
            const allModules = new Set();
            currentPlan?.forEach(plan => plan.appName && allModules.add(plan.appName));
            upcomingPlan?.forEach(plan => plan.appName && allModules.add(plan.appName));
            
            allModules.forEach(moduleKey => {
                // Get all plans for this module from upcoming
                const upcomingPlansForModule = upcomingPlan?.filter(p => p.appName === moduleKey) || [];
                
                let latestPlan;
                if (upcomingPlansForModule.length > 0) {
                    // Use the LAST upcoming plan
                    latestPlan = upcomingPlansForModule[upcomingPlansForModule.length - 1];
                } else {
                    // Use current plan if no upcoming exists
                    latestPlan = currentPlan?.find(p => p.appName === moduleKey);
                }
                
                if (latestPlan) {
                    //  Clear dates from template details so they don't show in cards
                    const { orgId, changesOnUpcoming, linkedWithHRMS,hasNextPlan, hasPreviousPlan,applyFromToday,isCurrent, start, end, ...planData } = latestPlan;
                    initialTemplateDetails[moduleKey] = {
                        ...planData
                        // Dates are removed - will be set when user edits
                    };
                    initialSelectedTemplates[moduleKey] = latestPlan.planId || latestPlan._id;
                }
            });
            
            setTemplateDetails(initialTemplateDetails);
            setSelectedTemplates(initialSelectedTemplates);

            //  Don't pre-populate upcoming plans - user will add them manually
            setUpcomingTemplateDetails({});
        }
    }, [selectedPlanType, currentPlan, upcomingPlan]);

    const PAYMENT_DURATION_LABEL = {
        1: "Monthly",
        3: "Quarterly",
        6: "Half Yearly",
        12: "Yearly"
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
        return <Icon.Superworks size={16}/>
    }, []);

    // Helper function to get existing plan dates for a module (for Start Fresh and Continue mode reference)
    const getExistingPlanDates = useCallback((moduleKey) => {
        if (selectedPlanType !== 'fresh' && selectedPlanType !== 'continue') return null;
        
        const existingDates = {
            previous: [],
            current: null,
            upcoming: []
        };
        
        // Get previous plan dates
        const previousPlansForModule = previousPlan?.filter(p => p.appName === moduleKey);
        if (previousPlansForModule && previousPlansForModule.length > 0) {
            existingDates.previous = previousPlansForModule.map(p => ({
                start: p.start,
                end: p.end
            }));
        }
        
        // Get current plan dates -  Now handles plans with only start date (no end date)
        const currentPlanForModule = currentPlan?.find(p => p.appName === moduleKey);
        if (currentPlanForModule?.start) {
            existingDates.current = {
                start: currentPlanForModule.start,
                end: currentPlanForModule.end || null
            };
        }
        
        // Get upcoming plan dates
        const upcomingPlansForModule = upcomingPlan?.filter(p => p.appName === moduleKey);
        if (upcomingPlansForModule && upcomingPlansForModule.length > 0) {
            existingDates.upcoming = upcomingPlansForModule.map(p => ({
                start: p.start,
                end: p.end
            }));
        }
        
        // Return null if no existing dates found
        if (existingDates.previous.length === 0 && !existingDates.current && existingDates.upcoming.length === 0) {
            return null;
        }
        
        return existingDates;
    }, [selectedPlanType, previousPlan, currentPlan, upcomingPlan]);

    //plan status helper function
    const getPlanStatus = (start, end) => {
        if (!start || !end) return null;

        const today = new Date();
        const startDate = new Date(start);
        const endDate = new Date(end);

        // normalize time (important!)
        today.setHours(0, 0, 0, 0);
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);

        if (today >= startDate && today <= endDate) return 'current';
        if (today < startDate) return 'upcoming';
        if (today > endDate) return 'previous';
        return null;
    };


    const handleClose = () => {
        setGlobalTemplate(null);
        setSelectedTemplates({});
        setTemplateDetails({});
        setUpcomingTemplateDetails({});
        setIsChange(false);

        if (validator?.current) {
            validator.current.hideMessages();
            validator.current.fields = {};
        }
        // Close modal
        setOpenModal(false);
    };

    const addPlan = (moduleKey) => {
        setUpgradingModuleKey(moduleKey);
        setOpenUpgradeModal(true);
        setIsChange(true)
    };

    const handleSave = () => {
        // Directly save without opening modal
        handleFinalSave();
    };
    
    //  Helper to detect changes
    const hasChanges = (current, original) => {
        if (!original) return true;
        
        const fields = ['planId', 'price', 'minEmployee', 'maxEmployee', 'start', 'end', 'payment_duration', 'note'];
        return fields.some(field => {
            const currentVal = current?.[field];
            const originalVal = original?.[field];
            
            // Handle date comparison
            if (field === 'start' || field === 'end') {
                const currentDate = currentVal ? new Date(currentVal).getTime() : null;
                const originalDate = originalVal ? new Date(originalVal).getTime() : null;
                return currentDate !== originalDate;
            }
            
            return currentVal !== originalVal;
        });
    };

    const normalizeCap = (plan) => {
        if (plan && Object.prototype.hasOwnProperty.call(plan, 'maxEmployee')) {
            plan.maxEmployee = (plan.maxEmployee ?? '') === '' ? null : Number(plan.maxEmployee);
        }
        return plan;
    };

    const handleFinalSave = () => {
        const param = { orgId: orgId };

        if (selectedPlanType === 'continue') {
            //  Continue mode: Only send changed modules

            // Track which modules have changes
            const changedModules = new Set();
            
            // Check current plan changes
            Object.keys(templateDetails).forEach(moduleKey => {
                const current = templateDetails[moduleKey];
                const original = currentPlan?.find(p => p.appName === moduleKey);
                
                if (hasChanges(current, original)) {
                    changedModules.add(moduleKey);
                }
            });
            
            // Check upcoming plans
            Object.keys(upcomingTemplateDetails).forEach(moduleKey => {
                if (upcomingTemplateDetails[moduleKey]?.length > 0) {
                    changedModules.add(moduleKey);
                }
            });
            
            // Build array for changed modules only
            changedModules.forEach(moduleKey => {
                const plans = [];
                
                // Add current if exists
                if (templateDetails[moduleKey]) {
                    const {_id, originalStart, originalEnd, isPricingRule, ...planWithoutId } = templateDetails[moduleKey];
                    // Map isPricingRule to pricingRule if needed
                    const finalPlan = { ...planWithoutId };
                    if (isPricingRule) {
                        finalPlan.pricingRule = typeof isPricingRule === 'object' ? (isPricingRule.value || 1) : isPricingRule;
                    }
                    plans.push(normalizeCap(finalPlan));
                }

                // Add upcoming if exists
                if (upcomingTemplateDetails[moduleKey]?.length > 0) {
                    upcomingTemplateDetails[moduleKey].forEach(plan => {
                        const { _id, originalStart, originalEnd, isPricingRule, ...planWithoutExtras } = plan;
                        const finalPlan = { ...planWithoutExtras };
                        if (isPricingRule) {
                            finalPlan.pricingRule = typeof isPricingRule === 'object' ? (isPricingRule.value || 1) : isPricingRule;
                        }
                        plans.push(normalizeCap(finalPlan));
                    });
                }

                if (plans.length > 0) {
                    param[moduleKey] = plans;
                }
            });

        } else {
            // Fresh mode: Send all modules (existing logic)
            const allModuleKeys = new Set([
                ...Object.keys(templateDetails),
                ...Object.keys(upcomingTemplateDetails)
            ]);

            allModuleKeys.forEach(moduleKey => {
                const plans = [];

                if (templateDetails[moduleKey]) {
                    const {_id, originalStart, originalEnd, isPricingRule, ...planWithoutExtras } = templateDetails[moduleKey];
                    const finalPlan = { ...planWithoutExtras };
                    if (isPricingRule) {
                        finalPlan.pricingRule = typeof isPricingRule === 'object' ? (isPricingRule.value || 1) : isPricingRule;
                    }
                    plans.push(normalizeCap(finalPlan));
                }

                if (upcomingTemplateDetails[moduleKey]?.length > 0) {
                    upcomingTemplateDetails[moduleKey].forEach(plan => {
                        const {_id, originalStart, originalEnd, isPricingRule, ...planWithoutExtras } = plan;
                        const finalPlan = { ...planWithoutExtras };
                        if (isPricingRule) {
                            finalPlan.pricingRule = typeof isPricingRule === 'object' ? (isPricingRule.value || 1) : isPricingRule;
                        }
                        plans.push(normalizeCap(finalPlan));
                    });
                }

                if (plans.length > 0) {
                    param[moduleKey] = plans;
                }
            });
        }

        if(validator?.current?.allValid()){
            setLoading(true);
            dispatch(assignCompanyPlan(param, res => {
                setLoading(false);
                if (res.statusCode === 200) {
                    setIsChange(false)
                    notificationToast("success", "Updated", "Company Plan Assigned Successfully!");
                    setLoading(false);
                    //  Refresh company plan data to show Current/Upcoming Plan screen
                    if (refreshCompanyPlan) {
                        refreshCompanyPlan();
                    }
                    
                    // Close modal if it exists
                    if (setOpenModal) {
                        setOpenModal(false);
                    }
                }
            }))
        }else{
            validator?.current?.showMessages()
        }

    };

    const handleUpgradeConfirm = (updatedProductDetails) => {
        const moduleKey = updatedProductDetails.appName;

        //  Auto-set end date of previous plan (current or last upcoming)
        if (updatedProductDetails.start) {
            const upcomingStartDate = new Date(updatedProductDetails.start);
            const previousEndDate = new Date(upcomingStartDate);
            previousEndDate.setDate(previousEndDate.getDate() - 1); // One day before
            
            // Check if there are existing upcoming plans
            const existingUpcomingPlans = upcomingTemplateDetails[moduleKey] || [];
            
            if (existingUpcomingPlans.length > 0) {
                // Set end date of last upcoming plan
                setUpcomingTemplateDetails(prev => {
                    const plans = [...(prev[moduleKey] || [])];
                    const lastIndex = plans.length - 1;
                    plans[lastIndex] = {
                        ...plans[lastIndex],
                        end: previousEndDate.toISOString()
                    };
                    return {
                        ...prev,
                        [moduleKey]: plans
                    };
                });
            } else if (templateDetails[moduleKey]) {
                // Set end date of current plan
                setTemplateDetails(prev => ({
                    ...prev,
                    [moduleKey]: {
                        ...prev[moduleKey],
                        end: previousEndDate.toISOString()
                    }
                }));
            }
        }

        // Add to upcomingTemplateDetails array (NOT replace)
        setUpcomingTemplateDetails(prev => {
            const existingPlans = prev[moduleKey] || [];
            return {
                ...prev,
                [moduleKey]: [...existingPlans, updatedProductDetails]
            };
        });

        //  If HRMS upcoming plan is added, also add Payroll upcoming plan
        if (moduleKey === 'hrms' && templateDetails['payroll']) {
            // Auto-set end date of previous payroll plan
            if (updatedProductDetails.start) {
                const upcomingStartDate = new Date(updatedProductDetails.start);
                const previousEndDate = new Date(upcomingStartDate);
                previousEndDate.setDate(previousEndDate.getDate() - 1);
                
                const existingPayrollUpcomingPlans = upcomingTemplateDetails['payroll'] || [];
                
                if (existingPayrollUpcomingPlans.length > 0) {
                    // Set end date of last payroll upcoming plan
                    setUpcomingTemplateDetails(prev => {
                        const payrollPlans = [...(prev['payroll'] || [])];
                        const lastIndex = payrollPlans.length - 1;
                        payrollPlans[lastIndex] = {
                            ...payrollPlans[lastIndex],
                            end: previousEndDate.toISOString()
                        };
                        return {
                            ...prev,
                            payroll: payrollPlans
                        };
                    });
                } else if (templateDetails['payroll']) {
                    // Set end date of current payroll plan
                    setTemplateDetails(prev => ({
                        ...prev,
                        payroll: {
                            ...prev['payroll'],
                            end: previousEndDate.toISOString()
                        }
                    }));
                }
            }
            
            // Create payroll upcoming plan with same values as HRMS
            const payrollUpcomingPlan = {
                ...templateDetails['payroll'], // Copy all payroll features
                minEmployee: updatedProductDetails.minEmployee,
                price: updatedProductDetails.price,
                payment_duration: updatedProductDetails.payment_duration,
                start: updatedProductDetails.start,
                end: updatedProductDetails.end,
                appName: 'payroll'
            };
            
            // Add payroll to upcoming plans
            setUpcomingTemplateDetails(prev => {
                const existingPayrollPlans = prev['payroll'] || [];
                return {
                    ...prev,
                    payroll: [...existingPayrollPlans, payrollUpcomingPlan]
                };
            });
        }
        setOpenUpgradeModal(false);
        setUpgradingModuleKey(null);
    };

    const handleEditClick = (moduleKey, isUpcoming = false, upcomingIndex = null) => {
        if (isUpcoming && upcomingIndex !== null) {
            // Store upcoming plan info for editing
            setOpenProductDetails({
                moduleKey,
                isUpcoming: true,
                upcomingIndex
            });
        } else {
            // Current plan editing
            setOpenProductDetails({
                moduleKey,
                isUpcoming: false
            });
        }
        setIsChange(true)
    };

    const handleDeleteClick = (moduleKey, isUpcoming = false, upcomingIndex = null) => {
        setIsChange(true)
        if (isUpcoming && upcomingIndex !== null) {
            setUpcomingTemplateDetails(prev => {
                const existingPlans = prev[moduleKey] || [];
                const updatedPlans = existingPlans.filter((_, idx) => idx !== upcomingIndex);
                
                if (updatedPlans.length === 0) {
                    const { [moduleKey]: removed, ...rest } = prev;
                    return rest;
                }
                
                return {
                    ...prev,
                    [moduleKey]: updatedPlans
                };
            });
            
            //  If deleting HRMS upcoming, also delete Payroll upcoming at same index
            if (moduleKey === 'hrms') {
                setUpcomingTemplateDetails(prev => {
                    const payrollPlans = prev['payroll'] || [];
                    const updatedPayrollPlans = payrollPlans.filter((_, idx) => idx !== upcomingIndex);
                    
                    if (updatedPayrollPlans.length === 0) {
                        const { payroll: removed, ...rest } = prev;
                        return rest;
                    }
                    
                    return {
                        ...prev,
                        payroll: updatedPayrollPlans
                    };
                });
                clearValidation(validator, [`payroll_upcoming_${upcomingIndex}_start`, `payroll_upcoming_${upcomingIndex}_minEmployee`, `payroll_upcoming_${upcomingIndex}_price`, `payroll_upcoming_${upcomingIndex}_payment_duration`]);
            }
            
            clearValidation(validator, [`${moduleKey}_upcoming_${upcomingIndex}_start`, `${moduleKey}_upcoming_${upcomingIndex}_minEmployee`, `${moduleKey}_upcoming_${upcomingIndex}_price`, `${moduleKey}_upcoming_${upcomingIndex}_payment_duration`]);
        } else {
            setTemplateDetails(prev => {
                const { [moduleKey]: removed, ...rest } = prev;
                return rest;
            });
            setSelectedTemplates(prev => {
                const { [moduleKey]: removed, ...rest } = prev;
                return  rest;
            });
            
            //  If deleting HRMS, also delete Payroll (cascading delete)
            if (moduleKey === 'hrms') {
                setTemplateDetails(prev => {
                    const { payroll: removed, ...rest } = prev;
                    return rest;
                });
                setSelectedTemplates(prev => {
                    const { payroll: removed, ...rest } = prev;
                    return rest;
                });
                clearValidation(validator, [`payroll_start`, `payroll_minEmployee`, `payroll_price`, `payroll_payment_duration`]);
            }
            
            clearValidation(validator, [`${moduleKey}_start`, `${moduleKey}_minEmployee`, `${moduleKey}_price`, `${moduleKey}_payment_duration`]);
        }
        
        setIsChange(true);
    };
    const handleCloseModal = () => {
        setOpenProductDetails(null);
    };

    const handleAssignCopyToAll = (selectedFields, selectedProductIds, sourceProduct, productSpecificData) => {
        const { isUpcoming, upcomingIndex } = openProductDetails || {};

        if (isUpcoming && upcomingIndex !== null) {
            setUpcomingTemplateDetails(prev => {
                const newState = { ...prev };

                selectedProductIds.forEach(moduleId => {
                    const plans = newState[moduleId] ? [...newState[moduleId]] : [];

                    // Only update if plan exists at that index
                    if (plans[upcomingIndex]) {
                        // Find the product entry to get its _id (which is used as key in productSpecificData)
                        // Actually, in local state, we might need to find which product maps to which moduleId.
                        // Wait, selectedProductIds are actually module names/IDs?
                        // In CopyToAllModal, selectedProducts is mapped from availableProducts.map(p => p._id).
                        // Let's check what availableProducts contains in ProductDetails.

                        // In ProductDetails:
                        // const targetProducts = (availableProducts || (isEditingCurrentPlan
                        //     ? currentPlanData?.filter(p => p.appName !== productDetails?.appName) || []
                        //     : upcomingPlanData?.filter(p => p.appName !== productDetails?.appName) || []))

                        const targetPlan = { ...plans[upcomingIndex] };
                        const specificData = productSpecificData?.[moduleId];

                        if (specificData) {
                            if (selectedFields.pricingRule) {
                                if (typeof targetPlan.isPricingRule === 'object') {
                                    targetPlan.isPricingRule = { ...targetPlan.isPricingRule, value: specificData.pricingRule };
                                } else {
                                    targetPlan.isPricingRule = specificData.pricingRule;
                                }
                            }
                            if (selectedFields.billingCycle) targetPlan.payment_duration = specificData.billingCycle;
                            if (selectedFields.startDate) targetPlan.start = specificData.startDate;
                            if (selectedFields.endDate) targetPlan.end = specificData.endDate;
                            if (selectedFields.minEmployee) targetPlan.minEmployee = specificData.minEmployee;
                            if (selectedFields.price) targetPlan.price = specificData.price;
                            if (selectedFields.lastBillingFrom) targetPlan.lastBillingFrom = specificData.lastBillingFrom ?? null;
                            if (selectedFields.lastBillingDate) targetPlan.lastBillingDate = specificData.lastBillingDate ?? null;
                            if (selectedFields.lastBilledEmployees) targetPlan.lastBilledEmployees = specificData.lastBilledEmployees ?? null;
                        } else {
                            // Fallback to source product if no specific data (should not happen with Step 3)
                            if (selectedFields.pricingRule) {
                                if (typeof targetPlan.isPricingRule === 'object') {
                                    targetPlan.isPricingRule = { ...targetPlan.isPricingRule, value: sourceProduct.isPricingRule?.value || sourceProduct.isPricingRule || 1 };
                                } else {
                                    targetPlan.isPricingRule = sourceProduct.pricingRule || sourceProduct.isPricingRule;
                                }
                            }
                            if (selectedFields.billingCycle) targetPlan.payment_duration = sourceProduct.payment_duration;
                            if (selectedFields.startDate) targetPlan.start = sourceProduct.start;
                            if (selectedFields.endDate) targetPlan.end = sourceProduct.end;
                            if (selectedFields.minEmployee) targetPlan.minEmployee = sourceProduct.minEmployee;
                            if (selectedFields.price) targetPlan.price = sourceProduct.price;
                            if (selectedFields.lastBillingFrom) targetPlan.lastBillingFrom = sourceProduct.lastBillingFrom ?? null;
                            if (selectedFields.lastBillingDate) targetPlan.lastBillingDate = sourceProduct.lastBillingDate ?? null;
                            if (selectedFields.lastBilledEmployees) targetPlan.lastBilledEmployees = sourceProduct.lastBilledEmployees ?? null;
                        }

                        plans[upcomingIndex] = targetPlan;
                        newState[moduleId] = plans;
                    }
                });

                return newState;
            });
        } else {
            // Edit Current Template
            setTemplateDetails(prev => {
                const newState = { ...prev };

                selectedProductIds.forEach(moduleId => {
                    if (newState[moduleId]) {
                        const targetPlan = { ...newState[moduleId] };
                        const specificData = productSpecificData?.[moduleId];

                        if (specificData) {
                            if (selectedFields.pricingRule) {
                                if (typeof targetPlan.isPricingRule === 'object') {
                                    targetPlan.isPricingRule = { ...targetPlan.isPricingRule, value: specificData.pricingRule };
                                } else {
                                    targetPlan.isPricingRule = specificData.pricingRule;
                                }
                            }
                            if (selectedFields.billingCycle) targetPlan.payment_duration = specificData.billingCycle;
                            if (selectedFields.startDate) targetPlan.start = specificData.startDate;
                            if (selectedFields.endDate) targetPlan.end = specificData.endDate;
                            if (selectedFields.minEmployee) targetPlan.minEmployee = specificData.minEmployee;
                            if (selectedFields.price) targetPlan.price = specificData.price;
                            if (selectedFields.lastBillingFrom) targetPlan.lastBillingFrom = specificData.lastBillingFrom ?? null;
                            if (selectedFields.lastBillingDate) targetPlan.lastBillingDate = specificData.lastBillingDate ?? null;
                            if (selectedFields.lastBilledEmployees) targetPlan.lastBilledEmployees = specificData.lastBilledEmployees ?? null;
                        } else {
                            if (selectedFields.pricingRule) {
                                if (typeof targetPlan.isPricingRule === 'object') {
                                    targetPlan.isPricingRule = { ...targetPlan.isPricingRule, value: sourceProduct.isPricingRule?.value || sourceProduct.isPricingRule || 1 };
                                } else {
                                    targetPlan.isPricingRule = sourceProduct.pricingRule || sourceProduct.isPricingRule;
                                }
                            }
                            if (selectedFields.billingCycle) targetPlan.payment_duration = sourceProduct.payment_duration;
                            if (selectedFields.startDate) targetPlan.start = sourceProduct.start;
                            if (selectedFields.endDate) targetPlan.end = sourceProduct.end;
                            if (selectedFields.minEmployee) targetPlan.minEmployee = sourceProduct.minEmployee;
                            if (selectedFields.price) targetPlan.price = sourceProduct.price;
                            if (selectedFields.lastBillingFrom) targetPlan.lastBillingFrom = sourceProduct.lastBillingFrom ?? null;
                            if (selectedFields.lastBillingDate) targetPlan.lastBillingDate = sourceProduct.lastBillingDate ?? null;
                            if (selectedFields.lastBilledEmployees) targetPlan.lastBilledEmployees = sourceProduct.lastBilledEmployees ?? null;
                        }

                        newState[moduleId] = targetPlan;
                    }
                });
                return newState;
            });
        }
        setIsChange(true);
        notificationToast("success", "Success", "Configuration copied to selected product(s) successfully!");
    };

    // Handle save from ProductDetails modal - just update local state, no API call
    const handleProductDetailsSave = (updatedProductDetails, onClose) => {
        const moduleKey = updatedProductDetails.appName;
        
        // Check if editing upcoming plan
        if (openProductDetails?.isUpcoming && openProductDetails?.upcomingIndex !== null) {
            // ✅ Auto-set previous plan end date when editing upcoming plan start date
            if (updatedProductDetails.start) {
                const upcomingStartDate = new Date(updatedProductDetails.start);
                const previousEndDate = new Date(upcomingStartDate);
                previousEndDate.setDate(previousEndDate.getDate() - 1); // One day before
                
                if (openProductDetails.upcomingIndex === 0) {
                    // First upcoming plan - update current plan end date
                    if (templateDetails[moduleKey]) {
                        setTemplateDetails(prev => ({
                            ...prev,
                            [moduleKey]: {
                                ...prev[moduleKey],
                                end: previousEndDate.toISOString()
                            }
                        }));
                    }
                } else {
                    // Not first upcoming - update previous upcoming plan end date
                    setUpcomingTemplateDetails(prev => {
                        const plans = [...(prev[moduleKey] || [])];
                        const previousIndex = openProductDetails.upcomingIndex - 1;
                        if (plans[previousIndex]) {
                            plans[previousIndex] = {
                                ...plans[previousIndex],
                                end: previousEndDate.toISOString()
                            };
                        }
                        return {
                            ...prev,
                            [moduleKey]: plans
                        };
                    });
                }
            }
            
            // Update specific upcoming plan
            setUpcomingTemplateDetails(prev => {
                const existingPlans = prev[moduleKey] || [];
                const updatedPlans = [...existingPlans];
                updatedPlans[openProductDetails.upcomingIndex] = updatedProductDetails;
                
                const newState = {
                    ...prev,
                    [moduleKey]: updatedPlans
                };
                
                //  Auto-sync payroll upcoming when HRMS upcoming is updated
                if (moduleKey === 'hrms' && prev['payroll'] && prev['payroll'][openProductDetails.upcomingIndex]) {
                    const payrollPlans = [...(prev['payroll'] || [])];
                    payrollPlans[openProductDetails.upcomingIndex] = {
                        ...payrollPlans[openProductDetails.upcomingIndex],
                        minEmployee: updatedProductDetails.minEmployee,
                        price: updatedProductDetails.price,
                        payment_duration: updatedProductDetails.payment_duration,
                        start: updatedProductDetails.start,
                        end: updatedProductDetails.end,
                        lastBillingFrom: updatedProductDetails.lastBillingFrom,
                        lastBillingDate: updatedProductDetails.lastBillingDate,
                        lastBilledEmployees: updatedProductDetails.lastBilledEmployees,
                        // lastBillingDate: updatedProductDetails.lastBillingDate
                    };
                    newState['payroll'] = payrollPlans;
                }
                
                return newState;
            });
        } else {
            // Update current template
            setTemplateDetails(prev => {
                const newState = {...prev, [moduleKey]: updatedProductDetails};
                
                // Auto-sync payroll when HRMS is updated
                if (moduleKey === 'hrms' && prev['payroll']) {
                    newState['payroll'] = {
                        ...prev['payroll'],
                        minEmployee: updatedProductDetails.minEmployee,
                        price: updatedProductDetails.price,
                        payment_duration: updatedProductDetails.payment_duration,
                        start: updatedProductDetails.start,
                        end: updatedProductDetails.end,
                        lastBillingFrom: updatedProductDetails.lastBillingFrom,
                        lastBillingDate: updatedProductDetails.lastBillingDate,
                        lastBilledEmployees: updatedProductDetails.lastBilledEmployees,
                        // lastBillingDate: updatedProductDetails.lastBillingDate
                    };
                }
                
                return newState;
            });
        }
        
        handleCloseModal();
    };

    useEffect(() => {
        dispatch(planList({type: "active"}, res => {
            const arr = []
            const plans = res?.result?.planList?.length > 0 ? res?.result?.planList : res?.result
            plans.map(e => {
                arr.push({...e, label: e?.plan, value: e?._id})
            })
            setTemplateList(arr)
        }))

    }, []);

    const handle = {
        assignGlobalTemplate: (templateId) => {
            if (templateId) {
                setGlobalTemplate(templateId);
                
                // Apply this template to all products with default access
                dispatch(planDetails({planId: templateId, isHistory: false}, res => {
                    if (res) {
                        const newSelectedTemplates = {};
                        const newTemplateDetails = {};
                        const productsWithoutAccess = [];
                        
                        Object.keys(allPlanKeys).forEach(moduleKey => {
                            const moduleData = res[moduleKey];
                            
                            //Only apply if module exists and has default access
                            if (moduleData && moduleData?.default?.access !== false) {
                                newSelectedTemplates[moduleKey] = templateId;
                                
                                const {default: defaultData, ...restModuleData} = moduleData;
                                const flattenedData = {
                                    ...restModuleData,
                                    ...moduleData?.default,
                                    appName: moduleKey,
                                    planId: templateId
                                };
                                newTemplateDetails[moduleKey] = flattenedData;
                            } else if (moduleData && moduleData?.default?.access === false) {
                                // Track products without access
                                const moduleName = allPlanKeys[moduleKey]?.name || moduleKey;
                                productsWithoutAccess.push(moduleName);
                            }
                        });
                        
                        setSelectedTemplates(newSelectedTemplates);
                        setTemplateDetails(newTemplateDetails);
                        setIsChange(true);
                        
                        if (productsWithoutAccess.length > 0) {
                            notificationToast("error", "Access Denied",
                                `Not available in template: ${productsWithoutAccess.join(', ')}`
                            );
                        }
                    }
                }));
            } else {
                // Clear all templates
                setGlobalTemplate(null);
                setSelectedTemplates({});
                setTemplateDetails({});
                setIsChange(false);
            }
        },
        assignTemplate: (templateId, moduleKey) => {
            if (templateId) {
                dispatch(planDetails({planId: templateId, isHistory: false}, res => {
                    const moduleData = res?.[moduleKey];
                    // Check if module exists and has access
                    if (!moduleData || moduleData?.default?.access === false) {
                        // Get module name from allPlanKeys
                        const moduleName = allPlanKeys[moduleKey]?.default?.name || moduleKey;
                        notificationToast("error", "Access Denied", `No Super ${moduleName} found`);
                        
                        // Don't set the template selection
                        return;
                    }
                    
                    // Access is granted, proceed with template assignment
                    setSelectedTemplates(prev => ({
                        ...prev,
                        [moduleKey]: templateId
                    }));
                    
                    const {default: defaultData, ...restModuleData} = moduleData;

                    const flattenedData = {
                        ...restModuleData,
                        ...moduleData?.default,
                        appName: moduleKey,
                        planId: templateId
                    };

                    setTemplateDetails(prev => ({
                        ...prev,
                        [moduleKey]: flattenedData
                    }));
                    
                    // Auto-sync payroll with HRMS template
                    if (moduleKey === 'hrms') {
                        const payrollData = res?.['payroll'];
                        if (payrollData) {
                            setSelectedTemplates(prev => ({
                                ...prev,
                                payroll: templateId
                            }));
                            
                            const {default: payrollDefaultData, ...restPayrollData} = payrollData;
                            const payrollFlattenedData = {
                                ...restPayrollData,
                                ...payrollData?.default,
                                appName: 'payroll',
                                planId: templateId,
                                // Copy HRMS values to payroll
                                minEmployee: flattenedData.minEmployee,
                                price: flattenedData.price,
                                payment_duration: flattenedData.payment_duration,
                                start: flattenedData.start,
                                end: flattenedData.end
                            };
                            
                            setTemplateDetails(prev => ({
                                ...prev,
                                payroll: payrollFlattenedData
                            }));
                        }
                    }
                    
                    setIsChange(true);
                }))
            }
        },
        productDetailsSave: (updatedProductDetails) => {
            const moduleKey = updatedProductDetails.appName;
            setTemplateDetails(prev => ({
                ...prev,
                [moduleKey]: updatedProductDetails
            }));
        }
    }
    return (
        <React.Fragment>
            <div className={`u_w-full ${!selectedPlanType ? "u_overflow-y-auto":""} u_bg-white u_flex-1`} style={!selectedPlanType ? {height: `calc(100vh - 200px)`} : {}}>
                <div className="u_header-filters u_content-header u_bt-light">
                    <div className={"u_flex-align"}>
                        <h2 className={"u_mr-10"}>New Plan</h2>
                        <UInput label="Apply Template All Products" select
                            selectValue={templateList?.find(_ => _?.value === globalTemplate) || null}
                            hasError={false}>
                            <Select
                                className="u_input-select-inner u_input-small"
                                classNamePrefix="u_select"
                                options={templateList}
                                placeholder=""
                                name='globalTemplate'
                                value={templateList?.find(_ => _?.value === globalTemplate) || null}
                                onChange={(e) => handle.assignGlobalTemplate(e?.value || null)}
                                maxMenuHeight={120}
                                isClearable
                            />
                        </UInput>
                    </div>
                    {isChange && <div className="u_flex u_flex-align">
                        <UButton  disable={loading} variant="white" type="cancel" cn={"u_mr-10"} onClick={handleClose} />
                        <UButton variant="blue" type="save" onClick={handleSave} disable={loading} loading={loading} />
                    </div>}
                </div>
                {allPlanKeys && (() => {
                    // Order modules: show payroll right after HRMS
                    const moduleKeys = Object.keys(allPlanKeys);
                    const orderedKeys = [];
                    
                    // Add all modules except payroll first
                    moduleKeys.forEach(key => {
                        if (key !== 'payroll') {
                            orderedKeys.push(key);
                            // If this is HRMS, add payroll right after it
                            if (key === 'hrms' && moduleKeys.includes('payroll')) {
                                orderedKeys.push('payroll');
                            }
                        }
                    });
                    
                    // If payroll exists but HRMS doesn't, add payroll at the end
                    if (moduleKeys.includes('payroll') && !moduleKeys.includes('hrms')) {
                        orderedKeys.push('payroll');
                    }
                    
                    return orderedKeys.map((moduleKey) => {
                        const defaultData = allPlanKeys[moduleKey]?.default;
                        const isPayroll = moduleKey === 'payroll';

                        const planStatus = getPlanStatus(
                            templateDetails[moduleKey]?.start,
                            templateDetails[moduleKey]?.end
                        );


                        return (
                            <div key={moduleKey} className={" u_p-15 u_bb-light u_flex"}>
                                <div className={"u_br-light u_pr-15"}>
                                    <div className={"u_flex-align u_pb-15"}>
                                        <span className='u_plan_view_icon'>{icon(moduleKey)}</span>
                                        <div>
                                            <div className={`u_font-14 u_pl-10 u_pb-7 u_text-bold `}>
                                                Super {defaultData?.name}
                                            </div>
                                        </div>
                                    </div>
                                    {/*  Hide template selector for payroll */}
                                    {!isPayroll && (
                                        <div style={{width:"250px"}}>
                                            <UInput label="Select Template" asterisk select password selectValue={templateList?.find(_ => _?.value === selectedTemplates[moduleKey]) || null} hasError={false}>
                                                <Select
                                                    className="u_input-select-inner u_input-small"
                                                    classNamePrefix="u_select"
                                                    options={templateList}
                                                    placeholder=" "
                                                    name='plan'
                                                    value={templateList?.find(_ => _?.value === selectedTemplates[moduleKey]) || null}
                                                    onChange={(e) => handle.assignTemplate(e?.value, moduleKey)}
                                                    maxMenuHeight={120}
                                                    isDisabled={false}
                                                />
                                            </UInput>
                                        </div>
                                    )}
                                    <div style={{width:"250px"}}>
                                        {isPayroll && templateDetails['hrms'] && <div className="u_small-font u_text-muted">
                                            Template: Linked With Super HRMS
                                        </div>}
                                    </div>
                                </div>
                                {templateDetails[moduleKey] && (
                                    <div className="u_pl-15 u_pr-15 u_br-light " style={{ width: "350px" }}>
                                        {/* Validation fields */}
                                        {validator?.current?.message(`${moduleKey}_start`, templateDetails[moduleKey]?.start, 'required')}
                                        {validator?.current?.message(`${moduleKey}_minEmployee`, templateDetails[moduleKey]?.minEmployee, 'required|numeric|min:1,num')}
                                        {validator?.current?.message(`${moduleKey}_price`, templateDetails[moduleKey]?.price, 'required|numeric|min:0,num')}
                                        {validator?.current?.message(`${moduleKey}_payment_duration`, templateDetails[moduleKey]?.payment_duration, 'required')}

                                        <div className={`u_plan-card ${(
                                            validator?.current?.fields[`${moduleKey}_start`] === false ||
                                            validator?.current?.fields[`${moduleKey}_minEmployee`] === false ||
                                            validator?.current?.fields[`${moduleKey}_price`] === false ||
                                            validator?.current?.fields[`${moduleKey}_payment_duration`] === false
                                        ) ? 'u_plan-card--error' : ''}`}>
                                            {/* Row 1: Monthly Plan + Edit Icon */}
                                            <div className={"u_plan-card__header"}>
                                                <div>
                                                    <span className={"u_small-font u_text-c u_plan-card__title"}>
                                                        {PAYMENT_DURATION_LABEL[templateDetails[moduleKey]?.payment_duration] || 'Not Select'} Plan
                                                    </span>
                                                </div>
                                                <div className={"u_flex u_flex-align"}>
                                                    {planStatus === 'current' && <span className={"u_font u_flex-align u_plan-card__badge"}>Current Plan</span>}
                                                    {planStatus === 'upcoming' && <span className={"u_font u_flex-align u_plan-card__badge"}>Upcoming Plan</span>}
                                                    {planStatus === 'previous' && <span className={"u_font u_flex-align u_plan-card__badge"}>Previous Plan</span>}

                                                    <span className="u_icon-rollover u_cp" onClick={() => handleEditClick(moduleKey)}><Icon.Edit size={16} fill={COLOR.u_blue} /></span>
                                                    <span className="u_icon-rollover u_cp" onClick={() => handleDeleteClick(moduleKey)}><Icon.Delete size={16} fill={COLOR.u_blue} /></span>
                                                </div>

                                            </div>

                                            <div className={"u_plan-card__dates"}>
                                                <div>
                                                    {templateDetails[moduleKey]?.start && (
                                                        <span className="u_small-font u_plan-card__date-text">
                                                            {dateFormatter({ date: new Date(templateDetails[moduleKey]?.start), format: 'DD MMM YYYY' })}
                                                        </span>
                                                    )}
                                                    {templateDetails[moduleKey]?.start && templateDetails[moduleKey]?.end && (
                                                        <span className="u_small-font u_plan-card__date-separator"> - </span>
                                                    )}
                                                    {templateDetails[moduleKey]?.end && (
                                                        <span className="u_small-font u_plan-card__date-text">
                                                            {dateFormatter({ date: new Date(templateDetails[moduleKey]?.end), format: 'DD MMM YYYY' })}
                                                        </span>
                                                    )}
                                                </div>

                                                <div>
                                                    {Number(templateDetails[moduleKey]?.price) === 0 && <UTags className="u_ib u_ml-8" color={COLOR.u_pastelred} title="FREE" />}
                                                    {Number(templateDetails[moduleKey]?.price) > 0 && <UTags className="u_ib u_ml-8" color={COLOR.u_green} title="PAID" />}
                                                </div>
                                            </div>

                                            <div className={"u_plan-card__divider"}></div>

                                            <div className={"u_plan-card__footer"}>
                                                <span className={"u_plan-card__employees"}>
                                                    {templateDetails[moduleKey]?.minEmployee || 0} Employees{templateDetails[moduleKey]?.maxEmployee ? ` (Max ${templateDetails[moduleKey].maxEmployee})` : ''}
                                                </span>
                                                <span className={"u_font-large u_plan-card__price"}>
                                                    ₹{templateDetails[moduleKey]?.price || 0}
                                                </span>
                                            </div>
                                        </div>

                                        {/*  Show existing plan dates reference in Start Fresh and Continue modes */}
                                        {(selectedPlanType === 'fresh' || selectedPlanType === 'continue') && (() => {
                                            const existingDates = getExistingPlanDates(moduleKey);
                                            if (!existingDates) return null;

                                            return (
                                                <div className={"u_existing-dates-info"}>
                                                    <div className={"u_existing-dates-info__header"}>
                                                        <Icon.Info size={14} fill="#6c757d" />
                                                        <span className={"u_font u_text-u u_existing-dates-info__title"}>
                                                            Existing Plan Dates
                                                        </span>
                                                    </div>

                                                    {/* Previous Plans */}
                                                    {existingDates.previous.map((prevDate, idx) => (
                                                        <div key={`prev-${idx}`} className={`u_font u_existing-dates-info__item ${(existingDates.current || existingDates.upcoming.length > 0) ? 'u_existing-dates-info__item--spaced' : ''}`}>
                                                            <span className="u_existing-dates-info__label">Previous {idx + 1}: </span>
                                                            <span>
                                                                {dateFormatter({ date: new Date(prevDate.start), format: 'DD MMM YY' })}
                                                                {prevDate.end && (
                                                                    <>
                                                                        {' - '}
                                                                        {dateFormatter({ date: new Date(prevDate.end), format: 'DD MMM YY' })}
                                                                    </>
                                                                )}
                                                            </span>
                                                        </div>
                                                    ))}

                                                    {/* Current Plan */}
                                                    {existingDates.current && (
                                                        <div className={`u_font u_existing-dates-info__item ${existingDates.upcoming.length > 0 ? 'u_existing-dates-info__item--spaced' : ''}`}>

                                                            <span className="u_existing-dates-info__label">Current: </span>
                                                            <span>
                                                                {dateFormatter({ date: new Date(existingDates.current.start), format: 'DD MMM YY' })}
                                                                {existingDates.current.end && (
                                                                    <>
                                                                        {' - '}
                                                                        {dateFormatter({ date: new Date(existingDates.current.end), format: 'DD MMM YY' })}
                                                                    </>
                                                                )}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {/* Upcoming Plans */}
                                                    {existingDates.upcoming.map((upcomingDate, idx) => (
                                                        <div key={idx} className={`u_font u_existing-dates-info__item ${idx < existingDates.upcoming.length - 1 ? 'u_existing-dates-info__item--last' : ''}`}>
                                                            <span className="u_existing-dates-info__label">Upcoming {idx + 1}: </span>
                                                            <span>
                                                                {dateFormatter({ date: new Date(upcomingDate.start), format: 'DD MMM YY' })}
                                                                {upcomingDate.end && (
                                                                    <>
                                                                        {' - '}
                                                                        {dateFormatter({ date: new Date(upcomingDate.end), format: 'DD MMM YY' })}
                                                                    </>
                                                                )}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                )}


                                {/*details show upcoming - Multiple entries*/}
                                {upcomingTemplateDetails[moduleKey] && Array.isArray(upcomingTemplateDetails[moduleKey]) &&
                                    upcomingTemplateDetails[moduleKey].map((upcomingPlan, index) => (
                                        <div key={index} className="u_pl-15 u_pr-15" style={{ width: "350px" }}>
                                            {/* Validation fields for upcoming */}
                                            {validator?.current?.message(`${moduleKey}_upcoming_${index}_start`, upcomingPlan?.start, 'required')}
                                            {validator?.current?.message(`${moduleKey}_upcoming_${index}_minEmployee`, upcomingPlan?.minEmployee, 'required|numeric|min:1,num')}
                                            {validator?.current?.message(`${moduleKey}_upcoming_${index}_price`, upcomingPlan?.price, 'required|numeric|min:0,num')}
                                            {validator?.current?.message(`${moduleKey}_upcoming_${index}_payment_duration`, upcomingPlan?.payment_duration, 'required')}

                                            <div className={`u_upcoming-plan-card ${(
                                                validator?.current?.fields[`${moduleKey}_upcoming_${index}_start`] === false ||
                                                validator?.current?.fields[`${moduleKey}_upcoming_${index}_minEmployee`] === false ||
                                                validator?.current?.fields[`${moduleKey}_upcoming_${index}_price`] === false ||
                                                validator?.current?.fields[`${moduleKey}_upcoming_${index}_payment_duration`] === false
                                            ) ? 'u_upcoming-plan-card--error' : ''}`}>
                                                {/* Row 1: Monthly Plan + Upcoming Badge */}
                                                <div className={"u_upcoming-plan-card__header"}>
                                                    <div>
                                                        <span className={"u_small-font u_text-c u_upcoming-plan-card__title"}>
                                                            {PAYMENT_DURATION_LABEL[upcomingPlan?.payment_duration] || 'Not Select'} Plan
                                                        </span>
                                                    </div>
                                                    <div className={"u_flex u_flex-align"}>
                                                        <span className={"u_font u_upcoming-plan-card__badge"}>
                                                            UPCOMING {index + 1}
                                                        </span>
                                                        <span className="u_icon-rollover u_cp" onClick={() => handleEditClick(moduleKey, true, index)}><Icon.Edit size={16} fill={COLOR.u_blue} /></span>
                                                        <span className="u_icon-rollover u_cp" onClick={() => handleDeleteClick(moduleKey, true, index)}><Icon.Delete size={16} fill={COLOR.u_blue} /></span>
                                                    </div>
                                                </div>

                                                <div className={"u_upcoming-plan-card__dates"}>
                                                    <div>
                                                        {upcomingPlan?.start && (
                                                            <span className="u_small-font u_upcoming-plan-card__date-text">
                                                                {dateFormatter({ date: new Date(upcomingPlan?.start), format: 'DD MMM YYYY' })}
                                                            </span>
                                                        )}
                                                        {upcomingPlan?.start && upcomingPlan?.end && (
                                                            <span className="u_small-font u_upcoming-plan-card__date-separator"> - </span>
                                                        )}
                                                        {upcomingPlan?.end && (
                                                            <span className="u_small-font u_upcoming-plan-card__date-text">
                                                                {dateFormatter({ date: new Date(upcomingPlan?.end), format: 'DD MMM YYYY' })}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        {Number(upcomingPlan?.price) === 0 && <UTags className="u_ib u_ml-8" color={COLOR.u_pastelred} title="FREE" />}
                                                        {Number(upcomingPlan?.price) > 0 && <UTags className="u_ib u_ml-8" color={COLOR.u_green} title="PAID" />}
                                                    </div>
                                                </div>

                                                <div className={"u_upcoming-plan-card__divider"}></div>

                                                <div className={"u_upcoming-plan-card__footer"}>
                                                    <span className={"u_small-font u_upcoming-plan-card__employees"}>
                                                        {upcomingPlan?.minEmployee || 0} Employees
                                                    </span>
                                                    <span className={"u_font-large u_upcoming-plan-card__price"}>
                                                        ₹{upcomingPlan?.price || 0}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                }
                                {/*Upgraded upcoming detailes*/}
                                {templateDetails[moduleKey] && !isPayroll && (() => {
                                    const requiredFields = ['start', 'minEmployee', 'price', 'payment_duration'];

                                    const allFieldsValid = requiredFields.every(field => {
                                        const key = `${moduleKey}_${field}`;

                                        if (validator?.current?.fields[key] !== undefined) {
                                            return validator.current.fields[key] !== false;
                                        }

                                        return true;
                                    });

                                    if (!allFieldsValid) return null;

                                    return (
                                        <div>
                                            <UPopup
                                                params={{ className: "u_tooltip" }}
                                                desc={<span>Upcoming </span>}
                                            >
                                                <span className="u_icon-rollover u_flex u_cp u_ml-5" onClick={() => addPlan(moduleKey)}>
                                                    <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_blue} />
                                                </span>
                                            </UPopup>
                                        </div>
                                    );
                                })()}
                            </div>
                        );
                    });
                })()}
            </div>

            {/* ProductDetails Modal */}
            {openProductDetails && (() => {
                const { moduleKey, isUpcoming, upcomingIndex } = openProductDetails;
                let productDetail;
                let existingPlans = [];
                
                if (isUpcoming && upcomingIndex !== null) {
                    // Get upcoming plan data
                    productDetail = upcomingTemplateDetails[moduleKey]?.[upcomingIndex];
                    
                    //Add previous plans for validation
                    const previousPlansForModule = previousPlan?.filter(p => p.appName === moduleKey);
                    if (previousPlansForModule && previousPlansForModule.length > 0) {
                        existingPlans.push(...previousPlansForModule);
                    }
                    
                    // Collect existing plans for validation (current + other upcoming plans)
                    if (templateDetails[moduleKey]) {
                        existingPlans.push(templateDetails[moduleKey]);
                    }
                    if (upcomingTemplateDetails[moduleKey]) {
                        upcomingTemplateDetails[moduleKey].forEach((plan, idx) => {
                            // Don't include the plan being edited
                            if (idx !== upcomingIndex) {
                                existingPlans.push(plan);
                            }
                        });
                    }
                } else {
                    // Get current plan data
                    productDetail = templateDetails[moduleKey];

                    // In Start Fresh mode, include original current and upcoming plans for validation
                    if (selectedPlanType === 'fresh') {
                        const previousPlansForModule = previousPlan?.filter(p => p.appName === moduleKey);
                        if (previousPlansForModule && previousPlansForModule.length > 0) {
                            existingPlans.push(...previousPlansForModule);
                        }
                        
                        const currentPlanForModule = currentPlan?.find(p => p.appName === moduleKey);
                        if (currentPlanForModule) {
                            existingPlans.push(currentPlanForModule);
                        }
                        
                        const upcomingPlansForModule = upcomingPlan?.filter(p => p.appName === moduleKey);
                        if (upcomingPlansForModule && upcomingPlansForModule.length > 0) {
                            existingPlans.push(...upcomingPlansForModule);
                        }
                    }
                    
                    // In Continue mode, include ALL current and upcoming plans for validation
                    if (selectedPlanType === 'continue') {
                        // Add from original previousPlan prop
                        const previousPlansForModule = previousPlan?.filter(p => p.appName === moduleKey);
                        if (previousPlansForModule && previousPlansForModule.length > 0) {
                            existingPlans.push(...previousPlansForModule);
                        }
                        
                        // Add from original currentPlan prop
                        const currentPlanForModule = currentPlan?.find(p => p.appName === moduleKey);
                        if (currentPlanForModule) {
                            existingPlans.push(currentPlanForModule);
                        }
                        
                        // Add ALL upcoming plans from original upcomingPlan prop
                        const upcomingPlansForModule = upcomingPlan?.filter(p => p.appName === moduleKey);
                        if (upcomingPlansForModule && upcomingPlansForModule.length > 0) {
                            existingPlans.push(...upcomingPlansForModule);
                        }
                    }
                    
                    // Collect existing upcoming plans for validation (from local state)
                    if (upcomingTemplateDetails[moduleKey]) {
                        existingPlans = [...existingPlans, ...upcomingTemplateDetails[moduleKey]];
                    }
                }

                // Prepare copyToAllData
                let copyToAllData = [];
                if (isUpcoming && upcomingIndex !== null) {
                    // Collect all upcoming plans at the same index
                    Object.keys(upcomingTemplateDetails).forEach(key => {
                        if (key !== moduleKey) {
                            const plans = upcomingTemplateDetails[key] || [];
                            if (plans[upcomingIndex]) {
                                copyToAllData.push({
                                    ...plans[upcomingIndex],
                                    appName: key,
                                    _id: key, // Use module key as ID
                                    name: plans[upcomingIndex].appName || key // Ensure name exists (Super {name})
                                });
                            }
                        }
                    });
                } else {
                    // Collect all current plans
                    Object.keys(templateDetails).forEach(key => {
                        if (key !== moduleKey) {
                            copyToAllData.push({
                                ...templateDetails[key],
                                appName: key,
                                _id: key, // Use module key as ID
                                name: templateDetails[key].appName || key // Ensure name exists
                            });
                        }
                    });
                }

                return productDetail ? (
                    <ProductDetails
                        open={!!openProductDetails}
                        onClose={handleCloseModal}
                        productDetail={productDetail}
                        validator={validator}
                        readonly={false}
                        companyAutoInvoice={false}
                        onSave={handleProductDetailsSave}
                        loading={false}
                        existingPlans={existingPlans}
                        isAssign={true}
                        hrmsTemplateDetails={moduleKey === 'payroll' ? templateDetails['hrms'] : null}
                        availableProducts={copyToAllData}
                        onCopyToAll={handleAssignCopyToAll}
                    />
                ) : null;
            })()}

            {/* Upgrade Model */}
            {openUpgradeModal && upgradingModuleKey && (() => {
                // Collect existing plans for validation
                const existingPlans = [];
                // ✅ In Start Fresh mode, include original current and upcoming plans
                if (selectedPlanType === 'fresh') {
                    // Add from original previousPlan prop
                    const previousPlansForModule = previousPlan?.filter(p => p.appName === upgradingModuleKey);
                    if (previousPlansForModule && previousPlansForModule.length > 0) {
                        existingPlans.push(...previousPlansForModule);
                    }

                    // Add from original currentPlan prop
                    const currentPlanForModule = currentPlan?.find(p => p.appName === upgradingModuleKey);
                    if (currentPlanForModule) {
                        existingPlans.push(currentPlanForModule);
                    }

                    // Add from original upcomingPlan prop
                    const upcomingPlansForModule = upcomingPlan?.filter(p => p.appName === upgradingModuleKey);
                    if (upcomingPlansForModule && upcomingPlansForModule.length > 0) {
                        existingPlans.push(...upcomingPlansForModule);
                    }
                }
                
                // In Continue mode, include ALL current and upcoming plans for validation
                if (selectedPlanType === 'continue') {
                    // Add from original previousPlan prop
                    const previousPlansForModule = previousPlan?.filter(p => p.appName === upgradingModuleKey);
                    if (previousPlansForModule && previousPlansForModule.length > 0) {
                        existingPlans.push(...previousPlansForModule);
                    }
                    
                    // Add from original currentPlan prop
                    const currentPlanForModule = currentPlan?.find(p => p.appName === upgradingModuleKey);
                    if (currentPlanForModule) {
                        existingPlans.push(currentPlanForModule);
                    }
                    
                    // Add ALL upcoming plans from original upcomingPlan prop
                    const upcomingPlansForModule = upcomingPlan?.filter(p => p.appName === upgradingModuleKey);
                    if (upcomingPlansForModule && upcomingPlansForModule.length > 0) {
                        existingPlans.push(...upcomingPlansForModule);
                    }
                }
                
                // Add from local state (for both Continue and Fresh modes)
                if (templateDetails[upgradingModuleKey]) {
                    existingPlans.push(templateDetails[upgradingModuleKey]);
                }
                if (upcomingTemplateDetails[upgradingModuleKey]) {
                    existingPlans.push(...upcomingTemplateDetails[upgradingModuleKey]);
                }
                
                return (
                    <UpgradeModel
                        open={openUpgradeModal}
                        onClose={() => {
                            setOpenUpgradeModal(false);
                            setUpgradingModuleKey(null);
                        }}
                        templateList={templateList}
                        moduleKey={upgradingModuleKey}
                        currentTemplateDetails={templateDetails[upgradingModuleKey]}
                        validator={validator}
                        companyAutoInvoice={false}
                        onConfirm={handleUpgradeConfirm}
                        existingPlans={existingPlans}
                    />
                );
            })()}
        </React.Fragment>
    )
}

export default AddOnProduct
