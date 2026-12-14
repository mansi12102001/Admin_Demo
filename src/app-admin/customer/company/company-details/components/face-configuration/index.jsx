/** Face Configuration Page */

import React, {useEffect, useState} from "react";
import Select from "react-select";
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UToggleSwitch from "ubs-framework/v2/UToggleSwitch";
import { faceAppUpdate ,faceAppGet } from "../../../../../../store/action/organization";
import { useDispatch } from "react-redux";
import { notificationToast } from "ubs-framework/v2/common/function";
import {COLOR, FACE_CONFIG} from "../../../../../../common/constant";
import {useParams} from "react-router-dom"
import useUAC from "ubs-framework/v2/hooks/useUAC";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from 'ubs-icons';
import FaceConfigurationHistory from "./history";

const getInitialState = () => {
    const obj = {};
    Object.keys(FACE_CONFIG).forEach(key => {
        obj[key] = FACE_CONFIG[key].default;
    });
    return obj;
};

const FaceConfiguration = () => {
    const dispatch = useDispatch();
    let {orgId} = useParams();
    const _C_FC = useUAC("companyOverview", "faceConfiguration")

    const [values, setValues] = useState(getInitialState());
    const [originalValues, setOriginalValues] = useState(getInitialState());
    const [loading, setLoading] = useState(false);
    const [isChange, setIsChange] = useState(false);
    const [viewHistory, setViewHistory] = useState({open: false});

    const fetchFaceConfig = () => {
        setLoading(true);

        dispatch(
            faceAppGet({ orgId }, res => {
                if (res?.statusCode === 200) {
                    const mapped = {
                        metric_to_be_used: res.metricToBeUsed ?? "l2",

                        l2_threshold: Number(
                            res?.l2Threshold?.replace(/[^0-9.]/g, "")
                        ),

                        cosine_threshold: Number(
                            res?.cosineThreshold?.replace(/[^0-9.]/g, "")
                        ),

                        face_anti_spoofing_threshold: Number(
                            res?.faceAntiSpoofing?.threshold?.replace(/[^0-9.]/g, "")
                        ),

                        face_anti_spoofing_laplace_threshold: Number(
                            res?.faceAntiSpoofing?.lapLaceThreshold
                        ),

                        face_anti_spoofing_laplaceing_threshold: Number(
                            res?.faceAntiSpoofing?.lapLacingThreshold
                        ),

                        adaptive_max_templates_per_user: Number(res?.adaptiveMaxTemplatesPerUser ?? 12),

                        adaptive_learning_enabled: res?.adaptiveLearningEnabled ?? false,

                        is_spoof_detection_enable: res?.isSpoofDetectionEnable ?? true,

                        is_show_unknown_face: res?.isShowUnknownFace ?? false,

                        is_show_attendance_action_selection: res?.isShowAttendanceActionSelection ?? false,

                        is_show_stable_phone_error: res?.isShowStablePhoneError ?? false,

                        is_scan_stable_face_only: res?.isScanStableFaceOnly ?? false,

                        is_show_attendance_logs: res?.isShowAttendanceLogs ?? false,

                        attendance_log_retention_days: Number(res?.attendanceLogRetentionDays ?? 7)
                    };

                    setValues(mapped);
                    setOriginalValues(mapped);
                    setIsChange(false);
                }

                setLoading(false);
            })
        );
    };


    useEffect(() => {
        fetchFaceConfig();
    }, []);

    const handleChange = (key, value) => {
        setIsChange(true)
        const cfg = FACE_CONFIG[key];
        if (cfg.type === "int") {
            value = value.replace(/\./g, "");
            value = Number(value);
            if (value < cfg.min) value = cfg.min;
            if (value > cfg.max) value = cfg.max;
        }

        if (cfg.type === "float") {
            value = Number(value);
            if (value < cfg.min) value = cfg.min;
            if (value > cfg.max) value = cfg.max;
        }

        setValues(prev => ({
            ...prev,
            [key]: value
        }));
    };

    const handleDefault = (key) => {
        setIsChange(true)
        setValues(prev => ({
            ...prev,
            [key]: FACE_CONFIG[key].default
        }));
    };

    const handle ={
        activityLog: () => {
            setViewHistory({open: true});
        },
        closeHistory: () => {
            setViewHistory({open: false});
        },
        cancel: () => {
            setIsChange(false)
            setValues(originalValues);
        },
        save: () => {
            setLoading(true);
            const payload = {
                orgId: orgId,
                metricToBeUsed: values.metric_to_be_used,
                l2Threshold: `${values.l2_threshold}F`,
                cosineThreshold: `${values.cosine_threshold}F`,
                adaptiveMaxTemplatesPerUser: Number(values.adaptive_max_templates_per_user) || 12,
                adaptiveLearningEnabled: !!values.adaptive_learning_enabled,
                isSpoofDetectionEnable: !!values.is_spoof_detection_enable,
                isShowUnknownFace: !!values.is_show_unknown_face,
                isShowAttendanceActionSelection: !!values.is_show_attendance_action_selection,
                isShowStablePhoneError: !!values.is_show_stable_phone_error,
                isScanStableFaceOnly: !!values.is_scan_stable_face_only,
                isShowAttendanceLogs: !!values.is_show_attendance_logs,
                attendanceLogRetentionDays: Number(values.attendance_log_retention_days) || 7,
                faceAntiSpoofing: {
                    threshold: `${values.face_anti_spoofing_threshold}f`,
                    lapLaceThreshold: `${values.face_anti_spoofing_laplace_threshold}`,
                    lapLacingThreshold: `${values.face_anti_spoofing_laplaceing_threshold}`
                }
            };
            dispatch(faceAppUpdate(payload, res => {
                    if (res?.statusCode === 200) {
                        notificationToast("success", "Update", "Updated Successfully!");
                        fetchFaceConfig();
                    } else {
                        setLoading(false);
                    }
                })
            );
        }
    }
    return (
        <div className="u_layout-storage u_flex u_flex-col u_h-full">
            <div className="u_header-filters u_content-header">
                <div className="u_flex u_align-center u_gap-10">
                    <h2>Face Configuration</h2>
                    <UPopup params={{className: "u_tooltip"}} desc={<span>View Activity Log</span>}>
                        <div className="u_icon-rollover u_filters-icon u_cp" onClick={() => handle?.activityLog()}>
                            <Icon.History fill={COLOR.u_icon_bg} size={18}/>
                        </div>
                    </UPopup>
                </div>
                {isChange && <div className="u_flex">
                    <UButton type="cancel" loading={loading} onClick={() => handle?.cancel()} variant="white" />
                    <UButton variant="blue" loading={loading} onClick={() => handle?.save()} cn="u_ml-10" type={"Save"}>Save</UButton>
                </div>}
            </div>

            <UCustomScrollBar className="u_flex-1">
            <div className="u_p-20 u_overflow-x-hidden">
                <div className="u_flex u_align-center u_mb-20">
                    <div className="u_col-3"><label className="u_label">Metric Type</label></div>

                    <div className={`u_col-2 u_flex-1 ${!_C_FC?.update? "u_disable" : ""}`}>
                        <UInput>
                            <Select
                                className="u_input-select-inner u_input-small"
                                classNamePrefix="u_select"
                                options={FACE_CONFIG.metric_to_be_used.options}
                                value={FACE_CONFIG.metric_to_be_used.options.find(
                                    opt => opt.value === values.metric_to_be_used
                                )}
                                onChange={e => handleChange("metric_to_be_used", e.value)}
                            />
                        </UInput>
                    </div>

                    <div className="u_col-1">
                        <UButton variant="blue" type="Default" onClick={() =>_C_FC?.update && handleDefault("metric_to_be_used")}/>
                    </div>
                </div>

                {Object.keys(FACE_CONFIG).map(key => {
                    const cfg = FACE_CONFIG[key];
                    if (cfg.type === "select" || cfg.type === "boolean") return null;

                    return (
                        <div key={key} className="u_flex u_align-center u_mb-20">
                            <div className="u_col-3">
                                <label className="u_label">{cfg.label}</label>
                            </div>

                            <div className="u_col-2 u_flex-1">
                                <UInput>
                                    <input
                                        type="number"
                                        step={cfg.type === "float" ? "0.01" : "1"}
                                        min={cfg.min}
                                        max={cfg.max}
                                        value={values[key]}
                                        onChange={e => handleChange(key, e.target.value)}
                                        className="u_login-input u_input-small"
                                        disabled={!_C_FC?.update}
                                    />
                                </UInput>
                            </div>
                            <div className="u_col-1">
                                <UButton variant="blue" type="Default" onClick={() =>_C_FC?.update && handleDefault(key)}/>
                            </div>
                        </div>
                    );
                })}

                <div className="u_bt-light u_mt-30 u_pt-20 u_mb-10">
                    <h4 className="u_m-0 u_mb-4 u_color-title">Face App Options</h4>
                    <p className="u_label u_small-font u_m-0 u_mb-15">Controls how the face attendance app behaves for this company</p>
                    <div className="u_row">
                        {Object.keys(FACE_CONFIG).map(key => {
                            const cfg = FACE_CONFIG[key];
                            if (cfg.type !== "boolean") return null;

                            return (
                                <div key={key} className="u_col-6 u_mb-15">
                                    <div className={`u_flex u_align-center u_content-between u_border-top u_border-bottom u_border-left u_border-right u_radius-5 u_p-15 ${_C_FC?.update ? "" : "u_disable"}`}>
                                        <div className="u_pr-10">
                                            <label className="u_label u_color-title u_fw-600" htmlFor={key}>{cfg.label}</label>
                                            {cfg.desc && <p className="u_label u_small-font u_m-0 u_mt-2">{cfg.desc}</p>}
                                        </div>
                                        <UToggleSwitch
                                            id={key}
                                            checked={!!values[key]}
                                            disabled={!_C_FC?.update}
                                            onChange={() => _C_FC?.update && handleChange(key, !values[key])}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
            </UCustomScrollBar>
            {viewHistory?.open && <FaceConfigurationHistory open={viewHistory?.open} onClose={() => handle?.closeHistory()}/>}
        </div>
    );
};

export default FaceConfiguration;
