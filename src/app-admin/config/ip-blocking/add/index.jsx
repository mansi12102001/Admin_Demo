import React, {useEffect, useRef, useState} from "react";
import SubHeader from "../../../../common/components/sub-header";
import UInput from 'ubs-framework/v2/UInput';
import UCheckBox from 'ubs-framework/v2/UCheckBox';
import UAlertMessage from 'ubs-framework/v2/UAlertMessage';
import useUAlert from "ubs-framework/v2/UAlert";
import * as Icon from "ubs-icons";
import { COLOR } from "../../../../common/constant";
import UButton from "ubs-framework/v2/UButton";
import { InputColSkeleton } from "ubs-framework/v2/skeleton/input-skeleton";
import Validator from "simple-react-validator";
import {useDispatch} from "react-redux";
import {createIPBlocking, fetchIPBlockingById, updateIPBlocking} from "../../../../store/action/setting";
import {useHistory, useParams} from "react-router-dom";
import {useForceUpdate} from "ubs-framework/v2/hooks";
import {clearValidation, notificationToast} from "ubs-framework/v2/common/function";
import UPopup from "ubs-framework/v2/UPopup";

const AddIPNetwork = () => {
    const forceUpdate = useForceUpdate();
    const alert = useUAlert();

    //helper function
    const ipToNumber = (ip) =>
        ip.split('.').reduce((acc, octet) => (acc << 8) + Number(octet), 0);


    const validator = useRef(
        new Validator({
            element: (message) => <div className="u_error">{message}</div>,
            validators: {
                ip: {
                    message: "Please enter a valid IP address",
                    rule: (val, params, validator) =>
                        validator.helpers.testRegex(
                            val,
                            /^((25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(25[0-5]|2[0-4]\d|[01]?\d\d?)$/
                        ),
                },
                ipRange: {
                    message: "To IP must be greater than or equal to From IP",
                    rule: (toValue, params) => {
                        const [fromValue] = params;
                        if (!fromValue || !toValue) return true;
                        return ipToNumber(toValue) >= ipToNumber(fromValue);
                    },
                },
            },
            autoForceUpdate: {forceUpdate}

        })
    );

    const dispatch = useDispatch();
    const {id} = useParams();
    const history = useHistory();
    const [isChange, setIsChange] = useState(false);
    const [dataLoading, setDataLoading] = useState(false);

    const [fieldValues, setFieldValues] = useState({
        name: "",
        ipRanges: [{ from: "", to: "" }],
        isAllowEmployeeClockInOutRange: false,
    });
    const [initialValues, setInitialValues] = useState(null);
    

    /* ================= HANDLERS ================= */

    const handleCheckbox = (e) => {
        setIsChange(true);
        setFieldValues({
            ...fieldValues,
            isAllowEmployeeClockInOutRange: e.target.checked,
        });
    };
    const deepClone = (data) => JSON.parse(JSON.stringify(data));


    useEffect(() => {
        if (!id) return;

        setDataLoading(true);

        dispatch(fetchIPBlockingById(id, (response) => {
            if (response?.statusCode === 200) {
                const data = response.ipBlockingInfo;

                const formattedData = {
                    name: data?.name || "",
                    ipRanges: data?.ipRanges?.length
                        ? data.ipRanges
                        : [{ from: "", to: "" }],
                    isAllowEmployeeClockInOutRange:
                        data?.isAllowEmployeeClockInOutRange || false,
                };
                setFieldValues(formattedData);
                setInitialValues(deepClone(formattedData));
            }

            setDataLoading(false);
        }));
    }, [id, dispatch]);


    const handle={
        nameChange : (e) => {
            setIsChange(true);
            setFieldValues({ ...fieldValues, name: e.target.value });
        },
        rangeChange : (value, key, index) => {
            setIsChange(true);
            const ipRanges = [...fieldValues.ipRanges];
            ipRanges[index][key] = value;
            setFieldValues({ ...fieldValues, ipRanges });
        },
        addRange :() => {
            if (validator.current.allValid()) {
                setIsChange(true);
                setFieldValues({
                    ...fieldValues,
                    ipRanges: [...fieldValues.ipRanges, { from: "", to: "" }],
                });
            }else{
                validator.current.showMessages();
            }
        },
        removeRange : (index) => {
            setIsChange(true);
            const ipRanges = [...fieldValues.ipRanges];
            ipRanges.splice(index, 1);
            setFieldValues({ ...fieldValues, ipRanges });
            validator.current.fields = {};
            clearValidation(validator, [`from${index}`])
            clearValidation(validator, [`to${index}`])

            forceUpdate();
        },

        save: () => {
            const payload = { name: fieldValues.name, ipRanges: fieldValues.ipRanges };
            if (validator.current.allValid()) {
                dispatch(createIPBlocking(payload, (res) => {
                    if (res.statusCode === 200) {
                        notificationToast(
                            'success',
                            'Added',
                            'IP Network Added Successfully',
                        );
                        history.push('/config/ip-restrictions');
                    } else if (res.statusCode === 412) {
                        alert.show({
                            title: `Something went wrong.`,
                            description: `IP Range type name already Exists.`,
                            icon: <Icon.Delete fill={COLOR.u_red} size={30} />,

                        })
                    }
                }));

            } else {
                validator.current.showMessages();
            }

        },
        edit : () => {
            const payload ={_id:id,name:fieldValues.name,ipRanges:fieldValues.ipRanges};
            if(validator.current.allValid()) {
                dispatch(updateIPBlocking(payload,(res)=>{
                    if(res.statusCode === 200) {
                        notificationToast(
                            'success',
                            'Updated',
                            'IP Network Updated Successfully',
                        )
                    }
                }));
                history.push('/config/ip-restrictions');
            }else{
                validator.current.showMessages();
            }
        },
        discard : () => {
            setIsChange(false);
            if(id && initialValues){
                setFieldValues(deepClone(initialValues));
            }else{
                setFieldValues({
                    name: "",
                    ipRanges: [{ from: "", to: "" }],
                    isAllowEmployeeClockInOutRange: false,
                });
            }
            validator.current.hideMessages();
            validator.current.fields = {};
            validator.current.errorMessages = {};
            forceUpdate();
        },

    }


    /* ================= UI ================= */

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <SubHeader text={!id ? "Add IP Restrictions" : "Edit IP Restrictions"} />

                {isChange && (
                    <div className="u_flex u_w-33 u_item-center u_content-end">
                        <UButton variant="white" type="discard" onClick={handle.discard} />
                        <UButton variant="blue" type="save" cn="u_ml-10" onClick={!id ? handle.save : handle.edit} />
                    </div>
                )}
            </div>

            <div className="u_p-10 u_mt-10">
                <UAlertMessage
                    icon={<Icon.Warning fill={COLOR.u_red} size={18} />}
                    className="u_p-10 u_mb-20 u_alert-message-danger"
                >
                    <span className="u_font u_color-font">
                        Please ensure adding WAN public IP address and it should be static IP address. Because dynamic IP address keep changing and it won't match your requirement.
                    </span>

                </UAlertMessage>

                {/* Network Name */}
                <div className="u_row">
                    <div className="u_col-4 u_mb-20">
                        <UInput
                            label="Enter Network Name"
                            asterisk
                            hasError={validator.current.message(
                                "name",
                                fieldValues.name,
                                "required"
                            )}
                        >
                            <input
                                type="text"
                                value={fieldValues.name}
                                onChange={handle.nameChange}
                                placeholder=" "
                            />
                        </UInput>
                    </div>
                </div>

                {/* IP RANGES */}
                <div className="u_row">
                    <div className="u_col-12 u_mb-5 u_flex u_align-center">
                        <label className="u_label u_label_header u_mb-5">
                            IP Address Ranges
                        </label>
                        <UPopup inModal
                            params={{className: "u_tooltip u_tooltip-full"}}
                            desc={<span >If the range is from 27.54.182.197 to 27.54.182.198 , Employees
                                within this range can access the system smoothly. However, trying to log in from outside this range will encounter an obstacle.</span>}>
                            <span className="u_rollover u_cp u_flex u_ml-10">
                                                    <Icon.InfoTooltip fill={COLOR.u_icon_bg} size={18}/>
                            </span>
                        </UPopup>
                    </div>
                </div>

                {dataLoading ? (
                    <InputColSkeleton cols={2} colSize={4} />
                ) : (
                    fieldValues.ipRanges.map((range, i) => (
                        <div className="u_row u_border-bottom u_pt-15" key={i}>
                            <div className="u_col-2 u_mb-15">
                                <UInput
                                    label="From"
                                    asterisk
                                    hasError={validator.current.message(
                                        `from${i}`,
                                        range.from,
                                        "required|ip"
                                    )}
                                >
                                    <input
                                        value={range.from}
                                        onChange={(e) =>
                                            handle.rangeChange(e.target.value, "from", i)
                                        }
                                        placeholder=" "
                                    />
                                </UInput>
                            </div>

                            <div className="u_col-4 u_mb-15">
                                <div className="u_flex u_align-center">
                                    <UInput
                                        label="To"
                                        asterisk
                                        hasError={validator.current.message(
                                            `to${i}`,
                                            range.to,
                                            `required|ip|ipRange:${range.from}`
                                        )}
                                    >
                                        <input
                                            value={range.to}
                                            onChange={(e) =>
                                                handle.rangeChange(e.target.value, "to", i)
                                            }
                                            placeholder=" "
                                        />
                                    </UInput>

                                    {fieldValues.ipRanges.length > 1 && (
                                        <span
                                            className="u_icon-rollover u_ml-10 u_cp"
                                            onClick={() => handle.removeRange(i)}
                                        >
                                            <Icon.Delete fill={COLOR.u_blue} size={16} />
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}

                <div className="u_mt-15 u_cp u_inline-flex u_align-center u_b-blue u_p-8" onClick={handle?.addRange}>
                    <Icon.Plus fill={COLOR.u_blue} size={14} />
                    <span className="u_ml-5 u_font">Add New</span>
                </div>
            </div>
            <div className="u_p-10 u_mt-10">
                <UAlertMessage
                    className="u_p-10 u_mb-20 u_alert-message-danger"
                >
                    <span className="u_font u_color-font u_font-title">
                        <strong className="u_font-large">Note :- </strong>Super Admin Access Levels Have Unrestricted Access or Bypass Restrictions.
                    </span>

                </UAlertMessage>
            </div>

        </div>
    );
};

export default AddIPNetwork;

