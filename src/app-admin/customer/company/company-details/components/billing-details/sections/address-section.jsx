import React from 'react';
import Select from "react-select";
import UInput from "ubs-framework/v2/UInput";
import { MAX_LENGTH } from "../const";
import { Field, portalMenu } from "./common";

const LIST_ERROR = "Could not load the list. Reload the page.";

const AddressSection = ({ form, errors, onChange, disabled, meta }) => {
    const a = form.billingAddress;
    const countryOptions = (meta.countries || []).map(c => ({ value: String(c._id), label: c.name }));
    const stateOptions = (meta.states || []).map(s => ({ value: String(s._id), label: s.name }));
    const country = countryOptions.find(o => o.value === a.countryId) || null;
    const state = stateOptions.find(o => o.value === a.stateId) || null;
    const selectWrap = disabled ? "u_disable" : "";
    const text = (label, path, value, maxLength, col, required) => (
        <Field col={col} error={errors[path]}>
            <UInput label={label} asterisk={required} hasError={errors[path] || false}>
                <input type="text" placeholder=" " maxLength={maxLength} value={value} disabled={disabled} onChange={e => onChange(path, e.target.value)} />
            </UInput>
        </Field>
    );

    return (
        <div className="u_p-20">
            <p className="u_font-12 u_color-font u_mb-20">Printed in the bill-to block of every invoice, receipt and credit note.</p>
            <div className="u_row">
                {text("Attention", "billingAddress.attention", a.attention, MAX_LENGTH.attention, 4, false)}
                <Field col={4} error={errors["billingAddress.countryId"] || (meta.countriesError ? LIST_ERROR : "")}>
                    <div className={selectWrap}>
                        <UInput label="Country / Region" select asterisk selectValue={country} hasError={errors["billingAddress.countryId"] || false}>
                            <Select className="u_input-select-inner" classNamePrefix="u_select" {...portalMenu()} options={countryOptions} placeholder=" " value={country} isDisabled={disabled} onChange={e => e && onChange("billingAddress.countryId", e.value)} />
                        </UInput>
                    </div>
                </Field>
                <Field col={4} error={errors["billingAddress.stateId"] || (meta.statesError ? LIST_ERROR : "")} hint={a.countryId ? "" : "Choose the country first."}>
                    <div className={disabled || !a.countryId ? "u_disable" : ""}>
                        <UInput label="State" select selectValue={state} hasError={errors["billingAddress.stateId"] || false}>
                            <Select className="u_input-select-inner" classNamePrefix="u_select" {...portalMenu()} options={stateOptions} placeholder=" " value={state} isDisabled={disabled || !a.countryId} isClearable onChange={e => onChange("billingAddress.stateId", e ? e.value : null)} />
                        </UInput>
                    </div>
                </Field>
                {text("Street 1", "billingAddress.address1", a.address1, MAX_LENGTH.address, 6, true)}
                {text("Street 2", "billingAddress.address2", a.address2, MAX_LENGTH.address, 6, false)}
                {text("City", "billingAddress.city", a.city, MAX_LENGTH.city, 4, true)}
                {text("PIN code", "billingAddress.zip", a.zip, MAX_LENGTH.zip, 4, false)}
            </div>
        </div>
    );
};

export default AddressSection;
