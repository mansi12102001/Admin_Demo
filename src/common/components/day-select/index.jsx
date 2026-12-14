import React from 'react';
import PropTypes from 'prop-types';
import { components } from "react-select";
import CreatableSelect from "react-select/creatable/dist/react-select.esm";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from "ubs-icons";

/**
 * Multi-value "days" chip input (wallet-billing reminder cadence).
 * Type a number and press Enter -> chip; invalid values simply can't be added.
 * value/onChange speak plain number[] - sorting + dedupe handled here.
 * Pattern copied from common/components/email-select (shipped CreatableSelect usage).
 */
const DAY_PRESETS = [1, 2, 3, 5, 7, 10, 14, 21, 30];

const DaySelect = React.memo(({ value, onChange, isDisabled, placeholder, maxDay, maxCount }) => {
    const toOption = (day) => ({ label: `Day ${day}`, value: day });

    const isValidDay = (raw) => {
        // cap reached -> nothing new is addable (no silent slice-drop later)
        if ((value || []).length >= maxCount) return false;
        const day = Number(String(raw ?? '').trim());
        return Number.isInteger(day) && day >= 1 && day <= maxDay;
    };

    const handleChange = (selected) => {
        const days = [...new Set((selected || []).map(o => Number(o.value)).filter(d => Number.isInteger(d) && d >= 1 && d <= maxDay))]
            .sort((a, b) => a - b)
            .slice(0, maxCount);
        onChange(days);
    };

    return (
        <CreatableSelect
            isMulti
            isDisabled={isDisabled}
            name="reminderDays"
            isClearable={false}
            className="u_input-select-inner u_multi-select-user"
            classNamePrefix="u_select"
            isValidNewOption={isValidDay}
            placeholder={placeholder}
            value={(value || []).map(toOption)}
            onChange={handleChange}
            options={DAY_PRESETS.map(toOption)}
            maxMenuHeight={120}
            noOptionsMessage={() => `Type a day number (1-${maxDay}) and press Enter`}
            menuPosition="fixed"
            formatCreateLabel={(raw) => (
                <div className="u_flex u_align-center">
                    <Icon.Plus size={12} fill={COLOR.u_blue} />
                    <span className="u_ml-7">Add <strong>day {String(raw).trim()}</strong></span>
                </div>
            )}
            components={{
                // chip/option labels MUST be a <p> — the u_select scss sizes
                // `.u_select__multi-value p` to a readable 12px; the react-select
                // default label renders at 85% of the 10px base = unreadable
                Option: (optionProps) => (
                    <components.Option {...optionProps}>
                        <div className="u_flex u_align-center">
                            <p className="u_one-line">{optionProps?.data?.label}</p>
                        </div>
                    </components.Option>
                ),
                MultiValue: (chipProps) => (
                    <components.MultiValue {...chipProps}>
                        <div className="u_flex u_align-center">
                            <p className="u_one-line">{chipProps.data.label}</p>
                        </div>
                    </components.MultiValue>
                ),
            }}
        />
    );
});

DaySelect.propTypes = {
    value: PropTypes.arrayOf(PropTypes.number),
    onChange: PropTypes.func,
    isDisabled: PropTypes.bool,
    placeholder: PropTypes.string,
    maxDay: PropTypes.number,
    maxCount: PropTypes.number,
};

DaySelect.defaultProps = {
    value: [],
    onChange: () => { },
    isDisabled: false,
    placeholder: " ",
    maxDay: 180,
    maxCount: 10,
};

export default DaySelect;
