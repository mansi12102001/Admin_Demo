import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from "react-redux";
import { planRenewalList, planRenewalGenerateInvoice, planRenewalGenerateAll, planRenewalDownload } from "../../../store/action/reports";
import { globalInvoiceSettingFetch } from "../../../store/action/setting";
import { notificationToast } from "ubs-framework/v2/common/function";
import Pagination from 'ubs-framework/v2/common/UPagination';
import Filters from "./components/filters";
import List from "./components/list";
import InvoiceTemplate from "../../customer/company/invoice-list/components/invoice-template";

const PlanRenewal = () => {
    const _PRF = useSelector(e => e.auth.planRenewalFilter);
    const dispatch = useDispatch();
    const pageBeforeSearchRef = React.useRef(null);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [grandTotal, setGrandTotal] = useState({ withoutGst: 0, withGst: 0 });
    const [generatingId, setGeneratingId] = useState(null);
    const [viewInvoice, setViewInvoice] = useState(null);
    const [companyInfo, setCompanyInfo] = useState(null);
    const [generatingAll, setGeneratingAll] = useState(false);
    const [downloading, setDownloading] = useState(false);

    useEffect(() => {
        dispatch(globalInvoiceSettingFetch({ isHistory: false }, (res) => {
            if (res?.statusCode === 200) {
                setCompanyInfo(res?.result);
            }
        }));
    }, []);

    const handle = {
        change: (e, name) => {
            dispatch({ type: "PLAN_RENEWAL_FILTER", payload: { [name]: e } });
        },
        onSearchChange: (e) => {
            if (!e || e.length === 0) {
                const restorePage = pageBeforeSearchRef.current || _PRF?.currentPage;
                pageBeforeSearchRef.current = null;
                dispatch({ type: "PLAN_RENEWAL_FILTER", payload: { search: "", currentPage: restorePage } });
            } else {
                if (!pageBeforeSearchRef.current) {
                    pageBeforeSearchRef.current = _PRF?.currentPage;
                }
                dispatch({ type: "PLAN_RENEWAL_FILTER", payload: { search: e, currentPage: 1 } });
            }
        },
        generateInvoice: (companyData) => {
            if (generatingId) return;
            setGeneratingId(companyData._id);
            dispatch(planRenewalGenerateInvoice({
                dbId: companyData._id,
                month: _PRF.month,
                year: _PRF.year
            }, (res) => {
                setGeneratingId(null);
                if (res?.code === 200) {
                    notificationToast("success", "Success", res?.message || "Invoice generated successfully");
                    getList();
                } else {
                    notificationToast("error", "Error", res?.message || "Failed to generate invoice");
                }
            }));
        },
        viewInvoice: (companyData) => {
            if (companyData?.invoiceId) {
                setViewInvoice({ open: true, _id: companyData.invoiceId });
            }
        },
        download: () => {
            if (downloading) return;
            setDownloading(true);
            const params = {
                month: _PRF.month,
                year: _PRF.year,
            };
            if (_PRF?.search) params.search = _PRF.search;
            if (_PRF?.products?.length) params.products = _PRF.products;
            if (_PRF?.billingCycles?.length) params.billingCycles = _PRF.billingCycles;
            if (_PRF?.categories?.length) params.categories = _PRF.categories;
            if (_PRF?.invoiceStatus) params.invoiceStatus = _PRF.invoiceStatus;

            dispatch(planRenewalDownload(params, (res) => {
                setDownloading(false);
                if (res?.code === 200 && res?.url) {
                    window.open(res.url, "_blank");
                    notificationToast("success", "Success", "Report downloaded successfully");
                } else {
                    notificationToast("error", "Error", res?.message || "Failed to download report");
                }
            }));
        },
        generateAll: () => {
            if (generatingAll) return;
            setGeneratingAll(true);
            dispatch(planRenewalGenerateAll({
                month: _PRF.month,
                year: _PRF.year
            }, (res) => {
                setGeneratingAll(false);
                if (res?.code === 200) {
                    const { success, skipped, failed } = res?.payload || {};
                    notificationToast("success", "Completed", res?.message || `Generated: ${success}, Skipped: ${skipped}, Failed: ${failed}`);
                    getList();
                } else {
                    notificationToast("error", "Error", res?.message || "Failed to generate invoices");
                }
            }));
        }
    };

    const getList = () => {
        setLoader(true);
        const params = {
            limit: _PRF.limit,
            currentPage: _PRF.currentPage,
            month: _PRF.month,
            year: _PRF.year,
        };
        if (_PRF?.search) params.search = _PRF.search;
        if (_PRF?.products?.length) params.products = _PRF.products;
        if (_PRF?.billingCycles?.length) params.billingCycles = _PRF.billingCycles;
        if (_PRF?.categories?.length) params.categories = _PRF.categories;
        if (_PRF?.invoiceStatus) params.invoiceStatus = _PRF.invoiceStatus;

        dispatch(planRenewalList(params, (res) => {
            setLoader(false);
            if (res?.code === 200) {
                setList(res?.payload?.data || []);
                setTotalRecords(res?.payload?.totalCount || 0);
                setGrandTotal(res?.payload?.grandTotal || { withoutGst: 0, withGst: 0 });
            }
        }));
    };

    useEffect(() => {
        getList();
    }, [_PRF]);

    const onPageChange = () => {
        document.querySelector('.u_employee-list-section')?.scrollIntoView({ behavior: "smooth" });
    };

    const onChangePagination = (data) => {
        dispatch({
            type: "PLAN_RENEWAL_FILTER",
            payload: { limit: data?.limit, currentPage: data?.currentPage }
        });
    };

    return (
        <React.Fragment>
            <div className="u_layout-storage u_flex u_flex-column u_h-full">
                <Filters
                    totalRecords={totalRecords}
                    search={_PRF?.search}
                    month={_PRF?.month}
                    year={_PRF?.year}
                    products={_PRF?.products}
                    billingCycles={_PRF?.billingCycles}
                    categories={_PRF?.categories}
                    invoiceStatus={_PRF?.invoiceStatus}
                    onFilterChange={(val, name) => handle.change(val, name)}
                    onSearchChange={(e) => handle.onSearchChange(e)}
                    onGenerateAll={handle.generateAll}
                    generatingAll={generatingAll}
                    onDownload={handle.download}
                    downloading={downloading}
                />

                <List
                    list={list}
                    grandTotal={grandTotal}
                    loader={loader}
                    onGenerateInvoice={handle.generateInvoice}
                    generatingId={generatingId}
                    onViewInvoice={handle.viewInvoice}
                />

                <Pagination
                    onChange={onChangePagination}
                    onPageChange={onPageChange}
                    pageCount={totalRecords}
                    page={_PRF?.currentPage}
                    limit={_PRF?.limit}
                />
            </div>
            {viewInvoice && (
                <InvoiceTemplate
                    viewInvoice={viewInvoice}
                    setViewInvoice={setViewInvoice}
                    companyInfo={companyInfo}
                    getPorformaInvoice={getList}
                />
            )}
        </React.Fragment>
    );
};

export default PlanRenewal;
