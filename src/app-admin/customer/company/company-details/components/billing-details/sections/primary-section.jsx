import React from 'react';
import Select from "react-select";
import UInput from "ubs-framework/v2/UInput";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import UCountryMobile from "ubs-framework/v2/UCountryMobile";
import { MAX_LENGTH, SALUTATION_OPTIONS } from "../const";
import { primaryIndex } from "../form";
import { Card, Field, SubHeading, portalMenu } from "./common";

const EMAIL_MAX = 254;

const PrimarySection = ({ form, errors, onChange, onEmailBlur, onPrimary, onPrimaryInvoice, disabled, meta }) => {
    const p = primaryIndex(form);
    const primary = p >= 0 ? form.contacts[p] : null;
    const err = (k) => (p >= 0 ? errors[`contacts.${p}.${k}`] : "");
    const currencies = meta.currencies || [];
    const currency = currencies.find(o => o.value === form.currency.country && o?.obj?.code === form.currency.code) || null;
    const salutation = SALUTATION_OPTIONS.find(o => o.value === primary?.salutation) || null;
    const selectWrap = disabled ? "u_disable" : "";

    return (
        <Card title="Customer" desc="Who we bill: the legal customer, the name printed on invoices, the billing currency and the main billing contact.">
            <div className="u_row">
                <Field col={4} error={errors.legalName} hint="As on the GST certificate">
                    <UInput label="Legal name" asterisk hasError={errors.legalName || false}>
                        <input type="text" placeholder=" " maxLength={MAX_LENGTH.legalName} value={form.legalName} disabled={disabled} onChange={e => onChange("legalName", e.target.value)} />
                    </UInput>
                </Field>
                <Field col={4} error={errors.displayName} hint="Printed on invoices and mails">
                    <UInput label="Billing name on invoice" asterisk hasError={errors.displayName || false}>
                        <input type="text" placeholder=" " maxLength={MAX_LENGTH.displayName} value={form.displayName} disabled={disabled} onChange={e => onChange("displayName", e.target.value)} />
                    </UInput>
                </Field>
                <Field col={4} error={errors.currency}>
                    <div className={selectWrap}>
                        <UInput label="Currency" select asterisk selectValue={currency} hasError={errors.currency || false}>
                            <Select className="u_input-select-inner" classNamePrefix="u_select" {...portalMenu()} options={currencies} placeholder=" " value={currency} isDisabled={disabled} onChange={e => e && onChange("currency", { country: e.value, code: e?.obj?.code || "" })} />
                        </UInput>
                    </div>
                </Field>
            </div>

            <div className="u_bt-light u_pt-20">
                <SubHeading>Primary contact</SubHeading>
                <div className="u_row">
                    <Field col={2}>
                        <div className={selectWrap}>
                            <UInput label="Salutation" select selectValue={salutation}>
                                <Select className="u_input-select-inner" classNamePrefix="u_select" {...portalMenu()} options={SALUTATION_OPTIONS} placeholder=" " value={salutation} isDisabled={disabled} isClearable onChange={e => onPrimary("salutation", e ? e.value : "")} />
                            </UInput>
                        </div>
                    </Field>
                    <Field col={3}>
                        <UInput label="First name">
                            <input type="text" placeholder=" " maxLength={MAX_LENGTH.contactName} value={primary?.firstName || ""} disabled={disabled} onChange={e => onPrimary("firstName", e.target.value)} />
                        </UInput>
                    </Field>
                    <Field col={3}>
                        <UInput label="Last name">
                            <input type="text" placeholder=" " maxLength={MAX_LENGTH.contactName} value={primary?.lastName || ""} disabled={disabled} onChange={e => onPrimary("lastName", e.target.value)} />
                        </UInput>
                    </Field>
                    <Field col={4} error={err("email")}>
                        <UInput label="Email address" asterisk={!!primary} hasError={err("email") || false}>
                            <input type="text" placeholder=" " maxLength={EMAIL_MAX} value={primary?.email || ""} disabled={disabled} onChange={e => onPrimary("email", e.target.value)} onBlur={() => onEmailBlur?.(primary?.id)} />
                        </UInput>
                    </Field>
                    <Field col={4} error={err("workPhone")}>
                        <UInput label="Work phone" isFocused hasError={err("workPhone") || false}>
                            <UCountryMobile name="bd-primary-work" menuPortalTarget={document.body} menuPosition="fixed" phone={primary?.workPhone || ""} disabled={disabled} onChange={e => onPrimary("workPhone", e.phone)} />
                        </UInput>
                    </Field>
                    <Field col={4} error={err("mobile")}>
                        <UInput label="Mobile" isFocused hasError={err("mobile") || false}>
                            <UCountryMobile name="bd-primary-mobile" menuPortalTarget={document.body} menuPosition="fixed" phone={primary?.mobile || ""} disabled={disabled} onChange={e => onPrimary("mobile", e.phone)} />
                        </UInput>
                    </Field>
                    <div className="u_col-4 u_mb-20 u_flex u_align-center">
                        <div>
                            <UCheckBox id="bd-primary-invoice" label="Send proforma invoice mails to this contact" checked={!!primary && primary.receivesInvoice !== false} disabled={disabled || !primary} onChange={e => onPrimaryInvoice(e.target.checked)} />
                            {!primary && <p className="u_font-12 u_color-font u_mt-5">Add the contact's name or email first.</p>}
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
};

export default PrimarySection;
