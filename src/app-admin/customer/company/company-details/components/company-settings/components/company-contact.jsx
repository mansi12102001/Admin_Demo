import React, { useEffect, useRef, useState } from 'react';
import { useForceUpdate } from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import { useDispatch, useSelector } from "react-redux";
import { COLOR } from "../../../../../../../common/constant";
import UInput from "ubs-framework/v2/UInput";
import * as Icon from 'ubs-icons';
import useUAlert from "ubs-framework/v2/UAlert";
import UPopup from "ubs-framework/v2/UPopup";
import { addContactLists } from "../../../../../../../store/action/organization";
import { useParams } from "react-router-dom";
import { notificationToast, errorFocus } from "ubs-framework/v2/common/function";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const RAW_DATA = { name: '', email: '', workPhone: '', mobileNumber: '', skypeName: '', designation: '', note: '' }
const CompanyContact = () => {
    let { orgId } = useParams();
    const dispatch = useDispatch();
    const alert = useUAlert();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: { forceUpdate }
    }));

    const _C_CD = useUAC("companyList", "companyList")
    const _C_CSG = useUAC("companyOverview", "companySettinggeneral")
    const _CD = useSelector((e) => e.auth.companyDetail)

    const [isChange, setIsChange] = useState(false);
    const [companyContact, setCompanyContact] = useState([])

    const handle = {
        change: (e, name, i) => {
            let row = JSON.parse(JSON?.stringify(companyContact));
            if (row?.[i]) row[i][name] = e;
            setCompanyContact(row);
            setIsChange(true)
        },
        remove: (i) => {
            alert.show({
                title: `Delete Contact Detail ${i + 1}`,
                description: `<h6>Are you sure want to delete contact detail ${i + 1}?</h6>`,
                icon: <span className="u_icon u_red-bgicon u_m-auto">
                    <Icon.Delete fill="#FF6961" size={30} />
                </span>,
                onSubmit: () => {
                    let row = JSON.parse(JSON?.stringify(companyContact));
                    if (row?.[i]) {
                        if (validator?.current) {
                            validator.current.fields = {}
                        }
                        row?.splice(i, 1);
                        setCompanyContact(row);
                    }
                    setIsChange(true)
                }
            })
        },
        add: () => {
            if (validator?.current?.allValid()) {
                let row = JSON.parse(JSON?.stringify(companyContact));
                row.push(JSON.parse(JSON.stringify(RAW_DATA)));
                setCompanyContact(row);
                validator?.current?.hideMessages();
            } else {
                validator?.current?.showMessages();
            }
            setIsChange(true)
        },
        save: () => {
            if (validator?.current?.allValid()) {
                const data = {
                    orgId,
                    companyContact
                }
                dispatch(addContactLists(data, res => {
                    if (res.statusCode === 200) {
                        notificationToast("success", "Update", "Updated Successfully!");
                        setIsChange(false)
                    }
                }))
            } else {
                errorFocus()
                validator?.current?.showMessages();
            }
        },
        discard: () => {
            if (validator?.current) validator.current.fields = {};
            setCompanyContact(_CD?.superAdminDetails?.companyContact?.length ? _CD?.superAdminDetails?.companyContact : [JSON.parse(JSON.stringify(RAW_DATA))])
            setIsChange(false)
            validator?.current?.hideMessages();
        }
    }
    useEffect(() => {
        setCompanyContact(_CD?.superAdminDetails?.companyContact?.length ? _CD?.superAdminDetails?.companyContact : [JSON.parse(JSON.stringify(RAW_DATA))])
    }, [_CD?.superAdminDetails?.companyContact]);

    return (
        <React.Fragment>
            <div className="u_company-setting u_org-details u_bg-white">
                <div className="u_setting-heading u_bb-light u_p-15">
                    <div className="u_flex u_align-center u_content-between">
                        <div>
                            <h2>Company Contact</h2>
                            <p className="u_font-14 u_mt-5">Primary contacts for product usage, support communication, and relationship management.</p>
                        </div>
                        {isChange && <div className="u_flex">
                            <button className={`u_setting-btn u_btn__blue`} onClick={handle.save}>Save</button>
                            <button className={`u_setting-btn u_btn__white u_ml-10`} onClick={handle.discard}>Cancel</button>
                        </div>}
                    </div>
                </div>
                <div className={`u_p-15 ${_C_CSG?.update ? "" : "u_disable"}`}>
                    {companyContact?.map((data, index) => {
                        return <div className="u_bank-details" key={index}>
                            <div className="u_bank-details u_mb-10 u_flex u_align-center">
                                <h6>Contact {index + 1}</h6>
                                {companyContact?.length > 1 &&
                                    <UPopup params={{ className: "u_tooltip" }} desc={<span>Delete</span>}>
                                        <span className="u_cp u_ml-10" onClick={() => handle.remove(index)}><Icon.Delete size={14} fill={COLOR.u_blue} /></span>
                                    </UPopup>}
                            </div>
                            <div className="u_row u_mt-20">
                                <UInput className="u_mb-20 u_col-4" asterisk label='Full Name'
                                    hasError={validator.current.message(`name${index}`, data?.name, 'required')}>
                                    <input type={'text'} placeholder=" " name="name" autoComplete="off" onChange={(e) => handle.change(e?.target?.value, 'name', index)}
                                        value={data?.name} />
                                </UInput>
                                <UInput className="u_mb-20 u_col-4" asterisk label="Email"
                                        hasError={validator.current.message(`email${index}`, data?.email, 'required|email', {messages: {email: 'Email must be a valid email address.'}})}
                                >
                                    <input type={'email'} placeholder=" " name="email" autoComplete="off" onChange={(e) => handle.change(e?.target?.value, 'email', index)}
                                        value={data?.email} />
                                </UInput>
                                <UInput className="u_mb-20 u_col-4" label='Work Phone'
                                    hasError={false}>
                                    <input type={'number'} placeholder=" " name="workPhone" autoComplete="off" onChange={(e) => handle.change(e?.target?.value, 'workPhone', index)}
                                        value={data?.workPhone} />
                                </UInput>
                                <UInput className="u_mb-20 u_col-4" label='Mobile Number'
                                    hasError={false}>
                                    <input type={'number'} placeholder=" " name="mobileNumber" autoComplete="off"
                                        onChange={(e) => handle.change(e?.target?.value, 'mobileNumber', index)}
                                        value={data?.mobileNumber} />
                                </UInput>
                                <UInput className="u_mb-20 u_col-4" label="Skype Name">
                                    <input type={'text'} placeholder=" " name="skypeName" autoComplete="off" value={data?.skypeName}
                                        onChange={(e) => handle.change(e?.target?.value, 'skypeName', index)} />
                                </UInput>
                                <UInput className="u_mb-20 u_col-4" label="Designation">
                                    <input type={'text'} placeholder=" " name="designation" autoComplete="off" value={data?.designation}
                                        onChange={(e) => handle.change(e?.target?.value, 'designation', index)} />
                                </UInput>
                                <div className="u_mb-20 u_col-4">
                                    <UInput label="Note" textarea hasError={false}>
                                        <textarea maxLength={500} className="u_textarea u_textarea-six-rows" name="note" autoComplete="off" placeholder=" " value={data?.note}
                                            onChange={(e) => handle.change(e?.target?.value, 'note', index)} />
                                    </UInput>
                                </div>
                            </div>
                        </div>
                    })}
                    <button className={`u_btn__dashed ${!_C_CSG?.create ? "u_disable" : ""}`} type="button" onClick={handle.add}>
                        <Icon.Plus fill={COLOR.u_blue} size={14} className="u_mr-10" />
                        Add New Contact
                    </button>
                </div>
            </div>
        </React.Fragment>
    );
};

export default CompanyContact;
