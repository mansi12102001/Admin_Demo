import React from 'react';
import PropTypes from 'prop-types';
import Select from 'react-select';
import * as Icon from 'ubs-icons';
import UInput from 'ubs-framework/v2/UInput';
import UButton from 'ubs-framework/v2/UButton';
import { COLOR } from 'ubs-framework/v2/common/constant';
import TableNumberInput from '../table-number-input';

export const MAIL_TEMPLATE_CATEGORY_LABEL = { 1: 'Notice', 2: 'Warning', 3: 'Final Notice' };
export const MAIL_TEMPLATE_CATEGORY_OPTIONS = [
    { value: 1, label: 'Notice' },
    { value: 2, label: 'Warning' },
    { value: 3, label: 'Final Notice' },
];

const NoticeScheduleEditor = ({ rows, onChange, templates, disabled, maxRows }) => {
    const options = [
        { value: null, label: `Default template${templates?.find(t => t.isDefault)?.name ? ` (${templates.find(t => t.isDefault).name})` : ''}` },
        ...(templates || []).filter(t => !t.isDefault).map(t => ({
            value: String(t._id),
            label: `${t.name}${MAIL_TEMPLATE_CATEGORY_LABEL[t.category] ? ` - ${MAIL_TEMPLATE_CATEGORY_LABEL[t.category]}` : ''}`,
        })),
    ];

    const patchRow = (index, patch) => {
        const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
        onChange(next);
    };

    const removeRow = (index) => onChange(rows.filter((_, i) => i !== index));

    const addRow = () => onChange([...rows, { afterDays: '', templateId: null }]);

    return (
        <div className="u_flex u_direction-column u_gap-10">
            {rows.map((row, index) => (
                <div key={index} className="u_flex u_align-center u_gap-10">
                    <TableNumberInput
                        name={`noticeAfterDays-${index}`}
                        label="Days after"
                        note="Days after the payment link was emailed to the client."
                        value={row.afterDays}
                        onChange={(raw) => patchRow(index, { afterDays: raw })}
                        integer
                        min={1}
                        disabled={disabled}
                        widthClass="u_maxw-160"
                    />
                    <div className="u_flex-1 u_maxw-320">
                        <UInput label="Mail template" select
                            selectValue={options.find(o => String(o.value) === String(row.templateId ?? null)) || (row.templateId ? { value: String(row.templateId), label: 'Missing template - pick again' } : options[0])}>
                            <Select
                                className="u_input-select-inner"
                                classNamePrefix="u_select"
                                options={options}
                                placeholder=" "
                                name={`noticeTemplate-${index}`}
                                isDisabled={disabled}
                                value={options.find(o => String(o.value) === String(row.templateId ?? null)) || (row.templateId ? { value: String(row.templateId), label: 'Missing template - pick again' } : options[0])}
                                onChange={(e) => patchRow(index, { templateId: e?.value ?? null })}
                                maxMenuHeight={160}
                            />
                        </UInput>
                    </div>
                    {!disabled && (
                        <div className="u_icon-rollover u_cp u_mt-10" onClick={() => removeRow(index)} aria-label="Remove notice day">
                            <Icon.Delete fill={COLOR.u_icon_bg} size={16} />
                        </div>
                    )}
                </div>
            ))}

            {!rows.length && (
                <div className="u_color-font u_font-12">No notice days - no reminder mails will be sent for unpaid invoice links.</div>
            )}

            {!disabled && rows.length < maxRows && (
                <div className="u_flex">
                    <UButton variant="white" cn="u_ws-nowrap u_btn__filter" title="+ Add Notice Day" onClick={addRow}>+ Add Notice Day</UButton>
                </div>
            )}
        </div>
    );
};

NoticeScheduleEditor.propTypes = {
    rows: PropTypes.array,
    onChange: PropTypes.func,
    templates: PropTypes.array,
    disabled: PropTypes.bool,
    maxRows: PropTypes.number,
};

NoticeScheduleEditor.defaultProps = {
    rows: [],
    onChange: null,
    templates: [],
    disabled: false,
    maxRows: 6,
};

export default NoticeScheduleEditor;
