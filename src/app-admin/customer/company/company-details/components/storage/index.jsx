/**
 * Company Storage Page
 */
import React, {useEffect, useRef, useState} from 'react';
import UPopup from "ubs-framework/v2/UPopup";
import {useDispatch, useSelector} from "react-redux";
import {useParams} from "react-router-dom"
import {getEmpStorage} from "../../../../../../store/action/users";
import {bytesToSize} from "ubs-framework/v2/common/function";
import Pagination from 'ubs-framework/v2/common/UPagination';
import Select, {components} from "react-select";
import {LIMIT, PAGINATION} from "../../../../../../common/constant";
import NoDataFound from "ubs-framework/v2/no-data-found";
import SubHeader from "../../../../../../common/components/sub-header";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
const CompanyStorage = () => {
    const searchRef = useRef(null)

    let {orgId} = useParams();
    const _ESD = useSelector(e => e.auth.empStorageData)
    const _ES = useSelector(e => e.auth.empStorage)
    const dispatch = useDispatch()

    const [searchByFilters, setSearchByFilters] = useState([
        {value: 'name ', label: `Search name For`, action: "name"},
        {value: 'email', label: `Search Email For`, action: "email"}
    ])
    const [searchByFiltersValue, setSearchByFiltersValue] = useState('')
    const [allValues, setAllValues] = useState({
        search: "",
        action: "",
        currentPage: "",
        limit: ""
    })
    const select_options = [
        {value: 'all', label: 'All Employee'},
        {value: 'active', label: 'Active Employee'},
        {value: 'inactive', label: 'Inactive Employee'},
    ];
    const [loader, setLoader] = useState(false);


    const getParams = () => {
        setLoader(true)
        const params = {
            "orgId": orgId,
            "limit": _ES.limit,
            "currentPage": _ES.currentPage,
        }
        if (_ES?.action) {
            params['search'] = _ES.search
            params['action'] = _ES.action
            params.isActivated = _ES?.isActivated
        } else if (_ES.isActivated) {
            params.isActivated = _ES?.isActivated
            if (1) {
                params.createdAt = 1
            } else if (_ES.action) {
                if (_ES.isActivated) params.isActivated = _ES?.isActivated
                params['search'] = _ES.search
                params['action'] = _ES.action
            }
        }
        dispatch(getEmpStorage(params, res => {
            if(res?.statusCode === 200){
                setLoader(false)
            }
        }))
    }

    const handle = {
        // change staus like active, inactive and all
        change: (e) => {
            dispatch({
                type: "EMPSTORAGE", payload: {
                    isActivated: e.value,
                    label: e.label,
                    limit: PAGINATION?.LIMIT,
                    currentPage: PAGINATION?.CURRENT_PAGE
                }
            })
        },
    }

    useEffect(() => {
        getParams()
    }, [_ES])

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        dispatch({type: "EMPSTORAGE", payload: data})
    }

    // get search text and action and after api call through redux   searchByFiltersChangeFilter & searchByFiltersChange
    useEffect(() => {
        let search = searchByFilters?.find(_ => _.action === _ES?.action)
        if (search) {
            search.searchValue = _ES?.search
            setSearchByFiltersValue(search)
        }
    }, [_ES.action])

    const searchByFiltersChange = (value) => {
        if (!value) searchRef?.current?.focus();
        setAllValues({...allValues, search: value});
        let arr = [...searchByFilters];
        arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
        setSearchByFilters(arr);
    }
    const searchByFiltersChangeFilter = (value) => {
        setSearchByFiltersValue(value?.searchValue ? value : '');
        const data = {
            action: !value ? "" : value.action,
            search: !value ? "" : value.searchValue,
            limit: PAGINATION?.LIMIT,
            currentPage: PAGINATION?.CURRENT_PAGE
        }
        if (!value) dispatch({type: "EMPSTORAGE", payload: data})
        if (value?.searchValue?.length >= LIMIT.SEARCH_CHARACTER) {
            let arr = [...searchByFilters];
            arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
            setSearchByFilters(arr);
            dispatch({type: "EMPSTORAGE", payload: data})
        }
    }
    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader
                        text={`${_ESD?.totalRecords} ${_ESD?.totalRecords <= 1 ? "Employee" : "Employees"}`}
                        text2={`${bytesToSize(_ESD?.companyStorage)}`}/>
                    <div className="u_header-filters-list u_filters-search">
                        <div className="u_form-group u_flex u_align-center u_content-end">
                            <Select classNamePrefix="u_select"
                                    isClearable={true}
                                    className={"u_select"}
                                    onMenuClose={() => searchRef?.current?.blur()}
                                    onInputChange={searchByFiltersChange}
                                    onChange={searchByFiltersChangeFilter}
                                    options={allValues?.search?.length ? searchByFilters : []}
                                    ref={searchRef}
                                    name={"search"}
                                    placeholder={"Search"}
                                    value={searchByFiltersValue}
                                    noOptionsMessage={() => 'Type three character to search.'}
                                    filterOption={(searchByFilters, filter, current_values) => {
                                        return searchByFilters;
                                    }}
                                    components={{
                                        DropdownIndicator: () => null,
                                        Option: (props) => (
                                            <components.Option {...props} >
                                                <div className="u_search u_flex u_align-center">
                                                    <p>{props.data.label}: <strong>{allValues.search || props.data.searchValue}</strong>
                                                    </p>
                                                </div>
                                            </components.Option>
                                        ),
                                        SingleValue: (props) => (
                                            <components.SingleValue  {...props} >
                                                <div className="u_search u_flex u_align-center">
                                                    <p>{props.data.label}: <strong>{allValues.search || props.data.searchValue}</strong>
                                                    </p>
                                                </div>
                                            </components.SingleValue>
                                        ),
                                    }}
                            />
                            <div className={`u_filters u_filters-select-active`}>
                                <div className="u_form-group">
                                    <Select classNamePrefix="u_select"
                                            value={{value: _ES?.isActivated, label: _ES?.label}}
                                            defaultValue={{value: _ES?.isActivated, label: _ES?.label}}
                                            options={select_options}
                                            onChange={(e) => handle.change(e)}
                                            menuPlacement={'auto'}
                                            maxMenuHeight={90}>
                                    </Select>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_employee-list-section">
                            <div className="u_table-resource u_table-resource-nowrap u_table-resource-left u_table-resource-hover">
                                <table>
                                    <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Employee Name</th>
                                        <th>Email</th>
                                        <th>Status</th>
                                        <th>HRMS Storage</th>
                                        <th>PMS Storage</th>
                                        <th>CHAT Storage</th>
                                        <th>Total Storage Used</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {loader ? <TSkeleton col={7}/>  :
                                        _ESD?.storageList?.length !== 0 && _ESD?.storageList?.map((data, i) => {
                                            return (<tr key={i}>
                                                <td className="u_ws-initial">
                                                    <div
                                                        className="u_table-long-text u_ib u_cp u_color-blue u_text-bold">
                                                        <UPopup
                                                            params={{className: "u_tooltip"}}
                                                            desc={<span>{data?.firstName} {data?.lastName}</span>}>
                                                            <span
                                                                className="u_one-line">{data?.firstName} {data?.lastName}</span>
                                                        </UPopup>
                                                    </div>
                                                </td>
                                                <td className="u_ws-initial u_text-l">
                                                    <div className="u_table-long-text">
                                                        <UPopup
                                                            params={{className: "u_tooltip"}}
                                                            desc={<span>{data?.email}</span>}>
                                                            <span className="u_one-line">{data?.email}</span>
                                                        </UPopup>
                                                    </div>
                                                </td>
                                                <td className="u_table-status">
                                                    {!data?.isActivated ? <span className="u_active-btn">Active</span> :
                                                        <span className="u_inactive-btn">Inactive</span>}
                                                </td>
                                                <td><span>{bytesToSize(data?.hrmsStorage)}</span></td>
                                                <td><span>{bytesToSize(data?.pmsStorage)}</span></td>
                                                <td><span>{bytesToSize(data?.chatStorage)}</span></td>
                                                <td><span>{bytesToSize(data?.totalStorage)}</span></td>
                                            </tr>)
                                        })
                                    }

                                    </tbody>
                                </table>

                            </div>
                        </div>
                    </UCustomScrollBar>
                    {_ESD?.storageList?.length === 0 && <NoDataFound/>}
                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange}
                            pageCount={_ESD?.totalRecords}
                            page={_ES?.currentPage} limit={_ES?.limit}/>
            </div>
        </React.Fragment>
    );
};

export default CompanyStorage;
