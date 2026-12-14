import React, {useEffect, useRef, useState} from 'react';
import UInput from "ubs-framework/v2/UInput";
import {notificationToast} from "ubs-framework/v2/common/function";
import UCountryMobile from "ubs-framework/v2/UCountryMobile";
import Select from "react-select";
import {EMP_COUNT, INQ_STATUS} from "../../../../common/constant";
import SideModal from "../../../../common/components/side-modal";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {useDispatch, useSelector} from "react-redux";
import {addInquiryList, editInquiry, getInquieryDetail} from "../../../../store/action/services";
import {affiliateData} from "../../../../store/action/affiliate";
import {getKeyName} from "ubs-framework/v2/common/function";
import { CONSTANT } from 'ubs-framework/v2/common/constant';

const CreateNewInquiry = (props) => {
    const dispatch = useDispatch()
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const formatPhone = (phoneData) => {
        if (!phoneData) return "";
        if (Array.isArray(phoneData)) return phoneData[0] || "";
        return phoneData;
    };
    const [disableBtn, setDisableBtn] = useState(false);
    const _IF = useSelector(e => e.auth.inquiryFilter)
    const _CI = useSelector(e => e?.auth?.countryInfo)
    const _MF = useSelector((e) => e.auth.masterFieldsSetting.masterFieldsList);
    const industry = _MF?.filter(i => i.type === 1) || [];
    // Partner list (affiliate/affiliateList) — admin picks the partner; we stamp their referral code
    const _PARTNERS = useSelector(e => e?.auth?.affiliateData?.list) || [];
    const partnerOptions = _PARTNERS
        .filter(p => p?.referralCode)
        .map(p => ({
            label: `${p?.firstName || ''} ${p?.lastName || ''}`.trim() || p?.email,
            value: p?.referralCode,
        }));
    const [error, setError] = useState('');
    const [addInquiryDetail, setAddInquiryDetail] = useState({
        companyName: props?.editData?.companyName || "",
        firstName: props?.editData?.firstName || "",
        lastName: props?.editData?.lastName || "",
        email: props?.editData?.email || "",
        phone: formatPhone(props?.editData?.phone || props?.editData?.primaryPhone),
        numberOfEmp: getKeyName(EMP_COUNT, props?.editData?.numberOfEmp) || {value: "1-5", label: "1-5"},
        country: _CI.find(_ => _.label === props?.editData?.country) || "",
        countryCode: props?.editData?.countryCode || '',
        industryType: industry.find(_ => _.value === props?.editData?.industryType) || "",
        status:getKeyName(INQ_STATUS, props?.editData?.status) || {label: "New", value: "new"},
        affiliatecode: props?.editData?.affiliatecode || props?.editData?.referral || "",
    });
    useEffect(() => {
        dispatch(affiliateData({limit: 100, currentPage: 1}));
    }, [dispatch]);
    // Derive the selected option from the saved code so edit pre-selects the partner
    const selectedPartner = partnerOptions.find(o => o.value === addInquiryDetail?.affiliatecode) || null;
    const inputEvent = (e) => {
        setError("")
        let {name, value} = e.target
        setAddInquiryDetail((val) => {
            return {...val, [name]: value = value.replace(/^\s+/g, '')}
        })
    }
    const change = {
        phoneField: e => {
            setAddInquiryDetail({...addInquiryDetail, phone: e.phone, countryCode: e.code})
        },
        employeeCount: e => {
            setAddInquiryDetail({...addInquiryDetail, numberOfEmp: e})
        },
        selectedCountry: e => {
            const matchedCC = CONSTANT.COUNTRY_CODE.find(
                c => c.name?.toLowerCase() === e?.label?.toLowerCase()
            );
            const phoneCC = matchedCC?.code || '';
            const dialCode = matchedCC?.dial_code || '';

            let updatedPhone = addInquiryDetail.phone;
            if (phoneCC) {
                updatedPhone = addInquiryDetail.phone
                    ? (dialCode + '-' + (addInquiryDetail.phone.split('-')[1] || ''))
                    : (dialCode + '-');
            }

            setAddInquiryDetail({
                ...addInquiryDetail,
                country: e,
                ...(phoneCC ? { countryCode: phoneCC, phone: updatedPhone } : {})
            })
        },
        selectedIndustry: e => {
            setAddInquiryDetail({...addInquiryDetail, industryType: e})
        },
        selectedStatus: e => {
            setAddInquiryDetail({...addInquiryDetail, status: e})
        },
        partner: e => {
            setError("")
            setAddInquiryDetail({...addInquiryDetail, affiliatecode: e ? e.value : ""})
        },
    }
    const onSubmit = () => {
        if (validator?.current?.allValid()) {
            setDisableBtn(true)
            const data = {
                ...addInquiryDetail,
                country: addInquiryDetail?.country?.label,
                numberOfEmp: addInquiryDetail?.numberOfEmp?.value,
                status: addInquiryDetail.status.value,
                industryType: addInquiryDetail.industryType.value
            }
            if (!!props?.editData) {
                dispatch(editInquiry({...data, orgId: props?.editData?._id}, res => {
                    setDisableBtn(false)
                    if (res?.statusCode === 200) {
                        notificationToast("success", "Updated", "Inquiry updated successfully");
                        props?.onClose(res.data)
                    } else if (res?.statusCode === 400) {
                        setError(res?.error || res?.message)
                    }
                }))
            } else {
                dispatch(addInquiryList(data, res => {
                    setDisableBtn(false)
                    if (res.statusCode === 200) {
                        notificationToast("success", "Added", "Successfully inquiry added");
                        props?.onClose(false)
                        dispatch(getInquieryDetail({
                            limit: _IF?.limit,
                            currentPage: _IF?.currentPage,
                            status: _IF?.status
                        }))
                    } else if (res?.statusCode === 400 || res?.statusCode === 429) {
                        setError(res?.message)
                    }
                }))
            }

        } else {
            validator?.current?.showMessages()
            setDisableBtn(false)
        }
    }
    return (
        <React.Fragment>
            <SideModal
                open={props?.openModal}
                name={`Add Inquiry`}
                onClose={() => props?.onClose(false)}
                footer={
                    <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                        <div className="u_col-2">
                            <button className={`u_btn u_btn__smallBtn u_btn__white`} onClick={() => {
                                props?.onClose(false)
                            }}>Cancel
                            </button>
                        </div>
                        <div className="u_col-2">
                            <button disabled={disableBtn} className={`u_btn u_btn__smallBtn u_btn__blue`}
                                    onClick={() => {
                                        onSubmit()
                                    }}>Save
                            </button>
                        </div>
                    </div>}
            >
                {error && <span className={`u_error u_block u_pl-20 ${error ? 'u_pt-10' : ''}`}>{error}</span>}
                <div className="u_row u_p-20">
                    <div className="u_col-6">
                        <UInput className="u_mb-20" label="Company Name" asterisk
                                hasError={validator?.current?.message("companyName", addInquiryDetail?.companyName, "required")}>
                            <input onChange={inputEvent} value={addInquiryDetail?.companyName}
                                   name='companyName'
                                   placeholder=" " className="u_login-input"/>
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput className="u_mb-20" label="First Name" asterisk
                                hasError={validator?.current?.message("firstName", addInquiryDetail?.firstName, "required")}>
                            <input name="firstName" value={addInquiryDetail?.firstName}
                                   onChange={inputEvent}
                                   placeholder=" " className="u_login-input"/>
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput className="u_mb-20" label="Last Name" asterisk
                                hasError={validator?.current?.message("lastName", addInquiryDetail?.lastName, "required")}>
                            <input name="lastName" value={addInquiryDetail?.lastName} onChange={inputEvent}
                                   placeholder=" " className="u_login-input"/>
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput className="u_mb-20" label="Email" asterisk
                                hasError={validator?.current?.message("email", addInquiryDetail?.email, "required|email")}>
                            <input name="email" value={addInquiryDetail?.email} onChange={inputEvent}
                                   placeholder=" " className="u_login-input"/>
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput label="Phone Number"
                                className="u_mb-20" isFocused asterisk
                                hasError={validator?.current?.message("phoneNumber", addInquiryDetail?.phone, "required")}>
                            <UCountryMobile code={addInquiryDetail?.countryCode} phone={addInquiryDetail?.phone} onChange={change.phoneField}/>
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput
                            hasError={validator?.current?.message("numberOfEmp", addInquiryDetail?.numberOfEmp, "required")}
                            label="Number of Employees" className="u_mb-20"
                            selectValue={addInquiryDetail?.numberOfEmp}
                            select asterisk>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={EMP_COUNT}
                                defaultValue={addInquiryDetail?.numberOfEmp}
                                value={addInquiryDetail?.numberOfEmp}
                                onChange={change.employeeCount}
                                maxMenuHeight={120}
                                menuPosition="fixed"
                            />
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput
                            hasError={validator?.current?.message("country", addInquiryDetail?.country, "required")}
                            label="Country" className="u_mb-20" selectValue={addInquiryDetail?.country} select
                            asterisk>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={_CI}
                                placeholder=" "
                                value={addInquiryDetail?.country}
                                name='country'
                                onChange={change?.selectedCountry}
                                maxMenuHeight={120}
                                menuPosition="fixed"
                            />
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput
                            hasError={validator?.current?.message("industryType", addInquiryDetail?.industryType, "required")}
                            label="Select Industry" className="u_mb-20" select asterisk
                            selectValue={addInquiryDetail?.industryType}
                        >
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                name="industry"
                                placeholder=" "
                                options={industry}
                                value={addInquiryDetail?.industryType}
                                onChange={change?.selectedIndustry}
                                maxMenuHeight={150}
                            />
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput
                            hasError={validator?.current?.message("status", addInquiryDetail?.status, "required")}
                            label="Status" className="u_mb-20" selectValue={addInquiryDetail?.status} select
                            asterisk>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={INQ_STATUS}
                                placeholder=" "
                                value={addInquiryDetail?.status}
                                name='status'
                                onChange={change?.selectedStatus}
                                maxMenuHeight={120}
                                menuPosition="fixed"
                            />
                        </UInput>
                    </div>
                    <div className="u_col-6">
                        <UInput className="u_mb-20" label="Partner" select
                                selectValue={selectedPartner}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={partnerOptions}
                                placeholder=" "
                                value={selectedPartner}
                                name="partner"
                                onChange={change?.partner}
                                isClearable
                                maxMenuHeight={150}
                                menuPosition="fixed"
                            />
                        </UInput>
                    </div>
                </div>
            </SideModal>
        </React.Fragment>
    );
};

export default CreateNewInquiry;
