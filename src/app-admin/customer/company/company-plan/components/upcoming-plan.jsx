import React, { useCallback, useRef, useState } from 'react';
import * as Icon from 'ubs-icons';
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import { useParams } from "react-router-dom";
import UPopup from "ubs-framework/v2/UPopup";
import UMPopup from 'ubs-framework/v2/UMPopup';
import UTags from "ubs-framework/v2/UTags";
import { COLOR } from "ubs-framework/v2/common/constant";
import { dateFormatter } from "ubs-framework/v2/common/function";
import ProductDetails from "./product-details";
import { useForceUpdate } from "ubs-framework/v2/hooks";
import Validator from "simple-react-validator";
import { updateCompanyPlan, deleteCompanyPlan } from "../../../../../store/action/plan";
import { notificationToast } from "ubs-framework/v2/common/function";
import { useDispatch, useSelector } from "react-redux";
import useUAlert from "ubs-framework/v2/UAlert";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import PlanActivityLog from "./plan-activity-log";
import {planBillingFieldsOf, planBillingPayloadOf} from "../../../../config/wallet-billing";

const PAYMENT_DURATION_LABEL = {
    1: "Monthly Plan",
    3: "Quarterly Plan",
    6: "Half Yearly Plan",
    12: "Yearly Plan"
};

