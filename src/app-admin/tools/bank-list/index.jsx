import React, {useEffect, useState} from 'react';
import Header from "../../../common/components/header";
import SubHeader from "../../../common/components/sub-header";
import {BANK_INFO_COUNTRY, COLOR} from "../../../common/constant";
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from 'ubs-icons';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import {deleteGlobalBank, getGlobalBankList} from "../../../store/action/banks";
import {useDispatch, useSelector} from "react-redux";
import {setDate, getName, notificationToast} from "ubs-framework/v2/common/function";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import Pagination from 'ubs-framework/v2/common/UPagination';
import AddEditBankModal from "./add-edit-bank-modal";
import ConfirmationModal from "../../../common/components/UPopup/ConfirmationModal";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const BankList = React.memo((props) => {
    const dispatch = useDispatch();
    const _GBL = useSelector((e) => e.auth.globalBankList);
    const _GBLF = useSelector((e) => e.auth.globalBankListFilter);
    const _T_BL = useUAC("tools", "bankList")
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState({
        search: '',
    });
    const [addBankData, setAddBankData] = useState({
        flag: false,
        data: {}
    });
    const [deleteBankData, setDeleteBankData] = useState({
        flag: false,
        data: {}
    });

    useEffect(() => {
        getBank()
    }, [filter?.search])

    const getBank = () => {
        setLoading(true)
        const params = {
            limit: _GBLF?.limit,
            currentPage: _GBLF?.currentPage,
        }
        if (filter?.search) params.search = filter?.search
        dispatch(getGlobalBankList(params, res => {
            if (res.statusCode === 200) {
                setLoading(false)
            }
        }))
    }

    const handle = {
        filter: (e, name) => {
            if (name === 'search') {
                setFilter({...filter, search: e = e.replace(/^\s+/g, '')})
                dispatch({type: 'GLOBAL_BANK_LIST_FILTER', payload: {currentPage: 1, search: e = e.replace(/^\s+/g, '')}});
            }
        },
        delete: e => {
            let data = {
                _id: deleteBankData?.data?._id,
            }
            dispatch(deleteGlobalBank(data, res => {
                if (res.statusCode === 200) {
                    notificationToast("success", "Deleted", "Bank Details Deleted Successfully");
                    setDeleteBankData({})
                    getBank()
                }
            }))

        }
    }

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        setLoading(true)
        dispatch({type: 'GLOBAL_BANK_LIST_FILTER', payload: {limit: data?.limit, currentPage: data?.currentPage}});
        dispatch(getGlobalBankList({limit: data?.limit, currentPage: data?.currentPage,}, res => {
            if (res.statusCode === 200) {
                setLoading(false)
            }
        }))
    }

    return (
        <React.Fragment>
            <Header text={"bank list"}/>
            <div className="u_layout-list">
                <div className="u_header-filters">
                    <SubHeader text={`${_GBL?.totalRecords} List of Global Banks`}/>
                    <div className="u_header-filters-list u_flex u_align-center">
                        <UFilterSearch
                            search={_GBLF?.search}
                            onSearch={e => handle.filter(e, 'search')}
                        />
                        {_T_BL?.create && <span className="u_add-btn u_flex u_cp u_ml-10" onClick={() => setAddBankData({...addBankData, flag: true})}>
                            <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white}/>
                        </span>}
                    </div>
                </div>

                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_employee-list-section">
                            <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                <table>
                                    <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Bank Name</th>
                                        <th>Country Name</th>
                                        <th>Bank Code</th>
                                        <th>Created At</th>
                                        {_T_BL?.update && <th>Action</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {loading ? <TSkeleton col={5}/>  :
                                        _GBL?.bankList?.map((item, i) => {
                                            return (
                                                <tr key={i}>
                                                    <td className="u_ws-initial">{item?.name || ''}</td>
                                                    <td className="u_ws-initial">{BANK_INFO_COUNTRY?.find((e)=> e.type === item?.type)?.label || '-'}</td>
                                                    <td>{item?.code || '-'}</td>
                                                    <td className="u_last-modify">
                                                        <p>{item?.user?.firstName ? getName(item?.user) : '-'}</p>
                                                        <div className="u_last-modify-span">{setDate(item?.createdAt, 'ddd DD MMM, YYYY')}</div>
                                                    </td>
                                                    {_T_BL?.update && <td className="u_ws-initial">
                                                        <div className="u_table-resource-action">
                                                            <div className="u_cp u_table-resource-menu">
                                                                <span className="u_more-menu-icon">
                                                                    <Icon.HorizontalMenu size={20} fill={COLOR.u_icon_bg}/>
                                                                </span>
                                                            </div>

                                                            <div className="u_table-resource-buttons">
                                                                <UPopup params={{className: "u_tooltip"}} desc={<span>Edit</span>}>
                                                                    <span className="u_icon-rollover u_cp u_ml-5" onClick={() => setAddBankData({flag: true, data: item})}>
                                                                        <Icon.Edit size={16} fill={COLOR.u_blue}/>
                                                                    </span>
                                                                </UPopup>
                                                                {/*<UPopup params={{className: "u_tooltip"}} desc={<span>Delete</span>}>
                                                                    <span className="u_icon-rollover u_cp u_ml-5" onClick={() => setDeleteBankData({flag: true, data: item})}>
                                                                        <Icon.Delete size={16} fill={COLOR.u_blue}/>
                                                                    </span>
                                                                </UPopup>*/}
                                                            </div>
                                                        </div>
                                                    </td>}
                                                </tr>
                                            )
                                        })
                                    }
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        {_GBL?.bankList?.length === 0 && <UNoDataFound image="/images/no-data-found.svg" message="No data to display"/>}
                    </UCustomScrollBar>
                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange} pageCount={_GBL?.totalRecords} page={_GBLF?.currentPage} limit={_GBLF?.limit}/>
            </div>

            {addBankData?.flag && (_T_BL?.create || _T_BL?.update) && <AddEditBankModal data={addBankData?.data || {}} close={() => setAddBankData(null)}/>}

            {deleteBankData?.flag &&
            <ConfirmationModal
                open={deleteBankData?.flag}
                header='Delete Bank Data'
                close={() => setDeleteBankData({})}
                icon={<span className="u_icon u_red-bgicon u_m-auto"><Icon.Delete fill={COLOR.u_red} size={30}/></span>}
                description={`Are you sure want to delete ${deleteBankData?.data?.name} Bank?`}
                confirmationButton={<button className="u_btn u_btn__lightblue" onClick={() => handle.delete()}>Delete</button>}
            />}
        </React.Fragment>
    );
});

export default BankList;
