import React, {useEffect, useRef, useState} from 'react';
import SubHeader from "../../../../../../common/components/sub-header";
import UToggleSwitch from "ubs-framework/v2/UToggleSwitch"
import UInput from "ubs-framework/v2/UInput";
import {createPayment, fetchPayment} from "../../../../../../store/action/plan";
import {notificationToast} from "ubs-framework/v2/common/function";
import {useDispatch} from "react-redux";
import {useParams} from "react-router-dom";
import useUAlert from "ubs-framework/v2/UAlert";
import * as Icon from 'ubs-icons';
import moment from 'moment';
import Validator from "simple-react-validator";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const sample = `You have a pending invoice to be paid, in case of non-payment, your account will be blocked (${moment().add(7, 'days').format("DD MMMM YYYY, dddd")})`
const PaymentBar = () => {
    let {orgId} = useParams();
    const alert = useUAlert();
    const dispatch = useDispatch()
    const _C_PB = useUAC("companyOverview", "paymentBar")
    const [change, setChange] = useState(false);
    const [value, setValue] = useState({
        description: "",
        isActive: false
    });
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const [oldData, setOldData] = useState(null);
    useEffect(() => {
        const params = {orgId}
        dispatch(fetchPayment(params, res => {
            setValue({...value, description: res?.fetchPaymentbar[0]?.description, isActive: res?.fetchPaymentbar[0]?.status})
            setOldData({...oldData, description: res?.fetchPaymentbar[0]?.description, isActive: res?.fetchPaymentbar[0]?.status})
        }))
    }, [])
    const handle = {
        change: e => {
            let {name, value} = e.target;
            setValue((val) => {
                return {...val, [name]: value}
            })
            setChange(true)
        },
        updateAccess: () => {
            if (validator?.current?.allValid()) {

                let param = {
                orgId: orgId,
                title: `<p>${value?.description}</p>`,
                description: value?.description,
                status: value?.isActive
            }
                setChange(false)
            dispatch(createPayment(param, res => {
                if (res.statusCode === 200) {
                    setChange(false)
                    notificationToast("success", "Added", "Payment Bar Updated Successfully!");
                }
            }))} else {
                validator?.current?.showMessages();
            }

        },
        statusChange: (e, name) => {
            setValue({...value, [name]: e?.target?.checked});
            setChange(true)
            let param = {
                orgId: orgId,
                title: `<p>${value?.description}</p>`,
                description: value?.description,
                status: true
            }
            {
                e?.target?.checked &&
                alert.show({
                    title: `Enable Payment Bar`,
                    description: `<h6>Are you sure want to enable payment bar in Chat, HRMS, PMS, Recruit, Assets, Survey, Electron Chat App & Payroll?</h6>`,
                    icon: <span className={`u_m-auto u_green-bgicon`}>
                    <Icon.CheckMark fill={"#60B158"} size={34}/>
                </span>,
                    onSubmit: () => {
                        dispatch(createPayment(param, res => {
                            if (res?.statusCode === 200) {
                                notificationToast("success", 'Success', `Payment Bar is enabled in Chat, HRMS, PMS, Recruit, Assets, Survey, Electron Chat App & Payroll`)
                            }
                        }))
                        setChange(false)
                    },
                    onClose : () => {
                        setValue({...value,isActive: false});
                    }
                })
            }
        },
        discard: () => {
            if (oldData) setValue({...oldData})
            setChange(false)
        }
    }
    return (
        <React.Fragment>
            <div className="u_header-filters">
                <div className={`u_flex ${_C_PB?.update ? "":"u_disable"}`}>
                    <SubHeader text={`Payment Bar`}/>
                    <UToggleSwitch id="isActive" checked={value?.isActive} onChange={(e) => handle?.statusChange(e, 'isActive')}/>
                </div>
                <div className="u_content-header">
                    {change  && <div className="u_flex">
                        <button className={`u_btn u_btn__smallBtn u_btn__blue`} onClick={handle?.updateAccess}>Save</button>
                        <button className={`u_btn u_btn__smallBtn u_btn__white u_ml-10`} onClick={handle?.discard}>Cancel</button>
                    </div>}
                </div>
            </div>
            <div className={`u_m-20 ${_C_PB?.update ? "":"u_disable"}`}>
                <div className="u_row u_m-5">
                    <div className="u_col-12 u_mb-10">
                        <UInput label="Description" textarea asterisk
                                hasError={validator.current.message(`description`, value?.description, 'required')}>

                                <textarea maxLength={500}
                                          onChange={handle?.change}
                                          value={value?.description}
                                          className="u_textarea u_textarea-six-rows" name="description"
                                          placeholder=" "/>
                        </UInput>
                    </div>
                </div>
                <p className="u_flex">{sample}<span className="u_ml-10 u_cp" onClick={() => setValue((val) => ({...val, description: sample}), setChange(true))}><Icon.Copy
                    size={20} fill="#007aff"/></span></p>
            </div>
        </React.Fragment>
    );
};

export default PaymentBar;
