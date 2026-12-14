import React, {useEffect, useRef, useState} from 'react';
import SideModal from "../../../common/components/side-modal";
import UInput from "ubs-framework/v2/UInput";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {errorFocus, getKeyName, notificationToast} from "ubs-framework/v2/common/function";
import {useDispatch} from "react-redux";
import { ADHAAR_PAN_API_TYPE, API_METHOD } from '../../../common/constant';
import Select from "react-select";
import { createAPICharges, updateAPICharges } from '../../../store/action/api-charges';
import UToggleSwitch from 'ubs-framework/v2/UToggleSwitch';
import { useParams } from 'react-router-dom';

const AddAPICharges = (props) => {
    let {orgId} = useParams();
    const dispatch = useDispatch()
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate},
    }));
    const [errorMsg, setErrorMsg] = useState('');
    const [apiDetail, setApiDetail] = useState({
        isActive: true,
        api: '',
        method: 'post',
        apiType: '',
        name: '',
        adminCharges: 0,
        companyCharges: 0,
        description: '',
    });

    useEffect(() => {
        if (props?.data) {
            setApiDetail({ 
                isActive: props?.data?.isActive || true,
                api: props?.data?.api ?? '',
                method: props?.data?.method || 'post',
                apiType: props?.data?.apiType ?? '',
                name: props?.data?.name || '',
                adminCharges: props?.data?.adminCharges || 0,
                companyCharges: props?.data?.companyCharges || 0,
                description: props?.data?.description || ''
            })
        }
    }, [props?.data]);

    const onSubmit = () => {
        if (validator?.current?.allValid()) {
            let data = {
                ...apiDetail, 
                ...(props?.data?._id && {_id: props?.data?._id}),
                api: apiDetail?.api?.label,
                ...(orgId && {orgId: orgId}), 
            }
            if (props?.data?._id) {
                dispatch(updateAPICharges(data, res => {
                    if (res?.statusCode === 200) {
                        props?.onClose()
                        props?.getData();
                        notificationToast("success", "Updated", "API Charges updated successfully.")
                    } else if (res?.statusCode === 400) {
                        setErrorMsg(res?.message)
                    }
                }))
            } else {
                dispatch(createAPICharges(data, res => {
                    if (res?.statusCode === 200) {
                        notificationToast("success", "Created", "API Charges created successfully.")
                        props?.onClose();
                        props?.getData();
                    } else if (res?.statusCode === 400) {
                        setErrorMsg(res?.message)
                    }
                }))
            }
        } else {
            validator?.current?.showMessages()
            errorFocus()
        }
    }
    const inpEvent = (e,) => {
        setErrorMsg("")
        let {name, value} = e.target;
        setApiDetail((val) => {
                return {...val, [name]: value}
            }
        )
    }

    const handle = {
        change: (e, name) => {
            setApiDetail({...apiDetail, [name]: e})
        },
    }

    return (
        <React.Fragment>
            <SideModal
                open={props?.openModal}
                name={`${props?.data?._id ? "Update" : "Add"} API Charges`}
                onClose={() => props?.onClose(false)}
                maxWidth={650}
                footer={
                    <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                        <div className="u_col-2">
                            <button className={`u_btn u_btn__smallBtn u_btn__white`} onClick={() => {
                                props?.onClose(false)
                            }}>Cancel
                            </button>
                        </div>
                        <div className="u_col-2">
                            <button className={`u_btn u_btn__smallBtn u_btn__blue`}
                                    onClick={onSubmit}>{props?.edit?._id ? "Update" : "Create"}
                            </button>
                        </div>
                    </div>}
                >
                <div className={`u_row u_p-20`}>
                    <div className="u_col-12">
                        <UToggleSwitch id="isActive" checked={apiDetail?.isActive} label="Mark as Active" className="u_mb-20" onChange={(e) => handle.change(!apiDetail?.isActive, 'isActive')} />
                    </div>
                    <div className="u_col-12 u_mb-20">
                        <UInput label="Name" asterisk
                            hasError={validator?.current?.message("name", apiDetail.name, "required")}>
                            <input type={'text'}
                                onChange={inpEvent}
                                value={apiDetail?.name}
                                name='name'
                                placeholder=" "
                                autoComplete='off'
                            />
                        </UInput>
                    </div>

                    <div className="u_col-12 u_mb-20">
                        <UInput label="API" asterisk
                            hasError={validator?.current?.message("api", apiDetail.api, "required")}>
                            <input type={'text'}
                                onChange={inpEvent}
                                value={apiDetail?.api}
                                name='api'
                                placeholder=" "
                                autoComplete='off'
                                disabled={props?.data?._id}
                            />
                        </UInput>
                    </div>

                    <div className="u_col-6 u_mb-20">
                        <UInput label="API Method" asterisk select selectValue={getKeyName(API_METHOD, apiDetail?.method)}
                            hasError={validator?.current.message("method", apiDetail?.method, 'required')}>
                            <Select className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={API_METHOD}
                                placeholder=""
                                value={getKeyName(API_METHOD, apiDetail?.method)}
                                name='method'
                                onChange={(e) => handle?.change(e?.value, 'method')}
                                maxMenuHeight={120}
                                menuPlacement={'auto'}
                                menuPosition="fixed"
                                isDisabled={props?.data?._id}
                            />
                        </UInput>
                    </div>

                    <div className="u_col-6 u_mb-20">
                        <UInput label="API Type" asterisk select selectValue={getKeyName(ADHAAR_PAN_API_TYPE, apiDetail?.apiType)}
                            hasError={validator?.current.message("apiType", apiDetail?.apiType, 'required')}>
                            <Select className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={ADHAAR_PAN_API_TYPE}
                                placeholder=""
                                value={getKeyName(ADHAAR_PAN_API_TYPE, apiDetail?.apiType)}
                                name='apiType'
                                onChange={(e) => handle?.change(e?.value, 'apiType')}
                                maxMenuHeight={120}
                                menuPlacement={'auto'}
                                menuPosition="fixed"
                                isDisabled={props?.data?._id}
                            />
                        </UInput>
                    </div>

                    <div className="u_col-6 u_mb-20">
                        <UInput label="Admin Charges" asterisk
                                hasError={validator?.current?.message("adminCharges", apiDetail.adminCharges, "required")}>
                            <input type={'number'} onChange={inpEvent} value={apiDetail?.adminCharges}
                                   name='adminCharges'
                                   placeholder=" "
                                   autoComplete='off'
                            />
                        </UInput>
                    </div>

                    <div className="u_col-6 u_mb-20">
                        <UInput label="Charges Per API" asterisk
                                hasError={validator?.current?.message("companyCharges", apiDetail.companyCharges, "required")}>
                            <input type={'number'} onChange={inpEvent} value={apiDetail?.companyCharges}
                                   name='companyCharges'
                                   placeholder=" "
                                   autoComplete='off'
                            />
                        </UInput>
                    </div>

                    <div className="u_col-12 u_mb-20">
                        <UInput label="Description" asterisk textarea hasError={validator?.current?.message("description", apiDetail?.description, "required")}>
                            <textarea
                                onChange={(e) => handle.change(e?.target?.value, "description")}
                                value={apiDetail?.description}
                                className="u_textarea u_textarea-six-rows" name="description"
                                placeholder=" " />
                        </UInput>
                    </div>
                    
                </div>
            </SideModal>
        </React.Fragment>
    );
};

export default AddAPICharges;

