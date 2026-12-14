import React from 'react';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import {CATEGORY_LIST, PRODUCT_ITEMS, AMOUNT_FORMAT_OPTIONS} from "../../../../common/constant";
import {FilterSelect} from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";
import useAmountDisplay from "../../../../common/components/hooks/useAmountDisplay";
import useUAlert from "ubs-framework/v2/UAlert";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';

const PAYMENT_TYPE_LIST = [
    {label: 'Monthly', value: '1'},
    {label: 'Quarterly', value: '3'},
    {label: 'Half Yearly', value: '6'},
    {label: 'Yearly', value: '12'},
];

const Filters = ({
    totalRecords,
    grandTotal,
    search,
    onSearchChange,
    category,
    products,
    billingCycle,
    from,
    to,
    onDateChange,
    onFilterChange,
    onDownload,
    downloadLoader,
    amountFormat,
    onAmountFormatChange,
}) => {
    const {renderAmount} = useAmountDisplay();
    const alert = useUAlert();

    const calculateMonthDifference = (fromDate, toDate) => {
        return (toDate.year - fromDate.year) * 12 + (toDate.month - fromDate.month);
    };

    const handleDateChange = (type, date) => {
        if (!date) {
            onDateChange(type, null);
            return;
        }

        const month = date.getMonth() + 1;
        const year = date.getFullYear();
        const newDate = {month, year};

        const startDate = type === "from" ? newDate : from;
        const endDate = type === "to" ? newDate : to;

        if (startDate && endDate) {
            const monthsDiff = calculateMonthDifference(startDate, endDate);
            if (monthsDiff > 11) {
                alert.show({
                    title: 'Date Range Exceeds Limit',
                    description: '<h6>You can select a maximum of 12 months. Please adjust your date range.</h6>',
                    icon: (
                        <span className="u_icon u_red-bgicon u_m-auto">
                            <Icon.Warning fill="#FF6961" size={30}/>
                        </span>
                    ),
                    onClose: () => alert.hide()
                });
                return;
            }
            if (monthsDiff < 0) return;
        }

        onDateChange(type, newDate);
    };

    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(1);

    const selectedProducts = Array.isArray(products)
        ? PRODUCT_ITEMS.filter(opt => products.includes(opt.value))
        : [];

    return (
        <div className="u_layout-header">
            <div className="u_flex u_align-center u_content-between u_w-100 u_px-20 u_py-10">
                <div className="u_header-filters-title">
                    <div className="u_flex u_align-center">
                        <h5 className="u_mr-10">{totalRecords} <span>Companies</span></h5>
                        <span className="u_ml-10 u_font-14 u_color-orange u_fw-600">
                            MRR: {renderAmount(grandTotal?.totalMRRWithGST || 0, {format: 'full', currency: "INR"})}
                        </span>
                        <span className="u_ml-10 u_font-14 u_color-green u_fw-600">
                            Revenue: {renderAmount(grandTotal?.totalRevenueWithGST || 0, {format: 'full', currency: "INR"})}
                        </span>
                    </div>
                    <span className="u_small-font u_color-gray">Companies with new or future plan start dates — MRR vs full billing cycle revenue</span>
                </div>

                <div className="u_flex u_align-center u_filter-modal u_mrr-report">
                    <div className="u_form-group u_flex u_align-center">
                        <UFilterSearch
                            search={search}
                            onSearch={onSearchChange}
                            placeholder="Search by Company Name"
                        />

                        <div className="u_filter">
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

                        <div className="u_filter">
                            <UInput label="Start Month" datepicker selectDate={from}>
                                <UDatePicker
                                    dateFormat="MM/yyyy"
                                    placeholderText="Start Month"
                                    selected={from ? new Date(from.year, from.month - 1, 1) : null}
                                    onChange={(date) => handleDateChange("from", date)}
                                    showMonthYearPicker
                                    minDate={nextMonth}
                                    className="u_month-picker u_input-small"
                                    popperPlacement="bottom-center"
                                />
                            </UInput>
                        </div>

                        <div className="u_filter">
                            <UInput label="End Month" datepicker selectDate={to}>
                                <UDatePicker
                                    dateFormat="MM/yyyy"
                                    placeholderText="End Month"
                                    selected={to ? new Date(to.year, to.month - 1, 1) : null}
                                    onChange={(date) => handleDateChange("to", date)}
                                    showMonthYearPicker
                                    minDate={from ? new Date(from.year, from.month - 1, 1) : nextMonth}
                                    className="u_month-picker u_input-small"
                                    popperPlacement="bottom-end"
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
                                        type="billingCycle"
                                    />
                                    <FilterSelect
                                        params={{
                                            options: PRODUCT_ITEMS,
                                            value: selectedProducts,
                                            onChange: (selected) => {
                                                const values = selected ? selected.map(s => s.value) : [];
                                                onFilterChange(values, 'products');
                                            },
                                            isClearable: true,
                                            isMulti: true,
                                            placeholder: 'Select Products'
                                        }}
                                        type="products"
                                    />
                                </React.Fragment>
                            }
                            offset={9999}
                            filtersLength={{
                                category: category || undefined,
                                billingCycle: billingCycle || undefined,
                                products: products?.length > 0 ? products : undefined,
                            }}
                        />
                        <UPopup params={{className: "u_tooltip"}} desc={<span>Download As XLS</span>}>
                            <div className="u_icon-rollover u_filters-icon u_cp u_ml-10" onClick={onDownload}>
                                {downloadLoader ? <Icon.Preloader className="u_spin" fill={COLOR.u_icon_bg} size={18}/> : <Icon.Download fill={COLOR.u_icon_bg} size={18}/>}
                            </div>
                        </UPopup>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Filters;
