import React, {useRef, useState, useEffect} from 'react';
import {DragDropContext, Draggable, Droppable} from "react-beautiful-dnd";
import { useDispatch, useSelector } from "react-redux";
import Select, { components } from 'react-select';
import Popup from "reactjs-popup";
import * as Icon from 'ubs-icons';
import UInput from "ubs-framework/v2/UInput";
import { COLOR, CATEGORY_LIST, PRODUCT_ITEMS, NOT_FILLED_OPTION, USER_PREFERENCE, SIGNUP_SOURCE_OPTIONS } from "../../../../common/constant";

const productAliasMap = {
    "pms": "Project",
    "recruit": "ATS",
};

const PRODUCT_ITEMS_DISPLAY = PRODUCT_ITEMS.map(item => ({
    ...item,
    label: productAliasMap[item.value] ? productAliasMap[item.value] : item.label,
}));
import { getKeyName } from "ubs-framework/v2/common/function";
import UDateRangePicker from "ubs-framework/v2/UDateRangePicker";
import { useEnable, useWindowSize } from "ubs-framework/v2/hooks";
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";
import { FilterMultiSelect, FilterSelect } from "ubs-framework/v2/common/UFilters/FilterSelect/filter-select";
import UPopup from "ubs-framework/v2/UPopup";
import { getDateList } from "ubs-framework/v2/common/function";
import useUAlert from "ubs-framework/v2/UAlert";
import { getPaginationOrg } from "../../../../store/action/auth";
import { affiliateData } from "../../../../store/action/affiliate";
import { readUserPreference, saveUserPreference } from "../../../../store/action/users";
import { DEFAULT_FILTER_ORDER, isDefaultOrder, moveFilter, orderFilters, toSavedOrder } from "./filter-order";
import SavedFilterMenu from "./saved-filter-menu";
import { GST_TREATMENT_OPTIONS } from "../company-details/components/billing-details/const";

const withNotFilled = (list) => [NOT_FILLED_OPTION, ...(list || [])];
const GST_TREATMENT_FILTER_OPTIONS = [{ label: 'Not set', value: 'none' }, ...GST_TREATMENT_OPTIONS];

