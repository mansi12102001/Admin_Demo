/*** Projection Report - Horizontal Monthly View */
import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { revenueForcastList, downloadReport } from "../../../store/action/reports";
import Pagination from 'ubs-framework/v2/common/UPagination';
import Filters from "./components/filters";
import List from "./components/list";
import Chart from "./components/chart";

const ProjectionReport = () => {
    const { orgId } = useParams();
    const _PF = useSelector(e => e.auth.projectionFilter);
    const dispatch = useDispatch();
    const pageBeforeSearchRef = React.useRef(null);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [grandSummary, setGrandSummary] = useState([]);
    const [grandTotalMRR, setGrandTotalMRR] = useState({ mrr: 0, mrrWithGST: 0 });
    const [dynamicMonths, setDynamicMonths] = useState([]);
    const [view, setView] = useState('list');
    const [downloadLoader, setDownloadLoader] = useState(false);

    const [amountFormat, setAmountFormat] = useState('full');

    useEffect(() => {
        if (_PF?.from && _PF?.to) {
            const months = [];
            const start = new Date(_PF.from.year, _PF.from.month - 1, 1);
            const end = new Date(_PF.to.year, _PF.to.month - 1, 1);
            
            let current = new Date(start);
            while (current <= end) {
                const monthName = current.toLocaleString('en-US', { month: 'long' });
                months.push(`${monthName} ${current.getFullYear()}`);
                current.setMonth(current.getMonth() + 1);
            }
            setDynamicMonths(months);
        }
    }, [_PF?.from, _PF?.to]);
    

    const handle = {
        change: (e, name) => {
            dispatch({type: "PROJECTION_FILTER", payload: { [name]: e }});
        },
        onSearchChange:(e)=>{
            {
                if (!e || e.length === 0) {
                    const restorePage = pageBeforeSearchRef.current || _PF?.currentPage;
                    pageBeforeSearchRef.current = null;
                    dispatch({type: "PROJECTION_FILTER", payload: { search: "", currentPage: restorePage }});
                } else {
                    if (!pageBeforeSearchRef.current) {
                        pageBeforeSearchRef.current = _PF?.currentPage;
                    }
                    dispatch({type: "PROJECTION_FILTER", payload: { search: e, currentPage: 1 }});
                }
            }
        }
    };
    
    const getList = () => {
        setLoader(true);
        const params = {
            limit: _PF.limit,
            currentPage: _PF.currentPage,
            orgId: orgId,
        };
        if (_PF?.search) params.search = _PF.search;
        if (_PF?.category) params.category = _PF.category;
        if (_PF?.paymentType) params.billingCycle = _PF.paymentType;
        if (_PF?.products?.length) params.products = _PF.products;
        if (_PF?.from) params.from = _PF.from;
        if (_PF?.to) params.to = _PF.to;



        dispatch(revenueForcastList(params, (res) => {
            if (res?.code === 200) {
                setLoader(false);
                const data = res?.payload?.data;
                setList(data);
                setTotalRecords(res?.payload?.totalCount);
                setGrandSummary(res?.payload?.grandMonthlySummary);
                setGrandTotalMRR({ mrr: res?.payload?.grandTotalMRR || 0, mrrWithGST: res?.payload?.grandTotalMRRWithGST || 0 });


            } else {
                setLoader(false);
            }
        }));
    };

    useEffect(() => {
        getList();
    }, [_PF]);

    // Helper function to get month data from monthlyProjections array
    const getMonthData = (monthlyProjections, monthName) => {
        if (!monthlyProjections || monthlyProjections.length === 0) return null;
        
        // Find the matching month from the array
        const monthData = monthlyProjections.find(item => {
            const apiMonth = `${item.month} ${item.year}`;
            return apiMonth === monthName;
        });
        
        return monthData || null;
    };

    const handleDownload = useCallback(() => {
        setDownloadLoader(true);
        const params = {};
        if (_PF?.search) params.search = _PF.search;
        if (_PF?.category) params.category = _PF.category;
        if (_PF?.paymentType) params.billingCycle = _PF.paymentType;
        if (_PF?.products?.length) params.products = _PF.products;
        if (_PF?.from) params.from = _PF.from;
        if (_PF?.to) params.to = _PF.to;
        dispatch(downloadReport('downloadRevenueForcast', params, () => setDownloadLoader(false)));
    }, [_PF]);

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    };
    
    const onChangePagination = (data) => {
        dispatch({
            type: "PROJECTION_FILTER",
            payload: { limit: data?.limit, currentPage: data?.currentPage }
        });
    };




    return (
        <React.Fragment>
            <div className="u_layout-storage u_flex u_flex-column u_h-full">
                <Filters 
                    totalRecords={totalRecords}
                    search={_PF?.search}
                    category={_PF?.category}
                    paymentType={_PF?.paymentType}
                    products={_PF?.products}
                    onFilterChange={(val, name) => handle.change(val, name)}
                    onSearchChange={(e) =>handle.onSearchChange(e)}
                    view={view}
                    onViewChange={setView}
                    amountFormat={amountFormat}
                    onAmountFormatChange={setAmountFormat}
                    from={_PF?.from}
                    to={_PF?.to}
                    onDateChange={(type, date) => handle.change(date, type)}
                    onDownload={handleDownload}
                    downloadLoader={downloadLoader}
                />
                
                
                {view === 'list' ? (
                    <List
                        list={list}
                        grandSummary={grandSummary}
                        grandTotalMRR={grandTotalMRR}
                        loader={loader}
                        dynamicMonths={dynamicMonths}
                        getMonthData={getMonthData}
                        amountFormat={amountFormat}
                    />
                ) : (
                    <div className={"u_flex-1 u_overflow-y-auto"}>
                        <Chart
                            list={list}
                            grandSummary={grandSummary}
                            loader={loader}
                            dynamicMonths={dynamicMonths}
                            getMonthData={getMonthData}
                            amountFormat={amountFormat}
                        />
                    </div>

                )}

                
                <Pagination
                    onChange={onChangePagination}
                    onPageChange={onPageChange}
                    pageCount={totalRecords}
                    page={_PF?.currentPage}
                    limit={_PF?.limit}
                />
            </div>
        </React.Fragment>
    );
};

export default ProjectionReport;
