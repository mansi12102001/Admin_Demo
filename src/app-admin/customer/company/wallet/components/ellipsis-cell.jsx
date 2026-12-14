/**
 * Product-standard long-text table cell — one line, width-capped, full value on
 * hover (same UPopup + u_one-line pattern as billing/plan-renewal list).
 */
import React from 'react';
import UPopup from "ubs-framework/v2/UPopup";

// u_w-200 is the ONLY fixed-px width utility that exists (_common-class.scss:145) —
// no width prop on purpose; a u_w-<other> would silently be a no-op class
const EllipsisCell = ({ value }) => {
    if (!value) return '-';

    return (
        <UPopup params={{ className: "u_tooltip" }} desc={<span>{value}</span>}>
            <span className="u_one-line u_w-200 u_ib u_cp">{value}</span>
        </UPopup>
    );
};

export default EllipsisCell;
