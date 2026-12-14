import React, {useEffect, useState} from 'react';
import SubHeader from "../../../common/components/sub-header";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import {affiliateData, referralCompanyList} from "../../../store/action/affiliate";
import {useDispatch, useSelector} from "react-redux";
import NoDataFound from "ubs-framework/v2/no-data-found";
import {FORMAT} from "../../../common/constant";
import moment from 'moment';
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import UPopup from "ubs-framework/v2/UPopup";
import Pagination from 'ubs-framework/v2/common/UPagination';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import Select from "react-select";


const AffiliateCompany = React.memo((props) => {
    const dispatch = useDispatch()
    const _ACD = useSelector((e) => e.auth.affiliateCompanyData)
    const _AD = useSelector((e) => e.auth.affiliateData)
    const affiliateList = _AD?.list || [];

    const [loader, setLoader] = useState(true);
    const [selectedManager, setSelectedManager] = useState(null);
    const [filter, setFilter] = useState({
        search: '',
    });

    const getData = () => {
        setLoader(true)
        let data = {
            limit: _ACD?.limit,
            currentPage: _ACD?.currentPage
        }
        if (filter?.search) data.search = filter?.search
        const scopeUser = props?.partnerId || selectedManager;
        if (scopeUser) data.user = scopeUser;
        dispatch(referralCompanyList(data, res => {
            setLoader(false)
        }))
    }

    useEffect(() => {
        getData()
    }, [filter?.search, selectedManager, props?.partnerId]);

    useEffect(() => {
        if (!props?.partnerId) dispatch(affiliateData({ limit: 100, currentPage: 1 }));
    }, [dispatch, props?.partnerId]);

    const handle = {
        filter: (e, name) => {
            if (name === 'search') setFilter({...filter, search: e = e.replace(/^\s+/g, '')})
        },
        change: (e, name) => {
            setSelectedManager(e ? e.value : null);
        }
    }

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        setLoader(true)
        const scopeUser = props?.partnerId || selectedManager;
        const payload = {limit: data?.limit, currentPage: data?.currentPage};
        if (filter?.search) payload.search = filter?.search;
        if (scopeUser) payload.user = scopeUser;
        dispatch(referralCompanyList(payload, res => {
            if (res.statusCode === 200) {
                setLoader(false)
            }
        }))
    }

    const managerLabelValueList = affiliateList.map(user => ({
        label: `${user.firstName} ${user.lastName}`.trim(),
        value: user._id,
    }));

    const Wrapper = props?.partnerId ? React.Fragment : 'div';
    return (
        <Wrapper {...(props?.partnerId ? {} : { className: "u_layout-storage" })}>
                <div className="u_header-filters u_version-btn">
                    <SubHeader text={`${_ACD?.totalRecords || 0} Referred Companies`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_header-filters-list u_filters-searchbar">
                                <UFilterSearch
                                    search={filter?.search}
                                    onSearch={e => handle.filter(e, 'search')}
                                />
                            </div>
                            {!props?.partnerId && (
                            <div className={`u_filters ${selectedManager ? 'u_filters-select-active' : ''}`}>
                                <div className="u_form-group">
                                    <Select
                                        classNamePrefix="u_select"
                                        menuPlacement={'auto'}
                                        name="manager"
                                        maxMenuHeight={150}
                                        options={managerLabelValueList}
                                        placeholder="Partner"
                                        value={managerLabelValueList.find(item => item.value === selectedManager) || null}
                                        onChange={e => handle.change(e, 'user')}
                                        isClearable
                                        menuPortalTarget={document.body}
                                        styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
                                    >
                                </Select>
                                </div>
                            </div>
                            )}
                        </div>
                    </div>
                </div>
                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_employee-list-section">
                            <div
                                className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_first-column-sticky">
                                <table>
                                    <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Company Name</th>
                                        <th>Owner Name</th>
                                        <th>Company Email</th>
                                        <th>Mobile No.</th>
                                        <th>Partner</th>
                                        <th>Referral Code</th>
                                        <th>User Email</th>
                                        <th>Status</th>
                                        <th className="u_text-left">Create At</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {loader ? <TSkeleton col={9}/> :
                                      _ACD?.list?.length !== 0 && _ACD?.list?.map((data, i) => {
                                        return <tr key={i}>
                                            <td className="u_ws-initial">
                                                <div className="u_table-long-text u_ib u_color-blue u_text-bold">
                                                    {data?.company?.length >= 16 ? <UPopup
                                                        params={{className: "u_tooltip"}}
                                                        desc={<span>{data?.company}</span>}>
                                                        <span className="u_one-line">{data?.company}</span>
                                                    </UPopup> : <>{data?.company}</>}
                                                </div>
                                            </td>
                                            <td>{`${data?.firstName || ''} ${data?.lastName || ''}`.trim() || '-'}</td>
                                            <td>{data?.email || '-'}</td>
                                            <td>{(data?.phone && String(data?.phone)?.replace(/\D/g, '')?.length >= 7) ? data.phone : '-'}</td>
                                            <td>{`${data?.affiliateUser?.firstName || ''} ${data?.affiliateUser?.lastName || ''}`.trim() || '-'}</td>
                                            <td>{data?.affiliateUser?.referralCode || '-'}</td>
                                            <td>{data?.affiliateUser?.email || '-'}</td>
                                            <td>{data?.isDeleted ? 'In Active' : 'Active'}</td>
                                            <td className="u_text-left">{moment(data?.createdAt).format(FORMAT?.DATE_TIME)}</td>
                                        </tr>
                                    })}
                                    </tbody>
                                </table>
                                {_ACD?.list?.length === 0 && <NoDataFound/>}
                            </div>
                        </div>
                    </UCustomScrollBar>
                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange}
                            pageCount={_ACD?.totalRecords}
                            page={_ACD?.currentPage} limit={_ACD?.limit}/>
        </Wrapper>
    );
});

export default AffiliateCompany;
