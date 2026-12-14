import React, {useRef, useState} from 'react';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import * as Icon from 'ubs-icons';
import {useDispatch} from "react-redux";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {notificationToast} from "ubs-framework/v2/common/function";
import {adminUpdatePartnerProfile} from "../../../../../store/action/affiliate";

const EditProfile = React.memo((props) => {
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    const [loader, setLoader] = useState(false);
    const [detail, setDetail] = useState({
        firstName: props?.user?.firstName || "",
        lastName: props?.user?.lastName || "",
        email: props?.user?.email || "",
        companyName: props?.user?.companyName || "",
        contactNumber: (props?.user?.contactNumber || "").toString(),
        location: props?.user?.location || "",
        position: props?.user?.position || "",
        description: props?.user?.description || ""
    });

    const handle = {
        change: e => {
            let {name, value} = e.target;
            value = value.replace(/^\s+/g, '');
            setDetail(val => ({...val, [name]: value}));
        },
        submit: () => {
            if (!validator?.current?.allValid()) {
                validator?.current?.showMessages();
                return;
            }
            setLoader(true);
            dispatch(adminUpdatePartnerProfile({
                userId: props?.user?._id,
                firstName: detail.firstName.trim(),
                lastName: detail.lastName.trim(),
                email: detail.email.trim().toLowerCase(),
                companyName: detail.companyName.trim(),
                contactNumber: detail.contactNumber.trim(),
                location: detail.location.trim(),
                position: detail.position.trim(),
                description: detail.description
            }, res => {
                setLoader(false);
                if (res?.statusCode === 200) {
                    notificationToast("success", "Updated", "Profile updated successfully.");
                    props?.onClose?.(true);
                } else {
                    notificationToast("warning", "Warning", res?.message || res?.error || "Something went wrong");
                }
            }));
        }
    };

    return (
        <UModal
            open={true}
            header={<h4>Edit Profile</h4>}
            onClose={() => props?.onClose?.(false)}
            maxWidth={640}
        >
            <div className="u_p-20">
                <div className="u_row">
                    <div className="u_col-6 u_mb-20">
                        <UInput label="First Name" asterisk
                                hasError={validator?.current?.message("firstName", detail.firstName, "required|min:2|max:25")}>
                            <input type="text" name="firstName" value={detail.firstName}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Last Name" asterisk
                                hasError={validator?.current?.message("lastName", detail.lastName, "required|min:2|max:25")}>
                            <input type="text" name="lastName" value={detail.lastName}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Email" asterisk
                                hasError={validator?.current?.message("email", detail.email, "required|email")}>
                            <input type="email" name="email" value={detail.email}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Contact Number" asterisk
                                hasError={validator?.current?.message("contactNumber", detail.contactNumber, "required|phone")}>
                            <input type="text" name="contactNumber" value={detail.contactNumber}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Company Name" asterisk
                                hasError={validator?.current?.message("companyName", detail.companyName, "required")}>
                            <input type="text" name="companyName" value={detail.companyName}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-6 u_mb-20">
                        <UInput label="Position" asterisk
                                hasError={validator?.current?.message("position", detail.position, "required")}>
                            <input type="text" name="position" value={detail.position}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-12 u_mb-20">
                        <UInput label="Location" asterisk
                                hasError={validator?.current?.message("location", detail.location, "required")}>
                            <input type="text" name="location" value={detail.location}
                                   onChange={handle.change} placeholder=" " className="u_login-input"
                                   autoComplete="off"/>
                        </UInput>
                    </div>
                    <div className="u_col-12">
                        <UInput label="Description" textarea hasError={false}>
                            <textarea maxLength={500} name="description" value={detail.description}
                                      onChange={handle.change} placeholder=" "
                                      className="u_textarea u_textarea-six-rows"/>
                        </UInput>
                    </div>
                </div>
            </div>

            <div className="u_modal-buttons">
                <UButton variant="white" type="Cancel" cn="u_text-c" onClick={() => props?.onClose?.(false)}/>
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

export default EditProfile;
