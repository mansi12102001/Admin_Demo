import React, { useEffect, useState } from "react";
import UTabs from "ubs-framework/v2/UTabs";
import TabHeader from "ubs-framework/v2/UTabs/TabHeader";
import TabContent from "ubs-framework/v2/UTabs/TabContent";
import VerificationHistory from "./verification-history";
import UsedHistory from "./used-history";
import CreditHistory from "./credit-history";
import { numberWithComaToFixed, getDate } from "ubs-framework/v2/common/function";
import { useDispatch, useSelector } from "react-redux";
import { getBalanceDetails, getSummaryDetails } from "../../../../../../../store/action/adhaar-pan";
import { useParams } from "react-router-dom";
import * as Icon from 'ubs-icons';
import { COLOR, PAGINATION } from "ubs-framework/v2/common/constant";
import UIcon from 'ubs-framework/v2/UIcon';
import CreditRequestModal from "../../../../../../credit-requests/components/credit-status-modal";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import UInput from "ubs-framework/v2/UInput";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const AdhaarPan = () => {
    const dispatch= useDispatch();
    let {orgId} = useParams();
    const _C_AUM = useUAC("companyOverview", "attendanceServerApiKeys")
    const [historyDetails, setHistoryDetails] = useState({})
    const [summaryDetails, setSummaryDetails] = useState([])
    const [getTab, setGetTab] = useState(0)
    const [openCreditReq, setOpenCreditReq] = useState(null)
    const [loader, setLoader] = useState(false)
    const [startDate, setStartDate] = useState(new Date());
    const [endDate, setEndDate] = useState(new Date());

    const getEndOfCurrentMonth = () => {
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 1);
        endDate.setDate(0);
        return endDate;
    };      

    const get_data = (index) => {
        setGetTab(index)
    }

    useEffect(() => {
        dispatch(getBalanceDetails({orgId: orgId}, res => {
            setHistoryDetails(res)
        }))
        dispatch({type: 'PAGINATION_VERIFICATION', payload: {limit: PAGINATION.LIMIT, currentPage: PAGINATION.CURRENT_PAGE}})
    }, []);

    useEffect(() => {
            let data = {
                orgId: orgId,
                filter: {
                    ...(startDate && { startDate: new Date(new Date(startDate).setDate(1)).setHours(0, 0, 0, 0) }),
                    ...(endDate && { endDate: new Date(getDate(endDate)).getTime() }),
                }
            }
            dispatch(getSummaryDetails(data, res => {
                setSummaryDetails(res?.list)
            }))
    }, [startDate, endDate]);

    const handle = {
        creditRequest: (data) => {
            setOpenCreditReq({flag: true, data: historyDetails})
        }
    }

    const handleEndDateChange = (date) => {
        if (!date) return setEndDate(null);
      
        const endOfMonth = new Date(date);
        endOfMonth.setMonth(endOfMonth?.getMonth() + 1);
        endOfMonth.setDate(0); // this gives you last day of the selected month
      
        setEndDate(endOfMonth);
    };

    const handleStartDateChange = (date) => {
        if (!date) return setStartDate(null);
      
        const startOfMonth = new Date(date);
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        setStartDate(startOfMonth);
      
        // if startDate > endDate → set endDate to same month (end of month)
        if (!endDate || startOfMonth > endDate) {
          const newEndDate = new Date(startOfMonth);
          newEndDate.setMonth(newEndDate.getMonth() + 1);
          newEndDate.setDate(0); // last day of that month
          setEndDate(newEndDate);
        }
      };

    return (
        <React.Fragment>
            <UCustomScrollBar>
            <div className="u_layout-list" style={{margin: 0}}>
            <div className="u_row u_verification-history">
                        <div className="u_col-3 u_br-light u_bb-light u_py-16 u_pl-26 u_pr-16">
                            <div className="">
                                <h5 className="u_pb-16 u_semilarge-font">Billing Overview</h5>
                                <div className="u_flex u_flex-wrap">
                                    <div className="u_mb-20 u_w-50">
                                        <h5 className="u_mb-4 u_semilarge-font u_ws-nowrap">{numberWithComaToFixed(historyDetails?.totalAvailable ?? 0, 'INR') || '-'}</h5>
                                        <p className="u_small-font">Available Credit</p>
                                    </div>
                                    <div className="u_mb-20 u_w-50">
                                        <h5 className="u_mb-4 u_semilarge-font u_ws-nowrap">{numberWithComaToFixed(historyDetails?.totalUsed ?? 0, 'INR') || '-'}</h5>
                                        <p className="u_small-font">Used Credit</p>
                                    </div> 
                                </div>
                                {_C_AUM?.create && <div>
                                    <button className="u_btn u_btn__smallBtn u_btn__blue u_content-center" onClick={() => handle.creditRequest()}
                                        style={{ width: 'auto', display: 'flex', borderRadius: '6px' }}>
                                        <Icon.Plus fill={COLOR.u_white} size={14} className="u_mr-10" />
                                        <span className="u_color-white">Request Credit</span>
                                    </button>
                                </div>}
                            </div>
                        </div>
                        <div className="u_col-9 u_bb-light" style={{ padding: 0 }}>
                            <div className="u_pt-16 u_px-16">
                            <div className="u_flex-align u_mb-20">
                                    <h5 className="u_semilarge-font u_ws-nowrap">Total Used</h5>
                                    <div className="u_flex u_content-end u_w-full">
                                        <div className="u_filter">
                                            <UInput label="Start Month/Year" datepicker selectDate={startDate || null} >
                                                <UDatePicker
                                                    selected={startDate}
                                                    onChange={handleStartDateChange}
                                                    dateFormat="MM/yyyy"
                                                    showMonthYearPicker
                                                    showFullMonthYearPicker
                                                    popperPlacement="bottom-end"
                                                    showPopperArrow={false}
                                                    maxDate={new Date()}
                                                    className="u_month-picker u_input-small"
                                                />
                                            </UInput>
                                        </div>
                                        <div className="u_filter">
                                            <UInput label="End Month/Year" datepicker selectDate={endDate || null} >
                                                <UDatePicker
                                                    selected={endDate}
                                                    onChange={handleEndDateChange}
                                                    dateFormat="MM/yyyy"
                                                    showMonthYearPicker
                                                    showFullMonthYearPicker
                                                    popperPlacement="bottom-end"
                                                    showPopperArrow={false}
                                                    minDate={startDate}
                                                    maxDate={getEndOfCurrentMonth()}
                                                    className="u_month-picker u_input-small"
                                                />
                                            </UInput>
                                        </div>
                                    </div>
                                </div>
                                <div className="u_payroll-process-subheader" style={{marginBottom: 0}}>
                                    <div className="u_row">
                                        <div className="u_subheader-small u_b-light u_border-radius-12" style={{ marginBottom: '16px' }}>
                                            <div className="u_subheader-inner">
                                                <div className="u_subheader-left u_flex-align" style={{ padding: 0, margin: 0, border: 'none' }}>
                                                    <UIcon color={COLOR.u_blue} thumb={52}
                                                        icon={<Icon.Link fill={COLOR.u_blue} size={20} />} />
                                                    <div className="u_ml-12">
                                                        <div className="u_flex-align u_mb-6">
                                                            <h5 className="u_semilarge-font">
                                                                {summaryDetails?.find(e => e?._id === 1)?.totalUsed ?? 0}
                                                            </h5>
                                                            {<p className="u_small-font u_ml-8 u_color-title">({numberWithComaToFixed(summaryDetails?.find(e => e?._id === 1)?.totalAmount ?? 0, 'INR')})</p>}
                                                        </div>
                                                        <p className="u_small-font">Adhaar Card Verification</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="u_subheader-small u_b-light u_border-radius-12" style={{ marginBottom: '16px' }}>
                                            <div className="u_subheader-inner">
                                                <div className="u_subheader-left u_flex-align" style={{ padding: 0, margin: 0, border: 'none' }}>
                                                    <UIcon color={COLOR.u_orange} thumb={52}
                                                        icon={<Icon.Link fill={COLOR.u_orange} size={20} />} />
                                                    <div className="u_ml-12">
                                                        <div className="u_flex-align u_mb-6">
                                                            <h5 className="u_semilarge-font">
                                                                {summaryDetails?.find(e => e?._id === 2)?.totalUsed ?? 0}
                                                            </h5>
                                                           {<p className="u_small-font u_ml-8 u_color-title">({numberWithComaToFixed(summaryDetails?.find(e => e?._id === 2)?.totalAmount ?? 0, 'INR')})</p>}
                                                        </div>
                                                        <p className="u_small-font">PAN Card Verification</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="u_subheader-small u_b-light u_border-radius-12" style={{ marginBottom: '16px' }}>
                                            <div className="u_subheader-inner">
                                                <div className="u_subheader-left u_flex-align" style={{ padding: 0, margin: 0, border: 'none' }}>
                                                    <UIcon color={COLOR.u_green} thumb={52}
                                                        icon={<Icon.Link fill={COLOR.u_green} size={20} />} />
                                                    <div className="u_ml-12">
                                                        <div className="u_flex-align u_mb-6">
                                                            <h5 className="u_semilarge-font">
                                                                {summaryDetails?.find(e => e?._id === 3)?.totalUsed ?? 0}
                                                            </h5>
                                                           {<p className="u_small-font u_ml-8 u_color-title">({numberWithComaToFixed(summaryDetails?.find(e => e?._id === 3)?.totalAmount ?? 0, 'INR')})</p>}
                                                        </div>
                                                        <p className="u_small-font">Aadhaar-PAN Link Verification</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="u_subheader-small u_b-light u_border-radius-12" style={{ marginBottom: '16px' }}>
                                            <div className="u_subheader-inner">
                                                <div className="u_subheader-left u_flex-align" style={{ padding: 0, margin: 0, border: 'none' }}>
                                                    <UIcon color={COLOR.u_purple} thumb={52}
                                                        icon={<Icon.Scanner fill={COLOR.u_purple} size={20} />} />
                                                    <div className="u_ml-12">
                                                        <div className="u_flex-align u_mb-6">
                                                            <h5 className="u_semilarge-font">
                                                                {summaryDetails?.find(e => e?._id === 6)?.totalUsed ?? 0}
                                                            </h5>
                                                           {<p className="u_small-font u_ml-8 u_color-title">({numberWithComaToFixed(summaryDetails?.find(e => e?._id === 6)?.totalAmount ?? 0, 'INR')})</p>}
                                                        </div>
                                                        <p className="u_small-font">Document OCR Scan</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
            
            <div className="u_layout-list" style={{margin: 0}}>
                <UTabs func={get_data} selectedTab={getTab} contentClass="u_hrms" >
                    <TabHeader>
                        <a className="u_flex u_align-center">
                            Verification History
                        </a>
                        <a className="u_flex u_align-center">
                            Usage History
                        </a>
                        <a className="u_flex u_align-center">
                            Credit History
                        </a>
                    </TabHeader>
                    <TabContent className="u_hrms">
                        <VerificationHistory />
                        <UsedHistory redirectVerification={() => get_data(0)}/>
                        <CreditHistory />
                    </TabContent>
                </UTabs>
            </div>
            </div>
            </UCustomScrollBar>

            {openCreditReq?.flag && <CreditRequestModal isRequest open={openCreditReq?.flag} data={openCreditReq?.data} close={() => setOpenCreditReq(null)} setOpenCreditReq={setOpenCreditReq} loader={loader} setLoader={setLoader} />}

        </React.Fragment>
    )
}

export default AdhaarPan;