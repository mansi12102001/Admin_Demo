import React, { useState } from 'react';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UButton from "ubs-framework/v2/UButton";
import UInput from "ubs-framework/v2/UInput";
import { gstinError, isValidGstin, normalize } from "./gstin";
import { FieldError } from "./sections/common";

const PrefillModal = ({ initialGstin, lookup, onFetch, onClose }) => {
    const [value, setValue] = useState(normalize(initialGstin || ""));
    const gstin = normalize(value).slice(0, 15);
    const typedError = gstin.length === 15 ? gstinError(gstin) : "";
    const busy = lookup.loading || lookup.cooldownLeft > 0;
    const message = lookup.cooldownLeft > 0 ? `GST API is busy. Try again in ${lookup.cooldownLeft} seconds.` : lookup.message;
    const fetch = () => { if (isValidGstin(gstin) && !busy) onFetch(gstin); };

    return (
        <UModal open onClose={onClose} maxWidth={480}
            header={<h4>Prefill from the GST portal</h4>}
            footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                <UButton cn="u_maxw-120" variant="white" title="Cancel" onClick={onClose}>Cancel</UButton>
                <UButton cn="u_maxw-160" variant="blue" title="Fetch details" disabled={!isValidGstin(gstin) || busy} loading={lookup.loading} onClick={fetch}>Fetch details</UButton>
            </div>}>
            <div className="u_p-20">
                <p className="u_font-14 u_color-font u_mb-15">Enter the customer's GSTIN. We fetch the registered name, address and state from the GST portal, and you review them before anything is filled in.</p>
                <UInput label="GSTIN" asterisk hasError={typedError || false}>
                    <input type="text" placeholder=" " maxLength={20} value={gstin} autoFocus onChange={e => setValue(e.target.value)} onKeyDown={e => e.key === "Enter" && fetch()} />
                </UInput>
                <FieldError message={typedError || message} />
            </div>
        </UModal>
    );
};

export default PrefillModal;
