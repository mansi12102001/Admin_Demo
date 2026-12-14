/*** Upcoming Billing Report ***/
import React, {useState, useEffect, useRef} from 'react';
import {useDispatch, useSelector} from "react-redux";
import {upcomingBillingReportList, downloadReport} from "../../../store/action/reports";
import Pagination from 'ubs-framework/v2/common/UPagination';
import Filters from "./components/filters";
import List from "./components/list";

const UpcomingBillingReport = () => {
    const _UBF = useSelector(e => e.auth.upcomingBillingFilter);
    const dispatch = useDispatch();
    const pageBeforeSearchRef = useRef(null);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [grandTotal, setGrandTotal] = useState({});
    const [downloadLoader, setDownloadLoader] = useState(false);
    const [amountFormat, setAmountFormat] = useState('full');

    const handle = {
        onSearchChange: (e) => {
            if (!e || e.length === 0) {
                const restorePage = pageBeforeSearchRef.current || _UBF?.currentPage;
                pageBeforeSearchRef.current = null;
                dispatch({type: "UPCOMING_BILLING_FILTER", payload: {search: "", currentPage: restorePage}});
            } else {
                if (!pageBeforeSearchRef.current) {
                    pageBeforeSearchRef.current = _UBF?.currentPage;
                }
                dispatch({type: "UPCOMING_BILLING_FILTER", payload: {search: e, currentPage: 1}});
            }
        }
    };

    const getList = () => {
        setLoader(true);

        const params = {
            limit: _UBF?.limit || 20,
            currentPage: _UBF?.currentPage || 1,
            category: _UBF?.category || "",
            products: _UBF?.products || [],
            from: _UBF?.from,
            to: _UBF?.to,
        };

        if (_UBF?.search) params.search = _UBF.search;
        if (_UBF?.billingCycle) params.billingCycle = _UBF.billingCycle;

        dispatch(upcomingBillingReportList(params, (res) => {
            if (res?.statusCode === 200) {
                setLoader(false);
                setList(res?.result?.data || []);
                setGrandTotal(res?.result?.grandTotal || {});
                setTotalRecords(res?.result?.totalCount || 0);
            } else {
                setLoader(false);
                setList([]);
                setGrandTotal({});
                setTotalRecords(0);
            }
        }));
    };

    useEffect(() => {
        getList();
    }, [
        _UBF?.currentPage, _UBF?.limit, _UBF?.search, _UBF?.category, _UBF?.billingCycle,
        JSON.stringify(_UBF?.products), JSON.stringify(_UBF?.from), JSON.stringify(_UBF?.to)
    ]);

    const onChangePagination = (data) => {
        dispatch({type: "UPCOMING_BILLING_FILTER", payload: {..._UBF, limit: data?.limit, currentPage: data?.currentPage}});
    };

    const handleDownload = () => {
        setDownloadLoader(true);
        const params = {
            category: _UBF?.category || "", products: _UBF?.products || [],
            from: _UBF?.from, to: _UBF?.to,
        };
        if (_UBF?.search) params.search = _UBF.search;
        if (_UBF?.billingCycle) params.billingCycle = _UBF.billingCycle;
        dispatch(downloadReport('downloadUpcomingBilling', params, () => setDownloadLoader(false)));
    };

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <Filters
                    totalRecords={totalRecords}
                    grandTotal={grandTotal}
                    search={_UBF?.search}
                    category={_UBF?.category}
                    products={_UBF?.products}
                    billingCycle={_UBF?.billingCycle}
                    from={_UBF?.from}
                    to={_UBF?.to}
                    onSearchChange={(e) => handle.onSearchChange(e)}
                    onDateChange={(type, value) => {
                        dispatch({
                            type: "UPCOMING_BILLING_FILTER",
                            payload: {..._UBF, [type]: value, currentPage: 1}
                        });
                    }}
                    onFilterChange={(value, name) => {
                        dispatch({
                            type: "UPCOMING_BILLING_FILTER",
                            payload: {..._UBF, [name]: value, currentPage: 1}
                        });
                    }}
                    onDownload={handleDownload}
                    downloadLoader={downloadLoader}
                    amountFormat={amountFormat}
                    onAmountFormatChange={setAmountFormat}
                />

                <List
                    list={list}
                    loader={loader}
                    grandTotal={grandTotal}
                    amountFormat={amountFormat}
                />

                <div className="">
                    <Pagination
                        onChange={onChangePagination}
                        pageCount={totalRecords}
                        page={_UBF?.currentPage || 1}
                        limit={_UBF?.limit || 20}
                        total={totalRecords}
                    />
                </div>
            </div>
        </React.Fragment>
    );
};

export default UpcomingBillingReport;
