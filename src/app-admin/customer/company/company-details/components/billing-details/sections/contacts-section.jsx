import React from 'react';
import Select from "react-select";
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UAvatar from "ubs-framework/v2/UAvatar";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import UCountryMobile from "ubs-framework/v2/UCountryMobile";
import useUAlert from "ubs-framework/v2/UAlert";
import * as UTable from "ubs-framework/v2/common/UTable";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import { MAX_CONTACTS, MAX_LENGTH, SALUTATION_OPTIONS } from "../const";
import { contactName, newContact } from "../form";
import { Field, FieldHint, FieldError, portalMenu } from "./common";

const EMAIL_MAX = 254;

const ContactsSection = ({ form, errors, onChange, onEmailBlur, disabled, isEntity }) => {
    const alert = useUAlert();
    const list = form.contacts;
    const rows = list.map((c, i) => ({ c, i })).filter(r => !r.c.isPrimary);
    const primary = list.find(c => c.isPrimary);
    const atLimit = list.length >= MAX_CONTACTS;
    const update = (i, patch) => onChange("contacts", list.map((c, j) => (j === i ? { ...c, ...patch } : c)));
    const remove = (i) => onChange("contacts", list.filter((_, j) => j !== i));
    const add = () => { if (!atLimit) onChange("contacts", [...list, newContact()]); };
    const makePrimary = (i) => {
        const who = contactName(list[i]) || list[i].email || "this contact";
        alert.show({
            title: `Make ${who} the primary contact?`,
            description: primary ? "<h6>The current primary contact moves to Contact Persons. Nothing is saved until you press Save.</h6>" : "<h6>This contact moves to the Primary contact block. Nothing is saved until you press Save.</h6>",
            icon: <span className="u_m-auto u_blue-bgicon u_large-bgicon"><Icon.MultiUser fill={COLOR.u_blue} size={30} /></span>,
            close: "Cancel",
            submit: "Make primary",
            onSubmit: () => onChange("contacts", list.map((c, j) => ({ ...c, isPrimary: j === i }))),
        });
    };

    const text = (row, i, field, label, maxLength, col, asterisk) => {
        const error = errors[`contacts.${i}.${field}`];
        return (
            <Field col={col} error={error}>
                <UInput label={label} asterisk={asterisk} hasError={error || false}>
                    <input type="text" placeholder=" " maxLength={maxLength} value={row[field] || ""} disabled={disabled} onChange={e => update(i, { [field]: e.target.value })} onBlur={field === "email" ? () => onEmailBlur?.(row.id) : undefined} />
                </UInput>
            </Field>
        );
    };

    const phone = (row, i, field, label) => {
        const error = errors[`contacts.${i}.${field}`];
        return (
            <Field col={4} error={error}>
                <UInput label={label} isFocused hasError={error || false}>
                    <UCountryMobile name={`bd-${field}-${row.id}`} phone={row[field] || ""} disabled={disabled} menuPortalTarget={document.body} menuPosition="fixed" onChange={e => update(i, { [field]: e.phone })} />
                </UInput>
            </Field>
        );
    };

    return (
        <div className="u_p-20">
            <div className="u_flex u_align-center u_content-between u_gap-20 u_mb-20">
                <div>
                    <h6>{`Contact persons (${rows.length})`}</h6>
                    <p className="u_font-12 u_color-font u_mt-5">
                        {isEntity
                            ? "Billing mails use the contacts of the company profile. Contacts saved here are for your records."
                            : "Proforma invoice mails go to contacts with Gets invoices ticked (the owner gets them when none is ticked)."}
                    </p>
                </div>
                {!disabled && (
                    <div className="u_minw-200 u_maxw-200 u_flex-shrink">
                        <UButton variant="white" title="Add contact person" disabled={atLimit} onClick={add}>
                            <span className="u_flex u_align-center u_content-center u_gap-5"><Icon.Plus size={13} fill={COLOR.u_blue} /><span>Add contact person</span></span>
                        </UButton>
                    </div>
                )}
            </div>

            {rows.length ? rows.map(({ c: row, i }, n) => {
                const salutation = SALUTATION_OPTIONS.find(o => o.value === row.salutation) || null;
                const name = contactName(row) || row.email || `Contact person ${n + 1}`;
                return (
                    <div key={row.id} className="u_b-light u_radius-8 u_mb-15">
                        <div className="u_flex u_align-center u_content-between u_gap-15 u_bg-thead u_bb-light u_radius-top-8 u_px-15 u_py-10">
                            <div className="u_flex u_align-center u_gap-10">
                                <UAvatar name={name} width={28} />
                                <p className="u_font-14 u_color-title u_fw-600">{name}</p>
                            </div>
                            <div className="u_flex u_align-center u_gap-15">
                                <UCheckBox id={`bd-invoice-${row.id}`} label="Gets invoices" checked={row.receivesInvoice !== false} disabled={disabled} onChange={e => update(i, { receivesInvoice: e.target.checked })} />
                                {!disabled && (
                                    <div className="u_flex u_align-center">
                                        <UTable.ActionItem text="Make primary contact" type="assign" onClick={() => makePrimary(i)} />
                                        <UTable.ActionItem text="Remove contact" type="delete" onClick={() => remove(i)} />
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="u_px-15 u_pt-15">
                            <div className="u_row">
                                <Field col={2}>
                                    <div className={disabled ? "u_disable" : ""}>
                                        <UInput label="Salutation" select selectValue={salutation}>
                                            <Select className="u_input-select-inner" classNamePrefix="u_select" {...portalMenu()} options={SALUTATION_OPTIONS} placeholder=" " value={salutation} isDisabled={disabled} isClearable onChange={e => update(i, { salutation: e ? e.value : "" })} />
                                        </UInput>
                                    </div>
                                </Field>
                                {text(row, i, "firstName", "First name", MAX_LENGTH.contactName, 3)}
                                {text(row, i, "lastName", "Last name", MAX_LENGTH.contactName, 3)}
                                {text(row, i, "email", "Email address", EMAIL_MAX, 4, true)}
                                {phone(row, i, "workPhone", "Work phone")}
                                {phone(row, i, "mobile", "Mobile")}
                                {text(row, i, "designation", "Designation", MAX_LENGTH.designation, 4)}
                            </div>
                        </div>
                    </div>
                );
            }) : (
                <div className="u_flex u_direction-column u_align-center u_b-light u_radius-8 u_py-30 u_px-20">
                    <span className="u_flex u_align-center u_content-center u_round-radius u_bg-blue-1 u_p-10"><Icon.MultiUser fill={COLOR.u_blue} size={20} /></span>
                    <p className="u_font-14 u_color-title u_fw-600 u_mt-10">No other contact persons yet</p>
                    <p className="u_font-12 u_color-font u_mt-5">Add the people in accounts or finance who deal with our invoices.</p>
                </div>
            )}
            <FieldError message={errors.contacts} />
            <FieldHint message={atLimit ? `Up to ${MAX_CONTACTS} contacts, including the primary contact` : ""} />
        </div>
    );
};

export default ContactsSection;
