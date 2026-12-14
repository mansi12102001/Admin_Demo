import React, {useState, useEffect, useRef} from 'react';
import { useDispatch, useSelector } from "react-redux";
import { productUsageReportList } from "../../../store/action/reports";
import Pagination from 'ubs-framework/v2/common/UPagination';
import Filters from "./components/filters";
import List from "./components/list";
import * as Icon from 'ubs-icons'
import UIcon from "ubs-framework/v2/UIcon";
import { COLOR } from "ubs-framework/v2/common/constant";
import { useCallback } from 'react';
import Skeleton from "ubs-framework/v2/skeleton";
import UPopup from "ubs-framework/v2/UPopup";

const ProductUsageReport = () => {
    const _PUF = useSelector(e => e.auth.productUsageFilter);
    const dispatch = useDispatch();
    const pageBeforeSearchRef=useRef(null);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [summary, setSummary] = useState(null);

    const icon = useCallback((key) => {
        if (key === 'chat') return <Icon.UbsChat size={18} />
        if (key === 'pms') return <Icon.PMS size={18} />
        if (key === 'hrms') return <Icon.HRMS size={18} />
        if (key === 'payroll') return <Icon.PayrollLogo size={18} />
        if (key === 'recruit') return <Icon.ATSLogo size={18} />
        if (key === 'assets') return <Icon.AssetsLogo size={18} />
        if (key === 'performance') return <Icon.Performance size={18} />
        if (key === 'survey') return <Icon.SurveyLogo size={18} />
        if (key === 'track') return <Icon.SuperTrack size={18} />
        if (key === 'vms') return <Icon.VMS size={18} />
        if (key === 'compliance') return <Icon.Compliance size={18} />
        return <Icon.Superworks size={18} />
    }, []);

    const getProductName = useCallback((key) => {
        if (key === 'hrms') return 'HRMS';
        if (key === 'pms') return 'Project';
        if (key === 'vms') return 'VMS';
        if (key === 'compliance') return 'Compliance';
        if (key === 'recruit') return 'ATS';
        return key.replace(/([A-Z])/g, ' $1').trim().replace(/\b\w/g, (c) => c.toUpperCase());
    }, []);

    const handle = {
        change: (e, name) => {
            dispatch({ type: "PRODUCT_USAGE_FILTER", payload: { [name]: e, currentPage: 1 } });
        },
        onSearchChange: (e) => {
            if(!e || e.length===0) {
                const restorePage= pageBeforeSearchRef.current || _PUF?.currentPage;
                pageBeforeSearchRef.current = null;
                dispatch({type:"PRODUCT_USAGE_FILTER",payload:{search:"",currentPage:restorePage}});
            }else{
                if(!pageBeforeSearchRef.current) {
                    pageBeforeSearchRef.current = _PUF?.currentPage;
                }
                dispatch({type:"PRODUCT_USAGE_FILTER",payload:{search:e, currentPage:1}});
            }
        }
    };

    const getList = () => {
        setLoader(true);
        const params = {
            limit: _PUF?.limit,
            currentPage: _PUF?.currentPage,
            search: _PUF?.search,
            category: _PUF?.category,
            products: _PUF?.products,
            minEmployee: _PUF?.minEmployee || null,
            maxEmployee: _PUF?.maxEmployee || null
        };

        dispatch(productUsageReportList(params, (res) => {
            if (res?.statusCode === 200) {
                setLoader(false);
                setList(res?.payload?.rows || []);
                setTotalRecords(res?.payload?.totalCount || 0);
                setSummary(res?.payload?.grandTotal || null);
            } else {
                setLoader(false);
            }
        }));
    };

    useEffect(() => {
        getList();
    }, [_PUF?.currentPage, _PUF?.limit, _PUF?.search, _PUF?.category, _PUF?.products, _PUF?.minEmployee, _PUF?.maxEmployee]);

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({ behavior: "smooth" });
    };

    const onChangePagination = (data) => {
        dispatch({ type: "PRODUCT_USAGE_FILTER", payload: { limit: data?.limit, currentPage: data?.currentPage } });
    };

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_row u_bb-light u_pt-15 u_px-15 u_flex-wrap">
                    {loader ? (
                        <>
                            {[1, 2, 3, 4, 5].map((item) => (
                                <div key={item} className="u_pb-15" style={{ flex: '0 0 20%', maxWidth: '20%' }}>
                                    <div className="u_b-light u_radius-8 u_mx-5">
                                        <Skeleton width="100%" height="80px" className={"u_radius-8"} />
                                    </div>
                                </div>
                            ))}
                        </>
                    ) : (
                        summary && Object.entries(summary)
                            .filter(([key]) => key !== 'totalCompanies')
                            .map(([key, value], index) => (
                                <div key={index} className="u_mb-15" style={{ flex: '0 0 20%', maxWidth: '20%' }}>
                                    <div className="u_b-light u_radius-8 u_mx-8">
                                        <div className="u_p-10 u_flex u_align-center">
                                            <UIcon color={COLOR?.u_blue} thumb={40} icon={icon(key)} size={32} />
                                            <div className="u_ml-15">
                                                <p className="u_one-line u_mb-5 u_text-capitalize">Super {getProductName(key)}</p>
                                                <div className="u_flex u_align-center">
                                                    <UPopup params={{ className: "u_tooltip" }} desc={<span>Companies</span>}>
                                                        <h4 className="u_one-line u_cp u_font-medium u_mr-5">{value?.companies || 0}</h4>
                                                    </UPopup>
                                                    <UPopup params={{ className: "u_tooltip" }} desc={<span>Employees</span>}>
                                                        <h4 className="u_one-line u_font-medium u_cp u_mr-5">{`(${value?.users ?? '-'})`}</h4>
                                                    </UPopup>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                    )}
                </div>
                <Filters
                    totalRecords={totalRecords}
                    search={_PUF?.search}
                    onSearchChange={(e) =>handle.onSearchChange(e)}
                />

                <List
                    list={list}
                    loader={loader}
                />

                <Pagination
                    onChange={onChangePagination}
                    onPageChange={onPageChange}
                    pageCount={totalRecords}
                    page={_PUF?.currentPage}
                    limit={_PUF?.limit}
                />
            </div>
        </React.Fragment>
    );
};

export default ProductUsageReport;
