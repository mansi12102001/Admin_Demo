import React from 'react';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import UToggleSwitch from "ubs-framework/v2/UToggleSwitch"

const GROUP_BY_OPTIONS = [
    { label: 'Day', value: 1 },
    { label: 'Week', value: 2 },
    { label: 'Month', value: 3 },
];

const Filters = ({ totalRecords, search, onSearchChange, view, onViewChange, showPercentage, onTogglePercentage, groupBy, onGroupByChange }) => {
    
    const handle = {
        onChange: (value) => {
            onViewChange(value);
        }
    };

    return (
        <div className="u_header-filters">
            <div className="u_header-filters-title">
                <div className="u_flex u_align-center">
                    <h5 className="u_mr-10">{totalRecords} <span> Companies</span></h5>
                </div>
                <span className="u_small-font u_color-gray">Week-over-week active employee count changes across companies</span>
            </div>

            <div className="u_flex u_align-center u_filter-modal">
                <div className="u_form-group u_flex u_align-center">

                    {/* Group By Filter */}
                    <div className="u_flex u_align-center u_mr-10">
                        <span className="u_small-font u_fw-600 u_color-font u_mr-8" style={{ whiteSpace: 'nowrap' }}>Group By:</span>
                        <div className="u_flex u_align-center" style={{ border: '1px solid #e4e4e4', borderRadius: '0.4rem', overflow: 'hidden' }}>
                            {GROUP_BY_OPTIONS.map((option) => (
                                <div key={option.value} className={`u_cp u_px-10 u_py-7 u_font u_font-12 ${groupBy === option.value ? 'u_fw-600' : 'u_fw-500'}`}
                                    style={{
                                        backgroundColor: groupBy === option.value ? '#007AFF' : '#ffffff',
                                        color: groupBy === option.value ? '#ffffff' : '#4E525F',
                                        borderRight: option.value !== 'month' ? '1px solid #e4e4e4' : 'none',
                                        transition: 'all 0.2s ease',
                                    }}
                                    onClick={() => onGroupByChange && onGroupByChange(option.value)}
                                >
                                    {option.label}
                                </div>
                            ))}
                        </div>
                    </div>

                    <UToggleSwitch
                        id={`Show`}
                        label={"Show %"}
                        checked={showPercentage}
                        onChange={() => onTogglePercentage(!showPercentage)}
                        disabled={false}
                    />
                    <UFilterSearch
                        search={search}
                        onSearch={onSearchChange}
                        placeholder="Search by Company Name"
                    />
                    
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
