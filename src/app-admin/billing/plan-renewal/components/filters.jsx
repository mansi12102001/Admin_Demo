import React from 'react';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";
import UPopup from "ubs-framework/v2/UPopup";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import { CATEGORY_LIST } from "../../../../common/constant";

const PRODUCT_OPTIONS = [
    { label: 'HRMS', value: 'hrms' },
    { label: 'PMS', value: 'pms' },
    { label: 'Chat', value: 'chat' },
    { label: 'Performance', value: 'performance' },
    { label: 'Payroll', value: 'payroll' },
    { label: 'Survey', value: 'survey' },
    { label: 'Recruit', value: 'recruit' },
    { label: 'Assets', value: 'assets' },
    { label: 'Super Track', value: 'track' },
    { label: 'VMS', value: 'vms' },
    { label: 'Compliance', value: 'compliance' },
];

const BILLING_CYCLE_OPTIONS = [
    { label: 'Monthly', value: 1 },
    { label: 'Quarterly', value: 3 },
    { label: 'Half Yearly', value: 6 },
    { label: 'Yearly', value: 12 },
];

const INVOICE_STATUS_OPTIONS = [
    { label: 'Generated', value: 'Generated' },
    { label: 'Not Generated', value: 'Not Generated' },
    { label: 'Partial', value: 'Partial' },
];

const Filters = ({
    totalRecords,
    search,
    month,
    year,
    products,
    billingCycles,
    categories,
    invoiceStatus,
    onFilterChange,
    onSearchChange,
    onGenerateAll,
    generatingAll,
    onDownload,
    downloading,
}) => {

    const handleMonthChange = (date) => {
        if (!date) return;
        onFilterChange(date.getMonth(), 'month');
        onFilterChange(date.getFullYear(), 'year');
        onFilterChange(1, 'currentPage');
    };

    return (
        <div className="u_header-filters">
            <div className="u_header-filters-title">
                <div className="u_flex u_align-center">
                    <h5 className="u_mr-10">{totalRecords} <span>Renewals</span></h5>
                </div>
            </div>

            <div className="u_flex u_align-center u_filter-modal">
                <div className="u_form-group u_flex u_align-center">
                    <UFilterSearch
                        search={search}
                        onSearch={onSearchChange}
                        placeholder="Search by Company / OrgId"
                    />
                    <UFilters
                        filters={null}
                        innerFilters={
                            <React.Fragment>
                                <FilterSelect
                                    params={{
                                        options: PRODUCT_OPTIONS,
                                        value: PRODUCT_OPTIONS.filter(opt => products?.includes(opt.value)),
                                        onChange: (selected) => onFilterChange(
                                            selected ? (Array.isArray(selected) ? selected.map(s => s.value) : [selected.value]) : [],
                                            'products'
                                        ),
                                        isClearable: true,
                                        isMulti: true,
                                        placeholder: 'Select Product'
                                    }}
                                    type="products"
                                />
                                <FilterSelect
                                    params={{
                                        options: BILLING_CYCLE_OPTIONS,
                                        value: BILLING_CYCLE_OPTIONS.filter(opt => billingCycles?.includes(opt.value)),
                                        onChange: (selected) => onFilterChange(
                                            selected ? (Array.isArray(selected) ? selected.map(s => s.value) : [selected.value]) : [],
                                            'billingCycles'
                                        ),
                                        isClearable: true,
                                        isMulti: true,
                                        placeholder: 'Select Billing Cycle'
                                    }}
                                    type="billingCycles"
                                />
                                <FilterSelect
                                    params={{
                                        options: CATEGORY_LIST,
                                        value: CATEGORY_LIST.filter(opt => categories?.includes(opt.value)),
                                        onChange: (selected) => onFilterChange(
                                            selected ? (Array.isArray(selected) ? selected.map(s => s.value) : [selected.value]) : [],
                                            'categories'
                                        ),
                                        isClearable: true,
                                        isMulti: true,
                                        placeholder: 'Select Category'
                                    }}
                                    type="categories"
                                />
                                <FilterSelect
                                    params={{
                                        options: INVOICE_STATUS_OPTIONS,
                                        value: INVOICE_STATUS_OPTIONS.find(opt => opt.value === invoiceStatus) || null,
                                        onChange: (e) => onFilterChange(e?.value ?? "", 'invoiceStatus'),
                                        isClearable: true,
                                        placeholder: 'Invoice Status'
                                    }}
                                    type="invoiceStatus"
                                />
                            </React.Fragment>
                        }
                        offset={9999}
                        filtersLength={{
                            products: products?.length ? products : undefined,
                            billingCycles: billingCycles?.length ? billingCycles : undefined,
                            categories: categories?.length ? categories : undefined,
                            invoiceStatus: invoiceStatus || undefined,
                        }}
                    />
                    <div className="u_filter">
                        <UInput label="Month" datepicker selectDate={month !== undefined ? { month: month + 1, year } : null}>
                            <UDatePicker
                                dateFormat="MM/yyyy"
                                placeholderText="Select Month"
                                selected={month !== undefined ? new Date(year, month, 1) : null}
                                onChange={handleMonthChange}
                                showMonthYearPicker
                                className="u_month-picker u_input-small"
                                popperPlacement="bottom-end"
                            />
                        </UInput>
                    </div>
                    <div className="u_filter">
                        {downloading ? (
                            <UPopup
                                inModal
                                params={{ className: "u_tooltip u_tooltip-full" }}
                                desc={<span>Downloading report...</span>}
                            >
                                <span className="u_flex u_ml-5">
                                    <Icon.Preloader size={24} color1={COLOR.u_blue} color2={COLOR.u_blue} />
                                </span>
                            </UPopup>
                        ) : (
                            <UPopup
                                params={{ className: "u_tooltip" }}
                                desc={<span>Download Report</span>}
                            >
                                <span
                                    className="u_icon-rollover u_flex u_cp u_ml-5"
                                    onClick={onDownload}
                                >
                                    <Icon.Download size={18} className="u_m-auto" fill={COLOR.u_blue} />
                                </span>
                            </UPopup>
                        )}
                    </div>
                    <div className="u_filter">
                        {generatingAll ? (
                            <UPopup
                                inModal
                                params={{ className: "u_tooltip u_tooltip-full" }}
                                desc={<span>Generating invoices for all companies. Please wait...</span>}
                            >
                                <span className="u_flex u_ml-5">
                                    <Icon.Preloader size={24} color1={COLOR.u_blue} color2={COLOR.u_blue} />
                                </span>
                            </UPopup>
                        ) : (
                            <UPopup
                                params={{ className: "u_tooltip" }}
                                desc={<span>Generate All Invoices</span>}
                            >
                                <span
                                    className="u_icon-rollover u_flex u_cp u_ml-5"
                                    onClick={onGenerateAll}
                                >
                                    <Icon.AddFile size={18} className="u_m-auto" fill={COLOR.u_blue} />
                                </span>
                            </UPopup>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Filters;
