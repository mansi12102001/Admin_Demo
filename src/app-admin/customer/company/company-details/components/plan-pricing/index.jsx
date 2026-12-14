import React, { useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import UButton from "ubs-framework/v2/UButton";
import UPopup from "ubs-framework/v2/UPopup";
import PlanPricingModal from "../../../../../../common/components/plan-pricing-modal";
import { walletInvoicePreview } from "../../../../../../store/action/billing-wallet";

const PlanPricingControl = () => {
    const dispatch = useDispatch();
    const _CD = useSelector((e) => e.auth.companyDetail);
    const dbId = _CD?._id;

    const [open, setOpen] = useState(false);
    const [preview, setPreview] = useState({ loading: false, error: "", denied: false, data: null });

    const fetchPreview = () => {
        setPreview({ loading: true, error: "", denied: false, data: null });
        dispatch(walletInvoicePreview({ filter: { dbId } }, (res) => {
            if (res?.statusCode === 403) {
                setPreview({ loading: false, error: "", denied: true, data: null });
                return;
            }
            if (res?.statusCode && res.statusCode !== 200) {
                setPreview({ loading: false, error: res?.message ?? res?.error ?? "Could not load plan & pricing", denied: false, data: null });
                return;
            }
            setPreview({ loading: false, error: "", denied: false, data: res?.result ?? null });
        }));
    };

    if (!dbId) return null;

    return (
        <>
            <UPopup params={{ className: "u_tooltip" }} desc={<span>
                This company's product plans — minimum employees, per-employee price, <br />
                billing cycle and paid add-ons. Pricing is managed on the Org Plan tab.
            </span>}>
                <div className="u_mr-10">
                    <UButton variant="white" type="View Plan & Pricing" cn="u_maxw-180 u_ws-nowrap"
                        onClick={() => { setOpen(true); fetchPreview(); }} />
                </div>
            </UPopup>

            <PlanPricingModal
                open={open}
                onClose={() => setOpen(false)}
                companyName={_CD?.company}
                loading={preview.loading}
                error={preview.error}
                denied={preview.denied}
                onRetry={fetchPreview}
                data={preview.data}
            />
        </>
    );
};

export default PlanPricingControl;
