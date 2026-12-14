import React from 'react';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import {CATEGORY_LIST, PRODUCT_ITEMS, AMOUNT_FORMAT_OPTIONS} from "../../../../common/constant";
import {FilterSelect} from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";
import useAmountDisplay from "../../../../common/components/hooks/useAmountDisplay";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';

const PAYMENT_TYPE_LIST = [
    {label: 'Monthly', value: '1'},
    {label: 'Quarterly', value: '3'},
    {label: 'Half Yearly', value: '6'},
    {label: 'Yearly', value: '12'},
];

const PAID_STATUS_LIST = [
    {label: 'Paid', value: 'paid'},
    {label: 'Unpaid', value: 'unpaid'},
];

const Filters = ({
    totalRecords,
    grandTotal,
    search,
    onSearchChange,
    month,
    year,
    onDateChange,
    paidStatus,
    category,
    billingCycle,
    products,
    onFilterChange,
    onDownload,
    downloadLoader,
    amountFormat,
    onAmountFormatChange,
}) => {
    const {renderAmount} = useAmountDisplay();

    const handleDateChange = (date) => {
        if (!date) {
            onDateChange("month", null);
            return;
        }
        const m = date.getMonth() + 1;
        const y = date.getFullYear();
        onDateChange("date", {month: m, year: y});
    };

    const selectedProducts = Array.isArray(products)
        ? PRODUCT_ITEMS.filter(opt => products.includes(opt.value))
        : [];

    return (
        <div className="u_layout-header">
            <div className="u_flex u_align-center u_content-between u_w-100 u_px-20 u_py-10">
                <div className="u_header-filters-title">
                    <div className="u_flex u_align-center">
                        <h5 className="u_mr-10">{totalRecords} <span>Churned Companies</span></h5>
                        <span className="u_ml-10 u_font-14 u_color-red u_fw-600">
                            MRR Loss: {renderAmount(grandTotal?.totalChurnedMRR || 0, {format: 'full', currency: "INR"})}
                        </span>
                    </div>
                    <span className="u_small-font u_color-gray">Companies that have been disabled or deactivated with their last active details</span>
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
                            <FilterSelect
                                params={{
                                    options: PAID_STATUS_LIST,
                                    value: PAID_STATUS_LIST.find(opt => opt.value === paidStatus) || null,
                                    onChange: (e) => onFilterChange(e?.value ?? "", 'paidStatus'),
                                    isClearable: true,
                                    placeholder: 'Paid Status',
                                }}
                                type="paidStatus"
                            />
                        </div>

                        <div className="u_filter">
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
