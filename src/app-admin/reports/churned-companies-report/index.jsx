/*** Churned Companies Report ***/
import React, {useState, useEffect, useRef} from 'react';
import {useDispatch, useSelector} from "react-redux";
import {churnedCompaniesReportList, downloadReport} from "../../../store/action/reports";
import Pagination from 'ubs-framework/v2/common/UPagination';
import Filters from "./components/filters";
import List from "./components/list";

const ChurnedCompaniesReport = () => {
    const _CCF = useSelector(e => e.auth.churnedCompaniesFilter);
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
                const restorePage = pageBeforeSearchRef.current || _CCF?.currentPage;
                pageBeforeSearchRef.current = null;
                dispatch({type: "CHURNED_COMPANIES_FILTER", payload: {search: "", currentPage: restorePage}});
            } else {
                if (!pageBeforeSearchRef.current) {
                    pageBeforeSearchRef.current = _CCF?.currentPage;
                }
                dispatch({type: "CHURNED_COMPANIES_FILTER", payload: {search: e, currentPage: 1}});
            }
        }
    };

    const getList = () => {
        setLoader(true);

        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        const params = {
            limit: _CCF?.limit || 20,
            currentPage: _CCF?.currentPage || 1,
            month: _CCF?.month || currentMonth,
            year: _CCF?.year || currentYear,
            category: _CCF?.category || "",
            billingCycle: _CCF?.billingCycle || "",
            products: _CCF?.products || [],
        };

        if (_CCF?.search) params.search = _CCF.search;
        if (_CCF?.paidStatus === "paid") params.isPaid = true;
        else if (_CCF?.paidStatus === "unpaid") params.isPaid = false;

        dispatch(churnedCompaniesReportList(params, (res) => {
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
    }, [_CCF?.currentPage, _CCF?.limit, _CCF?.search, _CCF?.month, _CCF?.year, _CCF?.paidStatus, _CCF?.category, _CCF?.billingCycle, JSON.stringify(_CCF?.products)]);

    const onChangePagination = (data) => {
        dispatch({type: "CHURNED_COMPANIES_FILTER", payload: {..._CCF, limit: data?.limit, currentPage: data?.currentPage}});
    };

    const now = new Date();
    const handleDownload = () => {
        setDownloadLoader(true);
        const params = {
            month: _CCF?.month || (now.getMonth() + 1), year: _CCF?.year || now.getFullYear(),
            category: _CCF?.category || "", billingCycle: _CCF?.billingCycle || "", products: _CCF?.products || [],
        };
        if (_CCF?.search) params.search = _CCF.search;
        if (_CCF?.paidStatus === "paid") params.isPaid = true;
        else if (_CCF?.paidStatus === "unpaid") params.isPaid = false;
        dispatch(downloadReport('downloadChurnedCompanies', params, () => setDownloadLoader(false)));
    };

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <Filters
                    totalRecords={totalRecords}
                    grandTotal={grandTotal}
                    search={_CCF?.search}
                    month={_CCF?.month}
                    year={_CCF?.year}
                    paidStatus={_CCF?.paidStatus}
                    category={_CCF?.category}
                    billingCycle={_CCF?.billingCycle}
                    products={_CCF?.products}
                    onSearchChange={(e) => handle.onSearchChange(e)}
                    onDateChange={(type, value) => {
                        dispatch({
                            type: "CHURNED_COMPANIES_FILTER",
                            payload: {..._CCF, month: value.month, year: value.year, currentPage: 1}
                        });
                    }}
                    onFilterChange={(value, name) => {
                        dispatch({
                            type: "CHURNED_COMPANIES_FILTER",
                            payload: {..._CCF, [name]: value, currentPage: 1}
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
                        page={_CCF?.currentPage || 1}
                        limit={_CCF?.limit || 20}
                        total={totalRecords}
                    />
                </div>
            </div>
        </React.Fragment>
    );
};

export default ChurnedCompaniesReport;
