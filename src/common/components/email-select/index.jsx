import React from 'react';
import PropTypes from 'prop-types';
import {components} from "react-select";
import CreatableSelect from "react-select/creatable/dist/react-select.esm";
import {COLOR} from "ubs-framework/v2/common/constant";
import * as Icon from "ubs-icons";
import useUAlert from "ubs-framework/v2/UAlert";

const InvoiceEmailSelect = React.memo((props) => {
    const alert = useUAlert();

    const handle = {
        change: (e, actionMeta) => {
            // Validate email when creating new option
            if(actionMeta?.action === "create-option"){
                if(!Boolean(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/?.test(actionMeta?.option?.value))){
                    alert.show({
                        title : "Enter Valid Email Address",
                        description : `You have entered, '${actionMeta?.option?.value || ""}'`,
                        icon: <span className="u_icon u_red-bgicon u_m-auto"><Icon.Warning fill="#FF6961" size={40}/></span>
                    });
                    return;
                }
            }
            // Convert to array of email objects
            e = [...(e?.map(_ => ({
                label: _?.label || _?.value,
                value: _?.value || _?.label,
            }))?.filter(Boolean) || [])];
            props?.onChange(e, actionMeta);
        },
        KeyDown: (e) => {

        }
    };

    return (
        <CreatableSelect
            isDisabled={props.isDisabled}
            name="invoiceEmail"
            isClearable={true}
            className={`u_input-select-inner ${props?.params?.isMulti ? 'u_multi-select-user' : ''} ${props?.className?.length ? props?.className : ''}`}
            classNamePrefix="u_select"
            isValidNewOption={value => value?.length > 2}
            placeholder={props?.placeholder}
            value={props?.value || []}
            onChange={handle.change}
            options={props?.options || []}
            maxMenuHeight={120}
            noOptionsMessage={() => 'Type email address and press Enter'}
            menuPosition="fixed"
            formatCreateLabel={data => (
                <div className="u_flex u_align-center u_create-job-title">
                    <Icon.Plus size={12} fill={COLOR.u_blue}/>
                    <span className="u_ml-7">Add <strong>"{data}"</strong> as email address</span>
                </div>
            )}
            components={{
                Option: (props) => (
                    <components.Option {...props}>
                        <div className="u_flex u_align-center">
                            {/* <Icon.Envelope size={16} fill={COLOR.u_icon_bg}/> */}
                            <p className="u_one-line u_ml-10">{props?.data?.label}</p>
                        </div>
                    </components.Option>
                ),
                MultiValue: (props) => (
                    <components.MultiValue {...props}>
                        <div className="u_flex u_align-center">
                            {/* <Icon.Envelope size={14} fill={COLOR.u_icon_bg}/> */}
                            <p className="u_one-line u_ml-5">{props.data.label}</p>
                        </div>
                    </components.MultiValue>
                ),
            }}
            {...props?.params}
        />
    );
});

InvoiceEmailSelect.propTypes = {
    value: PropTypes.array,
    options: PropTypes.arrayOf(PropTypes.object),
    params: PropTypes.object,
    className: PropTypes.string,
    onChange: PropTypes.func,
    isDisabled: PropTypes.bool,
    placeholder: PropTypes.string,
};

InvoiceEmailSelect.defaultProps = {
    value: [],
    params: {isMulti: true},
    options: [],
    className: '',
    onChange: () => {},
    isDisabled: false,
    placeholder: "Enter email address...",
};

export default InvoiceEmailSelect;