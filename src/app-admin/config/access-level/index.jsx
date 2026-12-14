import React, {useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import {deleteUac, getUacList} from "../../../store/action/setting";
import Pagination from 'ubs-framework/v2/common/UPagination';
import SubHeader from "../../../common/components/sub-header";
import UPopup from "ubs-framework/v2/UPopup";
import moment from 'moment';
import Select, {components} from "react-select";
import * as Icon from 'ubs-icons';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import {COLOR, LIMIT, PAGINATION} from "../../../common/constant";
import AddAccessLevelList from "./addaccess";
import ConfirmationModal from "../../../common/components/UPopup/ConfirmationModal";
import UInput from "ubs-framework/v2/UInput";
import Validator from "simple-react-validator";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import {notificationToast} from "ubs-framework/v2/common/function";
import NoDataFound from "ubs-framework/v2/no-data-found";
import TaskFormSkeleton from "../../../common/components/skeleton/taskFormSkeleton";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
const AccessLevel = () => {
    const dispatch = useDispatch()
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const _S_AL = useUAC("settings", "accessLevel")
    const searchRef = useRef(null)
    const _UD = useSelector(e => e.auth.uacData)
    const _ULF = useSelector(e => e.auth.uacDataFilter)

    const [openModal, setOpenModal] = useState(false);
    const [openDelete, setOpenDelete] = useState(false);
    const [deleteText, setDeleteText] = useState("");
    const [deleteId, setDeleteId] = useState({_id: "", name: ""});
    const [edit, setEdit] = useState({
        id: ""
    });
    const [searchByFilters, setSearchByFilters] = useState([
        {value: 'name', label: `Search Name For`, action: "name"}])
    const [searchByFiltersValue, setSearchByFiltersValue] = useState('')
    const [allValues, setAllValues] = useState({
        search: "",
        action: "",
        currentPage: "",
        limit: ""
    })
    const [uacList, setUacList] = useState([]);
    const [loading, setLoading] = useState(true);
    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        setLoading(true);
        dispatch({type: "UACLISTDATA", payload: {limit: data?.limit, currentPage: data?.currentPage}})
    }
    const ApiHeader = () => {
        const params = {
            "limit": _ULF?.limit,
            "currentPage": _ULF?.currentPage
        }
        if (_ULF?.action) {
            params["search"] = _ULF?.search;
            params["action"] = _ULF?.action;
        }
        dispatch(getUacList(params, res => {
            if (res?.statusCode === 200) {
                setLoading(false);
            }
        }))
    }
    useEffect(() => {
        ApiHeader()
    }, [_ULF])

    useEffect(() => {
        let search = searchByFilters?.find(_ => _.action === _ULF?.action)
        if (search) {
            search.searchValue = _ULF?.search
            setSearchByFiltersValue(search)
        }
    }, [_ULF.action])

    const searchByFiltersChange = (value) => {
        if (!value) searchRef?.current?.focus();
        setAllValues({...allValues, search: value});
        let arr = [...searchByFilters];
        arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
        setSearchByFilters(arr);
    }
    const searchByFiltersChangeFilter = (value) => {
        setLoading(true);
        setSearchByFiltersValue(value?.searchValue ? value : '')
        const data = {
            action: !value ? "" : value.action,
            search: !value ? "" : value.searchValue,
            limit: PAGINATION?.LIMIT,
            currentPage: PAGINATION?.CURRENT_PAGE,
        }
        if (!value) dispatch({type: "UACLISTDATA", payload: data})
        if (value?.searchValue?.length >= LIMIT.SEARCH_CHARACTER) {
            let arr = [...searchByFilters];
            arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
            setSearchByFilters(arr);
            dispatch({type: "UACLISTDATA", payload: data});
        }
    }
    const deleteAccessList = () => {
        if (validator?.current?.allValid()) {
            dispatch(deleteUac({id: deleteId?._id}, res => {
                if (res?.statusCode === 200) {
                    notificationToast("success", "Deleted", "Successfully deleted")
                    setOpenDelete(false)
                    dispatch({
                        type: "UACLISTDATA",
                        payload: {
                            limit: _ULF?.limit,
                            currentPage: (_UD?.uacList?.length === 1 && _ULF?.currentPage > 1) ? _ULF?.currentPage - 1 : _ULF?.currentPage
                        }
                    })
                }
            }))
        } else {
            validator?.current?.showMessages()
        }
    }
    const editAccess = (e) => {
        setEdit({id: e, search: _ULF?.search, action: _ULF?.action})
        setOpenModal(true)
    }
    const onKeyUp = (e) => {
        if (e.key === "Enter") {
            deleteAccessList()
        }
    }
    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader
                        text={`${_UD?.totalRecords || 0} Access Level`}/>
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
                            {_S_AL?.create &&
                            <span className="u_add-btn u_flex u_cp u_ml-10" onClick={() => {
                                setOpenModal(true)
                                setEdit({id: ""})
                            }}>
                                <Icon.Plus className="u_m-auto" size={16} fill={COLOR.u_white}/></span>}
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
                                        <th>Action By</th>
                                        <th>IP Address</th>
                                        {( _S_AL?.update || _S_AL?.delete ) &&
                                        <th>Action</th>}
                                    </tr>
                                    </thead>
                                    <tbody>

                                    {loading ? <TSkeleton col={4}/> : _UD?.uacList?.length !== 0 && _UD?.uacList?.map((data, i) => {
                                        return (<tr key={i}>
                                            <td>{data?.name}</td>
                                            <td className="u_last-modify">
                                                <p>{data?.supperUser?.firstName || "-"} {data?.supperUser?.lastName}</p>
                                                <span>{moment(data?.updatedAt).format('MMM DD YYYY hh:mm:ss A')}</span>
                                            </td>
                                            <td className="u_last-modify">
                                                <span>{data?.ipAddress || "-"}</span>
                                            </td>
                                            {( _S_AL?.update || _S_AL?.delete ) &&
                                            <td>
                                                <div className="u_table-resource-action">
                                                    <div className="u_cp u_table-resource-menu">
                                                        <span className="u_more-menu-icon">
                                                            <Icon.HorizontalMenu size={20} fill={COLOR.u_icon_bg}/>
                                                        </span>
                                                    </div>

                                                    <div className="u_table-resource-buttons">
                                                        {_S_AL?.update &&
                                                        <UPopup params={{className: "u_tooltip"}}
                                                                desc={<span>Edit Access Level</span>}>
                                                            <span className="u_icon-rollover u_cp u_ml-5"
                                                                  onClick={() => {
                                                                      editAccess(data?._id)
                                                                  }}><Icon.Edit size={16} fill={COLOR.u_blue}/>
                                                            </span>
                                                        </UPopup>}
                                                        {_S_AL?.delete &&
                                                        <UPopup params={{className: "u_tooltip"}}
                                                                desc={<span>Delete Access Level</span>}>
                                                            <span className="u_icon-rollover u_cp u_ml-5"
                                                                  onClick={() => {
                                                                      setOpenDelete(true)
                                                                      setDeleteId({
                                                                          _id: data?._id,
                                                                          name: data?.name
                                                                      })
                                                                      validator?.current?.hideMessages()
                                                                      setDeleteText("")
                                                                  }}><Icon.Delete size={16} fill={COLOR.u_blue}/>
                                                            </span>
                                                        </UPopup>}

                                                    </div>
                                                </div>
                                            </td>}
                                        </tr>)
                                    })}
                                    </tbody>
                                </table>
                                {_UD?.statusCode !== 200 && <TaskFormSkeleton/>}
                            </div>
                        </div>
                        {_UD?.uacList?.length === 0 && <NoDataFound/>}
                    </UCustomScrollBar>
                    {
                        openModal &&
                        <AddAccessLevelList id={edit?.id} data={edit} openModal={openModal} onClose={() => {
                            setOpenModal(false)
                        }}/>
                    }
                    {
                        openDelete && <ConfirmationModal
                            open={openDelete}
                            header={`Delete Access`}
                            close={() => setOpenDelete(false)}
                            description={<p>Are you sure want to Delete the <span
                                style={{color: "black"}}>{deleteId?.name}</span> Access-level?</p>}
                            conMsg={<p className="u_t-center u_mb-15">Type <span style={{color: "red"}}>DELETE</span> to
                                continue</p>}
                            icon={
                                <span className="u_icon u_red-bgicon u_m-auto">
                                    <Icon.Delete fill={COLOR.u_red} size={30}/>
                                </span>
                            }
                            input={<UInput
                                hasError={validator?.current?.message("text", deleteText, ['required', {in: [`DELETE`]}], {
                                    messages: {required: `Please Type DELETE`}
                                })}
                                label={`Type here`} textarea asterisk>
                                <input autoFocus={true} onKeyUp={onKeyUp} value={deleteText} onChange={(e) =>
                                    setDeleteText(e.target.value)
                                } autoComplete="off"
                                       name="deleteText"
                                       placeholder=" " className="u_login-input"/>
                            </UInput>}

                            confirmationButton={<button className="u_btn u_btn__lightblue"
                                                        onClick={deleteAccessList}>Delete</button>}
                        />
                    }
                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange}
                            pageCount={_UD?.totalRecords}
                            page={_ULF?.currentPage}
                            limit={_ULF?.limit}/>
            </div>
        </React.Fragment>
    );
};

export default AccessLevel;
