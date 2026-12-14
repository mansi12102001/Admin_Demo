import React, {useState, useEffect, useRef} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "ubs-framework/v2/common/constant";
import useUAlert from "ubs-framework/v2/UAlert";
import * as Icon from 'ubs-icons';
import {AMOUNT_FORMAT_OPTIONS, PRODUCT_ITEMS, CATEGORY_LIST} from "../../../../common/constant";
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";
import Popup from "reactjs-popup";

const PAYMENT_TYPE_LIST = [
    {label: 'Monthly', value: '1'},
    {label: 'Quarterly', value: '3'},
    {label: 'Half Yearly', value: '6'},
    {label: 'Yearly', value: '12'},
];

const Filters = ({ totalRecords, search, onSearchChange, from, to, onDateChange, view, onViewChange, amountFormat, onAmountFormatChange, onDownload, downloadLoader, category, billingCycle, products, onFilterChange }) => {
    const alert = useUAlert();
    const dispatch = useDispatch();
    const _MRF = useSelector(e => e.auth.mrrFilter);
    const mrrPopupRef = useRef(null);

    const [mrrRange, setMrrRange] = useState({
        from: _MRF?.mrrRange?.from || '',
        to: _MRF?.mrrRange?.to || ''
    });

    useEffect(() => {
        setMrrRange({
            from: _MRF?.mrrRange?.from || '',
            to: _MRF?.mrrRange?.to || ''
        });
    }, [_MRF?.mrrRange]);

    const handle = {
        onChange: (value) => {
            onViewChange(value);
        },
        rangeChange: (val, name) => {
            setMrrRange(prev => ({ ...prev, [name]: val }));
        },
        applyRange: () => {
            dispatch({ type: "MRR_FILTER", payload: { mrrRange } });
        },
        removeRange: (e) => {
            e.stopPropagation();
            setMrrRange({ from: '', to: '' });
            dispatch({ type: "MRR_FILTER", payload: { mrrRange: { from: '', to: '' } } });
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

            if (monthsDiff > 11) {
                alert.show({
                    title: `Date Range Exceeds Limit`,
                    description: `<h6>You can select a maximum of 12 months. Please adjust your date range.</h6>`,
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
                <span className="u_small-font u_color-gray">Monthly trend of MRR, revenue collected, pending and overdue amounts</span>
            </div>

            <div className="u_flex u_align-center u_filter-modal u_mrr-report">
                <div className="u_form-group u_flex u_align-center">
                    <UFilterSearch search={search} onSearch={onSearchChange} placeholder="Search by Company Name"/>
                    <div className="u_filter" style={{position: 'relative', zIndex: 999}}>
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
                            <UInput label="Start Month/Year" datepicker selectDate={from}>
                                <UDatePicker
                                    dateFormat="MM/yyyy"
                                    placeholderText="Select Month"
                                    selected={ from ? new Date(from.year, from.month - 1, 1) : null}
                                    onChange={(date) => handleDateChange("from", date)}
                                    showMonthYearPicker
                                    maxDate={new Date()}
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
                                    selected={to ? new Date(to.year, to.month - 1, 1) : null}
                                    onChange={(date) => handleDateChange("to", date)}
                                    showMonthYearPicker
                                    className="u_month-picker u_input-small"
                                    popperPlacement="bottom-end"
                                    minDate={from ? new Date(from.year, from.month - 1, 1) : null}
                                    maxDate={new Date()}
                                />
                            </UInput>
                        </div>
                    </div>

                    <Popup
                        ref={mrrPopupRef}
                        trigger={open => (
                            <div className={`u_filter u_filter-select ${(mrrRange?.from || mrrRange?.to) ? 'active' : ''}`}>
                                <div className="u_select__control">
                                    <div className="u_select__single-value u_py-6 u_pl-6 u_pr-10">
                                        <div className="u_flex u_align-center">
                                            <Icon.Loan size={14} fill={(mrrRange?.from || mrrRange?.to) ? COLOR.u_blue : COLOR.u_icon_bg}/>
                                            <span className="u_flex u_mx-8">
                                                {(mrrRange?.from || mrrRange?.to)
                                                    ? `MRR: ${mrrRange?.from || 0} - ${mrrRange?.to || '∞'}`
                                                    : 'MRR Range'}
                                            </span>
                                            {(mrrRange?.from || mrrRange?.to) &&
                                            <span className="u_lh-0 u_cp" onClick={handle.removeRange}>
                                                <Icon.Close size={14} fill={COLOR.u_blue}/>
                                            </span>}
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
                        onClose={handle.applyRange}
                        contentStyle={{zIndex: 100000005}}
                        overlayStyle={{zIndex: 100000005}}
                    >
                        <div className="u_popover u_custom-menu u_p-15" style={{width: '300px'}}>
                            <div className="u_row">
                                <div className="u_col-6">
                                    <UInput label="From">
                                        <input className="u_input-small" type="number" name="from" placeholder=" " value={mrrRange?.from}
                                               onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                               autoComplete="off" onWheel={e => e.target.blur()} onChange={e => handle.rangeChange(e?.target?.value, 'from')}/>
                                    </UInput>
                                </div>
                                <div className="u_col-6">
                                    <UInput label="To">
                                        <input className="u_input-small" type="number" name="to" placeholder=" " value={mrrRange?.to}
                                               onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                               autoComplete="off" onWheel={e => e.target.blur()} onChange={e => handle.rangeChange(e?.target?.value, 'to')}/>
                                    </UInput>
                                </div>
                            </div>
                        </div>
                    </Popup>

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
                            billingCycle: billingCycle || undefined,
                            products: products?.length > 0 ? products : undefined,
                        }}
                    />
                </div>

                <UPopup params={{className: "u_tooltip"}} desc={<span>Download As XLS</span>}>
                    <div className="u_icon-rollover u_filters-icon u_cp u_ml-10" onClick={onDownload}>
                        {downloadLoader ? <Icon.Preloader className="u_spin" fill={COLOR.u_icon_bg} size={18}/> : <Icon.Download fill={COLOR.u_icon_bg} size={18}/>}
                    </div>
                </UPopup>

                <div className="u_filter u_ml-10">
                    <div className="u_toggle-button">
                        <UPopup params={{className: "u_tooltip"}} desc={<span>List View</span>}>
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
    );
};

export default Filters;
