/*** MRR Report ***/
import React, {useState, useEffect, useCallback} from 'react';
import { useParams } from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import {mrrReportList, downloadReport} from "../../../store/action/reports";
import Filters from "./components/filters";
import List from "./components/list";
import Chart from "./components/chart";

const MrrReport = () => {
    const { orgId } = useParams();
    const _MRF = useSelector(e => e.auth.mrrFilter);
    const dispatch = useDispatch();
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [summary, setSummary] = useState(0);
    const [companies, setCompanies] = useState([]);
    const [view, setView] = useState('list');
    const [downloadLoader, setDownloadLoader] = useState(false);

    const [amountFormat, setAmountFormat] = useState('full');

    const handle = {
        change: (e, name) => {
            dispatch({type: "MRR_FILTER", payload: { [name]: e }});
        },
    };
    const getList = () => {
        setLoader(true);

        const params = {
            limit: _MRF.limit,
            currentPage: _MRF.currentPage,
            orgId: orgId,
        };
        if (_MRF?.search) params.search = _MRF.search;
        if (_MRF?.from && _MRF?.to){
            params.from = _MRF.from;
            params.to = _MRF.to;
        }
        if (_MRF?.mrrRange?.from || _MRF?.mrrRange?.to) {
            params.mrrRange = _MRF.mrrRange;
        }
        if (_MRF?.category) params.category = _MRF.category;
        if (_MRF?.billingCycle) params.billingCycle = _MRF.billingCycle;
        if (_MRF?.products?.length) params.products = _MRF.products;
        dispatch(mrrReportList(params, (res) => {
            if (res?.statusCode === 200) {
                setLoader(false);
                setList(res?.result?.data);
                setSummary(res?.result?.summary);
                setTotalRecords(res?.result?.totalCount);
                setCompanies(res?.result?.companies || []);
            } else {
                setLoader(false);
            }
        }));
    };

    useEffect(() => {
        getList();
    }, [_MRF]);

    const handleDownload = useCallback(() => {
        setDownloadLoader(true);
        const params = {};
        if (_MRF?.search) params.search = _MRF.search;
        if (_MRF?.from && _MRF?.to) { params.from = _MRF.from; params.to = _MRF.to; }
        if (_MRF?.mrrRange?.from || _MRF?.mrrRange?.to) params.mrrRange = _MRF.mrrRange;
        if (_MRF?.category) params.category = _MRF.category;
        if (_MRF?.billingCycle) params.billingCycle = _MRF.billingCycle;
        if (_MRF?.products?.length) params.products = _MRF.products;
        dispatch(downloadReport('downloadMrrOverview', params, () => setDownloadLoader(false)));
    }, [_MRF]);

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <Filters
                    totalRecords={totalRecords}
                    search={_MRF?.search}
                    from={_MRF?.from}
                    to={_MRF?.to}
                    category={_MRF?.category}
                    billingCycle={_MRF?.billingCycle}
                    products={_MRF?.products}
                    onSearchChange={(e) => handle.change(e, "search")}
                    onDateChange={(name, value) => handle.change(value, name)}
                    onFilterChange={(val, name) => handle.change(val, name)}
                    view={view}
                    onViewChange={setView}
                    amountFormat={amountFormat}
                    onAmountFormatChange={setAmountFormat}
                    onDownload={handleDownload}
                    downloadLoader={downloadLoader}
                />

                {view === 'list' && (
                    <List
                        list={list}
                        loader={loader}
                        totalRecords={totalRecords}
                        currentPage={_MRF?.currentPage}
                        limit={_MRF?.limit}
                        amountFormat={amountFormat}
                    />
                )}

                {view === 'chart' && (
                    <Chart
                        list={list}
                        loader={loader}
                        amountFormat={amountFormat}
                    />
                )}
            </div>
        </React.Fragment>
    );
};

export default MrrReport;
