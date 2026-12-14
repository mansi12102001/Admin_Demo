import React from 'react';
import PropTypes from 'prop-types';
import Select from 'react-select';
import * as Icon from 'ubs-icons';
import UInput from 'ubs-framework/v2/UInput';
import UButton from 'ubs-framework/v2/UButton';
import { COLOR } from 'ubs-framework/v2/common/constant';
import TableNumberInput from '../table-number-input';
import { MAIL_TEMPLATE_CATEGORY_LABEL } from '../notice-schedule-editor';

const buildOptions = (templates) => ([
    { value: null, label: `Default template${templates?.find(t => t.isDefault)?.name ? ` (${templates.find(t => t.isDefault).name})` : ''}` },
    ...(templates || []).filter(t => !t.isDefault).map(t => ({
        value: String(t._id),
        label: `${t.name}${MAIL_TEMPLATE_CATEGORY_LABEL[t.category] ? ` - ${MAIL_TEMPLATE_CATEGORY_LABEL[t.category]}` : ''}`,
    })),
]);

const ReminderScheduleEditor = ({ rows, onChange, topupTemplates, chargeTemplates, disabled, maxRows }) => {
    const topupOptions = buildOptions(topupTemplates);
    const chargeOptions = buildOptions(chargeTemplates);

    const patchRow = (index, patch) => {
        const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
        onChange(next);
    };

    const removeRow = (index) => onChange(rows.filter((_, i) => i !== index));

    const addRow = () => onChange([...rows, { afterDays: '', topupTemplateId: null, chargeTemplateId: null }]);

    const templateSelect = (options, value, name, label, onPick) => {
        const found = options.find(o => String(o.value) === String(value ?? null));
        const display = found || (value ? { value: String(value), label: 'Missing template - pick again' } : options[0]);
        return (
            <div className="u_flex-1 u_maxw-280">
                <UInput label={label} select selectValue={display}>
                    <Select
                        className="u_input-select-inner"
                        classNamePrefix="u_select"
                        options={options}
                        placeholder=" "
                        name={name}
                        isDisabled={disabled}
                        value={display}
                        onChange={(e) => onPick(e?.value ?? null)}
                        maxMenuHeight={160}
                    />
                </UInput>
            </div>
        );
    };

    return (
        <div className="u_flex u_direction-column u_gap-10">
            {rows.map((row, index) => (
                <div key={index} className="u_flex u_align-center u_gap-10">
                    <TableNumberInput
                        name={`reminderAfterDays-${index}`}
                        label="Days after link sent"
                        value={row.afterDays}
                        onChange={(raw) => patchRow(index, { afterDays: raw })}
                        integer
                        min={1}
                        disabled={disabled}
                        widthClass="u_maxw-160"
                    />
                    {templateSelect(topupOptions, row.topupTemplateId, `reminderTopupTemplate-${index}`, 'Top-up mail template', (v) => patchRow(index, { topupTemplateId: v }))}
                    {templateSelect(chargeOptions, row.chargeTemplateId, `reminderChargeTemplate-${index}`, 'Charge mail template', (v) => patchRow(index, { chargeTemplateId: v }))}
                    {!disabled && (
                        <div className="u_icon-rollover u_cp u_mt-10" onClick={() => removeRow(index)} aria-label="Remove reminder day">
                            <Icon.Delete fill={COLOR.u_icon_bg} size={16} />
                        </div>
                    )}
                </div>
            ))}

            {!rows.length && (
                <div className="u_color-font u_font-12">No reminder days - no reminder mails will be sent for unpaid wallet payment links.</div>
            )}

            {!disabled && rows.length < maxRows && (
                <div className="u_flex">
                    <UButton variant="white" cn="u_ws-nowrap u_btn__filter" title="+ Add Reminder Day" onClick={addRow}>+ Add Reminder Day</UButton>
                </div>
            )}
        </div>
    );
};

ReminderScheduleEditor.propTypes = {
    rows: PropTypes.array,
    onChange: PropTypes.func,
    topupTemplates: PropTypes.array,
    chargeTemplates: PropTypes.array,
    disabled: PropTypes.bool,
    maxRows: PropTypes.number,
};

ReminderScheduleEditor.defaultProps = {
    rows: [],
    onChange: null,
    topupTemplates: [],
    chargeTemplates: [],
    disabled: false,
    maxRows: 10,
};

export default ReminderScheduleEditor;