const Filters = React.memo((props) => {
    const masterOptions = Object.fromEntries(Object.entries(props.masterLists || {}).map(([key, list]) => [key, withNotFilled(list)]));
    const alert = useUAlert();
    const dispatch = useDispatch();
    const windowWidth = useWindowSize();
    const isMobile = windowWidth <= 1280;
    const searchRef = useRef(null);

    const pageBeforeSearchRef = useRef(null);
    const minEmpPopupRef = useRef(null);
    const pricePopupRef = useRef(null);

    const _OF = useSelector(e => e.auth.orgFilter);
    const _SD = useSelector((e) => e.auth.stagesData.stages)?.map(data => ({
        ...data,
        value: data._id,
        label: data.title
    }));
    const _AUD = useSelector(e => e.auth.adminUserData);

    const managerLabelValueList = Array.isArray(_AUD?.organizations)
        ? _AUD.organizations.map(user => ({
            label: `${user.firstName} ${user.lastName}`.trim(),
            value: user._id,
        })).sort((a, b) => a.label.localeCompare(b.label))
        : [];

    const [clearDate, setClearDate] = useEnable();
    const [searchByFilters, setSearchByFilters] = useState([
        { value: 'company', label: `Company`, action: "company" },
        { value: 'email', label: `Email`, action: "email" },
        { value: 'manager', label: `Manager`, action: "manager" },
        { value: 'phone', label: `Phone`, action: "phone" },
        { value: 'orgId', label: `OrgId`, action: "orgId" },
        { value: 'companyDisplayName', label: `Billing Name`, action: "companyDisplayName" }
    ]);
    const [searchByFiltersValue, setSearchByFiltersValue] = useState('');
    const [allValues, setAllValues] = useState({
        search: "",
        action: "",
        currentPage: "",
        limit: ""
    });

    const [minEmployeeRange, setMinEmployeeRange] = useState({
        from: _OF?.empRange?.from || '',
        to: _OF?.empRange?.to || ''
    });
    const [priceRange, setPriceRange] = useState({
        from: _OF?.priceRange?.from || '',
        to: _OF?.priceRange?.to || ''
    });
    const [filterOrder, setFilterOrder] = useState(DEFAULT_FILTER_ORDER);
    const [orderError, setOrderError] = useState("");
    const orderSaveRef = useRef({ confirmed: DEFAULT_FILTER_ORDER, pending: null, inFlight: false, touched: false });

    useEffect(() => {
        setMinEmployeeRange({
            from: _OF?.empRange?.from || '',
            to: _OF?.empRange?.to || ''
        });
        setPriceRange({
            from: _OF?.priceRange?.from || '',
            to: _OF?.priceRange?.to || ''
        });
    }, [_OF]);

    const select_options = [
        { value: 'all', label: 'All Company' },
        { value: 'active', label: 'Active Company' },
        { value: 'inactive', label: 'Inactive Company' },
    ];

    // Referred-company toggle + specific-partner filter
    const referredOptions = [
        { value: 0, label: 'All Company' },
        { value: 1, label: 'Referred' },
        { value: 2, label: 'Non-Referred' },
    ];
    const _AFF = useSelector(e => e.auth.affiliateData?.list) || [];
    const partnerLabelValueList = _AFF.map(p => ({
        label: `${p?.firstName || ''} ${p?.lastName || ''}`.trim() || p?.email,
        value: p?._id
    }));

    const isPaidOptions = [
        { value: true, label: 'Paid' },
        { value: false, label: 'Un paid' },
    ];

    const isAutoInvoiceOptions = [
        { value: true, label: 'Auto Billing' },
        { value: false, label: 'Manual Billing' },
    ];

    const isBillingType = [
        { value: 1, label: 'Company Wise' },
        { value: 2, label: 'Sub Company Wise' },
    ];

    const isPaymentBarOption = [
        { value: true, label: 'Active' },
        { value: false, label: 'Inactive' },
    ];

    const isG2ReviewOptions = [
        { value: true, label: 'Enabled' },
        { value: false, label: 'Disabled' },
    ];

    const isNonEssOptions = [
        { value: true, label: 'Non-ESS Enabled' },
        { value: false, label: 'ESS Only' },
    ];

    const listedOptions = [
        { value: true, label: 'Listed' },
        { value: false, label: 'Not listed' },
    ];

    const sharkTankOptions = [
        { value: true, label: 'On Shark Tank' },
        { value: false, label: 'Not on Shark Tank' },
    ];

    useEffect(() => {
        if (_OF?.search && _OF?.action) {
            const matchedFilter = searchByFilters?.find(f => f?.action === _OF?.action);
            if (matchedFilter) {
                const filterValue = { ...matchedFilter, searchValue: _OF?.search };
                setSearchByFiltersValue(filterValue);
                setAllValues(prev => ({
                    ...prev,
                    search: _OF?.search,
                    action: _OF?.action
                }));
            }
        }
    }, []);

    useEffect(() => {
        dispatch(affiliateData({ limit: 100, currentPage: 1 }));
    }, [dispatch]);

    useEffect(() => {
        dispatch(readUserPreference({ type: USER_PREFERENCE.COMPANY_LIST_FILTER_ORDER }, (res) => {
            const state = orderSaveRef.current;
            if (res?.statusCode !== 200 || state.touched) return;
            const order = orderFilters(res?.result?.order);
            state.confirmed = order;
            setFilterOrder(order);
        }));
    }, [dispatch]);

    const handle = {
        change: (e, name) => {
            let data = {
                limit: _OF?.limit,
                currentPage: _OF?.currentPage
            }
            if (name === 'isActivated') data.isActivated = e.value
            if (name === 'isPaid') {
                if (e?.value && e?.value === 'all') {
                    data.isPaid = "all"
                } else {
                    data.isPaid = e?.value
                }
            }
            if (name === 'isAutoInvoice') {
                if (!e) {
                    data.isAutoInvoice = undefined;
                } else {
                    data.isAutoInvoice = e.value;
                }
            }
            if (name === 'isPaymentBar') {
                if (e?.value && e?.value === 'all') {
                    data.isPaymentBar = "all"
                } else {
                    data.isPaymentBar = e?.value
                }
            }
            if (name === 'isG2Review') {
                if (e?.value && e?.value === 'all') {
                    data.isG2Review = "all"
                } else {
                    data.isG2Review = e?.value
                }
            }
            if (name === 'isNonEssEnabled') {
                if (!e) {
                    data.isNonEssEnabled = undefined;
                } else {
                    data.isNonEssEnabled = e.value;
                }
            }
            if (name === 'stageId') {
                if (e?.value) {
                    data.stageId = e.value
                } else {
                    data.stageId = ""
                }
            }
            if (name === 'accountManager') {
                if (e?.value) {
                    data.accountManager = e.value
                } else {
                    data.accountManager = ""
                }
            }
            if (name === 'salesManager') {
                if (e?.value) {
                    data.salesManager = e.value
                } else {
                    data.salesManager = ""
                }
            }
            if (name === 'businessCategory') {
                if (e?.value) {
                    data.businessCategory = e.value
                } else {
                    data.businessCategory = ""
                }
            }
            if (name === 'industry') {
                if (e?.value) {
                    data.industry = e.value
                } else {
                    data.industry = ""
                }
            }
            if (name === 'businessModel') {
                if (e?.value) {
                    data.businessModel = e.value
                } else {
                    data.businessModel = ""
                }
            }
            if (name === 'companyClassification') {
                if (e?.value) {
                    data.companyClassification = e.value
                } else {
                    data.companyClassification = ""
                }
            }
            if (name === 'secondaryBusinessModel') {
                data.secondaryBusinessModel = e?.value || "";
                data.currentPage = 1;
            }
            if (name === 'entityType') {
                data[name] = e?.value || "";
                data.currentPage = 1;
            }
            if (name === 'gstTreatment') {
                data.gstTreatment = e ? e.value : undefined;
                data.currentPage = 1;
            }
            if (name === 'isListed' || name === 'isSharkTank') {
                data[name] = e ? e.value : undefined;
                data.currentPage = 1;
            }
            if (name === 'category') {
                if (!e) {
                    data.category = undefined;
                } else {
                    data.category = e.value;
                }
            }
            if (name === 'visibilityType') {
                if (e?.value) {
                    data.visibilityType = e.value
                } else {
                    data.visibilityType = ""
                }
            }
            if (name === 'products') {
                data.products = e ? e.map(item => item.value) : [];
                data.currentPage = 1;
            }
            if (name === 'planStatus') {
                data.planStatus = e?.value || "";
                data.currentPage = 1;
            }
            if (name === 'referred') {
                data.referred = e?.value ?? 0;
                data.currentPage = 1;
            }
            if (name === 'partner') {
                data.partner = e?.value || "";
                data.currentPage = 1;
            }
            if (name === 'signupSource') {
                data.signupSource = e?.value || "";
                data.currentPage = 1;
            }
            dispatch(getPaginationOrg(data))
        },
        rangeChange: (val, name, type) => {
            if (type === 'minEmployee') {
                setMinEmployeeRange(prev => ({ ...prev, [name]: val }));
            } else {
                setPriceRange(prev => ({ ...prev, [name]: val }));
            }
        },
        removeRange: (e, type) => {
            e.stopPropagation();
            if (type === 'minEmployee') {
                setMinEmployeeRange({ from: '', to: '' });
                dispatch(getPaginationOrg({ ..._OF, empRange: { from: '', to: '' }, currentPage: 1 }));
            } else {
                setPriceRange({ from: '', to: '' });
                dispatch(getPaginationOrg({ ..._OF, priceRange: { from: '', to: '' }, currentPage: 1 }));
            }
        },
        applyRange: (type) => {
            if (type === 'minEmployee') {
                dispatch(getPaginationOrg({ ..._OF, empRange: minEmployeeRange, currentPage: 1 }));
            } else {
                dispatch(getPaginationOrg({ ..._OF, priceRange: priceRange, currentPage: 1 }));
            }
        },
        date: (date) => {
            if (getDateList(date?.startDate, date?.endDate)?.length <= 365) {
                dispatch(getPaginationOrg({
                    startDate: date?.startDate,
                    endDate: date?.endDate,
                    limit: _OF?.limit,
                    currentPage: _OF?.currentPage
                }));
            } else {
                alert.show({
                    title: 'Oops...!',
                    description: `Maximum 365 dates range are allowed`,
                })
                setClearDate(false);
            }
        },
        searchByFiltersChange: (value) => {
            if (!value) searchRef?.current?.focus();
            setAllValues({ ...allValues, search: value });
            let arr = [...searchByFilters];
            arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
            setSearchByFilters(arr);
        },
        searchByFiltersChangeFilter: (value) => {
            setSearchByFiltersValue(value?.searchValue ? value : '');
            if (!value) {
                const data = {
                    action: "",
                    search: "",
                    limit: _OF?.limit,
                    currentPage: pageBeforeSearchRef.current || _OF?.currentPage
                }
                pageBeforeSearchRef.current = null;
                dispatch(getPaginationOrg(data));
            }
            if (value?.searchValue?.length >= 3) {
                if (!pageBeforeSearchRef.current) {
                    pageBeforeSearchRef.current = _OF?.currentPage;
                }
                const data = {
                    action: value.action,
                    search: value.searchValue,
                    limit: _OF?.limit,
                    currentPage: 1
                }
                let arr = [...searchByFilters];
                arr.forEach(filter => filter.searchValue = allValues.search || searchByFiltersValue?.searchValue);
                setSearchByFilters(arr);
                dispatch(getPaginationOrg(data));
            }
        },
    };

    const renderSearchFilter = (isDrawer = false) => (
        <FilterSelect
            params={{
                options: allValues?.search && allValues.search.length > 0 ? searchByFilters : [],
                value: searchByFiltersValue,
                onChange: handle.searchByFiltersChangeFilter,
                onInputChange: handle.searchByFiltersChange,
                isClearable: true,
                placeholder: 'Search',
                noOptionsMessage: () => 'Type three character to search.',
                filterOption: (searchByFilters, filter, current_values) => {
                    return searchByFilters;
                },
                components: {
                    DropdownIndicator: () => null,
                    Option: (props) => (
                        <components.Option {...props} >
                            <div className="u_search u_flex u_align-center">
                                <p>{props.data.label}: <strong>{allValues.search || props.data.searchValue}</strong></p>
                            </div>
                        </components.Option>
                    ),
                    SingleValue: (props) => (
                        <components.SingleValue  {...props} >
                            <div className="u_search u_flex u_align-center">
                                <p>{props.data.label}: <strong>{allValues.search || props.data.searchValue}</strong></p>
                            </div>
                        </components.SingleValue>
                    ),
                },
                menuPortalTarget: isDrawer ? null : document.body,
                onMenuClose: () => searchRef?.current?.blur(),
                ref: searchRef,
                name: "search"
            }}
            type="search"
        />
    );



    const drawerFilters = {
        createdDate: (
            <div className={`u_filter u_filter-daterange`}>
                <UDateRangePicker
                    filterName="Created Date"
                    startDate={_OF?.startDate}
                    endDate={_OF?.endDate}
                    onClose={handle.date}
                    maxDate={new Date()}
                    tooltipClass="u_dateRange-tooltip"
                    clearState={!clearDate}
                    isClearable={true}
                />
            </div>
        ),
        category: (
            <FilterSelect
                params={{
                    options: CATEGORY_LIST,
                    value: CATEGORY_LIST.find(opt => opt.value === _OF?.category) || null,
                    onChange: (e) => handle.change(e, 'category'),
                    isClearable: true,
                    placeholder: 'Select Category'
                }}
                type="category"
            />
        ),
        companyStatus: (
            <FilterSelect
                params={{
                    options: select_options,
                    value: select_options.find(_ => _.value === (_OF?.isActivated || 'active')),
                    onChange: (e) => handle.change(e, 'isActivated'),
                    isClearable: false,
                    placeholder: 'Company Status'
                }}
                type="status"
            />
        ),
        signupSource: (
            <FilterSelect
                params={{
                    options: SIGNUP_SOURCE_OPTIONS,
                    value: SIGNUP_SOURCE_OPTIONS.find(o => o.value === _OF?.signupSource) || null,
                    onChange: (e) => handle.change(e, 'signupSource'),
                    isClearable: true,
                    placeholder: 'Sign Up Source'
                }}
                type="signupSource"
            />
        ),
        stage: (
            <FilterSelect
                params={{
                    options: _SD,
                    value: getKeyName(_SD, _OF?.stageId || ''),
                    onChange: (e) => handle.change(e, 'stageId'),
                    isClearable: true,
                    placeholder: 'Select Stage'
                }}
                type="stage"
            />
        ),
        accountManager: (
            <FilterSelect
                params={{
                    options: managerLabelValueList,
                    value: getKeyName(managerLabelValueList, _OF?.accountManager || ''),
                    onChange: (e) => handle.change(e, 'accountManager'),
                    isClearable: true,
                    placeholder: 'Account Manager'
                }}
                type="manager"
            />
        ),
        salesPerson: (
            <FilterSelect
                params={{
                    options: managerLabelValueList,
                    value: getKeyName(managerLabelValueList, _OF?.salesManager || ''),
                    onChange: (e) => handle.change(e, 'salesManager'),
                    isClearable: true,
                    placeholder: 'Sales Person'
                }}
                type="sales"
            />
        ),
        partner: (
            <FilterSelect
                params={{
                    options: partnerLabelValueList,
                    value: getKeyName(partnerLabelValueList, _OF?.partner || ''),
                    onChange: (e) => handle.change(e, 'partner'),
                    isClearable: true,
                    placeholder: 'Partner'
                }}
                type="manager"
            />
        ),
        industry: (
            <FilterSelect
                params={{
                    options: masterOptions.industry,
                    value: getKeyName(masterOptions.industry, _OF?.industry || ''),
                    onChange: (e) => handle.change(e, 'industry'),
                    isClearable: true,
                    placeholder: 'Select Industry'
                }}
                type="industry"
            />
        ),
        businessCategory: (
            <FilterSelect
                params={{
                    options: masterOptions.businessCategory,
                    value: getKeyName(masterOptions.businessCategory, _OF?.businessCategory || ''),
                    onChange: (e) => handle.change(e, 'businessCategory'),
                    isClearable: true,
                    placeholder: 'Select Business Category'
                }}
                type="businessCategory"
            />
        ),
        companyClassification: (
            <FilterSelect
                params={{
                    options: masterOptions.companyClassification,
                    value: getKeyName(masterOptions.companyClassification, _OF?.companyClassification || ''),
                    onChange: (e) => handle.change(e, 'companyClassification'),
                    isClearable: true,
                    placeholder: 'Select Classification'
                }}
                type="classification"
            />
        ),
        businessModel: (
            <FilterSelect
                params={{
                    options: masterOptions.businessModel,
                    value: getKeyName(masterOptions.businessModel, _OF?.businessModel || ''),
                    onChange: (e) => handle.change(e, 'businessModel'),
                    isClearable: true,
                    placeholder: 'Select Business Model'
                }}
                type="segmentation"
            />
        ),
        secondaryBusinessModel: (
            <FilterSelect
                params={{
                    options: masterOptions.businessModel,
                    value: getKeyName(masterOptions.businessModel, _OF?.secondaryBusinessModel || ''),
                    onChange: (e) => handle.change(e, 'secondaryBusinessModel'),
                    isClearable: true,
                    placeholder: 'Select Secondary Business Model'
                }}
                type="secondaryBusinessModel"
            />
        ),
        entityType: (
            <FilterSelect
                params={{
                    options: masterOptions.entityType,
                    value: getKeyName(masterOptions.entityType, _OF?.entityType || ''),
                    onChange: (e) => handle.change(e, 'entityType'),
                    isClearable: true,
                    placeholder: 'Select Entity Type'
                }}
                type="entityType"
            />
        ),
        listed: (
            <FilterSelect
                params={{
                    options: listedOptions,
                    value: getKeyName(listedOptions, _OF?.isListed),
                    onChange: (e) => handle.change(e, 'isListed'),
                    isClearable: true,
                    placeholder: 'Select Listed'
                }}
                type="listed"
            />
        ),
        sharkTank: (
            <FilterSelect
                params={{
                    options: sharkTankOptions,
                    value: getKeyName(sharkTankOptions, _OF?.isSharkTank),
                    onChange: (e) => handle.change(e, 'isSharkTank'),
                    isClearable: true,
                    placeholder: 'Select Shark Tank'
                }}
                type="sharkTank"
            />
        ),
        paid: (
            <FilterSelect
                params={{
                    options: isPaidOptions,
                    value: getKeyName(isPaidOptions, _OF?.isPaid),
                    onChange: (e) => handle.change(e, 'isPaid'),
                    isClearable: true,
                    placeholder: 'Select Paid'
                }}
                type="paid"
            />
        ),
        invoiceType: (
            <FilterSelect
                params={{
                    options: isAutoInvoiceOptions,
                    value: getKeyName(isAutoInvoiceOptions, _OF?.isAutoInvoice),
                    onChange: (e) => handle.change(e, 'isAutoInvoice'),
                    isClearable: true,
                    placeholder: 'Select Invoice Type'
                }}
                type="invoice"
            />
        ),
        paymentBar: (
            <FilterSelect
                params={{
                    options: isPaymentBarOption,
                    value: getKeyName(isPaymentBarOption, _OF?.isPaymentBar),
                    onChange: (e) => handle.change(e, 'isPaymentBar'),
                    isClearable: true,
                    placeholder: 'Select Payment Bar'
                }}
                type="paymentBar"
            />
        ),
        g2Review: (
            <FilterSelect
                params={{
                    options: isG2ReviewOptions,
                    value: getKeyName(isG2ReviewOptions, _OF?.isG2Review),
                    onChange: (e) => handle.change(e, 'isG2Review'),
                    isClearable: true,
                    placeholder: 'Select G2 Review'
                }}
                type="g2Review"
            />
        ),
        nonEss: (
            <FilterSelect
                params={{
                    options: isNonEssOptions,
                    value: getKeyName(isNonEssOptions, _OF?.isNonEssEnabled),
                    onChange: (e) => handle.change(e, 'isNonEssEnabled'),
                    isClearable: true,
                    placeholder: 'ESS / Non-ESS'
                }}
                type="nonEss"
            />
        ),
        billingType: (
            <FilterSelect
                params={{
                    options: isBillingType,
                    value: getKeyName(isBillingType, _OF?.visibilityType),
                    onChange: (e) => handle.change(e, 'visibilityType'),
                    isClearable: true,
                    placeholder: 'Select Billing Type'
                }}
                type="visibilityType"
            />
        ),
        gstTreatment: (
            <FilterSelect
                params={{
                    options: GST_TREATMENT_FILTER_OPTIONS,
                    value: GST_TREATMENT_FILTER_OPTIONS.find(opt => opt.value === _OF?.gstTreatment) || null,
                    onChange: (e) => handle.change(e, 'gstTreatment'),
                    isClearable: true,
                    placeholder: 'Select GST Treatment'
                }}
                type="gstTreatment"
            />
        ),
        products: (
            <FilterMultiSelect
                options={PRODUCT_ITEMS_DISPLAY}
                value={PRODUCT_ITEMS_DISPLAY.filter(opt =>
                    Array.isArray(_OF?.products)
                        ? _OF.products.includes(opt.value)
                        : false
                )}
                change={(e) => handle.change(e, "products")}
                type="product"
                placeholder="Select Product"
            />
        ),
        planStatus: (
            <FilterSelect
                params={{
                    options: [
                        {value: 'active', label: 'Active Plan'},
                        {value: 'free', label: 'Free Plan'},
                        {value: 'future_only', label: 'Future Plan Only'},
                        {value: 'no_plan', label: 'No Plan'},
                    ],
                    value: [{value: 'active', label: 'Active Plan'}, {value: 'free', label: 'Free Plan'}, {value: 'future_only', label: 'Future Plan Only'}, {value: 'no_plan', label: 'No Plan'}].find(opt => opt.value === _OF?.planStatus) || null,
                    onChange: (e) => handle.change(e, 'planStatus'),
                    isClearable: true,
                    placeholder: 'Plan Status'
                }}
                type="planStatus"
            />
        ),
        employeeRange: (
            <Popup
                ref={minEmpPopupRef}
                trigger={open => (
                    <div className={`u_filter u_filter-select ${(minEmployeeRange?.from || minEmployeeRange?.to) ? 'active' : ''}`}>
                        <div className=" u_select__control">
                            <div className="u_select__single-value u_py-6 u_pl-6 u_pr-10">
                                <div className="u_flex u_align-center">
                                    <Icon.User size={14} fill={(minEmployeeRange?.from || minEmployeeRange?.to) ? COLOR.u_blue : COLOR.u_icon_bg}/>
                                    <span className="u_flex u_mx-8">{(minEmployeeRange?.from || minEmployeeRange?.to) ? `From: ${minEmployeeRange?.from} - To: ${minEmployeeRange?.to}` : 'Select Employee Range'}</span>
                                    {(minEmployeeRange?.from || minEmployeeRange?.to) &&
                                    <span className="u_lh-0 u_cp" onClick={(e) => handle.removeRange(e, 'minEmployee')}><Icon.Close size={14} fill={COLOR.u_blue}/></span>}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                position="bottom center"
                closeOnDocumentClick
                closeOnEscape
                className="u_popover-container"
                arrow={false}
                onClose={() => handle.applyRange('minEmployee')}
                contentStyle={{zIndex: 100000005}}
                overlayStyle={{zIndex: 100000005}}
            >
                <div className="u_popover u_custom-menu u_p-15" style={{width: '300px'}}>
                    <div className="u_row">
                        <div className="u_col-6">
                            <UInput label="From">
                                <input className="u_input-small" type="number" name="from" placeholder=" " value={minEmployeeRange?.from}
                                       onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                       autoComplete="off" onWheel={e => e.target.blur()} onChange={e => handle.rangeChange(e?.target?.value, 'from', 'minEmployee')}/>
                            </UInput>
                        </div>

                        <div className="u_col-6">
                            <UInput label="To">
                                <input  className="u_input-small" type="number" name="to" placeholder=" " value={minEmployeeRange?.to}
                                       onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                       autoComplete="off" onWheel={e => e.target.blur()} onChange={e => handle.rangeChange(e?.target?.value, 'to', 'minEmployee')}/>
                            </UInput>
                        </div>
                    </div>
                </div>
            </Popup>
        ),
        priceRange: (
            <Popup
                ref={pricePopupRef}
                trigger={open => (
                    <div className={`u_filter u_filter-select ${(priceRange?.from || priceRange?.to) ? 'active' : ''}`}>
                        <div className=" u_select__control">
                            <div className="u_select__single-value u_py-6 u_pl-6 u_pr-10">
                                <div className="u_flex u_align-center">
                                    <Icon.Loan size={14} fill={(priceRange?.from || priceRange?.to) ? COLOR.u_blue : COLOR.u_icon_bg}/>
                                    <span className="u_flex u_mx-8">{(priceRange?.from || priceRange?.to) ? `From: ${priceRange?.from} - To: ${priceRange?.to}` : 'Select Price Range'}</span>
                                    {(priceRange?.from || priceRange?.to) &&
                                    <span className="u_lh-0 u_cp" onClick={(e) => handle.removeRange(e, 'price')}><Icon.Close size={14} fill={COLOR.u_blue}/></span>}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                position="bottom center"
                closeOnDocumentClick
                closeOnEscape
                className="u_popover-container"
                arrow={false}
                onClose={() => handle.applyRange('price')}
                contentStyle={{zIndex: 100000005}}
                overlayStyle={{zIndex: 100000005}}
            >
                <div className="u_popover u_custom-menu u_p-15" style={{width: '300px'}}>
                    <div className="u_row">
                        <div className="u_col-6">
                            <UInput label="From" >
                                <input className="u_input-small" type="number" name="from" placeholder=" " value={priceRange?.from}
                                       onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                       autoComplete="off" onWheel={e => e.target.blur()} onChange={e => handle.rangeChange(e?.target?.value, 'from', 'price')}/>
                            </UInput>
                        </div>

                        <div className="u_col-6">
                            <UInput label="To">
                                <input className="u_input-small" type="number" name="to" placeholder=" " value={priceRange?.to}
                                       onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                       autoComplete="off" onWheel={e => e.target.blur()} onChange={e => handle.rangeChange(e?.target?.value, 'to', 'price')}/>
                            </UInput>
                        </div>
                    </div>
                </div>
            </Popup>
        ),
    };

    const orderHandle = {
        flush: () => {
            const state = orderSaveRef.current;
            if (state.inFlight || !state.pending) return;
            const order = state.pending;
            state.pending = null;
            state.inFlight = true;
            dispatch(saveUserPreference({ type: USER_PREFERENCE.COMPANY_LIST_FILTER_ORDER, order: toSavedOrder(order) }, (res) => {
                state.inFlight = false;
                if (res?.statusCode === 200) {
                    state.confirmed = order;
                } else if (!state.pending) {
                    setFilterOrder(state.confirmed);
                    setOrderError("Could not save the new order. Please try again.");
                }
                orderHandle.flush();
            }));
        },
        apply: (order) => {
            const state = orderSaveRef.current;
            state.touched = true;
            state.pending = order;
            setOrderError("");
            setFilterOrder(order);
            orderHandle.flush();
        },
        drop: (result) => {
            if (!result?.destination) return;
            const next = moveFilter(filterOrder, result.source.index, result.destination.index);
            if (next !== filterOrder) orderHandle.apply(next);
        },
        reset: () => orderHandle.apply(DEFAULT_FILTER_ORDER),
    };
    return (
        <React.Fragment>
            <div className="u_flex u_align-center u_content-end">
                <SavedFilterMenu onReady={props.onSavedFiltersReady}/>
                {!isMobile && (
                    <React.Fragment>
                        {/* Search Filter - Consolidation */}
                        {renderSearchFilter()}
                        {/* Company Status Filter */}

                        {/* Company Status Filter */}
                        <FilterSelect
                            params={{
                                options: select_options,
                                value: select_options.find(_ => _.value === (_OF?.isActivated || 'active')),
                                onChange: (e) => handle.change(e, 'isActivated'),
                                isClearable: false,
                                placeholder: 'Company Status'
                            }}
                            type="status"
                        />

                        {/* Referred Company Filter */}
                        <FilterSelect
                            params={{
                                options: referredOptions,
                                value: referredOptions.find(o => o.value === (_OF?.referred ?? 0)),
                                onChange: (e) => handle.change(e, 'referred'),
                                isClearable: false,
                                placeholder: 'Referred Company'
                            }}
                            type="status"
                        />
                        {/* Is Paid Filter */}
                        <FilterSelect
                            params={{
                                options: isPaidOptions,
                                value: getKeyName(isPaidOptions, _OF?.isPaid),
                                onChange: (e) => handle.change(e, 'isPaid'),
                                isClearable: true,
                                placeholder: 'Select Paid'
                            }}
                            type="paid"
                        />
                        {/* Products Filter */}
                        <FilterMultiSelect
                            options={PRODUCT_ITEMS_DISPLAY}
                            value={PRODUCT_ITEMS_DISPLAY.filter(opt =>
                                Array.isArray(_OF?.products)
                                    ? _OF.products.includes(opt.value)
                                    : false
                            )}
                            change={(e) => handle.change(e, "products")}
                            type="product"
                            placeholder="Select Product"
                        />
                    </React.Fragment>
                )}


                {/* All Filters wrapped in UFilters */}
                <UFilters
                    filters={null}
                    innerFilters={
                        <div className="u_scrollview u_scrollbar" style={{ maxHeight: '800px', overflowY: 'auto' }}>
                            <div className="">
                                <React.Fragment>
                                    {/* Search Filter for Mobile/Drawer */}
                                    {isMobile && renderSearchFilter(true)}
                                    <div className="u_flex u_align-center u_content-between u_mb-10">
                                        <p className="u_font-12 u_color-font">Drag to arrange. The order is saved only for you.</p>
                                        {!isDefaultOrder(filterOrder) && <span className="u_font-12 u_color-blue u_cp u_flex-shrink u_ml-10" onClick={orderHandle.reset}>Reset order</span>}
                                    </div>
                                    {orderError && <p className="u_font-12 u_color-red u_mb-10">{orderError}</p>}
                                    <DragDropContext onDragEnd={orderHandle.drop}>
                                        <Droppable droppableId="company-list-filters">
                                            {(provided) => (
                                                <div ref={provided.innerRef} {...provided.droppableProps}>
                                                    {filterOrder.map((key, index) => (
                                                        <Draggable key={key} draggableId={key} index={index}>
                                                            {(drag) => (
                                                                <div ref={drag.innerRef} {...drag.draggableProps} className="u_flex u_align-center u_bg-white">
                                                                    <span className="u_lh-0 u_mr-5 u_pb-15 u_cp" {...drag.dragHandleProps}>
                                                                        <Icon.ThreeDotsVertical size={14} fill={COLOR.u_icon_bg}/>
                                                                    </span>
                                                                    <div className="u_flex-1 u_minw-5">{drawerFilters[key]}</div>
                                                                </div>
                                                            )}
                                                        </Draggable>
                                                    ))}
                                                    {provided.placeholder}
                                                </div>
                                            )}
                                        </Droppable>
                                    </DragDropContext>
                                </React.Fragment>
                            </div>
                        </div>
                    }
                    offset={9999}
                    filtersLength={{
                        dateRange: (_OF?.startDate && _OF?.endDate) ? true : undefined,
                        category: _OF?.category || undefined,
                        isActivated: _OF?.isActivated || undefined,
                        signupSource: _OF?.signupSource || undefined,
                        stageId: _OF?.stageId || undefined,
                        accountManager: _OF?.accountManager || undefined,
                        salesManager: _OF?.salesManager || undefined,
                        partner: _OF?.partner || undefined,
                        industry: _OF?.industry || undefined,
                        businessCategory: _OF?.businessCategory || undefined,
                        companyClassification: _OF?.companyClassification || undefined,
                        businessModel: _OF?.businessModel || undefined,
                        secondaryBusinessModel: _OF?.secondaryBusinessModel || undefined,
                        entityType: _OF?.entityType || undefined,
                        isListed: (_OF?.isListed === true || _OF?.isListed === false) ? _OF?.isListed : undefined,
                        isSharkTank: (_OF?.isSharkTank === true || _OF?.isSharkTank === false) ? _OF?.isSharkTank : undefined,
                        visibilityType: _OF?.visibilityType || undefined,
                        gstTreatment: _OF?.gstTreatment || undefined,
                        isPaid: (_OF?.isPaid === true || _OF?.isPaid === false) ? _OF?.isPaid : undefined,
                        isAutoInvoice: (_OF?.isAutoInvoice === true || _OF?.isAutoInvoice === false) ? _OF?.isAutoInvoice : undefined,
                        isPaymentBar: (_OF?.isPaymentBar === true || _OF?.isPaymentBar === false) ? _OF?.isPaymentBar : undefined,
                        isG2Review: (_OF?.isG2Review === true || _OF?.isG2Review === false) ? _OF?.isG2Review : undefined,
                        isNonEssEnabled: (_OF?.isNonEssEnabled === true || _OF?.isNonEssEnabled === false) ? _OF?.isNonEssEnabled : undefined,
                        products: _OF?.products?.length ? _OF.products : undefined,
                        planStatus: _OF?.planStatus || undefined,
                        empRange: (_OF?.empRange?.from || _OF?.empRange?.to) ? _OF.empRange : undefined,
                        priceRange: (_OF?.priceRange?.from || _OF?.priceRange?.to) ? _OF.priceRange : undefined,
                    }}
                />

                {/* Download Button - Kept separate */}
                <div className='u_filters u_ml-10'>
                    {props.orgList.length > 0 && !props.canDownloadBilling && <UPopup
                        params={{ className: "u_tooltip" }}
                        desc={<span>Download As XLS</span>}
                    >
                        <div className="u_icon-rollover u_filters-icon u_cp" onClick={() => props.downloadXLSL(false)}>
                            {props.loader ? (
                                <Icon.Preloader className="u_spin" fill={COLOR.u_icon_bg} size={18} />
                            ) : (
                                <Icon.Download fill={COLOR.u_icon_bg} size={18} />
                            )}
                        </div>
                    </UPopup>}
                    {props.orgList.length > 0 && props.canDownloadBilling && (
                        <Popup
                            trigger={
                                <div className="u_icon-rollover u_filters-icon u_cp">
                                    {props.loader ? (
                                        <Icon.Preloader className="u_spin" fill={COLOR.u_icon_bg} size={18} />
                                    ) : (
                                        <Icon.Download fill={COLOR.u_icon_bg} size={18} />
                                    )}
                                </div>
                            }
                            position="bottom right"
                            on="click"
                            closeOnDocumentClick
                            disabled={props.loader}
                            contentStyle={{ padding: '0px', border: 'none', background: 'transparent' }}
                            arrow={false}
                        >
                            {(close) => (
                                <div className="u_action-menu u_mt-5">
                                    <div className="u_action-menu-item" onClick={() => { close(); props.downloadXLSL(false); }}>
                                        <p className="u_font-14 u_color-title">Company list</p>
                                        <p className="u_font-12 u_color-font u_pt-2">Company details with the filters applied</p>
                                    </div>
                                    <div className="u_action-menu-item" onClick={() => { close(); props.downloadXLSL(true); }}>
                                        <p className="u_font-14 u_color-title">Company list with billing details</p>
                                        <p className="u_font-12 u_color-font u_pt-2">Two sheets: Company Details and Billing Details, same filters</p>
                                    </div>
                                </div>
                            )}
                        </Popup>
                    )}
                </div>
            </div>
        </React.Fragment>
    );
});

export default Filters;