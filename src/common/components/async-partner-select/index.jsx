import React, {useState} from 'react';
import PropTypes from 'prop-types';
import Select, {components} from "react-select";
import {useDispatch} from "react-redux";
import useDebouncedEffect from "use-debounced-effect";
import {LIMIT} from "../../constant";
import {affiliateData} from "../../../store/action/affiliate";

const AsyncPartnerSelect = React.memo((props) => {
    const dispatch = useDispatch()
    const [search, setSearch] = useState('')
    const [options, setOptions] = useState(props?.options?.length > 0 ? [...props?.options] : []);

    const handle = {
        change: (e) => {
            props?.onChange(e)
        }
    }

    useDebouncedEffect(() => {
        if (search?.length >= LIMIT.SEARCH_CHARACTER) {
            dispatch(affiliateData({search, limit: 20, currentPage: 1, status: 1}, res => {
                const list = res?.result || [];
                const option = list.map(e => ({
                    label: `${e?.firstName || ''} ${e?.lastName || ''}${e?.companyName ? ` (${e.companyName})` : ''}`.trim(),
                    value: e?._id,
                    _id: e?._id
                }));
                setOptions(option);
            }))
        } else setOptions([]);
    }, LIMIT.DE_BOUNCING_TIME_OUT, [search]);

    return (
        <Select
            name="partner"
            isClearable={props?.params?.isClearable ?? true}
            className={`u_input-select-inner u_single-select-user ${props?.className?.length ? props?.className : ''}`}
            classNamePrefix="u_select"
            placeholder=" "
            value={props?.value}
            onInputChange={setSearch}
            onChange={handle.change}
            options={options}
            filterOption={option => option}
            maxMenuHeight={120}
            noOptionsMessage={() => search?.length < LIMIT.SEARCH_CHARACTER ? 'Type three characters to search partner.' : 'No Record Found'}
            defaultOptions={options}
            menuPosition={props?.menuPosition}
            components={{
                Option: (optionProps) => (
                    <components.Option {...optionProps}>
                        <div className="u_filter-employee-info">
                            {optionProps?.data?.label}
                        </div>
                    </components.Option>
                ),
                SingleValue: (singleProps) => (
                    <components.SingleValue {...singleProps}>
                        <div className="u_flex u_align-center">
                            {singleProps?.data?.label}
                        </div>
                    </components.SingleValue>
                )
            }}
            {...props?.params}
        />
    );
});

AsyncPartnerSelect.propTypes = {
    value: PropTypes.object,
    options: PropTypes.arrayOf(PropTypes.object),
    params: PropTypes.object,
    className: PropTypes.string,
    onChange: PropTypes.func,
};

AsyncPartnerSelect.defaultProps = {
    value: null,
    params: {},
    options: [],
    className: '',
    onChange: () => {}
}

export default AsyncPartnerSelect;
