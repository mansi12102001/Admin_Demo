import React from 'react';
import Select from "react-select";
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UTags from "ubs-framework/v2/UTags";
import UPopup from "ubs-framework/v2/UPopup";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import FieldHelp from "../../../../../../../common/components/field-help";
import { GST_TREATMENT, GST_TREATMENT_OPTIONS, GSTIN_REQUIRED_FOR, PAN_OPTIONAL_FOR } from "../const";
import { decodeGstin, isValidGstin } from "../gstin";
import { findStateByName, taxLine, verificationChip } from "../form";
import { Field, FieldError, portalMenu } from "./common";

const TONE_COLOR = { green: COLOR.u_green, red: COLOR.u_red, orange: COLOR.u_orange, grey: COLOR.u_font };

const TaxSection = ({ form, errors, onChange, disabled, meta }) => {
    const t = form.gstTreatment;
    const decoded = decodeGstin(form.gstin);
    const showGstin = GSTIN_REQUIRED_FOR.includes(t) || !!form.gstin;
    const showPos = t !== GST_TREATMENT.OVERSEAS;
    const panOptional = PAN_OPTIONAL_FOR.includes(t);
    const treatment = GST_TREATMENT_OPTIONS.find(o => o.value === t) || null;
    const stateOptions = (meta.indiaStates || []).map(s => ({ value: String(s._id), label: s.name }));
    const pos = stateOptions.find(o => o.value === form.placeOfSupply?.stateId) || null;
    const chip = verificationChip({ form, savedDetail: meta.savedDetail, pendingVerification: meta.pendingVerification, formatDate: meta.formatDate });
    const canFetch = meta.canFetch && isValidGstin(form.gstin) && !disabled && !meta.lookup.loading && meta.lookup.cooldownLeft === 0;
    const lookupMessage = meta.lookup.cooldownLeft > 0 ? `GST API is busy. Try again in ${meta.lookup.cooldownLeft} seconds.` : meta.lookup.message;
    const nonIndia = !!meta.billingCountryName && meta.billingCountryName.toLowerCase() !== "india" && t !== GST_TREATMENT.OVERSEAS;
    const selectWrap = disabled ? "u_disable" : "";

    let posHint = "";
    let posTone = "";
    if (showPos && decoded && meta.indiaStates?.length) {
        if (!findStateByName(meta.indiaStates, decoded.stateName)) {
            posHint = `GSTIN state ${decoded.stateCode} ${decoded.stateName} was not found in the state list. Choose the place of supply.`;
        } else if (pos && pos.label.toLowerCase() !== decoded.stateName.toLowerCase()) {
            posHint = `GSTIN is registered in ${decoded.stateName} (${decoded.stateCode}); place of supply is ${pos.label}. Keep this only if the supply is really made there.`;
            posTone = "warn";
        }
    }
    const panMismatch = decoded && meta.originalPan && meta.originalPan !== decoded.pan
        ? `The saved PAN ${meta.originalPan} does not match this GSTIN. The GSTIN's PAN will be saved.` : "";
    const tagEl = chip && <UTags className="u_ib" color={TONE_COLOR[chip.tone]} title={chip.text} showFullTitle />;
    const line = taxLine(meta.tax, meta.dirty).replace("Tax on invoices: ", "");

    return (
        <div className="u_p-20">
            <div className="u_row">
                <Field col={4} error={errors.gstTreatment} hint={nonIndia ? "The billing country is outside India. Choose Overseas to bill without GST." : ""} hintTone="warn">
                    <div className={selectWrap}>
                        <UInput label="GST treatment" select asterisk selectValue={treatment} hasError={errors.gstTreatment || false}>
                            <Select className="u_input-select-inner" classNamePrefix="u_select" {...portalMenu()} options={GST_TREATMENT_OPTIONS} placeholder=" " value={treatment} isDisabled={disabled} onChange={e => e && onChange("gstTreatment", e.value)} />
                        </UInput>
                    </div>
                </Field>
                {showGstin && (
                    <div className="u_col-4 u_mb-20">
                        <div className="u_flex u_align-center u_gap-10">
                            <div className="u_flex-1">
                                <UInput label="GSTIN" asterisk={GSTIN_REQUIRED_FOR.includes(t)} hasError={errors.gstin || false}>
                                    <input type="text" placeholder=" " maxLength={20} value={form.gstin} disabled={disabled} onChange={e => onChange("gstin", e.target.value)} />
                                </UInput>
                            </div>
                            {meta.canFetch && (
                                <div className="u_minw-120 u_maxw-120">
                                    <UButton variant="white" title="Fetch" disabled={!canFetch} loading={meta.lookup.loading} onClick={() => meta.onFetch()}>Fetch</UButton>
                                </div>
                            )}
                        </div>
                        <FieldError message={errors.gstin || lookupMessage} />
                        {decoded && <div className="u_font-12 u_color-font u_mt-5">{`State ${decoded.stateCode} ${decoded.stateName} | PAN ${decoded.pan} | ${decoded.panHolderType}`}</div>}
                        {chip && <div className="u_mt-5">{chip.tooltip ? <UPopup params={{ className: "u_tooltip" }} desc={<span>{chip.tooltip}</span>}>{tagEl}</UPopup> : tagEl}</div>}
                    </div>
                )}
                {showPos && (
                    <Field col={4} error={errors["placeOfSupply.stateId"] || (meta.statesError ? "Could not load the list. Reload the page." : "")} hint={posHint} hintTone={posTone} help={<span>The state the service is supplied to. It decides CGST + SGST or IGST.</span>}>
                        <div className={selectWrap}>
                            <UInput label="Place of supply" select asterisk selectValue={pos} hasError={errors["placeOfSupply.stateId"] || false}>
                                <Select className="u_input-select-inner" classNamePrefix="u_select" {...portalMenu()} options={stateOptions} placeholder=" " value={pos} isDisabled={disabled} onChange={e => e && onChange("placeOfSupply.stateId", e.value)} />
                            </UInput>
                        </div>
                    </Field>
                )}
                <Field col={4} error={errors.pan} hint={decoded ? (panMismatch || "Taken from the GSTIN") : ""} hintTone={panMismatch ? "warn" : ""}>
                    <UInput label="PAN" asterisk={!panOptional} hasError={errors.pan || false}>
                        <input type="text" placeholder=" " maxLength={10} value={form.pan} disabled={disabled || !!decoded} onChange={e => onChange("pan", e.target.value)} />
                    </UInput>
                </Field>
            </div>

            {line && (
                <div className="u_flex u_align-center u_gap-10 u_bg-blue-1 u_radius-4 u_p-10 u_mb-20">
                    <Icon.Info fill={COLOR.u_blue} size={16} />
                    <p className="u_font-14 u_color-title"><span className="u_fw-600">Tax on invoices: </span>{line}</p>
                    <FieldHelp desc={<span>Worked out from the GST treatment, the place of supply and our registered state.</span>} />
                </div>
            )}

            <div className="u_bt-light u_pt-20 u_flex u_flex-wrap u_gap-30">
                {meta.isCompany && (
                    <div className="u_flex u_align-center u_gap-4">
                        <UCheckBox id="bd-non-ess" label="Bill Non-ESS employees" checked={!!form.isNonEssEnabled} disabled={disabled} onChange={e => onChange("isNonEssEnabled", e.target.checked)} />
                        <FieldHelp desc={<span>Counts users without ESS access in billable seats.</span>} />
                    </div>
                )}
                <UCheckBox id="bd-rounding" label="Round invoice totals to a whole amount (no paise or cents)" checked={!!form.rounding} disabled={disabled} onChange={e => onChange("rounding", e.target.checked)} />
            </div>
        </div>
    );
};

export default TaxSection;
