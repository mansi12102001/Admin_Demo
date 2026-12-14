import React, {useEffect, useRef, useState} from 'react';
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import * as Icon from 'ubs-icons';
import {useDispatch, useSelector} from "react-redux";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {notificationToast} from "ubs-framework/v2/common/function";
import {addGlobalBank, getGlobalBankList, updateGlobalBank} from "../../../store/action/banks";
import Select from "react-select";
import {BANK_INFO_COUNTRY} from "../../../common/constant";

const AddEditBankModal = React.memo((props) => {
    const dispatch = useDispatch()
    const forceUpdate = useForceUpdate();
    const _GBL = useSelector((e) => e.auth.globalBankList);
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    const [loader, setLoader] = useState(false);
    const [bankDetail, setBankDetail] = useState({
        name: "",
        code: "",
        type: ''
    });

    useEffect(() => {
        if (props?.data?._id) {
            setBankDetail({
                name: props?.data?.name || '',
                code: props?.data?.code || '',
                type: props?.data?.type || '',
            })
        }
    }, [props?.data?._id])

    const handle = {
        submit: e => {
            if (validator?.current?.allValid()) {
                setLoader(true)
                let data = {
                    ...bankDetail
                }
                if (props?.data?._id) {
                    data._id = props?.data?._id //updateGlobalBank
                    dispatch(updateGlobalBank(data, res => {
                        setLoader(false)
                        if (res.statusCode === 200) {
                            notificationToast("success", "Updated", "Bank Details Updated Successfully");
                            props?.close()
                            const params = {
                                limit: _GBL?.limit,
                                currentPage: _GBL?.currentPage,
                            }
                            _GBL.search = ''
                            dispatch(getGlobalBankList(params, res => {
                            }))
                        } else if (res?.statusCode === 400 || res?.statusCode === 429) {
                            setLoader(false)
                        }
                    }))
                } else {
                    dispatch(addGlobalBank(data, res => {
                        setLoader(false)
                        if (res.statusCode === 200) {
                            notificationToast("success", "Added", "Bank Details added Successfully");
                            props?.close()
                            const params = {
                                limit: _GBL?.limit,
                                currentPage: _GBL?.currentPage,
                            }
                            _GBL.search = ''
                            dispatch(getGlobalBankList(params, res => {
                            }))
                        } else if (res?.statusCode === 400 || res?.statusCode === 429) {
                            setLoader(false)
                        }
                    }))
                }
            } else {
                validator?.current?.showMessages()
                setLoader(false)
            }
        },
        change: e => {
            let {name, value} = e.target;
            value = value.replace(/^\s+/g, '')
            setBankDetail((val) => {
                return {...val, [name]: value}
            })
        },
        access: (selectedOption) => {
            setBankDetail((val) => {
                return {...val, type: selectedOption.type}
            })
        }
    }

    return (
        <React.Fragment>
            <UModal
                open={true}
                header={<h4>{props?.data?._id ? 'Edit' : 'Add'} Bank</h4>}
                onClose={() => props?.close()}
                maxWidth={500}
            >
                <div className="u_p-20">
                    <div className="u_row">
                        <div className="u_col-12 u_mb-20">
                            <UInput className="" label="Country" asterisk
                                    selectValue={bankDetail?.type}
                                    hasError={validator?.current?.message("type", bankDetail?.type, "required")}
                            >
                                <Select
                                    className="u_input-select-inner"
                                    classNamePrefix="u_select"
                                    options={BANK_INFO_COUNTRY}
                                    placeholder=" "
                                    value={BANK_INFO_COUNTRY.find(option => option.type === bankDetail.type)}
                                    name='type'
                                    onChange={handle.access}
                                    maxMenuHeight={120}
                                    menuPosition="fixed"
                                />
                            </UInput>
                        </div>
                        <div className="u_col-12 u_mb-20">
                            <UInput className="" label="Bank Name" asterisk
                                    hasError={validator?.current?.message("name", bankDetail?.name, "required")}>
                                <input
                                    onChange={(e) => handle.change(e, 'name')}
                                    value={bankDetail?.name}
                                    name='name'
                                    placeholder=" "
                                    type="text"
                                    autoComplete="off"
                                    className="u_login-input"/>
                            </UInput>
                        </div>

                        <div className="u_col-12 u_mb-20">
                            <UInput className="" label="Bank Code" asterisk
                                    hasError={validator?.current?.message("code", bankDetail?.code, "required")}>
                                <input
                                    onChange={(e) => handle.change(e, 'code')}
                                    value={bankDetail?.code}
                                    name='code'
                                    placeholder=" "
                                    type="text"
                                    autoComplete="off"
                                    className="u_login-input"/>
                            </UInput>
                        </div>
                    </div>
                </div>

                <div className="u_modal-buttons">
                    <UButton variant="white" type="cancel" cn="u_text-c" onClick={() => props?.close()}/>
                    <div className="u_relative">
                        <button className={`u_btn u_btn__smallBtn u_btn__blue  ${loader ? 'u_btn__loading' : ''}`} onClick={handle.submit}>Save</button>
                        {loader && <div className="u_btn-loader"><Icon.Preloader size={46} color1="#FFFFFF" color2="#FFFFFF"/></div>}
                    </div>
                </div>
            </UModal>
        </React.Fragment>
    );
});

export default AddEditBankModal;