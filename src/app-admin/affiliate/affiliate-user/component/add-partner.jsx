import React, {useRef, useState} from 'react';
import UButton from "ubs-framework/v2/UButton";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import * as Icon from 'ubs-icons';
import UInput from "ubs-framework/v2/UInput";
import {useDispatch} from "react-redux";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {notificationToast} from "ubs-framework/v2/common/function";
import {addPartner} from "../../../../store/action/affiliate";

const AddPartner = React.memo((props) => {
    const dispatch = useDispatch()
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    const [loader, setLoader] = useState(false);
    const [partner, setPartner] = useState({
        firstName: "",
        lastName: "",
        email: "",
        companyName: "",
        contactNumber: "",
        location: "",
        position: "",
        description: ""
    });

    const handle = {
        change: e => {
            let {name, value} = e.target;
            value = value.replace(/^\s+/g, '')
            setPartner(val => ({...val, [name]: value}))
        },
        submit: () => {
            if (!validator?.current?.allValid()) {
                validator?.current?.showMessages()
                return
            }
            setLoader(true)
            dispatch(addPartner({
                firstName: partner.firstName.trim(),
                lastName: partner.lastName.trim(),
                email: partner.email.trim().toLowerCase(),
                companyName: partner.companyName.trim(),
                contactNumber: partner.contactNumber.trim(),
                location: partner.location.trim(),
                position: partner.position.trim(),
                description: partner.description
            }, res => {
                setLoader(false)
                if (res?.statusCode === 200) {
                    notificationToast("success", "Added", "Partner added successfully. Use Generate Password from the list to email login credentials.")
                    props?.onClose?.(true)
                } else {
                    notificationToast("warning", "Warning", res?.message || res?.error || "Something went wrong")
                }
            }))
        }
    }

    return (
        <UModal
            open={true}
            header={<h4>Add Partner</h4>}
            onClose={() => props?.onClose?.(false)}
            maxWidth={640}
        >
            <div className="u_p-20">
                <div className="u_row">
                    <div className="u_col-6 u_mb-20">
                        <UInput label="First Name" asterisk
                                hasError={validator?.current?.message("firstName", partner.firstName, "required|min:2|max:25")}>
                            <input type="text" name="firstName" value={partner.firstName}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Last Name" asterisk
                                hasError={validator?.current?.message("lastName", partner.lastName, "required|min:2|max:25")}>
                            <input type="text" name="lastName" value={partner.lastName}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Email" asterisk
                                hasError={validator?.current?.message("email", partner.email, "required|email")}>
                            <input type="email" name="email" value={partner.email}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Contact Number" asterisk
                                hasError={validator?.current?.message("contactNumber", partner.contactNumber, "required|phone")}>
                            <input type="text" name="contactNumber" value={partner.contactNumber}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Company Name" asterisk
                                hasError={validator?.current?.message("companyName", partner.companyName, "required")}>
                            <input type="text" name="companyName" value={partner.companyName}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Position" asterisk
                                hasError={validator?.current?.message("position", partner.position, "required")}>
                            <input type="text" name="position" value={partner.position}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-12 u_mb-20">
                        <UInput label="Location" asterisk
                                hasError={validator?.current?.message("location", partner.location, "required")}>
                            <input type="text" name="location" value={partner.location}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-12">
                        <UInput label="Description" textarea hasError={false}>
                            <textarea maxLength={500} name="description" value={partner.description}
                                      onChange={handle.change} placeholder=" "
                                      className="u_textarea u_textarea-six-rows"/>
                        </UInput>
                    </div>
                </div>
            </div>

            <div className="u_modal-buttons">
                <UButton variant="white" type="cancel" cn="u_text-c" onClick={() => props?.onClose?.(false)}/>
                <div className="u_relative">
                    <button className={`u_btn u_btn__smallBtn u_btn__blue ${loader ? 'u_btn__loading' : ''}`}
                            onClick={handle.submit} disabled={loader}>Save
                    </button>
                    {loader &&
                    <div className="u_btn-loader"><Icon.Preloader size={46} color1="#FFFFFF" color2="#FFFFFF"/>
                    </div>}
                </div>
            </div>
        </UModal>
    );
});

export default AddPartner;