const UpcomingPlan = ({currentPlan, upcomingPlan, readonly, handle }) => {
    const { orgId } = useParams();
    const dispatch = useDispatch();
    const alert = useUAlert();
    const _C_CP = useUAC("companyOverview", "orgPlan");
    const _P_PI = useUAC("billing", "proformaInvoice")
    
    const [modelOpen, setModalOpen] = useState({ open: false,readonly:false, data: null });
    const [activityModal, setActivityModal] = useState({open: false, data: null});
    const [viewHistory, setViewHistory] = useState({open: false});
    const [loading, setLoading] = useState(false);

    const forceUpdate = useForceUpdate();

    const validator = useRef(
        new Validator({
            element: message => <div className="u_error_message">{message}</div>,
            autoForceUpdate: { forceUpdate }
        })
    );

    const handleCloseModal = () => {
        setModalOpen({ open: false, readonly:false, data: null });
    };

    const handleEditClick = (product) => {
        setModalOpen({ open: true, data: product });
    };

    const handleViewClick =(product)=>{
        setModalOpen({ open: true,readonly:true, data: product });
    }

    const handleActivityLogClick = (productKey) => {
        setActivityModal({open: true, data: productKey});
    };

    const handleCloseActivityLogModal = () => {
        setActivityModal({open: false, data:null});
    };

    const handleCloseViewHistory = () => {
        setViewHistory({open: false});
    };

    const handleDeleteProduct = (data, index) => {
        alert.show({
            title: 'Are you sure?',
            description: `You want to delete this upcoming plan?${data.appName === 'hrms' ? ' (This will also delete Payroll)' : ''}`,
            onClose: () => {},
            onSubmit: () => {
                // Check if there's a current plan for the same product
                const hasCurrentPlan = currentPlan?.some(
                    plan => plan.appName === data.appName
                );

                // Check if there are more upcoming plans after this one
                const upcomingPlansForProduct = upcomingPlan?.filter(
                    plan => plan.appName === data.appName
                );
                const hasMoreUpcomingPlans = upcomingPlansForProduct &&
                    upcomingPlansForProduct.length > (index + 1);

                const payload = {
                    _id: data?._id,
                    // Upcoming plan always has a previous plan (current plan)
                    hasPreviousPlan: hasCurrentPlan,
                    // Check if there are more upcoming plans after this one
                    hasNextPlan: hasMoreUpcomingPlans,
                    // Indicates this is an upcoming plan being deleted
                    isCurrent: false
                }

                // Delete HRMS first
                dispatch(deleteCompanyPlan(payload, (res) => {
                    if (res?.statusCode === 200) {
                        notificationToast('success', 'Delete', `Upcoming plan Super ${data.name} deleted successfully`);
                        // If HRMS was deleted, also delete Payroll at the same index
                        if (data.appName === 'hrms') {
                            // Find payroll upcoming plans
                            const upcomingPayrollPlans = upcomingPlan?.filter(
                                plan => plan.appName === 'payroll'
                            );
                            
                            // Get payroll plan at the same index
                            const payrollPlanToDelete = upcomingPayrollPlans?.[index];
                            
                            if (payrollPlanToDelete) {
                                // Check if there's a current payroll plan
                                const hasCurrentPayroll = currentPlan?.some(
                                    plan => plan.appName === 'payroll'
                                );
                                
                                // Check if there are more payroll plans after this one
                                const hasMorePayrollPlans = upcomingPayrollPlans.length > (index + 1);
                                
                                const payrollPayload = {
                                    _id: payrollPlanToDelete._id,
                                    hasPreviousPlan: hasCurrentPayroll,
                                    hasNextPlan: hasMorePayrollPlans,
                                    isCurrent: false
                                };
                                
                                // Delete Payroll
                                dispatch(deleteCompanyPlan(payrollPayload, (payrollRes) => {
                                    if (payrollRes?.statusCode === 200) {
                                        notificationToast('success', 'Delete', `Payroll upcoming plan also deleted successfully`);
                                    }
                                    // Refresh after both deletions
                                    if (handle?.refreshCurrentPlan) {
                                        handle.refreshCurrentPlan();
                                    }
                                }));
                            } else {
                                // No payroll to delete, just refresh
                                if (handle?.refreshCurrentPlan) {
                                    handle.refreshCurrentPlan();
                                }
                            }
                        } else {
                            // Not HRMS, just refresh
                            if (handle?.refreshCurrentPlan) {
                                handle.refreshCurrentPlan();
                            }
                        }
                    }
                }))
            }
        })
    }

    const handleSave = (productDetails, onClose) => {
        if (!validator.current.allValid()) {
            validator.current.showMessages();
            return;
        }

        setLoading(true);

        const param = {
            orgId,
            _id: productDetails._id,
            dbId: productDetails.dbId,
            orgPlanId: productDetails.orgPlanId,
            appName: productDetails.appName,
            access: productDetails.access,
            minEmployee: productDetails.minEmployee,
            maxEmployee: (productDetails.maxEmployee ?? '') === '' ? null : Number(productDetails.maxEmployee),
            price: productDetails.price,
            minNonEssEmp: Number(productDetails.minNonEssEmp),
            nonEssEmpPrice: Number(productDetails.nonEssEmpPrice),
            logo: productDetails.logo,
            name: productDetails.name,
            note: productDetails.note || '',
            start: productDetails.start,
            end: productDetails.end,
            payment_duration: productDetails.payment_duration,
            isDeleted: false,
            hasNextPlan: productDetails.hasNextPlan,
            changesOnUpcoming: productDetails.changesOnUpcoming,
            hasPreviousPlan: productDetails.hasPreviousPlan,
            isCurrent: false,
            ...planBillingPayloadOf(productDetails),
            // lastBillingDate:productDetails.lastBillingDate,
        };

        Object.keys(productDetails).forEach(key => {
            if (
                typeof productDetails[key] === 'object' &&
                productDetails[key]?.title
            ) {
                param[key] = productDetails[key];
            }
        });

        // Save HRMS first
        dispatch(updateCompanyPlan(param, res => {
            if (res?.statusCode === 200) {
                notificationToast("success", "Updated", "Company Plan Updated Successfully!");
                
                // If HRMS was updated, also update Payroll at the same index
                if (productDetails.appName === 'hrms') {
                    // Find the index of this HRMS plan in upcoming plans
                    const upcomingHrmsPlans = upcomingPlan?.filter(plan => plan.appName === 'hrms');
                    const hrmsIndex = upcomingHrmsPlans?.findIndex(plan => plan._id === productDetails._id);
                    
                    // Find payroll upcoming plans
                    const upcomingPayrollPlans = upcomingPlan?.filter(plan => plan.appName === 'payroll');
                    
                    // Get payroll plan at the same index
                    const payrollPlan = upcomingPayrollPlans?.[hrmsIndex];
                    
                    if (payrollPlan && hrmsIndex !== -1) {
                        // Create payroll param with same price, minEmployee, dates, and payment_duration
                        const payrollParam = {
                            orgId,
                            _id: payrollPlan._id,
                            dbId: payrollPlan.dbId,
                            orgPlanId: payrollPlan.orgPlanId,
                            appName: payrollPlan.appName,
                            access: payrollPlan.access,
                            minEmployee: productDetails.minEmployee, // Same as HRMS
                            maxEmployee: (payrollPlan.maxEmployee ?? '') === '' ? null : Number(payrollPlan.maxEmployee),
                            price: productDetails.price, // Same as HRMS
                            minNonEssEmp: Number(productDetails.minNonEssEmp),
                            nonEssEmpPrice: Number(productDetails.nonEssEmpPrice),
                            logo: payrollPlan.logo,
                            name: payrollPlan.name,
                            note: payrollPlan.note || '',
                            start: productDetails.start, // Same as HRMS
                            end: productDetails.end, // Same as HRMS
                            payment_duration: productDetails.payment_duration, // Same as HRMS
                            isDeleted: false,
                            hasNextPlan: productDetails.hasNextPlan,
                            changesOnUpcoming: productDetails.changesOnUpcoming,
                            hasPreviousPlan: productDetails.hasPreviousPlan,
                            isCurrent: false,
                            ...planBillingPayloadOf({ ...productDetails, billingFieldsOriginal: planBillingFieldsOf(payrollPlan) }),
                            // lastBillingDate:productDetails.lastBillingDate,
                        };

                        // Copy feature objects from payroll
                        Object.keys(payrollPlan).forEach(key => {
                            if (
                                typeof payrollPlan[key] === 'object' &&
                                payrollPlan[key]?.title
                            ) {
                                payrollParam[key] = payrollPlan[key];
                            }
                        });

                        // Save Payroll
                        dispatch(updateCompanyPlan(payrollParam, payrollRes => {
                            setLoading(false);
                            if (payrollRes?.statusCode === 200) {
                                notificationToast("success", "Updated", "Payroll also updated successfully!");
                            }
                            if (handle?.refreshCurrentPlan) {
                                handle.refreshCurrentPlan();
                            }
                            onClose();
                        }));
                    } else {
                        // No payroll to update, just close
                        setLoading(false);
                        if (handle?.refreshCurrentPlan) {
                            handle.refreshCurrentPlan();
                        }
                        onClose();
                    }
                } else {
                    // Not HRMS, just close
                    setLoading(false);
                    if (handle?.refreshCurrentPlan) {
                        handle.refreshCurrentPlan();
                    }
                    onClose();
                }
            } else {
                setLoading(false);
                notificationToast("error", "Error", res?.message || "Failed to update company plan");
            }
        }));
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

    return (
        <>
            <div className="u_pb-10">
                <div className="u_py-15 u_px-15 u_b-light u_bg-white u_flex-align u_content-between u_current_header-right">
                    <span className="u_font-14 u_text-bold">Upcoming Plan</span>
                    <div className="u_header-filters-list u_flex-align">
                        {upcomingPlan && upcomingPlan.length > 0 && (
                            <div className="u_mr-10">
                                <UPopup
                                    params={{className: "u_tooltip"}}
                                    desc={<span>All Upcoming Plan Activity Log</span>}
                                >
                                    <div className="u_cp"
                                         onClick={() => setViewHistory({open: true})}>
                                        <Icon.History fill={COLOR.u_icon_bg} size={18}/>
                                    </div>
                                </UPopup>
                            </div>
                        )}
                    </div>
                </div>
                <div className={"u_pl-30 u_ml-10"}>
                    {upcomingPlan && Array.isArray(upcomingPlan) && upcomingPlan.length > 0 ? (
                        upcomingPlan.map((planData, index) => {
                            if (!planData?.appName) return null;

                            const isProductActive = planData.access;

                            return (
                                <div
                                    key={`${planData.appName}-${index}`}
                                    className="u_pt-15 u_pl-10 u_mr-20 u_plan-tree__item"
                                >
                                    <div className={`u_plan-list u_cp ${isProductActive ? 'product-active' : 'product-inactive'} u_bg-white`}>
                                        <div className=''>
                                            <div className="u_flex u_items-center u_content-between ">
                                                {/* Name */}
                                                <div onClick={()=>handleViewClick(planData)} className="u_flex u_items-center u_cp" style={{ width: "22%" }}>
                                                    <span className="u_plan_view_icon">{icon(planData.appName)}</span>
                                                    <span
                                                        className={`u_font-14 u_pl-10 u_text-bold u_flex u_items-center u_pt-12 ${isProductActive ? "u_color-title" : "u_color-icon"
                                                            }`}
                                                    >
                                                        Super {planData.name}
                                                    </span>
                                                </div>

                                                {/* Plan Duration */}
                                                <div className="u_flex u_items-center u_mt-9 u_mb-10" style={{ width: "15%" }}>
                                                    {planData.payment_duration && (
                                                        <UTags
                                                            className="u_ib u_flex u_items-center u_pb-0 u_mb-0"
                                                            icon={<Icon.Clock size={12} />}
                                                            color={COLOR.u_green}
                                                            title={PAYMENT_DURATION_LABEL[planData.payment_duration]}
                                                        />
                                                    )}

                                                </div>

                                                {/* Start/End Date */}
                                                <div className="u_flex u_items-center u_mt-8" style={{ width: "25%" }}>
                                                    {(planData?.start || planData?.end) && (
                                                        <UPopup params={{ className: "u_tooltip" }}
                                                            desc={<span>{planData?.start && planData?.end ? "Start - End Date" : planData?.start ? "Start Date" : "End Date"}</span>}
                                                        >
                                                            <div className="u_ib u_cp">
                                                                <div className="u_flex-align">
                                                                    <div className="u_grid-date u_flex-align u_py-6 u_px-5" style={{backgroundColor: "#f1f3f5", borderRadius: "0.5rem",}}>
                                                                        <Icon.Calendar size={12} fill={COLOR.u_font} />

                                                                        <p className="u_pl-6 u_font u_color-title u_mb-0">
                                                                            {planData?.start && dateFormatter({date: new Date(planData.start), format: "DD MMM YYYY",})}
                                                                            {planData?.start && planData?.end && " to "}
                                                                            {planData?.end && dateFormatter({date: new Date(planData.end), format: "DD MMM YYYY",})}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </UPopup>)}
                                                </div>

                                                <div className="u_flex u_items-center u_mt-14" style={{ width: "18%" }}>
                                                    <span className="u_font u_flex u_items-center">
                                                       <Icon.AssignEmployees size={12} className="u_mr-5" fill={COLOR.u_font} />
                                                        {planData?.assignedUsers || 0} Assign Users
                                                    </span>
                                                </div>

                                                {/* Employees */}
                                                <div className="u_flex u_items-center u_mt-14" style={{ width: "12%" }}>
                                                    <span className="u_font u_flex u_items-center">
                                                        <Icon.User size={12} className="u_mr-5" fill={COLOR.u_font} />
                                                        {planData.minEmployee || 0} Employee{planData.maxEmployee ? ` (Max ${planData.maxEmployee})` : ''}
                                                    </span>
                                                </div>

                                                {/* Price */}
                                                <div className="u_flex u_items-center u_mt-15 u_ml-10" style={{ width: "12%" }}>
                                                    <span className="u_font u_text-bold">{_P_PI?.read ?`₹ ${planData.price ?? 0}`:`-`}</span>
                                                </div>

                                                {/* Price */}
                                                <div className="u_flex u_items-center u_mt-9 u_mb-10" style={{ width: "12%" }}>
                                                    {Number(planData?.price) === 0 ? (
                                                        <UTags
                                                            className="u_ib"
                                                            color={COLOR?.u_red}
                                                            title="Free"
                                                        />
                                                    ) : (
                                                        <UTags
                                                            className="u_ib"
                                                            color={COLOR?.u_green}
                                                            title="Paid"
                                                        />
                                                    )}
                                                </div>


                                                {/* Actions */}
                                                <div
                                                    className="u_flex u_items-center u_mt-8"
                                                    style={{ width: "14%", justifyContent: "flex-end" }}
                                                >
                                                    <UMPopup
                                                        target={
                                                            <span className="u_more-menu-icon u_cp">
                                                                <Icon.HorizontalMenu size={18} fill={COLOR.u_icon_bg} />
                                                            </span>
                                                        }
                                                    >
                                                        <ul className="u_menu_list">
                                                            <li onClick={() => handleViewClick(planData)}>
                                                                <Icon.Eye size={14} fill="#4E525F" />
                                                                <span>View</span>
                                                            </li>

                                                            {_C_CP?.update && <li onClick={() => handleEditClick(planData)}>
                                                                <Icon.Edit size={14} fill="#4E525F" />
                                                                <span>Edit</span>
                                                            </li>}

                                                            {_C_CP?.delete && <li onClick={() => handleDeleteProduct(planData)}>
                                                                <Icon.Delete size={14} fill="#4E525F" />
                                                                <span>Delete</span>
                                                            </li>}
                                                            {(_C_CP?.create || _C_CP?.update) && <li onClick={() => handleActivityLogClick(planData)}>
                                                                <Icon.History size={14} fill="#4E525F" />
                                                                <span>History</span>
                                                            </li>}
                                                        </ul>
                                                    </UMPopup>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="u_flex u_content-center u_my-40 u_w-100">
                            <UNoDataFound width={300} image="/images/no-data-found.svg" message="No data to display" description="No upcoming products available"/>
                        </div>
                    )}
                </div>
            </div>

            {modelOpen.open && (
                <ProductDetails
                    open={modelOpen.open}
                    onClose={handleCloseModal}
                    productDetail={modelOpen.data}
                    currentPlanData={currentPlan}
                    upcomingPlanData={upcomingPlan}
                    validator={validator}
                    readonly={modelOpen.readonly}
                    companyAutoInvoice={false}
                    onSave={handleSave}
                    loading={loading}
                    upComingPlan
                    onSaveSuccess={(res) => {
                        if (handle?.refreshCurrentPlan) {
                            handle.refreshCurrentPlan();
                        }
                    }}
                />
            )}


            {(activityModal.open || viewHistory.open) && (
                <PlanActivityLog
                    open={activityModal.open || viewHistory.open}
                    onClose={viewHistory.open ? handleCloseViewHistory : handleCloseActivityLogModal}
                    productDetail={activityModal.data}
                    allPlans={viewHistory.open ? upcomingPlan : null}
                    dbId={viewHistory.open ? upcomingPlan?.[0]?.dbId : activityModal.data?.dbId}
                    isViewAll={viewHistory.open}
                />
            )}
        </>
    );
};

export default UpcomingPlan;
