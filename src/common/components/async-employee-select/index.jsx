import React, {useState} from 'react';
import PropTypes from 'prop-types';
import Select, {components} from "react-select";
import {useDispatch} from "react-redux";
import useDebouncedEffect from "use-debounced-effect";
import {LIMIT} from "../../constant";
import {searchAdminUser} from "../../../store/action/organization";

const AsyncEmployeeSelect = React.memo((props) => {
    const dispatch = useDispatch()
    const [search, setSearch] = useState('')
    const [user, setUser] = useState({})
    const [options, setOptions] = useState(props?.options?.length > 0 ? [...props?.options] : []);
    const handle = {
        change: (e) => {
            props?.onChange(e)
            setUser(e)
        }
    }
    useDebouncedEffect(() => {
        if (search?.length >= LIMIT.SEARCH_CHARACTER) {
            dispatch(searchAdminUser({search}, res => {
                let option = [];
                res?.usersList?.forEach(e => {
                    let item = {
                        label:`${e?.firstName} ${e?.lastName}`,
                        value: e?._id,
                        _id: e?._id
                    }
                    option?.push(item);
                });
                setOptions(option);

            }))
        } else setOptions([]);
    }, LIMIT.DE_BOUNCING_TIME_OUT, [search]);

    const getProps = () => {
        if (props?.params?.isMulti) return {
            MultiValue: (props) => (<components.MultiValue  {...props} >
                    <div className="u_flex u_align-center">
                        <p className={'u_one-line'}>{props?.data?.label}</p>
                    </div>
                </components.MultiValue>
            ),
        }
        else return {
            SingleValue: (props) => (<components.SingleValue  {...props} >
                <div className="u_flex u_align-center">
                    {props?.data?.label}
                </div>
            </components.SingleValue>)
        }
    }
    return (
        <React.Fragment>
            <Select
                name="employee"
                isClearable={props?.params?.isClearable ? props?.params?.isClearable : true}
                className={`u_input-select-inner ${props?.params?.isMulti ? 'u_multi-select-user' : 'u_single-select-user'} ${props?.className?.length ? props?.className : ''}`}
                classNamePrefix="u_select"
                placeholder=" "
                value={props?.value}
                onInputChange={setSearch}
                onChange={handle.change}
                options={options}
                filterOption={option => option}
                maxMenuHeight={120}
                noOptionsMessage={() => search?.length < 3 ? 'Type three character to search manager.' : 'No Record Found'}
                defaultOptions={options}
                menuPosition={props?.menuPosition}
                components={{
                    Option: (props) => (
                        <components.Option {...props} >
                            <div className="u_filter-employee-info">
                                {props?.data?.label}
                            </div>
                        </components.Option>
                    ),
                    ...getProps()
                }}
                {...props?.params}
            />
        </React.Fragment>
    );
});

AsyncEmployeeSelect.propTypes = {
    value: PropTypes.object,
    options: PropTypes.arrayOf(PropTypes.object),
    params: PropTypes.object,
    className: PropTypes.string,
    onChange: PropTypes.func,
    level: PropTypes.bool,
    requestData: PropTypes.object,
    disableIds: PropTypes.array,
};

AsyncEmployeeSelect.defaultProps = {
    value: null,
    params: {},
    options: [],
    className: '',
    level: false,
    requestData: {},
    onChange: () => {
    },
    disableIds:[]
}

export default AsyncEmployeeSelect;
