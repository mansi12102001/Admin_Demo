import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import UButton from "ubs-framework/v2/UButton";
import { walletSettingFetch } from "../../../../store/action/billing-wallet";
import CompanyWallet from "../wallet";
import InvoiceBilling from "./index";

const BillingHome = () => {
    const dispatch = useDispatch();
    const _CD = useSelector((e) => e.auth.companyDetail);
    const dbId = _CD?._id;

    const [method, setMethod] = useState(null);
    const [loadError, setLoadError] = useState("");
    const dbIdRef = useRef(dbId);
    dbIdRef.current = dbId;

    const fetchMethod = () => {
        if (!dbId) return;
        const requestDbId = dbId;
        setLoadError("");
        setMethod(null);
        dispatch(walletSettingFetch({ filter: { dbId: requestDbId } }, (res) => {
            if (String(requestDbId) !== String(dbIdRef.current)) return;
            if (res?.statusCode && res.statusCode !== 200) {
                setLoadError(res?.message ?? res?.error ?? "Could not load this company's billing method.");
                return;
            }
            const doc = res?.result ?? res;
            setLoadError("");
            setMethod(doc?.isWalletBaseBilling === true ? 'wallet' : doc?.isInvoiceBaseBilling === true ? 'invoice' : 'manual');
        }));
    };

    useEffect(() => {
        fetchMethod();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dbId]);

    if (loadError) {
        return (
            <div className="u_layout-storage">
                <div className="u_m-20">
                    <div className="u_flex u_align-center u_content-between u_bg-red-1 u_radius-4 u_p-10">
                        <p className="u_font-12 u_fw-600 u_color-red">{loadError} Billing actions are hidden until it loads, so the wrong billing screen is never shown.</p>
                        <UButton cn="u_maxw-100" variant="white" type="Retry" onClick={() => fetchMethod()} />
                    </div>
                </div>
            </div>
        );
    }

    if (!method) {
        return (
            <div className="u_layout-storage">
                <TSkeleton />
            </div>
        );
    }

    return method === 'invoice' ? <InvoiceBilling key={String(dbId)} /> : <CompanyWallet />;
};

export default BillingHome;
