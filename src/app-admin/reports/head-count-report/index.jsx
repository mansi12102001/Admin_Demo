/*** Head Count Report - Last 7 Days Active Employees */
import React, {useState, useEffect, useRef} from 'react';
import { useParams } from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import {headCountList} from "../../../store/action/reports";
import Filters from "./components/filters";
import List from "./components/list";
import Chart from "./components/chart";
import Pagination from 'ubs-framework/v2/common/UPagination';

const HeadCountReport = () => {
    const { orgId } = useParams();
    const _HCF = useSelector(e => e.auth.headCountFilter);
    const dispatch = useDispatch();
    const pageBeforeSearchRef=useRef(null)
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [summary, setSummary] = useState(null);
    const [widgetSummary, setWidgetSummary] = useState(null);
    const [view, setView] = useState('list');
    const [showPercentage, setShowPercentage] = useState(false);

    const table = {
        pagination: (payload) => {
            dispatch({ type: "HEAD_COUNT_FILTER", payload: payload });
        },
    };

    const handle = {
        change: (e, name) => {
            dispatch({type: "HEAD_COUNT_FILTER", payload: { [name]: e }});
        },
        onSearchChange:(e) => {
            if(!e || e.length===0){
                const restorePage=pageBeforeSearchRef.current || _HCF?.currentPage;
                pageBeforeSearchRef.current = null;
                dispatch({type: "HEAD_COUNT_FILTER", payload: {search:"",currentPage: restorePage}});
            }else {
                if(!pageBeforeSearchRef.current) {
                    pageBeforeSearchRef.current = _HCF?.currentPage;
                }
                dispatch({type:"HEAD_COUNT_FILTER",payload: {search:e,currentPage: 1}});
            }
        }
    };
    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    };

    const getList = () => {
        setLoader(true);
        
        const params = {
            limit: _HCF.limit,
            currentPage: _HCF.currentPage,
            orgId: orgId,
        };
        if (_HCF?.search) params.search = _HCF.search;
        params.groupBy = _HCF?.groupBy || 1;

        dispatch(headCountList(params, (res) => {
            if (res?.code === 200) {
                setLoader(false);
                const data = res?.payload?.data || [];
                
                const transformedData = data?.map(company => {
                    return {
                        _id: company.orgId,
                        companyName: company.companyName,
                        category: company.category || '-',
                        dailyStats: company.dailyStats || [],
                        summary: company.summary,
                        orgId: company.orgId
                    };
                });
                
                setList(transformedData);
                setTotalRecords(res?.payload?.totalCount || transformedData.length);
                setWidgetSummary(res?.payload?.widgetSummary || null);
                // Set summary from first company (or aggregate if needed)
                if (transformedData.length > 0 && transformedData[0].summary) {
                    setSummary(transformedData[0].summary);
                }
            } else {
                setLoader(false);
            }
        }));
    };

    useEffect(() => {
        getList();
    }, [_HCF]);

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <Filters 
                    totalRecords={totalRecords}
                    search={_HCF?.search}
                    onSearchChange={(e) =>handle.onSearchChange(e)}
                    view={view}
                    onViewChange={setView}
                    showPercentage={showPercentage}
                    onTogglePercentage={setShowPercentage}
                    groupBy={_HCF?.groupBy}
                    onGroupByChange={(val) => handle.change(val, "groupBy")}
                />
                
                {view === 'list' ? (
                    <List 
                        list={list}
                        loader={loader}
                        totalRecords={totalRecords}
                        currentPage={_HCF?.currentPage}
                        limit={_HCF?.limit}
                        onPagination={table?.pagination}
                        showPercentage={showPercentage}
                    />
                ) : (
                    <div className={"u_overflow-y-auto u_h-full"}>
                        <Chart
                            list={list}
                            loader={loader}
                            summary={summary}
                            onPagination={table?.pagination}
                            totalRecords={totalRecords}
                            currentPage={_HCF?.currentPage}
                            limit={_HCF?.limit}
                        />
                    </div>
                )}
                {view === 'chart' && <Pagination
                    onChange={table?.pagination}
                    onPageChange={onPageChange}
                    pageCount={totalRecords}
                    page={_HCF?.currentPage}
                    limit={_HCF?.limit}
                />}
            </div>
        </React.Fragment>
    );
};

export default HeadCountReport;
