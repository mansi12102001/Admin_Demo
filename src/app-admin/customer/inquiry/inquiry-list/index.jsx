import React, {useEffect, useRef, useState} from 'react';
import Header from "../../../../common/components/header";
import SubHeader from "../../../../common/components/sub-header";
import {useDispatch, useSelector} from "react-redux";
import {deleteInquiryData, editInquiry, getInquieryDetail} from "../../../../store/action/services";
import moment from 'moment';
import {COLOR, FIELDS, FORMAT, INQUIRY, LIMIT, PAGINATION} from "../../../../common/constant";
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from 'ubs-icons';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import Pagination from 'ubs-framework/v2/common/UPagination';
import NoDataFound from "ubs-framework/v2/no-data-found";
import Select, {components} from "react-select";
import CreateNewInquiry from "../add new inquiry sidemodal";
import ConfirmationModal from "../../../../common/components/UPopup/ConfirmationModal";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import UInput from "ubs-framework/v2/UInput";
import {createOrganization} from "../../../../store/action/organization";
import {affiliateData} from "../../../../store/action/affiliate";
import {notificationToast} from "ubs-framework/v2/common/function";
import useUAlert from "ubs-framework/v2/UAlert";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import AsyncEmployeeSelect from "../../../../common/components/async-employee-select";
import AsyncPartnerSelect from "../../../../common/components/async-partner-select";
import {loadMasterFieldsList} from "../../../../store/action/master-fields";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import {useHistory, useParams} from "react-router-dom";

