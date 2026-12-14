import React from 'react';
import moment from 'moment';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';

const Filters = ({ totalRecords, search, onSearchChange, onViewChange }) => {



    return (
        <div className="u_header-filters">
            <div className="u_header-filters-title">
                <div className="u_flex u_align-center">
                    <h5 className="u_mr-10">{totalRecords} <span>Companies</span></h5>
                </div>
                <span className="u_small-font u_color-gray">Weekly attendance patterns and trends across companies</span>
            </div>
            <div className="u_flex u_align-center u_filter-modal">
                <div className="u_form-group u_flex u_align-center">
                    <UFilterSearch
                        search={search}
                        onSearch={onSearchChange}
                        placeholder="Search by Company Name or Billing Name..."
                    />
                </div>
            </div>
        </div>
    );
};

export default Filters;
