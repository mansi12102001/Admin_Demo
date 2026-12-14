import React from "react";
import { useDispatch, useSelector } from "react-redux";
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";
import {FilterMultiSelect, FilterSelect} from "ubs-framework/v2/common/UFilters/FilterSelect/filter-select";
import UDateRangePicker from "ubs-framework/v2/UDateRangePicker";
import {PAYMENT_STATUS_OPTIONS, PRODUCT_ITEMS} from "../../../../common/constant";

const productAliasMap = {
    "pms": "Project",
    "recruit": "ATS",
};

const PRODUCT_ITEMS_DISPLAY = PRODUCT_ITEMS.map(item => ({
    ...item,
    label: productAliasMap[item.value] ? productAliasMap[item.value] : item.label,
}));
import { getDateList } from "ubs-framework/v2/common/function";
import useUAlert from "ubs-framework/v2/UAlert";

const Filters = ({reduxKey,actionType}) => {
    const dispatch = useDispatch();
    const alert = useUAlert();
    const _PIF =  useSelector(e => e.auth[reduxKey]);

    const handle = {
        change: (e, name) => {
            dispatch({
                type: actionType,
                payload: {
                    [name]: e?.value ?? "",
                    currentPage: 1
                }
            });
        },

        date: (date) => {
            if (getDateList(date?.startDate, date?.endDate)?.length <= 365) {
                dispatch({
                    type: actionType,
                    payload: {
                        startDate: date?.startDate,
                        endDate: date?.endDate,
                        currentPage: 1
                    }
                });
            } else {
                alert.show({
                    title: "Oops!",
                    description: "Maximum 365 days range allowed"
                });
            }
        }
    };

    return (
        <UFilters
            filters={null}
            offset={9999}
            filtersLength={{
                dateRange: (_PIF?.startDate && _PIF?.endDate) || undefined,
                products: _PIF?.products?.length
                    ? _PIF.products
                    : undefined,
                paymentStatus: _PIF?.paymentStatus || undefined
            }}
            innerFilters={
                <>
                    {/* Created Date */}
                    <div className="u_filter u_filter-daterange">
                        <UDateRangePicker
                            filterName="Created Date"
                            startDate={_PIF?.startDate}
                            endDate={_PIF?.endDate}
                            onClose={handle.date}
                            maxDate={new Date()}
                            isClearable
                        />
                    </div>
                    <FilterMultiSelect
                        options={PRODUCT_ITEMS_DISPLAY}
                        value={PRODUCT_ITEMS_DISPLAY.filter(opt =>
                            Array.isArray(_PIF?.products)
                                ? _PIF.products.includes(opt.value)
                                : false
                        )}
                        change={(e) =>
                            dispatch({
                                type: actionType,
                                payload: {
                                    products: e ? e.map(item => item.value) : [],
                                    currentPage: 1
                                }
                            })
                        }
                        type="product"
                        placeholder="Select Product"
                    />

                    {/* Payment Status */}
                    <FilterSelect
                        params={{
                            options: PAYMENT_STATUS_OPTIONS,
                            value: PAYMENT_STATUS_OPTIONS.find(
                                opt => opt.value === _PIF?.paymentStatus
                            ),
                            onChange: (e) => handle.change(e, "paymentStatus"),
                            isClearable: true,
                            placeholder: "Payment Status"
                        }}
                        type="paymentStatus"
                    />
                </>
            }
        />
    );
};

export default Filters;
