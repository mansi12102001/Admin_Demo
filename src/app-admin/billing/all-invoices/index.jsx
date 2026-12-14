import React, {useEffect, useMemo, useState} from 'react';
import SubHeader from "../../../common/components/sub-header";
import * as UTable from "ubs-framework/v2/common/UTable";
import {useDispatch, useSelector} from "react-redux";
import {COMPANY_STATUS, STATUS_OPTIONS, } from "../../../common/constant";
import UTags from "ubs-framework/v2/UTags";
import {getDateList, getKeyName, getName, isMobileDevice, numberWithComaToFixed} from 'ubs-framework/v2/common/function';
import {FORMAT} from 'ubs-framework/v2/common/constant';
import {useHistory} from "react-router-dom";
import moment from 'moment';
import UDateRangePicker from 'ubs-framework/v2/UDateRangePicker';
import {FilterSelect} from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import {showMoreText} from "ubs-framework/v2/Utooltip";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UPopup from 'ubs-framework/v2/UPopup';
import useUAC from "ubs-framework/v2/hooks/useUAC";
import useUAlert from "ubs-framework/v2/UAlert";
import InvoiceTemplate from "../../../app-admin/customer/company/invoice-list/components/invoice-template";
import UTabs from "ubs-framework/v2/UTabs";
import TabHeader from "ubs-framework/v2/UTabs/TabHeader";
import TabContent from "ubs-framework/v2/UTabs/TabContent";
import ProformaInvoice from "./proforma-invoice";
import TaxInvoice from "./tax-invoice";

const AllInvoice = () => {
    const history = useHistory();
    const [activeTab, setActiveTab] = useState(  0);
    const _P_PI = useUAC("billing", "proformaInvoice")
    const _P_TI = useUAC("billing", "taxInvoice")

    const showTaxInvoice = false;

    useEffect(() => {
        if (_P_PI?.read) {
            setActiveTab(0);
        } else if (_P_TI?.read) {
            setActiveTab(_P_TI?.read ? 1 : 0);
        }
    }, [_P_PI, _P_TI]);

    useEffect(() => {
        /**
         * Check if active tab is present then update state
         * */
        if (history?.location?.state?.hasOwnProperty('activeTab')) {
            history.replace({...history.location, state: null});
        }
    }, []);

    return (
        <React.Fragment>
            <div className="u_layout-list">
                <UTabs selectedTab={activeTab} func={e => setActiveTab(e)}>
                    <TabHeader>
                        {_P_PI?.read && <a>Proforma Invoice</a>}
                        {_P_TI?.read && <a>Tax Invoice</a>}
                    </TabHeader>

                    <TabContent>
                        {_P_PI?.read && <ProformaInvoice/>}
                        {_P_TI?.read && <TaxInvoice/>}
                    </TabContent>
                </UTabs>
            </div>
        </React.Fragment>
    );
};

export default AllInvoice;