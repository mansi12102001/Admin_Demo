import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import { FilterSelect, FilterMultiSelect } from "ubs-framework/v2/common/UFilters/FilterSelect/filter-select";
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";
import UInput from "ubs-framework/v2/UInput";
import {CATEGORY_LIST, COLOR, PRODUCT_ITEMS} from '../../../../common/constant';
import * as Icon from 'ubs-icons';

const Filters = ({ totalRecords, search, onSearchChange }) => {
    const dispatch = useDispatch();
    const _PUF = useSelector(e => e.auth.productUsageFilter);

    const handle = {
        change: (e, name) => {
            let value;
            if (name === 'products') {
                value = e ? e.map(item => item.value) : [];
            } else if (name === 'minEmployee' || name === 'maxEmployee') {
                value = e?.target?.value ?? "";
            } else {
                value = e?.value ?? "";
            }

            dispatch({
                type: "PRODUCT_USAGE_FILTER",
                payload: {
                    [name]: value,
                    currentPage: 1
                }
            });
        }
    };

    return (
        <div className="u_header-filters">
            <div className="u_header-filters-title">
                <div className="u_flex u_align-center">
                    <h5 className="u_mr-10">{totalRecords} <span>Companies</span></h5>
                </div>
                <span className="u_small-font u_color-gray">Company and employee count per product module</span>
            </div>

            <div className="u_flex u_align-center u_filter-modal">
                <div className="u_flex u_align-center">
                    <div className="u_form-group u_flex u_align-center u_mr-10">
                        <UFilterSearch
                            search={search}
                            onSearch={onSearchChange}
                            placeholder="Search by Company Name"
                        />
                    </div>
                </div>

                <UFilters
                    filters={null}
                    innerFilters={
                        <React.Fragment>
                            {/* Category Filter */}
                            <FilterSelect
                                params={{
                                    options: CATEGORY_LIST,
                                    value: CATEGORY_LIST.find(opt => opt.value === _PUF?.category) || null,
                                    onChange: (e) => handle.change(e, 'category'),
                                    isClearable: true,
                                    placeholder: 'Select Category'
                                }}
                                type="category"
                            />

                            {/* Products Filter */}
                            <FilterMultiSelect
                                options={PRODUCT_ITEMS}
                                value={PRODUCT_ITEMS.filter(opt => _PUF?.products?.includes(opt.value))}
                                change={(e) => handle.change(e, 'products')}
                                type="products"
                                placeholder="Select Products"
                            />

                            {/* Employee Range Filter */}
                            <div className="u_filter_group">
                            <div className="u_flex u_align-center" style={{ columnGap: '6px' }}>
                                    <UInput label="Min Employee">
                                        <input
                                            type="number"
                                            placeholder=""
                                            value={_PUF?.minEmployee || ""}
                                            onChange={(e) => handle.change(e, 'minEmployee')}
                                            className="u_input-small u_w-full"
                                        />
                                    </UInput>
                                    <span>
                                        <Icon.WidgetSetting  size={12}/>
                                    </span>
                                    <UInput label="Max Employee">
                                        <input
                                            type="number"
                                            placeholder=""
                                            value={_PUF?.maxEmployee || ""}
                                            onChange={(e) => handle.change(e, 'maxEmployee')}
                                            className=" u_input-small u_w-full"
                                        />
                                    </UInput>
                                </div>
                            </div>
                        </React.Fragment>
                    }
                    offset={9999}
                    filtersLength={{
                        category: _PUF?.category || undefined,
                        products: _PUF?.products?.length > 0 ? true : undefined,
                        minEmployee: _PUF?.minEmployee || undefined,
                        maxEmployee: _PUF?.maxEmployee || undefined,
                    }}
                />
            </div>
        </div>
    );
};

export default Filters;
