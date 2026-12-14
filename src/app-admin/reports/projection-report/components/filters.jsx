import React from 'react';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import useUAlert from "ubs-framework/v2/UAlert";
import SubHeader from "../../../../common/components/sub-header";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import {AMOUNT_FORMAT_OPTIONS, CATEGORY_LIST, PRODUCT_ITEMS} from "../../../../common/constant";
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";

const Filters = ({ totalRecords, search, category, paymentType, products, onFilterChange, onSearchChange, view, onViewChange, amountFormat, onAmountFormatChange, from, to, onDateChange, onDownload, downloadLoader }) => {
    const alert = useUAlert();


    const PAYMENT_TYPE_LIST = [
        {label: 'Monthly', value: '1'},
        {label: 'Quarterly', value: '3'},
        {label: 'Half Yearly', value: '6'},
        {label: 'Yearly', value: '12'},
    ];
    
    const handle = {
        onChange: (value) => {
            onViewChange(value);
        }
    };

    const calculateMonthDifference = (fromDate, toDate) => {
        const monthsDiff = (toDate.year - fromDate.year) * 12 + (toDate.month - fromDate.month);
        return monthsDiff;
    };

    const handleDateChange = (type, date) => {

        if (!date) {
            onDateChange(type, null);
            return;
        }

        const month = date.getMonth() + 1;
        const year = date.getFullYear();
        const newDate = { month, year };

        const startDate = type === "from" ? newDate : from;
        const endDate = type === "to" ? newDate : to;

        if (startDate && endDate) {
            const monthsDiff = calculateMonthDifference(startDate, endDate);

            if (monthsDiff > 23) {
                alert.show({
                    title: `Date Range Exceeds Limit`,
                    description: `<h6>You can select a maximum of 24 months. Please adjust your date range.</h6>`,
                    icon: (
                        <span className="u_icon u_red-bgicon u_m-auto">
                        <Icon.Warning fill="#FF6961" size={30}/>
                    </span>
                    ),
                    onClose: () => alert.hide()
                });
                return;
            }
        }
        onDateChange(type, newDate);
    };

    return (
        <div className="u_header-filters">
            <div className="u_header-filters-title">
                <div className="u_flex u_align-center">
                    <h5 className="u_mr-10">{totalRecords} <span>Companies</span></h5>
                </div>
                <span className="u_small-font u_color-gray">Forecasts invoice dates by billing cycle with Monthly MRR for each company</span>
            </div>
            
            <div className="u_flex u_align-center u_filter-modal">
                <div className="u_form-group u_flex u_align-center">
                    <UFilterSearch
                        search={search}
                        onSearch={onSearchChange}
                        placeholder="Search by Company Name"
                    />
                    <div className="u_filter" style={{position: 'relative', zIndex: 999}}>
                        <FilterSelect
                            params={{
                                options: AMOUNT_FORMAT_OPTIONS,
                                value: AMOUNT_FORMAT_OPTIONS.find(opt => opt.value === amountFormat),
                                onChange: (e) => onAmountFormatChange( e?.value ),
                                isClearable: false,
                                placeholder: 'Amount Display',
                            }}
                            type=""
                        />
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
                                        value: PAYMENT_TYPE_LIST.find(opt => opt.value === paymentType) || null,
                                        onChange: (e) => onFilterChange(e?.value ?? "", 'paymentType'),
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
                            </React.Fragment>
                        }
                        offset={9999}
                        filtersLength={{
                            category: category || undefined,
                            paymentType: paymentType || undefined,
                            products: products?.length > 0 ? products : undefined,
                        }}
                    />
                    <div className="u_filter ">
                        <UInput label="Start Month/Year" datepicker selectDate={from}>
                            <UDatePicker
                                dateFormat="MM/yyyy"
                                placeholderText="Select Month"
                                selected={
                                    from
                                        ? new Date(from.year, from.month - 1, 1)
                                        : null
                                }
                                onChange={(date) => handleDateChange("from", date)}
                                showMonthYearPicker
                                // maxDate={new Date()}
                                className="u_month-picker u_input-small"
                                popperPlacement="bottom-center"
                            />
                        </UInput>
                    </div>
                    <div className={`u_filter `}>
                        <div className={`u_filter-content-inner`}>
                            <UInput label="End Month/Year" datepicker selectDate={to}>
                                <UDatePicker
                                    dateFormat="MM/yyyy"
                                    placeholderText="Select Month"
                                    selected={
                                        to
                                            ? new Date(to.year, to.month - 1, 1)
                                            : null
                                    }
                                    onChange={(date) => handleDateChange("to", date)}
                                    showMonthYearPicker
                                    className="u_month-picker u_input-small"
                                    popperPlacement="bottom-end"
                                    minDate={
                                        from
                                            ? new Date(from.year, from.month - 1, 1)
                                            : null
                                    }
                                    // maxDate={new Date()}
                                />
                            </UInput>
                        </div>
                    </div>
                    <UPopup params={{className: "u_tooltip"}} desc={<span>Download As XLS</span>}>
                        <div className="u_icon-rollover u_filters-icon u_cp" onClick={onDownload}>
                            {downloadLoader ? <Icon.Preloader className="u_spin" fill={COLOR.u_icon_bg} size={18}/> : <Icon.Download fill={COLOR.u_icon_bg} size={18}/>}
                        </div>
                    </UPopup>
                    <div className="u_filter">
                        <div className="u_toggle-button">
                            <UPopup
                                params={{className: "u_tooltip"}}
                                desc={<span>List View</span>}
                            >
                                <div
                                    className={`u_view-button u_list-view ${view === 'list' ? 'u_active' : ''}`}
                                    onClick={() => handle.onChange('list')}>
                                    <Icon.ListData fill={view === 'list' ? COLOR.u_blue : COLOR.u_icon_bg} size={14}/>
                                </div>
                            </UPopup>
                            
                            <UPopup
                                params={{className: "u_tooltip"}}
                                desc={<span>Chart View</span>}
                            >
                                <div
                                    className={`u_view-button u_grid-view ${view === 'chart' ? 'u_active' : ''}`}
                                    onClick={() => handle.onChange('chart')}>
                                    <Icon.ChartData fill={view === 'chart' ? COLOR.u_blue : COLOR.u_icon_bg} size={14}/>
                                </div>
                            </UPopup>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Filters;
