/*** Active Status Report - Company Clock-In Status */
import React, {useState, useEffect, useRef} from 'react';
import { useParams } from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import {dailyAttandanceList} from "../../../store/action/reports";
import Filters from "./components/filters";
import List from "./components/list";
import Chart from "./components/chart";
import Pagination from 'ubs-framework/v2/common/UPagination';

const ActiveStatusReport = () => {
    const { orgId } = useParams();
    const _ASF = useSelector(e => e.auth.activeStatusFilter);
    const dispatch = useDispatch();
    const pageBeforeSearchRef=useRef(null);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [view, setView] = useState('list');

    const table = {
        pagination: (payload) => {
            dispatch({ type: "ACTIVE_STATUS_FILTER", payload: payload });
        },
    };

    const handle = {
        change: (e, name) => {
            dispatch({type: "ACTIVE_STATUS_FILTER", payload: { [name]: e }});
        },
        onSearchChange:(e)=>{
                if(!e || e.length===0) {
                    const restorePage= pageBeforeSearchRef.current || _ASF?.currentPage;
                    pageBeforeSearchRef.current = null;
                    dispatch({type:"ACTIVE_STATUS_FILTER",payload:{search:"",currentPage:restorePage}});
                }else{
                    if(!pageBeforeSearchRef.current) {
                        pageBeforeSearchRef.current = _ASF?.currentPage;
                    }
                    dispatch({type:"ACTIVE_STATUS_FILTER",payload:{search:e, currentPage:1}});
            }
        }
    };
    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    };
    const getList = () => {
        setLoader(true);

        const params = {
            limit: _ASF.limit,
            currentPage: _ASF.currentPage,
            orgId: orgId,
        };
        if (_ASF?.search) params.search = _ASF.search;
        if (_ASF?.date) params.date = _ASF.date;

        dispatch(dailyAttandanceList(params, (res) => {
            if (res?.code === 200) {
                setLoader(false);
                setList(res?.payload?.data);
                setTotalRecords(res?.payload?.totalCount);
            } else {
                setLoader(false);
            }
        }));
    };

    useEffect(() => {
        getList();
    }, [_ASF]);

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <Filters 
                    totalRecords={totalRecords}
                    search={_ASF?.search}
                    date={_ASF?.date}
                    onSearchChange={(e)=>handle.onSearchChange(e)}
                    onDateChange={(e) => handle.change(e, "date")}
                    view={view}
                    onViewChange={setView}
                />
                
                {view === 'list' ? (
                    <List 
                        list={list}
                        loader={loader}
                        totalRecords={totalRecords}
                        currentPage={_ASF?.currentPage}
                        limit={_ASF?.limit}
                        onPagination={table?.pagination}
                    />
                ) : (
                    <div className={"u_overflow-y-auto u_h-full"}>
                        <Chart
                            list={list}
                            loader={loader}
                            onPagination={table?.pagination}
                            totalRecords={totalRecords}
                            currentPage={_ASF?.currentPage}
                            limit={_ASF?.limit}
                        />
                    </div>

                )}
                {view === 'chart' && <Pagination
                    onChange={table?.pagination}
                    onPageChange={onPageChange}
                    pageCount={totalRecords}
                    currentPage={_ASF?.currentPage}
                    limit={_ASF?.limit}
                />}
            </div>
        </React.Fragment>
    );
};

export default ActiveStatusReport;
