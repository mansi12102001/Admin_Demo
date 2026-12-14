import React from 'react';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import useUAlert from "ubs-framework/v2/UAlert";
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from 'ubs-icons';
import { useSelector } from "react-redux";
import { COLOR } from "ubs-framework/v2/common/constant";
import { AMOUNT_FORMAT_OPTIONS, CATEGORY_LIST, PRODUCT_ITEMS } from "../../../../common/constant";
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";
import { getKeyName } from "ubs-framework/v2/common/function";

const Filters = ({
    totalRecords,
    search,
    onSearchChange,
    month,
    year,
    onDateChange,
    category,
    billingCycle,
    products,
    accountManager,
    salesPerson,
    onFilterChange,
    amountFormat,
    onAmountFormatChange,
    includeUpcoming,
    view,
    onViewChange,
    onDownload,
    downloadLoader
}) => {
    const alert = useUAlert();
    const _AUD = useSelector(e => e.auth.adminUserData);

    const managerLabelValueList = Array.isArray(_AUD?.organizations)
        ? _AUD.organizations.map(user => ({
            label: `${user.firstName} ${user.lastName}`.trim(),
            value: user._id,
        })).sort((a, b) => a.label.localeCompare(b.label))
        : [];

    const PAYMENT_TYPE_LIST = [
        { label: 'Monthly', value: '1' },
        { label: 'Quarterly', value: '3' },
        { label: 'Half Yearly', value: '6' },
        { label: 'Yearly', value: '12' },
    ];
    
    const UPCOMING_STATUS_LIST = [
        { label: 'Include Upcoming', value: true },
        { label: 'Exclude Upcoming', value: false },
    ];

    const handleDateChange = (date) => {
        if (!date) {
            onDateChange("month", null);
            return;
        }
        const m = date.getMonth() + 1;
        const y = date.getFullYear();
        onDateChange("date", { month: m, year: y });
    };

    return (
        <div className="u_layout-header">
            <div className="u_flex u_align-center u_content-between u_w-100 u_px-20 u_py-10">
                <div className="u_header-filters-title">
                    <div className="u_flex u_align-center">
                        <h5 className="u_mr-10">{totalRecords} <span>Companies</span></h5>
                    </div>
                    <span className="u_small-font u_color-gray">MRR contributed by newly onboarded companies from their first invoice</span>
                </div>

                <div className="u_flex u_align-center u_filter-modal u_mrr-report">
                    <div className="u_form-group u_flex u_align-center">
                        <UFilterSearch
                            search={search}
                            onSearch={onSearchChange}
                            placeholder="Search by Company Name"
                        />
                        <FilterSelect
                        
                            params={{
                                options: UPCOMING_STATUS_LIST,
                                value: UPCOMING_STATUS_LIST.find(opt => opt.value === includeUpcoming) || null,
                                onChange: (e) => onFilterChange(e ? e.value : undefined, 'includeUpcoming'),
                                isClearable: false,
                                placeholder: 'Select Upcoming Status'
                            }}
                            type="includeUpcoming"
                        />
                        <div className="u_filter" style={{ position: 'relative', zIndex: 999 }}>
                            <FilterSelect
                                params={{
                                    options: AMOUNT_FORMAT_OPTIONS,
                                    value: AMOUNT_FORMAT_OPTIONS.find(opt => opt.value === amountFormat),
                                    onChange: (e) => onAmountFormatChange(e?.value),
                                    isClearable: false,
                                    placeholder: 'Amount Display',
                                }}
                                type=""
                            />
                        </div>

                        <div className="u_filter ">
                            <UInput label="Select Month/Year" datepicker selectDate={month}>
                                <UDatePicker
                                    dateFormat="MM/yyyy"
                                    placeholderText="Select Month"
                                    selected={month && year ? new Date(year, month - 1, 1) : new Date()}
                                    onChange={handleDateChange}
                                    showMonthYearPicker
                                    maxDate={new Date()}
                                    className="u_month-picker u_input-small"
                                    popperPlacement="bottom-center"
                                />
                            </UInput>
                        </div>

                        <UFilters
                            filters={null}
                            innerFilters={
                                <React.Fragment>
                                    <FilterSelect
                                        params={{
                                            options: CATEGORY_LIST,
                                            value: CATEGORY_LIST.find(opt => opt.value === category) || null,
                                            onChange: (e) => onFilterChange(e?.value ?? "", 'category'),
                                            isClearable: true,
                                            placeholder: 'Select Category'
                                        }}
                                        type="category"
                                    />
                                    <FilterSelect
                                        params={{
                                            options: PAYMENT_TYPE_LIST,
                                            value: PAYMENT_TYPE_LIST.find(opt => opt.value === billingCycle) || null,
                                            onChange: (e) => onFilterChange(e?.value ?? "", 'billingCycle'),
                                            isClearable: true,
                                            placeholder: 'Select Billing Cycle'
                                        }}
                                        type="paymentType"
                                    />
                                    <FilterSelect
                                        params={{
                                            options: PRODUCT_ITEMS,
                                            value: Array.isArray(products) ? PRODUCT_ITEMS.filter(opt => products.includes(opt.value)) : [],
                                            onChange: (selected) => onFilterChange(selected ? selected.map(s => s.value) : [], 'products'),
                                            isClearable: true,
                                            isMulti: true,
                                            placeholder: 'Select Products'
                                        }}
                                        type="products"
                                    />
                                    <FilterSelect
                                        params={{
                                            options: managerLabelValueList,
                                            value: getKeyName(managerLabelValueList, accountManager || ''),
                                            onChange: (e) => onFilterChange(e?.value ?? "", 'accountManager'),
                                            isClearable: true,
                                            placeholder: 'Account Manager'
                                        }}
                                        type="manager"
                                    />
                                    <FilterSelect
                                        params={{
                                            options: managerLabelValueList,
                                            value: getKeyName(managerLabelValueList, salesPerson || ''),
                                            onChange: (e) => onFilterChange(e?.value ?? "", 'salesPerson'),
                                            isClearable: true,
                                            placeholder: 'Sales Manager'
                                        }}
                                        type="sales"
                                    />
                                    <FilterSelect
                                        params={{
                                            options: UPCOMING_STATUS_LIST,
                                            value: UPCOMING_STATUS_LIST.find(opt => opt.value === includeUpcoming) || null,
                                            onChange: (e) => onFilterChange(e ? e.value : undefined, 'includeUpcoming'),
                                            isClearable: true,
                                            placeholder: 'Select Upcoming Status'
                                        }}
                                        type="includeUpcoming"
                                    />
                                </React.Fragment>
                            }
                            offset={9999}
                            filtersLength={{
                                category: category || undefined,
                                billingCycle: billingCycle || undefined,
                                products: products?.length > 0 ? products : undefined,
                                accountManager: accountManager || undefined,
                                salesPerson: salesPerson || undefined,
                                includeUpcoming: includeUpcoming !== undefined ? includeUpcoming : undefined,
                            }}
                        />

                        <UPopup params={{className: "u_tooltip"}} desc={<span>Download As XLS</span>}>
                            <div className="u_icon-rollover u_filters-icon u_cp u_ml-10" onClick={onDownload}>
                                {downloadLoader ? <Icon.Preloader className="u_spin" fill={COLOR.u_icon_bg} size={18}/> : <Icon.Download fill={COLOR.u_icon_bg} size={18}/>}
                            </div>
                        </UPopup>

                        <div className="u_filter u_ml-10">
                            <div className="u_toggle-button">
                                <UPopup params={{ className: "u_tooltip" }} desc={<span>List View</span>}>
                                    <div
                                        className={`u_view-button u_list-view ${view === 'list' ? 'u_active' : ''}`}
                                        onClick={() => onViewChange('list')}>
                                        <Icon.ListData fill={view === 'list' ? COLOR.u_blue : COLOR.u_icon_bg} size={14} />
                                    </div>
                                </UPopup>

                                <UPopup
                                    params={{ className: "u_tooltip" }}
                                    desc={<span>Chart View</span>}
                                >
                                    <div
                                        className={`u_view-button u_grid-view ${view === 'chart' ? 'u_active' : ''}`}
                                        onClick={() => onViewChange('chart')}>
                                        <Icon.ChartData fill={view === 'chart' ? COLOR.u_blue : COLOR.u_icon_bg} size={14} />
                                    </div>
                                </UPopup>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Filters;