const InquiryDetailList = () => {
    const alert = useUAlert()
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const history = useHistory();
    const {orgId} = useParams()

    const dispatch = useDispatch()
    const searchRef = useRef(null)
    const _I_IL = useUAC("companyInquiry", "inquiryList")
    const _I_CL = useUAC("companyInquiry", "createOrganization")
    const _IL = useSelector(e => e.auth.inquiryData)
    const _IF = useSelector(e => e.auth.inquiryFilter)
    const _OF = useSelector(e => e.auth.orgFilter)
    const _MF = useSelector((e) => e.auth.masterFieldsSetting.masterFieldsList);
    const industry = _MF?.filter(i => i.type === 1) || [];
    const businessCategories = _MF?.filter(i => i.type === 2) || [];
    const companyClassification = _MF?.filter(i => i.type === 3) || [];
    const businessModel = _MF?.filter(i => i.type === 4) || [];

    const [loading, setLoading] = useState(true)
    const [orgDetail, setOrgDetail] = useState({
        open: false,
        _id: "",
        accountManager: null,
        salesManager: null,
        partner: null,
        name: "",
        isPaid: null,
        startAt: ""
    })

    const [openModal, setOpenModal] = useState({open: false, data: null});
    const [searchByFilters, setSearchByFilters] = useState([
        {value: 'email', label: `Search Email For`, action: "email"},
        {value: 'company', label: `Search company For`, action: "company"},
        {value: 'name ', label: `Search name For`, action: "name"},
        {value: 'phone', label: `Search phone For`, action: "phone"},
        {value: 'industryType', label: `Search Industry Field For`, action: "industryType"}
    ])
    const [searchByFiltersValue, setSearchByFiltersValue] = useState('')
    const [allValues, setAllValues] = useState({
        search: "",
        action: "",
        currentPage: "",
        limit: ""
    })

    const isPaidOptions = [
        {value: true, label: 'Paid'},
        {value: false, label: 'Un paid'},
    ];

    const handle = {
        change: (e, name) => {
            if (name === 'list') dispatch({type: "INQUIRYDATE", payload: {status: e.value, label: e.label, limit: PAGINATION?.LIMIT, currentPage: PAGINATION?.CURRENT_PAGE,}})
            else if (name === 'referral') dispatch({
                type: "INQUIRYDATE",
                payload: {referral: e.value, referralLabel: e.label, limit: PAGINATION?.LIMIT, currentPage: PAGINATION?.CURRENT_PAGE,}
            })
        },
        partner: (e) => {
            dispatch({
                type: "INQUIRYDATE",
                payload: {partnerFilter: e || null, partner: e?.value || "", limit: PAGINATION?.LIMIT, currentPage: PAGINATION?.CURRENT_PAGE}
            })
        },
        edit: (e1, orgId) => {
            dispatch(editInquiry({update: e1?.value ? e1.value : e1, orgId: orgId}, res => {
                if (res?.statusCode === 200) {
                    ApiHeader()
                }
            }))
        },
        openCreatePopup: (_id, name, inquiry) => {
            validator?.current?.hideMessages()
            setOrgDetail({open: true, _id: _id, name: name, partner: null})
            // Pre-select the partner from the inquiry's referral code (affiliateList searches the referralCode field)
            const code = (inquiry?.referral || inquiry?.affiliatecode || '').trim()
            if (code) {
                dispatch(affiliateData({search: code, limit: 20, currentPage: 1}, res => {
                    const partner = (res?.result || []).find(p => p?.referralCode === code)
                    if (partner) {
                        setOrgDetail(prev => ({
                            ...prev,
                            partner: {
                                value: partner._id,
                                _id: partner._id,
                                label: `${partner?.firstName || ''} ${partner?.lastName || ''}${partner?.companyName ? ` (${partner.companyName})` : ''}`.trim()
                            }
                        }))
                    }
                }))
            }
        },
        remove: (data) => {
            alert.show({
                title: `Delete Inquiry`,
                description: `<span class="u_semilarge-font">Would you like to delete the inquiry <b>${data?.companyName}</b>?</span>`,
                icon: <span className="u_icon u_m-auto"><Icon.Delete fill="#FF6961" size={30}/></span>,
                onSubmit: () => {
                    dispatch(deleteInquiryData({orgId: data?._id}, res => {
                        if (res?.statusCode === 200) {
                            notificationToast("success", "Delete", "Delete Inquiry successfully");
                            dispatch({
                                type: "INQUIRYDATE",
                                payload: {
                                    limit: _IF?.limit,
                                    currentPage: (_IL?.inquiryList?.length === 1 && _IF?.currentPage > 1) ? _IF?.currentPage - 1 : _IF?.currentPage
                                }
                            })
                        }
                    }))
                }
            })
        },
    }

    const createOrg = () => {
        if (validator?.current?.allValid()) {
            let payload = {
                _id: orgDetail?._id,
                accountManager: orgDetail.accountManager?.value || null,
                salesManager: orgDetail.salesManager?.value || null,
                isPaid: orgDetail.isPaid?.value,
                industry: orgDetail.industry?.value || null,
                businessCategory: orgDetail.businessCategory?.value || null,
                companyClassification: orgDetail.companyClassification?.value || null,
                businessModel: orgDetail.businessModel?.value || null,
                startAt: orgDetail.startAt ? new Date(orgDetail.startAt).getTime() : "",
                referralAffiliate: orgDetail.partner?.value || null,
            }
            dispatch(createOrganization(payload, res => {

                if (res?.statusCode === 200) {
                    notificationToast("success", "Created", "Organization Created Successfully!")
                    setOrgDetail({...orgDetail, open: false})
                    history?.push(`/customer/${res?.result?.orgId}/org-plan`);
                }
                if (res?.statusCode === 400) {
                    alert.show({title: 'Something went wrong.', description: res?.message})
                }
            }))
        } else {
            validator?.current?.showMessages()
        }
    }

    const ApiHeader = () => {
        const params = {
            "limit": _IF?.limit,
            "currentPage": _IF?.currentPage,
            referral: _IF?.referral
        }
        if (_IF?.action) {
            params['search'] = _IF.search
            params['action'] = _IF.action
            params.status = _IF?.status
        } else if (_IF?.status) {
            params.status = _IF?.status
        }
        if (_IF?.partner) params.partner = _IF.partner
        dispatch(getInquieryDetail(params, res => {
            if (res?.statusCode === 200) {
                setLoading(false)
            }
        }))
    }
    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        dispatch({type: "INQUIRYDATE", payload: {limit: data?.limit, currentPage: data?.currentPage}})
    }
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
            limit: _IF?.limit || PAGINATION?.LIMIT,
            currentPage: PAGINATION?.CURRENT_PAGE
        }
        if (!value) dispatch({type: "INQUIRYDATE", payload: data})
        if (value?.searchValue?.length >= LIMIT.SEARCH_CHARACTER) {
            let arr = [...searchByFilters];
            arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
            setSearchByFilters(arr);
            dispatch({type: "INQUIRYDATE", payload: data})
        }
    }

    const handleAddInquiry = () => {
        setAllValues(prev => ({ ...prev, search: "" }));
        setSearchByFiltersValue("");
        dispatch({
            type: "INQUIRYDATE",
            payload: {
                ..._IF,
                search: "",
                action: "",
                currentPage: PAGINATION?.CURRENT_PAGE
            }
        });
        setOpenModal({ open: true, data: null });
    };

    useEffect(() => {
        ApiHeader();
    }, [_IF]);
    useEffect(() => {
        let search = searchByFilters?.find(_ => _.action === _IF?.action)
        if (search) {
            search.searchValue = _IF?.search
            setSearchByFiltersValue(search)
        }
    }, [_IF.action])
    useEffect(() => {
        dispatch(loadMasterFieldsList(FIELDS.map(f => f.value)));
    }, [dispatch]);
    return (
        <React.Fragment>
            <Header text={"Inquiry List"}/>
            <div className="u_layout-list">
                <div className="u_header-filters">
                    <SubHeader text={`${_IL?.totalRecords || 0} Inquiry`}/>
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
                                    <Select classNamePrefix="u_select"
                                            name="referral"
                                            value={{value: _IF?.referral, label: _IF?.referralLabel}}
                                            options={INQUIRY?.referral}
                                            onChange={(e) => handle.change(e, 'referral')}
                                            menuPlacement={'auto'}
                                            maxMenuHeight={150}
                                    >
                                    </Select>
                                </div>
                            </div>

                            <div className={`u_filters ${_IF?.partner ? 'u_filters-select-active' : ''}`}>
                                <div className="u_form-group">
                                    <AsyncPartnerSelect
                                        value={_IF?.partnerFilter || null}
                                        onChange={(e) => handle.partner(e)}
                                        menuPosition="fixed"
                                        params={{placeholder: 'Partner'}}
                                    />
                                </div>
                            </div>

                            <div className={`u_filters u_filters-select-active`}>
                                <div className="u_form-group">
                                    <Select classNamePrefix="u_select"
                                            name="list"
                                            value={{value: _IF?.status, label: _IF?.label}}
                                            options={INQUIRY?.list}
                                            onChange={(e) => handle.change(e, 'list')}
                                            menuPlacement={'auto'}
                                            maxMenuHeight={150}
                                    >
                                    </Select>
                                </div>
                            </div>
                            {_I_IL?.create &&
                                <span className="u_add-btn u_flex u_cp u_ml-10" onClick={handleAddInquiry}>
                                    <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white}/>
                                </span>}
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
                                        <th>Company Name</th>
                                        <th>Referral Code</th>
                                        <th>Email</th>
                                        <th>Mobile Number</th>
                                        <th>Number of Employees</th>
                                        <th>Country</th>
                                        <th>Inquired On</th>
                                        <th>Status</th>
                                        <th>Status Updated By</th>
                                        {(_I_IL?.delete || _I_CL?.createorg || _I_IL?.update) && _IF?.status !== "deleted" &&
                                            <th>Action</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {_IL?.inquiryList?.length !== 0 && _IL?.inquiryList?.map((data, i) => {
                                        return (<tr key={i}>
                                            <td> {data?.firstName} {data?.lastName} </td>
                                            <td className="u_ws-initial">
                                                <div className="u_table-long-text">
                                                    {data?.companyName?.length >= 25 ? <UPopup
                                                        params={{className: "u_tooltip"}}
                                                        desc={
                                                            <span>{data?.companyName ? data?.companyName : "-"}</span>}
                                                    >
                                                        <span
                                                            className="u_one-line">{data?.companyName ? data?.companyName : "-"}</span>
                                                    </UPopup> : <>{data?.companyName ? data?.companyName : "-"}</>}
                                                </div>
                                            </td>
                                            <td>{data?.referral || "-"}</td>
                                            <td className="u_ws-initial u_text-l">
                                                <div className="u_table-long-text">
                                                    <UPopup
                                                        params={{className: "u_tooltip"}}
                                                        desc={<span>{data?.email}</span>}>
                                                        <span className="u_one-line">{data?.email}</span>
                                                    </UPopup>
                                                </div>
                                            </td>
                                            <td>{data?.phone.length ? data?.phone : "-"}</td>
                                            <td>{data?.numberOfEmp ? data?.numberOfEmp : "-"}</td>
                                            <td>{data?.country ? data?.country : "-"}</td>
                                            <td>{data?.inquiryOn ? <span>{moment(data?.inquiryOn).format(FORMAT?.DATE_TIME)}</span> : (<span>-</span>)}</td>
                                            {_IF?.status !== "deleted" ? (
                                                <td className="u_status-edit" style={{minWidth: '250px'}}>
                                                    <Select options={INQUIRY?.list.filter((e) => e.value !== "deleted")}
                                                            isDisabled={!_I_IL?.update}
                                                            value={{value: _IF?.status, label: _IF?.label}}
                                                            onChange={(e) => handle.edit(e, data?._id, data?.companyName)}
                                                            menuPlacement={'auto'}
                                                            maxMenuHeight={140}
                                                            menuPosition="fixed"
                                                    >
                                                    </Select>
                                                </td>) : (
                                                <td className="u_table-status"><span className="u_inactive-btn">Deleted</span></td>)}
                                            <td className="u_last-modify">
                                                <p>{data?.updatedByfirstName} {data?.updatedBylastName}</p> <span>{moment(data?.updatedAt).format(FORMAT?.DATE_TIME)}</span>
                                            </td>
                                            {_IF?.status !== "deleted" && (_I_IL?.delete || _I_CL?.createorg || _I_IL?.update  ) &&
                                                <td>
                                                    <div className="u_table-resource-action">
                                                        <div className="u_cp u_table-resource-menu">
                                                            <span className="u_more-menu-icon">
                                                                <Icon.HorizontalMenu size={20} fill={COLOR.u_icon_bg}/>
                                                            </span>
                                                        </div>

                                                        <div className="u_table-resource-buttons">
                                                            {_I_IL?.update && <UPopup params={{className: "u_tooltip"}} desc={<span>Edit</span>}>
                                                                <span className="u_icon-rollover u_cp u_ml-5" onClick={() => setOpenModal({open: true, data})}><Icon.Edit size={16}
                                                                                                                                                                          fill={COLOR.u_blue}/></span></UPopup>}
                                                            {_I_CL?.createorg &&
                                                                <UPopup params={{className: "u_tooltip"}} desc={<span>Create organization</span>}>
                                                                    <span onClick={() => handle.openCreatePopup(data?._id, data?.companyName, data)}
                                                                          className="u_icon-rollover u_cp u_ml-5"><Icon.Enterprise size={20} fill={COLOR.u_blue}/></span>
                                                                </UPopup>}
                                                            {_I_IL?.delete &&
                                                                <UPopup params={{className: "u_tooltip"}} desc={<span>Delete Company</span>}>
                                                                    <span onClick={() => handle.remove(data)}
                                                                          className="u_icon-rollover u_cp u_ml-5"><Icon.Delete size={16} fill={COLOR.u_blue}/></span>
                                                                </UPopup>}
                                                        </div>
                                                    </div>
                                                </td>}
                                        </tr>)
                                    })
                                    }
                                    {loading && <TSkeleton col={12}/>}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {_IL?.inquiryList?.length === 0 && <NoDataFound/>}
                    </UCustomScrollBar>
                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange} pageCount={_IL?.totalRecords} page={_IF?.currentPage} limit={_IF?.limit}/>
            </div>

            {openModal?.open && <CreateNewInquiry openModal={true} editData={openModal?.data} onClose={() => setOpenModal({open: false, data: null})}/>}
            {orgDetail?.open && <ConfirmationModal
                open={orgDetail?.open} close={() => setOrgDetail({...orgDetail, open: false})}
                header={'Create Organization'}
                description={'Are you sure want to create organization'}
                name={orgDetail?.name}
                icon={<span className="u_icon u_red-bgicon u_m-auto"><Icon.QuestionMark fill={COLOR.u_red} size={40}/></span>}
                confirmationButton={<button className="u_btn u_btn__lightblue" onClick={createOrg}>Create</button>}
                input={<React.Fragment>
                    <UInput asterisk label='Account Manager' className='mb-1' selectValue={orgDetail?.accountManager}
                            hasError={validator?.current.message('Account Manager', orgDetail?.accountManager, 'required')}>
                        <AsyncEmployeeSelect onChange={(e) => setOrgDetail({...orgDetail, accountManager: e})} value={orgDetail?.accountManager}/>
                    </UInput>
                    <UInput asterisk label='Sales Person' className='mb-1' selectValue={orgDetail?.salesManager}
                            hasError={validator?.current.message('Sales Person', orgDetail?.salesManager, 'required')}>
                        <AsyncEmployeeSelect onChange={(e) => setOrgDetail({...orgDetail, salesManager: e})} value={orgDetail?.salesManager}/>
                    </UInput>
                    <UInput label='Partner' className='mb-1' selectValue={orgDetail?.partner}>
                        <AsyncPartnerSelect onChange={(e) => setOrgDetail({...orgDetail, partner: e})} value={orgDetail?.partner}/>
                    </UInput>
                    <UInput
                        className={`mb-1 ${_OF?.isPaid === true || _OF?.isPaid === false ? 'u_filters-select-active' : ''}`}select
                        label={`Select Paid`} selectValue={orgDetail?.isPaid} textarea>
                        <Select classNamePrefix="u_select"
                                className="u_input-select-inner"
                                menuPlacement={'auto'}
                                name="isPaid"
                                maxMenuHeight={150}
                                value={orgDetail?.isPaid}
                                options={isPaidOptions}
                                onChange={(e) => setOrgDetail({...orgDetail, isPaid: e})}
                                isClearable={true}
                        >
                        </Select>
                    </UInput>
                    <UInput className='mb-1' select label={`Select Industry`} selectValue={orgDetail?.industry} textarea>
                        <Select
                            classNamePrefix="u_select"
                            className="u_input-select-inner"
                            menuPlacement={'auto'}
                            name="industry"
                            maxMenuHeight={150}
                            value={orgDetail?.industry}
                            options={industry}
                            onChange={(e) => setOrgDetail({...orgDetail, industry: e})}
                            isClearable={true}
                        />
                    </UInput>

                    <UInput className='mb-1' select label={`Select Business Category`} selectValue={orgDetail?.businessCategory} textarea>
                        <Select
                            classNamePrefix="u_select"
                            className="u_input-select-inner"
                            menuPlacement={'auto'}
                            name="businessCategory"
                            maxMenuHeight={150}
                            value={orgDetail?.businessCategory}
                            options={businessCategories}
                            onChange={(e) => setOrgDetail({...orgDetail, businessCategory: e})}
                            isClearable={true}
                        />
                    </UInput>
                    <UInput className='mb-1' select label={`Select Classification`} selectValue={orgDetail?.companyClassification} textarea>
                        <Select
                            classNamePrefix="u_select"
                            className="u_input-select-inner"
                            menuPlacement={'auto'}
                            name="companyClassification"
                            maxMenuHeight={150}
                            value={orgDetail?.companyClassification}
                            options={companyClassification}
                            onChange={(e) => setOrgDetail({...orgDetail, companyClassification: e})}
                            isClearable={true}
                        />
                    </UInput>

                    <UInput className='mb-1' select label={`Select Business Model`} selectValue={orgDetail?.businessModel} textarea>
                        <Select
                            classNamePrefix="u_select"
                            className="u_input-select-inner"
                            menuPlacement={'auto'}
                            name="businessModel"
                            maxMenuHeight={150}
                            value={orgDetail?.businessModel}
                            options={businessModel}
                            onChange={(e) => setOrgDetail({...orgDetail, businessModel: e})}
                            isClearable={true}
                        />
                    </UInput>
                    <UInput className='mb-1' select label={`Company Establishment Date`} selectValue={orgDetail?.startAt ? new Date(orgDetail?.startAt) : null} textarea asterisk
                            hasError={validator?.current.message('Company Establishment Date', orgDetail?.startAt, 'required')}>
                            <UDatePicker
                                showDisabledMonthNavigation
                                placeholderText=" "
                                name='startAt'
                                onChange={(e) => setOrgDetail({...orgDetail, startAt: e})}
                                selected={orgDetail?.startAt ? new Date(orgDetail?.startAt) : null}
                                dateFormat="dd/MM/yyyy"
                                popperPlacement="bottom-start"
                            />
                        </UInput>
                </React.Fragment>}
            />
            }
        </React.Fragment>
    );
};
export default InquiryDetailList;
