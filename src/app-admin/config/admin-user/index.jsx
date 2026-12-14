import React, {useEffect, useRef, useState} from 'react';
import * as Icon from 'ubs-icons';
import {useDispatch, useSelector} from "react-redux";
import {deleteAdminUser, getAdminUserList, getUacList, updateAdminUser} from "../../../store/action/setting";
import SubHeader from "../../../common/components/sub-header";
import Select, {components} from "react-select";
import {COLOR, LIMIT, PAGINATION} from "../../../common/constant";
import Pagination from 'ubs-framework/v2/common/UPagination';
import TaskFormSkeleton from "../../../common/components/skeleton/taskFormSkeleton";
import moment from 'moment';
import UPopup from "ubs-framework/v2/UPopup";
import ConfirmationModal from "../../../common/components/UPopup/ConfirmationModal";
import {notificationToast} from "ubs-framework/v2/common/function";
import NoDataFound from "ubs-framework/v2/no-data-found";
import UToggleSwitch from "ubs-framework/v2/UToggleSwitch"
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UInput from "ubs-framework/v2/UInput";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
const AdminUser = () => {
    const searchRef = useRef(null)
    const _AUD = useSelector(e => e.auth.adminUserData)
    const _AUF = useSelector(e => e.auth.adminUserFilter)
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));


    const _UR = useSelector((e) => e.auth.uacRole)
    const [openStatus, setOpenStatus] = useState(false);
    const [delDetail, setDelDetail] = useState({id: "", status: "", text: null});
    const [accessOption, setAccessOption] = useState([]);
    const [searchByFilters, setSearchByFilters] = useState([
        {value: 'email', label: `Search Email For`, action: "email"},
        {value: 'name', label: `Search Name For`, action: "name"}])
    const [searchByFiltersValue, setSearchByFiltersValue] = useState('')
    const [allValues, setAllValues] = useState({
        search: "",
        action: "",
        currentPage: "",
        limit: ""
    })
    const [loading, setLoading] = useState(true);

    const select_options = [
        {value: 'all', label: 'All Admin-User'},
        {value: 'active', label: 'Active Admin-User'},
        {value: 'inactive', label: 'Inactive Admin-User'},
    ];

    const uac_select_options = [
        {value: 'all', label: 'All UAC'},
        {value: 'with-uac', label: 'With UAC'},
        {value: 'without-uac', label: 'Without UAC'},
    ];

    // Support-portal role (ubs.users.supportRole) — plain strings, clearable.
    // `id` mirrors `value` so the shared getValue() lookup works.
    const support_role_options = [
        {value: 'admin', label: 'Admin', id: 'admin'},
        {value: 'agent', label: 'Agent', id: 'agent'},
    ];

    const handle = {
        edit: (e, user) => {
            dispatch(updateAdminUser({
                access: e?.id,
                id: user?._id
            }, res => {
                if (res?.statusCode === 200) {
                    Header()
                    notificationToast("success", "Updated", "Access level updated succesfully.")
                }

            }))
        },
        // Clearing the select (✕) sends null — removes the user's support-portal access
        editSupportRole: (e, user) => {
            dispatch(updateAdminUser({
                supportRole: e ? e.value : null,
                id: user?._id
            }, res => {
                if (res?.statusCode === 200) {
                    Header()
                    notificationToast("success", "Updated", e ? "Support role updated successfully." : "Support role removed successfully.")
                }
            }))
        },
        changeStatus: (e) => {
            dispatch({type: "ADMINDATA", payload: {status: e.value, label: e.label}})
        },
        changeUacStatus: (e) => {
            dispatch({type: "ADMINDATA", payload: {uacStatus: e.value, uacLabel: e.label}})
        }
    }
    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        setLoading(true)
        const data1 = {
            limit: data?.limit,
            currentPage: data?.currentPage,
        }
        dispatch({type: "ADMINDATA", payload: data1})
    }
    const Header = () => {
        setLoading(true);
        const params = {
            "limit": _AUF?.limit,
            "currentPage": _AUF?.currentPage,
        }
        if (_AUF?.action) {
            params["search"] = _AUF?.search;
            params["action"] = _AUF?.action;
        }
        if (_AUF?.status) {
            params["isActivated"] = _AUF?.status
        }
        if (_AUF?.uacStatus) {
            params["uacStatus"] = _AUF?.uacStatus
        }
        dispatch(getAdminUserList(params, res => {
            if (res?.statusCode === 200) {
                setLoading(false);
            }
        }))
    }
    useEffect(() => {
        Header()
    }, [_AUF]);
    useEffect(() => {
        let search = searchByFilters?.find(_ => _.action === _AUF?.action)
        if (search) {
            search.searchValue = _AUF?.search
            setSearchByFiltersValue(search)
        }
    }, [_AUF.action])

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
            currentPage: PAGINATION.CURRENT_PAGE,
        }
        if (!value) dispatch({type: "ADMINDATA", payload: data})
        if (value?.searchValue?.length >= LIMIT.SEARCH_CHARACTER) {
            let arr = [...searchByFilters];
            arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
            setSearchByFilters(arr);
            dispatch({type: "ADMINDATA", payload: data});
        }
    }
    const deleteUser = () => {
        if (validator?.current?.allValid()) {
            dispatch(deleteAdminUser({userId: delDetail?.id}, res => {
                if (res?.statusCode === 200) {
                    notificationToast("success", "Updated", "Successfully updated")
                    setOpenStatus(false)
                    dispatch({
                        type: "ADMINDATA",
                        payload: {
                            limit: _AUF?.limit,
                            currentPage: (_AUD?.organizations?.length === 1 && _AUF?.currentPage > 1) ? _AUF?.currentPage - 1 : _AUF?.currentPage
                        }
                    })
                } else if (res?.statusCode === 400) {
                }
            }))
        } else {
            validator?.current?.showMessages()
        }
    }
    useEffect(() => {
        dispatch(getUacList({}, res => {
            res?.uacList?.result?.map((a) => {
                setAccessOption(data => [...data, {label: a?.name, value: a?.name, id: a?._id}])
            })
            dispatch({type: 'ACCESSOPTION', payload: res?.uacList?.result})
        }))
    }, []);

    const getValue = (list, value) => {
        return list.find(e => e.id === value)
    }
    const handleToggle = (id, status) => {
        setDelDetail({...delDetail, id: id, status: status, text: ""})
        setOpenStatus(true)
        validator?.current?.hideMessages()
    }

    const onKeyUpStatus = (e) => {
        if (e.key === "Enter") {
            deleteUser(e)
        }
    }
    return (
        <React.Fragment>

            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader
                        text={`${_AUD?.totalRecords || 0} ${_AUD?.totalRecords <= 1 ? "User" : "Users"} `}/>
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
                                        value={{value: _AUF?.status, label: _AUF?.label}}
                                        defaultValue={{value: _AUF?.status, label: _AUF?.label}}
                                        options={select_options}
                                        onChange={(e) => handle.changeStatus(e)}
                                        menuPlacement={'auto'}
                                        maxMenuHeight={90}
                                        closeMenuOnScroll={true}
                                    />
                                </div>
                            </div>
                            <div className={`u_filters u_filters-select-active`}>
                                <div className="u_form-group">
                                    <Select
                                        classNamePrefix="u_select"
                                        value={{value: _AUF?.uacStatus, label: _AUF?.uacLabel}}
                                        defaultValue={{value: _AUF?.uacStatus, label: _AUF?.uacLabel}}
                                        options={uac_select_options}
                                        onChange={(e) => handle.changeUacStatus(e)}
                                        menuPlacement={'auto'}
                                        maxMenuHeight={90}
                                        closeMenuOnScroll={true}
                                    />
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_employee-list-section">
                            <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                <table>
                                    <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Name</th>
                                        <th>Email</th>
                                        {_UR?.settings?.modules?.accessLevel?.action?.read?.value &&
                                        <th>Access Level</th>}
                                        {_UR?.settings?.modules?.accessLevel?.action?.read?.value &&
                                        <th>Support Agent</th>}
                                        <th>Status</th>
                                        <th>Action By</th>
                                        <th>IP Address</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {loading ? <TSkeleton col={7}/> : _AUD?.organizations?.length !== 0 && _AUD?.organizations?.map((user, i) => {
                                        return (
                                            <tr key={user?._id}>
                                                <td>{user?.firstName} {user?.lastName} {user?.isSuperAdmin &&
                                                <span className="u_admin-label u_ml-10">Super Admin</span>}</td>
                                                <td className="u_text-l">{user?.email} </td>
                                                {_UR?.settings?.modules?.accessLevel?.action?.read?.value &&
                                                <td className="u_status-edit">
                                                    <Select options={accessOption}
                                                            placeholder={`${user?.isSuperAdmin ? "Superadmin" : "Unassigned"}`}
                                                            value={getValue(accessOption, user?.role)}
                                                            onChange={(e) => handle.edit(e, user)}
                                                            menuPlacement={'auto'}
                                                            maxMenuHeight={140}
                                                            menuPosition="fixed"
                                                            isDisabled={!_UR?.settings?.modules?.adminUser?.action?.update?.value || user?.isSuperAdmin}
                                                            closeMenuOnScroll={() => true}
                                                    >
                                                    </Select></td>}
                                                {_UR?.settings?.modules?.accessLevel?.action?.read?.value &&
                                                <td className="u_status-edit">
                                                    {/* Owner can set their role ONCE (provisions their portal account),
                                                        then the row locks — no switching or clearing (backend enforces too). */}
                                                    <Select options={support_role_options}
                                                            placeholder={"Unassigned"}
                                                            value={getValue(support_role_options, user?.supportRole) || null}
                                                            onChange={(e) => handle.editSupportRole(e, user)}
                                                            isClearable={!user?.isSuperAdmin}
                                                            menuPlacement={'auto'}
                                                            maxMenuHeight={140}
                                                            menuPosition="fixed"
                                                            isDisabled={!_UR?.settings?.modules?.adminUser?.action?.update?.value || (user?.isSuperAdmin && !!user?.supportRole)}
                                                            closeMenuOnScroll={() => true}
                                                    >
                                                    </Select></td>}
                                                <td className="u_toggle_disable">
                                                    {/* Status mirrors admin-org membership; managed via the org user
                                                        flow, not from here. Toggle rendered read-only. */}
                                                    {!user?.isSuperAdmin && <UToggleSwitch id={user?._id}
                                                                                           disabled={true}
                                                                                           checked={user?.isEnabled}
                                                                                           onChange={() => {}}
                                                    />}
                                                </td>

                                                <td className="u_last-modify">
                                                    <p>{user?.updatedByfirstName} {user?.updatedBylastName}</p>
                                                    <span>{moment(user?.updatedAt).format('MMM DD YYYY hh:mm:ss A')}</span>
                                                </td>
                                                <td className="u_last-modify">
                                                    <span>{user?.ipAddress}</span>
                                                </td>
                                            </tr>
                                        )
                                    })
                                    }
                                    </tbody>
                                </table>
                            </div>
                            {
                                openStatus && <ConfirmationModal
                                    open={openStatus}
                                    header={`${delDetail?.status ? "Inactive" : "Active"} Admin User`}
                                    close={() => setOpenStatus(false)}
                                    conMsg={<p className="u_t-center u_mb-15">Type <span
                                        style={{color: 'red'}}>{delDetail?.status ? "INACTIVE" : "ACTIVE"}</span> to
                                        continue</p>}
                                    description={`Are You Sure Want To  ${delDetail?.status ? "Inactive" : "Active"}  ?`}
                                    icon={
                                        <span className="u_icon u_red-bgicon u_m-auto">
                                            <Icon.QuestionMark fill={COLOR.u_red} size={40}/>
                                        </span>
                                    }
                                    input={<UInput
                                        hasError={validator?.current?.message("text", delDetail?.text, ['required', {in: [`${delDetail?.status ? 'INACTIVE' : 'ACTIVE'}`]}], {
                                            messages: {required: `Please Type ${delDetail?.status ? "INACTIVE" : "ACTIVE"}`}
                                        })}
                                        label={`Type Here...`} textarea asterisk>
                                        <input autoFocus={true} onKeyUp={onKeyUpStatus} value={delDetail?.text}
                                               onChange={(e) =>
                                                   setDelDetail({...delDetail, text: e.target.value})
                                               } autoComplete="off"
                                               name="text"
                                               placeholder=" " className="u_login-input"/>
                                    </UInput>}
                                    confirmationButton={<button className="u_btn u_btn__lightblue" onClick={deleteUser}

                                    >{`${delDetail?.status ? "Inactive" : "Active"}`}</button>}

                                />
                            }
                        </div>
                        {_AUD?.organizations?.length === 0 && <NoDataFound/>}
                    </UCustomScrollBar>
                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange}
                            pageCount={_AUD?.totalRecords}
                            page={_AUF?.currentPage} limit={_AUF?.limit}/>
            </div>
        </React.Fragment>
    );
};

export default AdminUser;
