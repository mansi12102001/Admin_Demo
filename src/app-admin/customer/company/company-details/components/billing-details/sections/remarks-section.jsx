import React from 'react';
import UInput from "ubs-framework/v2/UInput";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import { MAX_LENGTH } from "../const";

const NEAR_LIMIT = 0.9;

const RemarksSection = ({ form, onChange, disabled }) => {
    const used = (form.remarks || "").length;
    const near = used >= MAX_LENGTH.remarks * NEAR_LIMIT;
    return (
        <div className="u_p-20">
            <div className="u_mb-20">
                <h6>Internal remarks</h6>
                <p className="u_font-12 u_color-font u_mt-5">Notes for our team about this customer's billing, such as payment terms agreed on a call or who to follow up with.</p>
            </div>
            <UInput label="Remarks" textarea>
                <textarea className="u_textarea u_textarea-two-rows u_minh-140-imp" placeholder=" " maxLength={MAX_LENGTH.remarks} value={form.remarks} disabled={disabled} onChange={e => onChange("remarks", e.target.value)} />
            </UInput>
            <div className="u_flex u_align-center u_content-between u_gap-15 u_mt-10">
                <div className="u_flex u_align-center u_gap-5">
                    <Icon.Lock fill={COLOR.u_font} size={12} />
                    <p className="u_font-12 u_color-font">Only our team sees this. It is never printed on invoices or sent to the customer.</p>
                </div>
                <p className={`u_font-12 u_flex-shrink ${near ? "u_color-orange" : "u_color-font"}`}>{`${used} / ${MAX_LENGTH.remarks}`}</p>
            </div>
        </div>
    );
};

export default RemarksSection;
