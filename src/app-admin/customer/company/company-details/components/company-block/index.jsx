import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import UButton from "ubs-framework/v2/UButton";
import UPopup from "ubs-framework/v2/UPopup";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import CompanyBlockModal from "./modal";
import { walletCompanyBlockFetch } from "../../../../../../store/action/billing-wallet";

/**
 * Company header "block" control (sits next to Auto Billing) - the merged "company
 * access" concept: ADMIN manual block for ANY company, any billing method. Blocks
 * everyone including the owner on tenant apps (reason shown to employees); only
 * sign-in and the workspace list stay available. The company-list Status toggle
 * drives the SAME flow via the shared CompanyBlockModal.
 * The header NEVER claims "not blocked" off a failed read.
 */
const actorName = (info) => info
    ? (`${info.firstName || ''} ${info.lastName || ''}`.trim() || info.email || 'Unknown')
    : 'Unknown';

const CompanyBlockControl = () => {
    const dispatch = useDispatch();
    const _CD = useSelector((e) => e.auth.companyDetail);
    const _C_CSG = useUAC("companyOverview", "companySettinggeneral");

    const dbId = _CD?._id;

    const [info, setInfo] = useState({ loading: true, error: "", denied: false, isManualBlocked: false, isLegacyDisabled: false, note: '', blockedAt: null, blockedByInfo: null });
    const [modalOpen, setModalOpen] = useState(false);

    const fetchInfo = () => {
        setInfo(v => ({ ...v, loading: true, error: "" }));
        dispatch(walletCompanyBlockFetch({ dbId }, (res) => {
            if (res?.statusCode === 403) {
                // no read permission - render nothing rather than a wrong status
                setInfo(v => ({ ...v, loading: false, denied: true }));
                return;
            }
            if (res?.statusCode && res.statusCode !== 200) {
                setInfo(v => ({ ...v, loading: false, error: res?.message ?? res?.error ?? "Could not load the block status" }));
                return;
            }
            setInfo({ loading: false, error: "", denied: false, ...(res?.result ?? {}) });
        }));
    };

    useEffect(() => {
        if (!dbId) return;
        fetchInfo();
    }, [dbId]);

    if (!dbId || info.denied) return null;

    return (
        <>
            {info.loading && <span className="u_font-12 u_color-font u_mr-10">Checking block status...</span>}

            {!info.loading && info.error && (
                <UPopup params={{ className: "u_tooltip" }} desc={<span>{info.error} Click to retry.</span>}>
                    <span className="u_font-12 u_color-red u_cp u_mr-10" onClick={fetchInfo}>Block status unavailable</span>
                </UPopup>
            )}

            {!info.loading && !info.error && info.isManualBlocked && (
                <div className="u_flex u_align-center u_gap-10 u_mr-10">
                    <UPopup params={{ className: "u_tooltip" }}
                        desc={<span>{info.isLegacyDisabled
                            ? "Blocked with the old Status control (no note recorded)."
                            : `Blocked by ${actorName(info.blockedByInfo)}${info.blockedAt ? ` on ${new Date(info.blockedAt).toLocaleString()}` : ''}.${info.note ? ` Reason: ${info.note}` : ''}`}</span>}>
                        <span className="u_bg-lightred u_color-red u_radius-4 u_px-10 u_py-4 u_font-12 u_fw-700 u_ws-nowrap">BLOCKED</span>
                    </UPopup>
                    <div className={`${!_C_CSG?.update ? "u_disable" : ""}`}>
                        <UButton variant="blue" type="Unblock" cn="u_maxw-120" onClick={() => setModalOpen(true)} />
                    </div>
                </div>
            )}

            {!info.loading && !info.error && !info.isManualBlocked && (
                <UPopup params={{ className: "u_tooltip" }}
                    desc={<span>Immediately blocks every user of this company - including the owner. Only sign-in and the workspace list stay available.</span>}>
                    <div className={`u_mr-10 ${!_C_CSG?.update ? "u_disable" : ""}`}>
                        <UButton variant="red" type="Block Company" cn="u_maxw-160" onClick={() => setModalOpen(true)} />
                    </div>
                </UPopup>
            )}

            <CompanyBlockModal
                open={modalOpen}
                dbId={dbId}
                companyName={_CD?.company}
                onClose={() => setModalOpen(false)}
                onDone={fetchInfo}
            />
        </>
    );
};

export default CompanyBlockControl;
