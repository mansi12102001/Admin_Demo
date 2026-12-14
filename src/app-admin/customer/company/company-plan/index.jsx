import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useHistory, useParams} from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import {fetchPlanKeys, getCompanyPlan, planDetails} from "../../../../store/action/plan";
import * as Icon from 'ubs-icons';
import {PRODUCT_LIST } from "../../../../common/constant";
import {useUAlert} from "ubs-framework/v2/UAlert";
import {notificationToast} from "ubs-framework/v2/common/function";
import CurrentPlan from "./components/current-plan";
import UpcomingPlan from "./components/upcoming-plan";
import AddOnProduct from "./components/addOn-product";
import PreviousPlan from "./components/previous-plan";

const PAYMENT_TYPE = [
    {label: 'Monthly', value: 'monthly'},
    {label: 'Quarterly', value: 'quarterly'},
    {label: 'Half Yearly', value: 'half-yearly'},
    {label: 'Yearly', value: 'yearly'},
    {label: 'Fix Pay', value: 'fix'}
]

const CompanyPlan = (props) => {
    const {id, orgId} = useParams();
    const history = useHistory();
    const dispatch = useDispatch()
    const alert = useUAlert();
    const allPlanKeys = useSelector(state => state.auth.planKeys);

    const [loading,setLoading] = useState(false)
    const [actualKeys, setActualKeys] = useState(null)
    const [planKeys, setPlanKeys] = useState(props?.planData?.result?.planKeys || {});
    const [planId, setplanId] = useState("")
    const [isChange, setIsChange] = useState(false)
    const [selectedProduct, setSelectedProduct] = useState(null)
    const [currentPlan, setCurrentPlan] = useState("")
    const [currentPlanMRR, setCurrentPlanMRR] = useState("")
    const [upcomingPlan, setUpcomingPlan] = useState("")
    const [previousPlan, setPreviousPlan] = useState("")

    const handle = {
        refreshCurrentPlan: () => {
            get.companyPlan();
        }
    }

    const get = {
        planDetails: (planId) => {
            dispatch(planDetails({planId: planId, isHistory: false}, res => {
                handle.response(res)
            }))
        },
        companyPlan: () => {
            dispatch(getCompanyPlan({orgId:orgId}, res => {
                if (res?.statusCode && res.statusCode !== 200) {
                    notificationToast("error", "Could not load plans", res?.message || res?.error || "Please refresh and try again.");
                    return;
                }
                setCurrentPlan(res?.currentPlan)
                setUpcomingPlan(res?.futurePlan)
                setPreviousPlan(res?.pastPlan)
                setCurrentPlanMRR({totalMrrWithGST: res?.totalMrrWithGST, totalMrrWithoutGST: res?.totalMrrWithoutGST})
                handle.response(res)
                setplanId(res?._id)
            }))
        },
        allPlan: () => {
            // dispatch(planList({type: "active"}, res => {
            //     const arr = []
            //     const plans = res?.result?.planList?.length > 0 ? res?.result?.planList : res?.result
            //     plans.map(e => {
            //         arr.push({...e, label: e?.plan, value: e?._id})
            //     })
            //     setList(arr)
            // }))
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
            <div className={`u_layout-bg-light ${currentPlan?.length > 0 ? "u_bt-light": ""}`}>
                {/*{currentPlan?.length > 0  && <div className="u_header-filters u_content-header u_bt-light">*/}
                {/*    <h2>Add Plan</h2>*/}
                {/*    <div>*/}
                {/*        {!props.readonly && (*/}
                {/*            <div className="u_flex">*/}
                {/*                {orgId && planId && <div className="u_mr-10">*/}
                {/*                    <UPopup params={{className: "u_tooltip"}} desc={<span>Activity Log</span>}>*/}
                {/*                        <div*/}
                {/*                            className="u_icon-rollover u_filters-icon u_cp"*/}
                {/*                            onClick={() => handle.activityLog()}*/}
                {/*                        >*/}
                {/*                            <Icon.History fill={COLOR.u_icon_bg} size={18}/>*/}
                {/*                        </div>*/}
                {/*                    </UPopup>*/}
                {/*                </div>}*/}

                {/*                {(!orgId || id) ? (*/}
                {/*                    <>*/}
                {/*                        <UButton disable={loading} variant="white" type="cancel" cn="" onClick={() => history?.goBack()}/>*/}
                {/*                        <UButton disable={loading} loading={loading} variant="blue" type={`${id ? 'Update' : 'Save'}`} cn="u_ml-10" onClick={() => handle?.save()}/>*/}
                {/*                    </>*/}
                {/*                ) : (*/}
                {/*                    isChange && (*/}
                {/*                        <>*/}
                {/*                            <UButton disable={loading} variant="white" type="cancel" cn="" onClick={()=> handle?.reset()}/>*/}
                {/*                            <UButton disable={loading} loading={loading} variant="blue" type="Save" cn="u_ml-10" onClick={() => handle?.save()}/>*/}
                {/*                        </>*/}
                {/*                    )*/}
                {/*                    )}*/}

                {/*            </div>)}*/}
                {/*    </div>*/}
                {/*</div>}*/}
                {(currentPlan?.length > 0 || upcomingPlan?.length > 0 || previousPlan?.length > 0 ) &&  <div className={"u_flex u_overflow-y-auto"} style={{height: 'calc(100vh - 170px)'}}>
                    <div className='add_plan_w'>
                        <div>
                            <div className={" u_px-0"}>
                                <CurrentPlan
                                    currentPlan={currentPlan}
                                    upcomingPlan={upcomingPlan}
                                    previousPlan={previousPlan}
                                    handle={handle}
                                    readonly={props?.readonly}
                                    currentPlanMRR={currentPlanMRR}
                                    // companyAutoInvoice={allValues?.isAutoInvoice}
                                />
                            </div>
                            <div className={" u_px-0"}>
                                 <UpcomingPlan
                                     currentPlan={currentPlan}
                                     upcomingPlan={upcomingPlan}
                                     readonly={props?.readonly}
                                     handle={handle}
                                 />
                            </div>
                            <div className={" u_px-0"}>
                                <PreviousPlan
                                    previousPlan={previousPlan}
                                    readonly={true}
                                />
                            </div>
                            {/*<div className={"u_px-0"} style={{width:"100%"}}>*/}
                            {/*    <ProfromaSummary planKeys={planKeys}/>*/}
                            {/*</div>*/}
                        </div>
                    </div>
                </div>}
                {currentPlan?.length <= 0 &&
                    <AddOnProduct refreshCompanyPlan={get.companyPlan} />
                }
            </div>
        </React.Fragment>
    );
};

export default CompanyPlan;