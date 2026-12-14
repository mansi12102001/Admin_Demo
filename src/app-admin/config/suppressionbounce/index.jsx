import React, {useEffect, useRef, useState} from 'react';
import SubHeader from "../../../common/components/sub-header";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import {useDispatch, useSelector} from "react-redux";
import {addAlert, deleteAlert, DeleteEmail, getBounceAlert} from "../../../store/action/bounce";
import moment from 'moment';
import {COLOR, LIMIT, PAGINATION} from "../../../common/constant";
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from 'ubs-icons';
import Pagination from 'ubs-framework/v2/common/UPagination';
import NoDataFound from "ubs-framework/v2/no-data-found";
import SideModal from "../../../common/components/side-modal";
import ConfirmationModal from "../../../common/components/UPopup/ConfirmationModal";
import UInput from "ubs-framework/v2/UInput";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {notificationToast} from "ubs-framework/v2/common/function";
import Select, {components} from "react-select";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
const SuppressionBounce = (props) => {
    const dispatch = useDispatch()
    const searchRef = useRef(null)

    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    const _S_SB = useUAC("settings", "suppressionBounce")
    const _BD = useSelector((e) => e.auth.bounceData)
    const _BDF = useSelector((e) => e.auth.bounceDataFilter)

    const [searchByFilters, setSearchByFilters] = useState([
        {value: 'email', label: `Search Email For`, action: "email"},
        {value: 'reason', label: `Search Reason For`, action: "reason"},
    ])

    const [allValues, setAllValues] = useState({
        search: "",
        action: "",
        currentPage: "",
        limit: ""
    })
    const [idList, setIdList] = useState([])
    const [searchByFiltersValue, setSearchByFiltersValue] = useState('')
    const [isDeleteButtonDisabled, setDeleteButtonDisabled] = useState(false);
    const [deleteEmail, setDeleteEmail] = useState({
        open: false,
        email: ''
    })
    const [isCheckboxChecked, setIsCheckboxChecked] = useState(false);
    const [selectAll, setSelectAll] = useState(false)
    const [create, setCreate] = useState({
        open: false,
        email: "",
        error: ""
    });
    const [deleteBounce, setDeleteBounce] = useState({
        open: false,
        email: ''
    });
    const [loader, setLoader] = useState(false);

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        dispatch({type: "BOUNCEALERT_DATA", payload: {limit: data?.limit, currentPage: data?.currentPage}})
    }
    const apiHeader = () => {
        setLoader(true)
        const params = {
            "limit": _BDF?.limit,
            "currentPage": _BDF?.currentPage
        }
        if (_BDF?.action) {
            params['action'] = _BDF?.action
            params['search'] = _BDF?.search
        }
        dispatch(getBounceAlert(params, res => {
            if(res?.statusCode === 200){
                setLoader(false)
            }
        }))
    }

    useEffect(() => {
        apiHeader()
    }, [_BDF]);
    const DeleteBounce = (email) => {
        setDeleteBounce({open: true, email: email})
    }
    const DeleteEmailadress = (email) => {
        setDeleteEmail({open: true, email: email})
    }
    const submitCreate = () => {
        setDeleteButtonDisabled(true);
        if (validator?.current?.allValid()) {
            dispatch(addAlert({email: create?.email}, (res) => {
                if (res?.statusCode === 200) {
                    apiHeader();
                    setDeleteButtonDisabled(false);
                    setCreate({open: false});
                    notificationToast("success", "Created", "Bounce alert created successfully.");
                } else if (res?.statusCode === 400) {
                    setCreate({...create, error: res?.message});
                    setDeleteButtonDisabled(false);
                }
            }));
        } else {
            validator?.current?.showMessages();
            setDeleteButtonDisabled(false);
        }
    };
    const deleteSubmit = () => {
        setDeleteButtonDisabled(true);
        dispatch(deleteAlert({email: deleteBounce?.email}, res => {
            if (res?.statusCode === 200) {
                apiHeader();
                setDeleteButtonDisabled(false);
                setDeleteBounce({open: false});
                notificationToast("success", "Deleted", "Bounce alert deleted successfully.");
                dispatch({
                    type: "BOUNCEALERT_DATA",
                    payload: {
                        limit: _BDF?.limit,
                        currentPage: (_BD?.bounceList?.length === 1 && _BDF?.currentPage > 1) ? _BDF?.currentPage - 1 : _BDF?.currentPage
                    }
                });
            }else if (res?.statusCode === 400) {
                setCreate({...create, error: res?.message});
                notificationToast("warning", "Deleted", "Error - 400 : Only valid emails can be deleted.");
                setDeleteButtonDisabled(false);
                setDeleteBounce({open: false});

            }
        }));
    };
    const deleteEmailDetail = () => {
        setDeleteButtonDisabled(true);
        if (idList.length > 1) {
            setDeleteEmail({open: true, email: 'all selected emails'});
        } else {
            setDeleteEmail({open: true, email: idList[0]});
        }
        dispatch(DeleteEmail({email: deleteEmail?.email}, res => {
            if (res?.statusCode === 200) {
                apiHeader();
                setDeleteButtonDisabled(false);
                setDeleteEmail({open: false});
                setIsCheckboxChecked(false);
                const updatedIdList = idList.filter((email) => email === deleteEmail?.email);
                setIdList(updatedIdList);
                notificationToast(
                    "Success",
                    "Deleted", `Success: ${res?.result?.success || 0}, Failed: ${res?.result?.failed || 0}, totalRequests: ${res?.result?.totalRequests || 0} - Successfully`
                );
            } else if (res?.statusCode === 400) {
                setCreate({...create, error: res?.message});
                setDeleteEmail({open: false});
                setDeleteButtonDisabled(false);
                notificationToast("warning", "Deleted", `Success: ${res?.result?.success || 0}, Failed: ${res?.result?.failed || 0}, totalRequests: ${res?.result?.totalRequests || 0} - Successfully`);
            }
        }));
    };

    useEffect(() => {
        let search = searchByFilters?.find(_ => _.action === _BDF?.action)
        if (search) {
            search.searchValue = _BDF?.search
            setSearchByFiltersValue(search)
        }
    }, [_BDF.action])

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
        if (!value) dispatch({type: "BOUNCEALERT_DATA", payload: data})
        if (value?.searchValue?.length >= LIMIT.SEARCH_CHARACTER) {
            let arr = [...searchByFilters];
            arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
            setSearchByFilters(arr);
            dispatch({type: "BOUNCEALERT_DATA", payload: data})
        }
    }

    const handle = {
        select: (e, data) => {
            let updatedList = JSON.parse(JSON.stringify(idList));

            if (e.target.checked) {
                updatedList.push(data); // Push the email directly, not an object with EmailAddress property
            } else {
                updatedList = updatedList.filter((item) => item !== data);
            }

            setSelectAll(_BD?.bounceList.length === updatedList.length);
            setIdList(updatedList);
            setIsCheckboxChecked(updatedList.length > 0);
        },

        selectAll: (e) => {
            const checked = e.target.checked;
            const updatedList = checked ? _BD?.bounceList.map(obj => obj.EmailAddress) : [];
            setSelectAll(checked);
            setIsCheckboxChecked(checked);
            setIdList(updatedList);
        },
    };

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader
                        text={`${_BD?.totalRecords || 0} Suppression Bounce`}/>
                    <div className="u_header-filters-list u_filters-search">
                        <div className="u_form-group u_flex u_align-center u_content-end">
                            <div className="u_header-filters-list u_filters-search">
                                <div className="u_form-group u_flex u_align-center u_content-end">
                                    {idList.length > 0 && (
                                        <div className="u_mr-10">
                                            <button className={`u_btn u_btn__smallBtn u_btn__blue`}
                                                    onClick={() => DeleteEmailadress(idList)}>
                                                Delete Email
                                            </button>
                                        </div>
                                    )}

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
                            {1 && _S_SB?.create &&
                            <span className="u_add-btn u_flex u_cp u_ml-10" onClick={() => {
                                setCreate({open: true, email: ""}) , validator?.current?.hideMessages()
                            }}>
                                <Icon.Plus className="u_m-auto" size={16} fill={COLOR.u_white}/></span>}
                        </div>
                    </div>
                </div>
                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_employee-list-section">
                            <div
                                className="u_table-resource u_table-resource-nowrap u_table-early-out u_table-resource-hover">
                                <table>
                                    <thead className='u_table-resource-header'>
                                    <tr>
                                        <th>
                                            { _S_SB?.delete ?<div className='' style={{width: '5%'}}>
                                                <UCheckBox
                                                    id="checkbox_checked"
                                                    label='Email'
                                                    checked={selectAll}
                                                    onChange={(e) => handle.selectAll(e)}
                                                />
                                            </div> : <div>Email</div> }
                                        </th>
                                        <th>Reason</th>
                                        <th>Created On</th>
                                        {_S_SB?.delete && <th>Action</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {loader ? <TSkeleton col={4}/>  :
                                    _BD?.bounceList?.length !== 0 &&
                                    _BD?.bounceList?.map((list, i) => {
                                        const isSelected = idList.includes(list?.EmailAddress);
                                        return (
                                            <tr key={i}>
                                                <td className="u_text-l u_flex u_align-center">
                                                    {_S_SB?.delete && <UCheckBox
                                                        id={list?.EmailAddress}
                                                        label=""
                                                        checked={isSelected}
                                                        onChange={(e) => handle.select(e, list?.EmailAddress)}
                                                    />}
                                                    {list?.EmailAddress}
                                                </td>
                                                <td>{list?.Reason}</td>
                                                <td>
                                                    <span>{moment(list?.LastUpdateTime).format('MMM DD YYYY hh:mm:ss A')}</span>
                                                </td>
                                                {_S_SB?.delete && <td>
                                                    <div className="u_table-resource-action">
                                                        <div className="u_cp u_table-resource-menu">
                                                             <span className="u_more-menu-icon">
                                                                 <Icon.HorizontalMenu size={20} fill={COLOR.u_icon_bg}/>
                                                             </span>
                                                        </div>

                                                        <div className="u_table-resource-buttons">
                                                            {!isSelected && (
                                                                <UPopup params={{className: "u_tooltip"}}
                                                                        desc={<span>Delete</span>}>
                                                                 <span
                                                                     className="u_icon-rollover u_cp u_ml-5"
                                                                     onClick={() => {
                                                                         DeleteBounce(list?.EmailAddress);
                                                                     }}
                                                                 >
                                                                     <Icon.Delete size={16} fill={COLOR.u_blue}/>
                                                                 </span>
                                                                </UPopup>
                                                            )}
                                                        </div>

                                                    </div>
                                                </td>}
                                            </tr>
                                        );
                                    })}

                                    </tbody>
                                </table>
                            </div>
                        </div>
                        {_BD?.bounceList?.length === 0 && <NoDataFound/>}
                    </UCustomScrollBar>
                    {create?.open &&
                    <SideModal
                        open={create?.open} name={'Add Email In Suppression'}
                        onClose={() => setCreate({open: false})}
                        maxWidth={500}
                        footer={
                            <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                                <div className="u_col-3">
                                    <button className={`u_btn u_btn__smallBtn u_btn__white`}
                                            onClick={() => setCreate({open: false, email: ""})}>Cancel
                                    </button>
                                </div>
                                <div className="u_col-3">
                                    <button
                                        className={`u_btn u_btn__smallBtn u_btn__blue`}
                                        onClick={submitCreate} disabled={isDeleteButtonDisabled}
                                    >{isDeleteButtonDisabled ? 'Save' : 'Save'}
                                    </button>
                                </div>
                            </div>}>
                        <div className="u_p-20">
                            {create?.error && <p className="u_pb-10 u_error">{create?.error}</p>}
                            <UInput label="Email"
                                    hasError={validator?.current?.message("email", create.email, "required|email")}>
                                <input onChange={(e) => setCreate({...create, email: e.target.value, error: ""})}
                                       value={create?.email}
                                       name='email'
                                       placeholder=" " className="u_login-input"/>
                            </UInput>
                        </div>
                    </SideModal>
                    }
                    {deleteBounce?.open &&
                    <ConfirmationModal open={deleteBounce?.open} header='Delete Suppression Bounce'
                                       close={() => setDeleteBounce({open: false})}
                                       icon={<span className="u_icon u_red-bgicon u_m-auto">
                                           <Icon.Delete fill={COLOR.u_red} size={30}/></span>}
                                       description={`Are you sure want to delete the`}
                                       name={deleteBounce?.email}
                                       confirmationButton={<>
                                       <button className={"u_btn u_btn__lightblue" + (isDeleteButtonDisabled ? ' b_full_height' : '')}
                                                                   disabled={isDeleteButtonDisabled}
                                                                   onClick={deleteSubmit}>{!isDeleteButtonDisabled ? 'Delete' : 
                                                                   <div className={"u_btn-loader"} ><Icon.Preloader size={46} color1="#FFFFFF" color2="#FFFFFF"/>
                                                                   </div>}</button>
                                        </>}
                    />}

                    {deleteEmail?.open &&
                    <ConfirmationModal
                        open={deleteEmail?.open}
                        header='Delete Email'
                        close={() => setDeleteEmail({open: false})}
                        icon={<span className="u_icon u_red-bgicon u_m-auto"><Icon.Delete fill={COLOR.u_red} size={30}/></span>}
                        description={
                            idList.length > 1
                                ?
                                <p>Are you sure you want to delete the selected <strong>{idList.length}</strong> emails?
                                </p> : idList.length === 1 ?
                                <p>Are you sure you want to delete the email <strong>{idList[0]}</strong>?
                                </p> : 'No email selected.'
                        }
                        confirmationButton={
                            <button className="u_btn u_btn__lightblue" disabled={isDeleteButtonDisabled}
                                    onClick={deleteEmailDetail}>
                                {isDeleteButtonDisabled ? 'Delete' : 'Delete'}
                            </button>
                        }
                    />}

                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange}
                            pageCount={_BD?.totalRecords}
                            page={_BDF?.currentPage}
                            limit={_BDF?.limit}/>

            </div>
        </React.Fragment>
    );
};

export default SuppressionBounce;
