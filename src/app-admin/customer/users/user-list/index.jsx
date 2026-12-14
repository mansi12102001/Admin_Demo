/**
 * All Employee List Which Is Use Ubs
 */
import React, {useEffect, useRef, useState} from 'react'
import {getallPaginationUser} from "../../../../store/action/auth";
import {getUserList} from "../../../../store/action/users";
import {useDispatch, useSelector} from "react-redux";
import Pagination from 'ubs-framework/v2/common/UPagination';
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from 'ubs-icons';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import moment from 'moment';
import NoDataFound from "ubs-framework/v2/no-data-found";
import {COLOR, FORMAT, LIMIT, PAGINATION} from "../../../../common/constant";
import Select, {components} from 'react-select';
import Header from "../../../../common/components/header";
import {useHistory} from "react-router-dom";
import SubHeader from "../../../../common/components/sub-header";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const UserList = () => {
    const dispatch = useDispatch()
    const _UR = useSelector((e) => e.auth.uacRole)
    const _UF = useSelector(e => e.auth.userFilter)
    const _UD = useSelector(e => e.auth.userData)
    const _E_ED = useUAC("employeeData", "employeeDetail")

    const searchRef = useRef(null)
    const history = useHistory();
    const [searchByFilters, setSearchByFilters] = useState([
        {value: 'name ', label: `Search name For`, action: "name"},
        {value: 'email', label: `Search Email For`, action: "email"},
        {value: 'company', label: `Search Company For`, action: "company"},
        {value: 'orgId', label: `Search Orgid For`, action: "orgId"},
    ])
    const [searchByFiltersValue, setSearchByFiltersValue] = useState('')
    const [loader, setLoader] = useState(true)
    const [allValues, setAllValues] = useState({
        search: "",
        action: "",
        currentPage: "",
        limit: ""
    })
    const [sorting, setSorting] = useState(true);
    const select_options = [
        {value: 'all', label: 'All Employees'},
        {value: 'active', label: 'Active Employees'},
        {value: 'inactive', label: 'Inactive Employees'},
    ];
    const handle = {
        change: (e) => {
            dispatch(getallPaginationUser({
                isActivated: e.value,
                label: e.label,
                limit: PAGINATION?.LIMIT,
                currentPage: PAGINATION?.CURRENT_PAGE
            }))
        }
    }
    //pass api key and value in api header
    const getUser = () => {
        const params = {
            "limit": _UF?.limit,
            "currentPage": _UF?.currentPage,
        }
        if (_UF?.action) {
            params['search'] = _UF.search
            params['action'] = _UF.action
            params.isActivated = _UF?.isActivated
        } else if (_UF.isActivated) {
            params.isActivated = _UF?.isActivated
            if (!sorting) {
                params.createdAt = 1
            } else if (_UF.action) {
                if (_UF.isActivated) params.isActivated = _UF?.isActivated
                params['search'] = _UF.search
                params['action'] = _UF.action
            }
        } else if (!sorting) {
            params.createdAt = 1
        }
        dispatch(getUserList(params, res => {
            setLoader(false)
        }))
    }

    useEffect(() => {
        getUser()
    }, [_UF, sorting])

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        dispatch(getallPaginationUser({
            limit: data?.limit, currentPage: data?.currentPage,
        }))
    }
    // get search text and action and after api call through redux   searchByFiltersChangeFilter & searchByFiltersChange
    useEffect(() => {
        let search = searchByFilters?.find(_ => _.action === _UF?.action)
        if (search) {
            search.searchValue = _UF?.search
            setSearchByFiltersValue(search)
        }
    }, [_UF.action])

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
            search: !value ? "" : value.searchValue,
            action: !value ? "" : value.action,
            limit: _UF?.limit || PAGINATION?.LIMIT,
            currentPage: PAGINATION?.CURRENT_PAGE
        }
        if (!value) dispatch(getallPaginationUser(data))
        if (value?.searchValue?.length >= LIMIT.SEARCH_CHARACTER) {
            let arr = [...searchByFilters];
            arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
            setSearchByFilters(arr);
            dispatch(getallPaginationUser(data
            ));
        }
    }
    return (
        <React.Fragment>
            <Header text={"Employee List"}/>
            <div className="u_layout-list">
                <div className="u_header-filters">
                    <SubHeader text={`${_UD?.totalRecords || 0} Users`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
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
                                </div>
                            </div>
                            <div className={`u_filters u_filters-select-active`}>
                                <div className="u_form-group">
                                    <Select
                                        classNamePrefix="u_select"
                                        value={{value: _UF?.isActivated, label: _UF?.label}}
                                        defaultValue={{value: _UF?.isActivated, label: _UF?.label}}
                                        options={select_options}
                                        placeholder="All Employee"
                                        onChange={(e) => handle.change(e)}
                                        menuPlace ment={'auto'}
                                        maxMenuHeight={90}
                                    >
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
                                        <th>Company</th>
                                        <th>Org Id</th>
                                        <th>Status</th>
                                        <th>Last login date</th>
                                        <th className="u_sorting">
                                            <div onClick={() => {
                                                setSorting(!sorting)
                                            }} className="u_ib">
                                                <div
                                                    className={`u_flex u_align-center u_cp ${sorting ? 'u_active' : ''}`}>
                                                    Create at
                                                    <UPopup
                                                        params={{className: "u_tooltip"}}
                                                        desc={<span>Sorting</span>}
                                                    >
                                                        <span className="u_rollover u_ml-10">
                                                            <Icon.Sort size={16} fill={COLOR.u_icon_bg}/>
                                                        </span>
                                                    </UPopup>
                                                </div>
                                            </div>
                                        </th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {_UD?.userList?.length !== 0 && _UD?.userList?.map((user, i) => {
                                        return (<tr key={i}>
                                            <td onClick={() => {
                                                _E_ED?.read ? history.push(`/customer/employee/${user?.userId}/details`) : null
                                            }}>
                                                <div
                                                    className={`u_table-long-text u_ib u_color-blue u_text-bold ${_UR?.employeeData?.modules?.employeeDetail?.action?.read?.value ? "u_cp" : ""}`}>
                                                    {user?.firstName} {user?.lastName}
                                                </div>
                                            </td>
                                            <td className="u_text-l">{user?.email ? user?.email : "-"}</td>
                                            <td className="u_ws-initial">
                                                <div className="u_table-long-text">
                                                    <UPopup
                                                        params={{className: "u_tooltip"}}
                                                        desc={<span>{user?.company}</span>}><span
                                                        className="u_one-line">{user?.company}</span>
                                                    </UPopup>
                                                </div>
                                            </td>
                                            <td>{user?.orgId}</td>
                                            <td className="u_table-status">
                                                {!user?.empDeleted ? <span className="u_active-btn">Active</span> :
                                                    <span className="u_inactive-btn">Inactive</span>}
                                            </td>
                                            <td><span>
                                                {user?.lastActiveAt ?
                                                    <span>{moment(user?.lastActiveAt).format(FORMAT?.DATE_TIME)}</span> :
                                                    <span>-</span>}
                                            </span></td>
                                            <td><span>
                                                <span>{moment(user?.createdAt).format(FORMAT?.DATE_TIME)}</span>
                                            </span></td>
                                        </tr>)
                                    })}
                                    {loader && <TSkeleton col={7}/>}
                                    </tbody>
                                </table>

                            </div>
                        </div>
                        {_UD?.userList?.length === 0 && <NoDataFound/>}
                    </UCustomScrollBar>
                </div>

                <Pagination onChange={onChangePagination} onPageChange={onPageChange}
                            pageCount={_UD?.totalRecords}
                            page={_UF?.currentPage}
                            limit={_UF?.limit}/>
            </div>
        </React.Fragment>
    )
}
export default UserList
