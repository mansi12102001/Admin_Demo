import React, {useCallback, useRef, useState} from 'react'
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import {useParams} from "react-router-dom";
import UPopup from "ubs-framework/v2/UPopup";
import UTags from "ubs-framework/v2/UTags";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UMPopup from 'ubs-framework/v2/UMPopup';
import {COLOR} from "ubs-framework/v2/common/constant";
import { dateFormatter } from "ubs-framework/v2/common/function";
import ProductDetails from "./product-details";
import AddOnProduct from "./addOn-product";
import {useDispatch, useSelector} from "react-redux";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {deleteCompanyPlan, updateCompanyPlan} from "../../../../../store/action/plan";
import {notificationToast, numberWithComaToFixed} from "ubs-framework/v2/common/function";
import * as Icon from 'ubs-icons';
import URadio from "ubs-framework/v2/URadio";
import UButton from "ubs-framework/v2/UButton";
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

const CurrentPlan = ({currentPlan, upcomingPlan, previousPlan, handle, readonly, companyAutoInvoice, currentPlanMRR}) => {
    const {orgId} = useParams();
    const alert = useUAlert()
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const [modelOpen, setModalOpen] = useState({open: false,readonly:false, data: ""});
    const [activityModal, setActivityModal] = useState({open: false, data: null});
    const [viewHistory, setViewHistory] = useState({open: false});
    const [upcomingPlanModal, setUpcomingPlanModal] = useState(false); // State for upcoming plan popup
    const [addOnProductModal, setAddOnProductModal] = useState(false); // State for AddOnProduct modal
    const [selectedOption, setSelectedOption] = useState('continue'); // 'continue' or 'fresh'
    const [loading, setLoading] = useState(false);
    const _C_CP = useUAC("companyOverview", "orgPlan");
    const _P_PI = useUAC("billing", "proformaInvoice")

    const handleEditClick = (productKey) => {
        setModalOpen({open: true, data: productKey});
    };

    const handleViewClick = (productKey) => {
        setModalOpen({open: true,readonly:true, data: productKey});
    };

    const handleCloseModal = () => {
        setModalOpen({open: false,readonly:false, data: ""});
    };

    const handleActivityLogClick = (productKey) => {
        setActivityModal({open: true, data: productKey});
    };

    const handleCloseActivityLogModal = () => {
        setActivityModal({open: false, data:null});
    };

    const handleCloseViewHistory = () => {
        setViewHistory({open: false});
    };

    const handleUpcomingPlanClick = () => {
        setUpcomingPlanModal(true);
        setSelectedOption('continue'); // Reset to default
    };
    
    const handleCloseUpcomingPlan = () => {
        setUpcomingPlanModal(false);
        setSelectedOption('continue');
    };
    
    const handleOptionChange = (option) => {
        setSelectedOption(option);
    };
    
    const handleConfirmClick = () => {
        // Close first modal
        setUpcomingPlanModal(false);
        
        // Open AddOnProduct modal
        setAddOnProductModal(true);
    };
    
    const handleCloseAddOnProduct = () => {
        setAddOnProductModal(false);
        setSelectedOption('continue'); // Reset
    };

    const handleDeleteProduct = (data) => {
        alert.show({
            title: 'Are you sure?',
            description: `You want to delete this product?${data.appName === 'hrms' ? ' (This will also delete Payroll)' : ''}`,
            onClose: () => {},
            onSubmit: () => {
                // Find all upcoming plans for the same product
                const upcomingPlansForProduct = upcomingPlan?.filter(
                    plan => plan.appName === data.appName
                ) || [];
                
                const payload = {
                    _id: data?._id,
                    // Current plan doesn't have a previous plan
                    hasPreviousPlan: false,
                    // hasNextPlan is true if there's ANY upcoming plan for this product
                    hasNextPlan: upcomingPlansForProduct.length > 0,
                    // Indicates this is a current plan being deleted
                    isCurrent: true
                }
                
                // Delete HRMS first
                dispatch(deleteCompanyPlan(payload, (res) => {
                    if (res?.statusCode === 200) {
                        notificationToast('success', 'Delete', `Current Plan Super ${data.name} deleted successfully`);
                        
                        // If HRMS was deleted, also delete Payroll
                        if (data.appName === 'hrms') {
                            // Find payroll in current plan
                            const payrollPlan = currentPlan?.find(plan => plan.appName === 'payroll');
                            
                            if (payrollPlan) {
                                // Find upcoming payroll plans
                                const upcomingPayrollPlans = upcomingPlan?.filter(
                                    plan => plan.appName === 'payroll'
                                ) || [];
                                
                                const payrollPayload = {
                                    _id: payrollPlan._id,
                                    hasPreviousPlan: false,
                                    hasNextPlan: upcomingPayrollPlans.length > 0,
                                    isCurrent: true
                                };
                                
                                // Delete Payroll
                                dispatch(deleteCompanyPlan(payrollPayload, (payrollRes) => {
                                    if (payrollRes?.statusCode === 200) {
                                        notificationToast('success', 'Delete', `Payroll also deleted successfully`);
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
    };
    
    const refreshCurrentPlan = () => {
        if (handle?.refreshCurrentPlan) {
            handle.refreshCurrentPlan();
        }
    };

    const handleSave = (productDetails, onClose) => {
        const applyUpcoming = productDetails.applyUpcoming === true || productDetails?.changeType==='checkbox';

        if (validator?.current?.allValid()) {
            setLoading(true);

            const param = {
                orgId: orgId,
                _id: productDetails._id,
                dbId: productDetails.dbId,
                orgPlanId: productDetails.orgPlanId,
                appName: productDetails.appName,
                access: productDetails.access,
                minEmployee: productDetails.minEmployee,
                maxEmployee: (productDetails.maxEmployee ?? '') === '' ? null : Number(productDetails.maxEmployee),
                price: productDetails.price,
                minNonEssEmp: Number(productDetails.minNonEssEmp),
                nonEssEmpPrice:Number( productDetails.nonEssEmpPrice),
                logo: productDetails.logo,
                name: productDetails.name,
                note: productDetails.note || '',
                start: productDetails.start,
                end: productDetails.end,
                payment_duration: productDetails.payment_duration,
                isDeleted: false,
                hasNextPlan:applyUpcoming,
                changesOnUpcoming:applyUpcoming,
                hasPreviousPlan:false,
                applyFromToday: productDetails.applyFromToday,
                isCurrent: true,
                ...planBillingPayloadOf(productDetails),
                // lastBillingDate:productDetails.lastBillingDate,
            };

            if (productDetails?.appName === 'hrms' && productDetails.changeType) {
                param.linkedWithHRMS = productDetails.changeType === 'input';
            }

            Object.keys(productDetails).forEach(key => {
                if (key !== '_id' && key !== 'dbId' && key !== 'orgPlanId' && 
                    key !== 'createdAt' && key !== 'updatedAt' && key !== '__v' && 
                    key !== 'isDeleted' && key !== 'appName' && key !== 'access' && 
                    key !== 'minEmployee' && key !== 'maxEmployee' && key !== 'price' && key !== 'logo' &&
                    key !== 'name' && key !== 'note' && key !== 'start' && 
                    key !== 'end' && key !== 'payment_duration' && 
                    typeof productDetails[key] === 'object' && productDetails[key]?.title) {
                    param[key] = productDetails[key];
                }
            });

            // Save HRMS first
            dispatch(updateCompanyPlan(param, res => {
                if (res.statusCode === 200) {
                    notificationToast("success", "Updated", "Company Plan Updated Successfully!");

                    // If HRMS was updated, also update Payroll with the same values
                    if (productDetails.appName === 'hrms') {
                        // Find payroll in current plan
                        const payrollPlan = currentPlan?.find(plan => plan.appName === 'payroll');
                        
                        if (payrollPlan) {
                            // Create payroll param with same price, minEmployee, dates, and payment_duration
                            const payrollParam = {
                                orgId: orgId,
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
                                hasNextPlan: applyUpcoming,
                                changesOnUpcoming: applyUpcoming,
                                hasPreviousPlan: false,
                                applyFromToday: productDetails.applyFromToday,
                                isCurrent: true,
                                linkedWithHRMS: true,
                                ...planBillingPayloadOf({ ...productDetails, billingFieldsOriginal: planBillingFieldsOf(payrollPlan) }),
                                // lastBillingDate:productDetails.lastBillingDate,
                            };

                            // Copy feature objects from payroll
                            Object.keys(payrollPlan).forEach(key => {
                                if (key !== '_id' && key !== 'dbId' && key !== 'orgPlanId' && 
                                    key !== 'createdAt' && key !== 'updatedAt' && key !== '__v' && 
                                    key !== 'isDeleted' && key !== 'appName' && key !== 'access' && 
                                    key !== 'minEmployee' && key !== 'maxEmployee' && key !== 'price' && key !== 'logo' &&
                                    key !== 'name' && key !== 'note' && key !== 'start' && 
                                    key !== 'end' && key !== 'payment_duration' && 
                                    typeof payrollPlan[key] === 'object' && payrollPlan[key]?.title) {
                                    payrollParam[key] = payrollPlan[key];
                                }
                            });

                            // Save Payroll
                            dispatch(updateCompanyPlan(payrollParam, payrollRes => {
                                setLoading(false);
                                if (payrollRes.statusCode === 200) {
                                    notificationToast("success", "Updated", "Payroll also updated successfully!");
                                }
                                // Refresh after both updates
                                if (handle?.refreshCurrentPlan) {
                                    handle.refreshCurrentPlan();
                                }
                                onClose();
                            }));
                        } else {
                            // No payroll to update, just refresh
                            setLoading(false);
                            if (handle?.refreshCurrentPlan) {
                                handle.refreshCurrentPlan();
                            }
                            onClose();
                        }
                    } else {
                        // Not HRMS, just refresh
                        setLoading(false);
                        if (handle?.refreshCurrentPlan) {
                            handle.refreshCurrentPlan();
                        }
                        onClose();
                    }
                } else {
                    setLoading(false);
                    notificationToast("error", "Error", res.message || "Failed to update company plan");
                }
            }))
        } else {
            validator?.current?.showMessages();
        }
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
        <React.Fragment>
            <div className={"u_pb-10"}>
                <div className={"u_py-9 u_px-15 u_b-light u_bg-white u_flex-align u_content-between u_current_header-right"}>
                    <span className={"u_font-14 u_text-bold"}>Current Plan</span>
                    {_P_PI?.read && (
                        <div className="u_flex u_flex-1 u_ml-30" >
                            <UTags
                                className="u_mr-10 u_font-14"
                                color={COLOR.u_blue}
                                length={100}
                                title={`MRR (Without GST): ${numberWithComaToFixed(currentPlanMRR?.totalMrrWithoutGST || 0, 'INR')}`}
                            />
                            <UTags
                                className="u_mr-10 u_font-14"
                                color={COLOR.u_green}
                                length={100}
                                title={`MRR (With GST): ${numberWithComaToFixed(currentPlanMRR?.totalMrrWithGST || 0, 'INR')}`}
                            />
                        </div>
                    )}
                    <div className="u_header-filters-list u_flex-align">
                        {currentPlan.length > 0 && <div className="u_mr-10">
                            <UPopup
                                params={{className: "u_tooltip"}}
                                desc={<span>All Current Plan Activity Log</span>}
                            >
                                <div className=" u_cp"
                                     onClick={() => setViewHistory({open: true})}>
                                    <Icon.History fill={COLOR.u_icon_bg} size={18}/>
                                </div>
                            </UPopup>
                        </div>}
                        {_C_CP?.create &&<div className="u_flex u_align-center">
                            <UPopup
                                params={{className: "u_tooltip"}}
                                desc={<span>Add Upcoming Plan</span>}
                            ><span
                                className="u_icon-rollover u_flex u_cp u_ml-5"
                                onClick={handleUpcomingPlanClick}
                            >
                                    <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_blue}/></span>
                            </UPopup>
                        </div>}
                    </div>
                </div>
                <div className={"u_pl-30 u_ml-10"}>
                    {currentPlan && Array.isArray(currentPlan) && currentPlan.length > 0 ? (
                        currentPlan.map((planData, index) => {
                            const key = planData.appName;
                            if (!key) return null;

                            const isProductActive = planData.access;
                            
                            return (
                                <div className={'u_pt-15 u_pl-10 u_mr-20 u_plan-tree__item'} key={key}>
                                    <div className={`u_plan-list u_cp ${isProductActive ? 'product-active' : 'product-inactive'} u_bg-white`}>
                                        <div className=''>
                                            <div className="u_flex u_items-center u_content-between ">
                                                <div onClick={()=>handleViewClick(planData)} className="u_flex u_items-center u_cp" style={{ width: "22%" }}>
                                                    <span className="u_plan_view_icon">{icon(key)}</span>
                                                    <span
                                                        className={`u_font-14 u_pl-10 u_text-bold u_flex u_items-center u_pt-12 ${isProductActive ? "u_color-title" : "u_color-icon"
                                                            }`}
                                                    >
                                                        Super {planData.name}
                                                    </span>
                                                </div>

                                                <div className="u_flex u_items-center u_mt-9 u_mb-10" style={{ width: "15%" }}>
                                                    {planData?.payment_duration && (
                                                        <UTags
                                                            className="u_ib u_flex u_items-center u_pb-0 u_mb-0"
                                                            icon={<Icon.Clock size={12} />}
                                                            color={COLOR.u_green}
                                                            title={PAYMENT_DURATION_LABEL[planData?.payment_duration]}
                                                        />
                                                    )}
                                                </div>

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

                                                <div className="u_flex u_items-center u_mt-14" style={{ width: "12%" }}>
                                                    <span className="u_font u_flex u_items-center">
                                                        <Icon.User size={12} className="u_mr-5" fill={COLOR.u_font} />
                                                        {planData.minEmployee || 0} Employee{planData.maxEmployee ? ` (Max ${planData.maxEmployee})` : ''}
                                                    </span>
                                                </div>

                                                <div className="u_flex u_items-center u_mt-15 u_ml-10" style={{ width: "12%" }}>
                                                    <span className="u_font u_text-bold">{_P_PI?.read ?`${numberWithComaToFixed(planData.price || 0, 'INR')}`:`-`}</span>
                                                </div>

                                                <div className="u_flex u_items-center u_mt-9 u_mb-10" style={{ width: "12%" }}>
                                                    {Number(planData?.price) === 0 ? (
                                                        <UTags
                                                            className="u_ib"
                                                            color={COLOR?.u_pastelred}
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
                                                        params={{ offsetY: -7 }}
                                                    >
                                                        <ul className="u_menu_list">
                                                            <li onClick={() => handleViewClick(planData)}>
                                                                <Icon.Eye size={14} fill={COLOR.u_icon_bg} />
                                                                <span>View</span>
                                                            </li>
                                                            {_C_CP?.update && <li onClick={() => handleEditClick(planData)}>
                                                                <Icon.Edit size={14} fill={COLOR.u_icon_bg} />
                                                                <span>Edit</span>
                                                            </li>}

                                                            {_C_CP?.delete && <li onClick={() => handleDeleteProduct(planData)}>
                                                                <Icon.Delete size={14} fill={COLOR.u_icon_bg} />
                                                                <span>Delete</span>
                                                            </li>}
                                                            {(_C_CP?.create || _C_CP?.update) &&<li onClick={() => handleActivityLogClick(planData)}>
                                                                <Icon.History size={14} fill={COLOR.u_icon_bg} />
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
                        <div className='u_flex u_content-center u_my-40 u_w-100'>
                            <div className=' u_p-20  u_mt-30'>
                                <UNoDataFound width={300} image="/images/no-data-found.svg" message="No data to display" description={"No products available"}/>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            
            {modelOpen.open && modelOpen.data && (
                <ProductDetails
                    open={modelOpen.open}
                    onClose={handleCloseModal}
                    productDetail={modelOpen.data}
                    currentPlanData={currentPlan}
                    upcomingPlanData={upcomingPlan}
                    validator={validator}
                    readonly={modelOpen?.readonly}
                    companyAutoInvoice={companyAutoInvoice}
                    onSave={handleSave}
                    loading={loading}
                    isEditingCurrentPlan={true}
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
                    allPlans={viewHistory.open ? currentPlan : null}
                    dbId={viewHistory.open ? currentPlan?.[0]?.dbId : activityModal.data?.dbId}
                    isViewAll={viewHistory.open}
                />
            )}

            {/* Upcoming Plan Modal */}
            {upcomingPlanModal && (
                <UModal
                    open={upcomingPlanModal}
                    onClose={handleCloseUpcomingPlan}
                    header="Add Upcoming Plan"
                    maxWidth={600}
                >
                    <div className="u_p-20">
                        <p className="u_font-14 u_text-bold u_mb-15">Choose Plan Type:</p>

                        {/* Continue with Previous Option */}
                        <div
                            style={{ backgroundColor: selectedOption === 'continue' ? '#ebf2fc' : '#FFFFFF'}}
                            className={`u_mb-15 u_b-light u_col-12 u_p-20 ${selectedOption === 'continue' ? "u_b-blue" : "u_b-light"} u_radius-5 u_flex u_cp`}
                            onClick={() => handleOptionChange('continue')}
                        >
                            <URadio
                                id="continue_option"
                                name="planType"
                                checked={selectedOption === 'continue'}
                                onChange={() => handleOptionChange('continue')}
                            />
                            <div className={""}>
                                <p className="u_small-font u_color-title u_mb-5">Continue with Previous</p>
                                <p className="u_font u_color-font u_mt-5">Keep existing plan data and continue with upgrades</p>
                            </div>
                        </div>

                        {/* Start Fresh Option */}
                        <div
                            style={{ backgroundColor: selectedOption === 'fresh' ? '#ebf2fc' : '#FFFFFF'}}
                            className={`u_mb-15 u_b-light u_col-12 u_p-20 ${selectedOption === 'fresh' ? "u_b-blue" : "u_b-light"} u_radius-5 u_flex u_cp`}
                            onClick={() => handleOptionChange('fresh')}
                        >
                            <URadio
                                id="fresh_option"
                                name="planType"
                                checked={selectedOption === 'fresh'}
                                onChange={() => handleOptionChange('fresh')}
                            />
                            <div className={""}>
                                <p className="u_small-font u_color-title u_mb-5">Start Fresh</p>
                                <p className="u_font u_color-font u_mt-5">Start with new plan configuration from scratch</p>
                            </div>
                        </div>
                    </div>

                    <div className="u_modal-buttons">
                        <UButton
                            variant="white"
                            type="Cancel"
                            onClick={handleCloseUpcomingPlan}
                        />
                        <UButton 
                            variant="blue" 
                            type="Confirm" 
                            onClick={handleConfirmClick} 
                            loading={loading}
                        />
                    </div>
                </UModal>
            )}
            {addOnProductModal && (
                <UModal
                    open={addOnProductModal}
                    onClose={handleCloseAddOnProduct}
                    header="Add Upcoming Plan"
                    maxWidth={1600}
                    fullScreen={true}
                >
                    <AddOnProduct
                        openModal={addOnProductModal}
                        setOpenModal={setAddOnProductModal}
                        selectedPlanType={selectedOption}
                        upcomingPlan={upcomingPlan}
                        currentPlan={currentPlan}
                        previousPlan={previousPlan}
                        onClose={handleCloseAddOnProduct}
                        refreshCompanyPlan={refreshCurrentPlan}
                    />
                </UModal>
            )}
        </React.Fragment>
    )
}

export default CurrentPlan