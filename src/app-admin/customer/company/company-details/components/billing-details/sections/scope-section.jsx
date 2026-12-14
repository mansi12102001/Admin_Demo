import React from 'react';
import * as Icon from 'ubs-icons';
import URadio from "ubs-framework/v2/URadio";
import { COLOR } from "ubs-framework/v2/common/constant";
import { BILLING_MODE } from "../const";

const SCOPES = [
    { value: BILLING_MODE.COMPANY, title: "Company-wise", desc: "One billing profile for the whole company", icon: Icon.Bank },
    { value: BILLING_MODE.ENTITY, title: "Legal entity-wise", desc: "A profile per legal entity (Sub companies)", icon: Icon.WorkFlow },
];

const ScopeOption = ({ scope, checked, disabled, onPick }) => {
    const Glyph = scope.icon;
    return (
        <div
            className={`u_flex-1 u_maxw-400 u_flex u_align-center u_gap-10 u_px-15 u_py-10 u_radius-8 ${checked ? "u_b-blue u_bg-blue-1" : "u_b-light u_bg-white"} ${disabled ? "u_disable" : "u_cp"}`}
            onClick={() => !disabled && !checked && onPick(scope.value)}
        >
            <URadio id={`billing-scope-${scope.value}`} name="billing-scope" checked={checked} disabled={disabled} onChange={() => {}} />
            <span className="u_flex u_flex-shrink"><Glyph fill={checked ? COLOR.u_blue : COLOR.u_font} size={16} /></span>
            <div className="u_flex-1">
                <p className={`u_font-14 u_fw-600 ${checked ? "u_color-blue" : "u_color-title"}`}>{scope.title}</p>
                <p className="u_font-12 u_color-font u_mt-5">{scope.desc}</p>
            </div>
        </div>
    );
};

const Row = ({ title, desc, children }) => (
    <div>
        <div className="u_flex u_align-baseline u_gap-10 u_flex-wrap">
            <h6>{title}</h6>
            <p className="u_font-12 u_color-font">{desc}</p>
        </div>
        <div className="u_flex u_align-center u_gap-15 u_mt-10">{children}</div>
    </div>
);

const ScopeSection = ({ billingMode, savedMode, onChange, disabled, editing, isCompany, switcher }) => {
    const showMode = editing && isCompany;
    if (!showMode && !switcher) return null;
    let notice = "";
    if (billingMode === BILLING_MODE.ENTITY && savedMode !== BILLING_MODE.ENTITY) notice = "Save to load the legal entities from Company Details > Sub companies.";
    if (billingMode === BILLING_MODE.COMPANY && savedMode === BILLING_MODE.ENTITY) notice = "Legal entity profiles stay saved but are hidden while billing is company-wise.";

    return (
        <div className="u_bg-white u_b-light u_radius-8 u_mb-20 u_px-20 u_py-15">
            {showMode && (
                <Row title="Billing scope" desc="Invoices are issued once per company either way.">
                    {SCOPES.map(s => <ScopeOption key={s.value} scope={s} checked={billingMode === s.value} disabled={disabled} onPick={v => onChange("billingMode", v)} />)}
                </Row>
            )}
            {showMode && notice && (
                <div className="u_flex u_align-center u_gap-10 u_bg-orange-1 u_radius-4 u_px-10 u_py-5 u_mt-15">
                    <Icon.Info fill={COLOR.u_orange} size={14} />
                    <p className="u_font-12 u_color-title">{notice}</p>
                </div>
            )}
            {switcher && (
                <div className={showMode ? "u_bt-light u_mt-15 u_pt-15" : ""}>
                    <Row title="Billing profile" desc="Pick the company or a legal entity.">
                        <div className="u_flex-1 u_maxw-400">{switcher}</div>
                    </Row>
                </div>
            )}
        </div>
    );
};

export default ScopeSection;
