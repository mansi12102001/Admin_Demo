import React, {useEffect, useState} from 'react';
import SubHeader from "../../../common/components/sub-header";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import {affiliateData, referralInquiryList} from "../../../store/action/affiliate";
import {useDispatch, useSelector} from "react-redux";
import NoDataFound from "ubs-framework/v2/no-data-found";
import {FORMAT} from "../../../common/constant";
import moment from 'moment';
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import UPopup from "ubs-framework/v2/UPopup";
import Pagination from 'ubs-framework/v2/common/UPagination';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import Select from "react-select";

// Backend rejects "deleted" on this listing — deleted inquiries live in the main Inquiry page
const INQUIRY_STATUS_OPTIONS = [
    {value: "new", label: "New"},
    {value: "connected", label: "Connected"},
    {value: "win", label: "Win"},
    {value: "lose", label: "Lose"},
];

const AffiliateInquiry = React.memo((props) => {
    const dispatch = useDispatch()
    const _AID = useSelector((e) => e.auth.affiliateInquiryData)
    const _AD = useSelector((e) => e.auth.affiliateData)
    const affiliateList = _AD?.list || [];

    const [loader, setLoader] = useState(true);
    const [selectedPartner, setSelectedPartner] = useState(null);
    const [selectedStatus, setSelectedStatus] = useState(null);
    const [filter, setFilter] = useState({
        search: '',
    });

    const getData = (pagination) => {
        setLoader(true)
        let data = {
            limit: pagination?.limit ?? _AID?.limit,
            currentPage: pagination?.currentPage ?? _AID?.currentPage
        }
        if (filter?.search) data.search = filter?.search
        const scopeUser = props?.partnerId || selectedPartner;
        if (scopeUser) data.user = scopeUser;
        if (selectedStatus) data.status = selectedStatus;
        dispatch(referralInquiryList(data, res => {
            setLoader(false)
        }))
    }

    useEffect(() => {
        getData({currentPage: 1, limit: _AID?.limit})
    }, [filter?.search, selectedPartner, selectedStatus, props?.partnerId]);

    useEffect(() => {
        if (!props?.partnerId) dispatch(affiliateData({ limit: 100, currentPage: 1 }));
    }, [dispatch, props?.partnerId]);

    const handle = {
        filter: (e, name) => {
            if (name === 'search') setFilter({...filter, search: e = e.replace(/^\s+/g, '')})
        },
        partner: (e) => {
            setSelectedPartner(e ? e.value : null);
        },
        status: (e) => {
            setSelectedStatus(e ? e.value : null);
        }
    }

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        getData({limit: data?.limit, currentPage: data?.currentPage})
    }

    const partnerLabelValueList = affiliateList.map(user => ({
        label: `${user.firstName} ${user.lastName}`.trim(),
        value: user._id,
    }));

    const Wrapper = props?.partnerId ? React.Fragment : 'div';
    return (
        <Wrapper {...(props?.partnerId ? {} : { className: "u_layout-storage" })}>
                <div className="u_header-filters u_version-btn">
                    <SubHeader text={`${_AID?.totalRecords || 0} Inquiries`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_header-filters-list u_filters-searchbar">
                                <UFilterSearch
                                    search={filter?.search}
                                    onSearch={e => handle.filter(e, 'search')}
                                />
                            </div>
                            {!props?.partnerId && (
                            <div className={`u_filters ${selectedStatus ? 'u_filters-select-active' : ''}`}>
                                <div className="u_form-group">
                                    <Select
                                        classNamePrefix="u_select"
                                        menuPlacement={'auto'}
                                        name="status"
                                        maxMenuHeight={150}
                                        options={INQUIRY_STATUS_OPTIONS}
                                        placeholder="Status"
                                        value={INQUIRY_STATUS_OPTIONS.find(item => item.value === selectedStatus) || null}
                                        onChange={handle.status}
                                        isClearable
                                        menuPortalTarget={document.body}
                                        styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
                                    />
                                </div>
                            </div>
                            )}
                            {!props?.partnerId && (
                            <div className={`u_filters ${selectedPartner ? 'u_filters-select-active' : ''}`}>
                                <div className="u_form-group">
                                    <Select
                                        classNamePrefix="u_select"
                                        menuPlacement={'auto'}
                                        name="partner"
                                        maxMenuHeight={150}
                                        options={partnerLabelValueList}
                                        placeholder="Partner"
                                        value={partnerLabelValueList.find(item => item.value === selectedPartner) || null}
                                        onChange={handle.partner}
                                        isClearable
                                        menuPortalTarget={document.body}
                                        styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
                                    />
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
                                        <th>Inquiry Name</th>
                                        <th>Company Name</th>
                                        <th>Email</th>
                                        <th>Mobile No.</th>
                                        <th>Employees</th>
                                        <th>Country</th>
                                        <th>Industry</th>
                                        <th>Partner</th>
                                        <th>Referral Code</th>
                                        <th>Status</th>
                                        <th className="u_text-left">Created At</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {loader ? <TSkeleton col={11}/> :
                                      _AID?.list?.length !== 0 && _AID?.list?.map((data, i) => {
                                        return <tr key={data?._id || i}>
                                            <td className="u_ws-initial">
                                                <div className="u_table-long-text u_ib u_color-blue u_text-bold">
                                                    {`${data?.firstName || ''} ${data?.lastName || ''}`.trim() || '-'}
                                                </div>
                                            </td>
                                            <td>
                                                {data?.companyName?.length >= 16 ? <UPopup
                                                    params={{className: "u_tooltip"}}
                                                    desc={<span>{data?.companyName}</span>}>
                                                    <span className="u_one-line">{data?.companyName}</span>
                                                </UPopup> : <>{data?.companyName || '-'}</>}
                                            </td>
                                            <td>{data?.email || '-'}</td>
                                            <td>{(data?.phone && String(data?.phone)?.replace(/\D/g, '')?.length >= 6) ? data.phone : '-'}</td>
                                            <td>{data?.numberOfEmp || '-'}</td>
                                            <td>{data?.country || '-'}</td>
                                            <td>{data?.industryName || '-'}</td>
                                            <td>{`${data?.affiliateUser?.firstName || ''} ${data?.affiliateUser?.lastName || ''}`.trim() || '-'}</td>
                                            <td>{data?.referralCode || '-'}</td>
                                            <td className="u_text-capitalize">
                                                {data?.status || '-'}{data?.isConverted ? ' (Converted)' : ''}
                                            </td>
                                            <td className="u_text-left">{data?.createdAt ? moment(data?.createdAt).format(FORMAT?.DATE_TIME) : '-'}</td>
                                        </tr>
                                    })}
                                    </tbody>
                                </table>
                                {!loader && _AID?.list?.length === 0 && <NoDataFound/>}
                            </div>
                        </div>
                    </UCustomScrollBar>
                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange}
                            pageCount={_AID?.totalRecords}
                            page={_AID?.currentPage} limit={_AID?.limit}/>
        </Wrapper>
    );
});

export default AffiliateInquiry;
