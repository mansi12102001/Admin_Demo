import React from 'react';
import moment from 'moment';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import UDatePicker from "ubs-framework/v2/UDatePicker";

const Filters = ({ totalRecords, search, onSearchChange,date,onDateChange, view, onViewChange }) => {
    
    const handle = {
        onChange: (value) => {
            onViewChange(value);
        }
    };

    return (
        <div className="u_header-filters">
            <div className="u_header-filters-title">
                <div className="u_flex u_align-center">
                    <h5 className="u_mr-10">{totalRecords} <span>Companies</span></h5>
                </div>
                <span className="u_small-font u_color-gray">Daily attendance statistics across all tenant companies</span>
            </div>

            <div className="u_flex u_align-center u_filter-modal">
                <div className="u_form-group u_flex u_align-center">
                    <UFilterSearch
                        search={search}
                        onSearch={onSearchChange}
                        placeholder="Search by Company Name"
                    />
                    <div className="u_filter u_filter-date">
                        <UDatePicker
                            dateFormat="dd/MM/yyyy"
                            selected={date}
                            onChange={onDateChange}
                            maxDate={new Date()}
                            showDisabledMonthNavigation
                            placeholderText="Select Date"
                            popperPlacement="bottom-end"
                        />
                    </div>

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
