/*** Company MRR Report ***/
import React, {useState, useEffect, useRef} from 'react';
import { useParams } from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import {newCompanyMRRReportList, downloadReport} from "../../../store/action/reports";
import Pagination from 'ubs-framework/v2/common/UPagination';
import Filters from "./components/filters";
import List from "./components/list";
import Chart from "./components/chart";

const CompanyMrrReport = () => {
    const { orgId } = useParams();
    const _CMF = useSelector(e => e.auth.companyMrrFilter);
    const dispatch = useDispatch();
    const pageBeforeSearchRef = useRef(null);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [grandTotal, setGrandTotal] = useState({});
    const [yearlyGrandTotal, setYearlyGrandTotal] = useState([]);
    const [amountFormat, setAmountFormat] = useState('full');
    const [view, setView] = useState('list');
    const [downloadLoader, setDownloadLoader] = useState(false);

    const handle = {
        change: (e, name) => {
            dispatch({type: "COMPANY_MRR_FILTER", payload: { ..._CMF, [name]: e, currentPage: 1 }});
        },
        onSearchChange: (e) => {
            if(!e || e.length===0) {
                const restorePage= pageBeforeSearchRef.current || _CMF?.currentPage;
                pageBeforeSearchRef.current = null;
                dispatch({type:"COMPANY_MRR_FILTER",payload:{search:"",currentPage:restorePage}});
            }else{
                if(!pageBeforeSearchRef.current) {
                    pageBeforeSearchRef.current = _CMF?.currentPage;
                }
                dispatch({type:"COMPANY_MRR_FILTER",payload:{search:e, currentPage:1}});
            }
        }
    };

    const getList = () => {
        setLoader(true);

        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        const params = {
            limit: _CMF?.limit || 20,
            currentPage: _CMF?.currentPage || 1,
            month: _CMF?.month || currentMonth,
            year: _CMF?.year || currentYear,
            category: _CMF?.category || "",
            billingCycle: _CMF?.billingCycle || "",
            accountManager: _CMF?.accountManager || "",
            salesPerson: _CMF?.salesPerson || "",
            includeUpcoming: typeof _CMF?.includeUpcoming === 'boolean' ? _CMF.includeUpcoming : true,
        };

        if (_CMF?.search) params.search = _CMF.search;
        if (_CMF?.products?.length) params.products = _CMF.products;

        dispatch(newCompanyMRRReportList(params, (res) => {
            if (res?.statusCode === 200) {
                setLoader(false);
                setList(res?.result?.data || []);
                setGrandTotal(res?.result?.grandTotal || {});
                setYearlyGrandTotal(res?.result?.yearlygrandTotal || res?.result?.yearlyGrandTotal || []);
                setTotalRecords(res?.result?.grandTotal?.totalCompanies || 0);
            } else {
                setLoader(false);
                setList([]);
                setGrandTotal({});
                setYearlyGrandTotal([]);
                setTotalRecords(0);
            }
        }));
    };

    useEffect(() => {
        getList();
    }, [_CMF?.currentPage, _CMF?.limit, _CMF?.search, _CMF?.month, _CMF?.year, _CMF?.category, _CMF?.billingCycle, JSON.stringify(_CMF?.products), _CMF?.accountManager, _CMF?.salesPerson, _CMF?.includeUpcoming]);

    const onChangePagination = (data) => {
        dispatch({ type: "COMPANY_MRR_FILTER", payload: { ..._CMF, limit: data?.limit, currentPage: data?.currentPage } });
    };

    const handleDownload = () => {
        setDownloadLoader(true);
        const params = {
            month: _CMF?.month || currentMonth, year: _CMF?.year || currentYear,
            category: _CMF?.category || "", billingCycle: _CMF?.billingCycle || "",
            accountManager: _CMF?.accountManager || "", salesPerson: _CMF?.salesPerson || "",
            includeUpcoming: typeof _CMF?.includeUpcoming === 'boolean' ? _CMF.includeUpcoming : true,
        };
        if (_CMF?.search) params.search = _CMF.search;
        if (_CMF?.products?.length) params.products = _CMF.products;
        dispatch(downloadReport('downloadNewCompanyMrr', params, () => setDownloadLoader(false)));
    };

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <Filters
                    totalRecords={totalRecords}
                    search={_CMF?.search}
                    month={_CMF?.month}
                    year={_CMF?.year}
                    category={_CMF?.category}
                    billingCycle={_CMF?.billingCycle}
                    products={_CMF?.products}
                    accountManager={_CMF?.accountManager}
                    salesPerson={_CMF?.salesPerson}
                    includeUpcoming={_CMF?.includeUpcoming ?? true}
                    onSearchChange={(e)=>handle.onSearchChange(e)}
                    onDateChange={(type, value) => {
                        dispatch({
                            type: "COMPANY_MRR_FILTER",
                            payload: { ..._CMF, month: value.month, year: value.year, currentPage: 1 }
                        });
                    }}
                    onFilterChange={(value, name) => {
                        dispatch({
                            type: "COMPANY_MRR_FILTER",
                            payload: { ..._CMF, [name]: value, currentPage: 1 }
                        });
                    }}
                    amountFormat={amountFormat}
                    onAmountFormatChange={setAmountFormat}
                    view={view}
                    onViewChange={setView}
                    onDownload={handleDownload}
                    downloadLoader={downloadLoader}
                />

                {view === 'list' ? (
                    <>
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
                                page={_CMF?.currentPage || 1}
                                limit={_CMF?.limit || 20}
                                total={totalRecords}
                            />
                        </div>
                    </>
                ) : (
                    <Chart
                        list={list}
                        loader={loader}
                        amountFormat={amountFormat}
                        yearlyGrandTotal={yearlyGrandTotal}
                    />
                )}
            </div>
        </React.Fragment>
    );
};

export default CompanyMrrReport;
