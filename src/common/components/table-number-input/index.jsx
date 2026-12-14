import React from 'react';
import PropTypes from 'prop-types';
import UInput from "ubs-framework/v2/UInput";

const TableNumberInput = ({ value, onChange, integer, min, step, disabled, name, widthClass, label, note }) => (
    <UInput className={widthClass} {...(label ? { label } : {})} {...(note ? { note } : {})}>
        <input
            type="number"
            name={name}
            min={min}
            placeholder=" "
            {...(step ? { step } : {})}
            disabled={disabled}
            value={value}
            onChange={(e) => onChange && onChange(e.target.value)}
            onWheelCapture={(e) => e.target.blur()}
            onKeyDown={(e) => {
                const blocked = integer ? ["e", "E", "+", "-", "."] : ["e", "E", "+", "-"];
                if (blocked.includes(e.key)) e.preventDefault();
            }}
            autoComplete="off"
        />
    </UInput>
);

TableNumberInput.propTypes = {
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    onChange: PropTypes.func,
    integer: PropTypes.bool,
    min: PropTypes.number,
    step: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    disabled: PropTypes.bool,
    name: PropTypes.string,
    widthClass: PropTypes.string,
    label: PropTypes.string,
    note: PropTypes.string,
};

TableNumberInput.defaultProps = {
    value: '',
    onChange: null,
    integer: false,
    min: 0,
    step: null,
    disabled: false,
    name: '',
    widthClass: 'u_maxw-120',
    label: '',
    note: '',
};

export default TableNumberInput;
