import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from "react-redux";
import { categoryMrrReportList, downloadReport } from "../../../store/action/reports";
import Pagination from 'ubs-framework/v2/common/UPagination';
import Filters from "./components/filters";
import List from "./components/list";

const CategoryMrrReport = () => {
    const _CMF = useSelector(e => e.auth.categoryMrrFilter);
    const dispatch = useDispatch();
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [grandTotal, setGrandTotal] = useState(null);
    const [amountFormat, setAmountFormat] = useState('full');
    const [downloadLoader, setDownloadLoader] = useState(false);

    const handle = {
        change: (e, name) => {
            dispatch({ type: "CATEGORY_MRR_FILTER", payload: { [name]: e, currentPage: 1 } });
        },
    };

    const handleDownload = useCallback(() => {
        setDownloadLoader(true);
        const params = { search: _CMF?.search || "" };
        if (_CMF?.mrrRange?.from || _CMF?.mrrRange?.to) params.mrrRange = _CMF.mrrRange;
        if (_CMF?.category) params.category = _CMF.category;
        if (_CMF?.billingCycle) params.billingCycle = _CMF.billingCycle;
        if (_CMF?.products?.length) params.products = _CMF.products;
        dispatch(downloadReport('downloadCategoryMrr', params, () => setDownloadLoader(false)));
    }, [_CMF]);

    const getList = () => {
        setLoader(true);
        const params = {
            limit: _CMF?.limit || 20,
            currentPage: _CMF?.currentPage || 1,
            search: _CMF?.search || "",
        };

        if (_CMF?.mrrRange?.from || _CMF?.mrrRange?.to) {
            params.mrrRange = _CMF.mrrRange;
        }
        if (_CMF?.category) params.category = _CMF.category;
        if (_CMF?.billingCycle) params.billingCycle = _CMF.billingCycle;
        if (_CMF?.products?.length) params.products = _CMF.products;

        dispatch(categoryMrrReportList(params, (res) => {
            if (res?.statusCode === 200) {
                setLoader(false);
                setList(res?.result?.data || []);
                setTotalRecords(res?.payload?.totalCount || 0);
                setGrandTotal(res?.result?.grandTotal || null);
            } else {
                setLoader(false);
            }
        }));
    };

    useEffect(() => {
        getList();
    }, [_CMF?.currentPage, _CMF?.limit, _CMF?.search, JSON.stringify(_CMF?.mrrRange), _CMF?.category, _CMF?.billingCycle, JSON.stringify(_CMF?.products)]);

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({ behavior: "smooth" });
    };

    const onChangePagination = (data) => {
        dispatch({ type: "CATEGORY_MRR_FILTER", payload: { limit: data?.limit, currentPage: data?.currentPage } });
    };

    return (
        <React.Fragment>
            <div className="u_layout-storage">
            
                <Filters
                    totalRecords={grandTotal?.totalCompanies || 0}
                    search={_CMF?.search}
                    onSearchChange={(e) => handle.change(e, "search")}
                    amountFormat={amountFormat}
                    onAmountFormatChange={setAmountFormat}
                    onDownload={handleDownload}
                    downloadLoader={downloadLoader}
                    category={_CMF?.category}
                    billingCycle={_CMF?.billingCycle}
                    products={_CMF?.products}
                    onFilterChange={(val, name) => handle.change(val, name)}
                />

                <List
                    list={list}
                    loader={loader}
                    grandTotal={grandTotal}
                    amountFormat={amountFormat}
                />

                <Pagination
                    onChange={onChangePagination}
                    onPageChange={onPageChange}
                    pageCount={list?.length}
                    page={_CMF?.currentPage}
                    limit={_CMF?.limit}
                />
            </div>
        </React.Fragment>
    );
};

export default CategoryMrrReport;
