import React from 'react';
import Select from "react-select";
import UInput from "ubs-framework/v2/UInput";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import { COMPANY_PROFILE_LIMIT, YES_NO_OPTIONS } from "../../../../../../../common/constant";
import { Field, SubHeading, portalMenu } from "./common";

const LIST_ERROR = "Could not load the list. Reload the page.";
const NEAR_LIMIT = 0.9;
const CHOICE_KEYS = ["isListed", "isSharkTank"];

const ClassificationSection = ({ form, errors, onChange, disabled, meta }) => {
    const c = form.classification || {};
    const path = (key) => `classification.${key}`;
    const notesUsed = (c.researchNotes || "").length;
    const notesNear = notesUsed >= COMPANY_PROFILE_LIMIT.researchNotes * NEAR_LIMIT;

    const select = (label, key, options, listError) => {
        const selected = options.find(o => o.value === c[key]) || null;
        return (
            <Field col={4} error={errors[path(key)] || (listError ? LIST_ERROR : "")}>
                <div className={disabled ? "u_disable" : ""}>
                    <UInput label={label} select selectValue={selected} hasError={errors[path(key)] || false}>
                        <Select className="u_input-select-inner" classNamePrefix="u_select" {...portalMenu()} options={options} placeholder=" " value={selected} isDisabled={disabled} isClearable
                            onChange={e => onChange(path(key), e ? e.value : (CHOICE_KEYS.includes(key) ? null : ""))} />
                    </UInput>
                </div>
            </Field>
        );
    };

    const text = (label, key, col) => (
        <Field col={col} error={errors[path(key)]}>
            <UInput label={label} hasError={errors[path(key)] || false}>
                <input type="text" placeholder=" " maxLength={COMPANY_PROFILE_LIMIT[key]} value={c[key] || ""} disabled={disabled} onChange={e => onChange(path(key), e.target.value)} />
            </UInput>
        </Field>
    );

    return (
        <div className="u_p-20">
            <div className="u_flex u_align-center u_gap-5 u_mb-20">
                <Icon.Lock fill={COLOR.u_font} size={12} />
                <p className="u_font-12 u_color-font">Describes the customer for our sales and customer success teams. Never printed on invoices or shown to the customer.</p>
            </div>

            <SubHeading>Classification</SubHeading>
            <div className="u_row">
                {select("Industry", "industry", meta.masters.industry, meta.mastersError)}
                {select("Business Category", "businessCategory", meta.masters.businessCategory, meta.mastersError)}
                {select("Company Classification", "companyClassification", meta.masters.companyClassification, meta.mastersError)}
                {select("Business Model", "businessModel", meta.masters.businessModel, meta.mastersError)}
                {select("Secondary Business Model", "secondaryBusinessModel", meta.masters.businessModel, meta.mastersError)}
            </div>

            <div className="u_bt-light u_pt-20">
                <SubHeading>Company profile</SubHeading>
            </div>
            <div className="u_row">
                {select("Entity Type", "entityType", meta.masters.entityType, meta.mastersError)}
            </div>
            <div className="u_row">
                {select("Listed On Stock Market", "isListed", YES_NO_OPTIONS)}
                {c.isListed === true && text("Stock Ticker", "stockTicker", 4)}
            </div>
            <div className="u_row">
                {select("Shark Tank India", "isSharkTank", YES_NO_OPTIONS)}
                {c.isSharkTank === true && text("Shark Tank Detail", "sharkTankDetail", 8)}
            </div>
            <UInput label="Research Notes" textarea hasError={errors[path("researchNotes")] || false}>
                <textarea className="u_textarea u_textarea-two-rows" placeholder=" " maxLength={COMPANY_PROFILE_LIMIT.researchNotes} value={c.researchNotes || ""} disabled={disabled} onChange={e => onChange(path("researchNotes"), e.target.value)} />
            </UInput>
            <div className="u_flex u_align-center u_content-between u_gap-15 u_mt-10">
                <p className="u_font-12 u_color-red">{errors[path("researchNotes")] || ""}</p>
                <p className={`u_font-12 u_flex-shrink ${notesNear ? "u_color-orange" : "u_color-font"}`}>{`${notesUsed} / ${COMPANY_PROFILE_LIMIT.researchNotes}`}</p>
            </div>
        </div>
    );
};

export default ClassificationSection;
