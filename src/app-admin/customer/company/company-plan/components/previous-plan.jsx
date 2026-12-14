import React, {useCallback, useRef, useState} from 'react'
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import {useParams} from "react-router-dom";
import UPopup from "ubs-framework/v2/UPopup";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import {COLOR} from "ubs-framework/v2/common/constant";
import { dateFormatter } from "ubs-framework/v2/common/function";
import ProductDetails from "./product-details";
import * as Icon from 'ubs-icons';
import UTags from "ubs-framework/v2/UTags";
import UMPopup from 'ubs-framework/v2/UMPopup';
import { useSelector } from 'react-redux';
import useUAC from "ubs-framework/v2/hooks/useUAC";

const PAYMENT_DURATION_LABEL = {
    1: "Monthly Plan",
    3: "Quarterly Plan",
    6: "Half Yearly Plan",
    12: "Yearly Plan"
};

const PreviousPlan = ({previousPlan,readonly}) => {
    const {orgId} = useParams();
    const [modelOpen, setModalOpen] = useState({open: false, data: ""});
    const _P_PI = useUAC("billing", "proformaInvoice")
    
    const handleViewClick = (productKey) => {
        setModalOpen({open: true, data: productKey});
    };

    const handleCloseModal = () => {
        setModalOpen({open: false, data: ""});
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
            <div className={"u_bb-light"}>
                <div className={"u_p-15 u_b-light u_bg-white u_flex-align u_content-between u_current_header-right"}>
                    <span className={"u_font-14 u_text-bold"}>Previous Plan</span>
                </div>
                <div className={"u_pl-30 u_ml-10"}>
                    {previousPlan && Array.isArray(previousPlan) && previousPlan.length > 0 ? (
                        previousPlan.map((planData, index) => {
                            const key = planData.appName;
                            if (!key) return null;

                            const isProductActive = planData.access;
                            
                            return (
                                <div className={'u_pt-15 u_pl-10 u_mr-20 u_plan-tree__item'} key={key}>
                                    <div className={`u_plan-list u_cp ${isProductActive ? 'product-active' : 'product-inactive'} u_bg-white`}>
                                       <div className=''>
                                            <div className="u_flex u_items-center u_content-between ">
                                                {/* Name */}
                                                <div onClick={()=>handleViewClick(planData)} className="u_flex u_items-center u_cp" style={{ width: "22%" }}>
                                                    <span className="u_plan_view_icon">{icon(key)}</span>
                                                    <span
                                                        className={`u_font-14 u_pl-10 u_text-bold u_flex u_items-center u_pt-12 ${isProductActive ? "u_color-title" : "u_color-icon"
                                                            }`}
                                                    >
                                                        Super {planData.name}
                                                    </span>
                                                </div>

                                                {/* Plan Duration */}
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
                                                    >
                                                        <ul className="u_menu_list">
                                                            <li onClick={() => handleViewClick(planData)}>
                                                                <Icon.Eye size={14} fill="#4E525F" />
                                                                <span>View</span>
                                                            </li>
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
                                <UNoDataFound width={300} image="/images/no-data-found.svg" message="No data to display" description={"No previous plans available"}/>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            
            {/* View Modal - Read-only */}
            {modelOpen.open && modelOpen.data && (
                <ProductDetails
                    open={modelOpen.open}
                    onClose={handleCloseModal}
                    productDetail={modelOpen.data}
                    readonly={true}
                    companyAutoInvoice={false}
                    loading={false}
                />
            )}
        </React.Fragment>
    )
}

export default PreviousPlan
