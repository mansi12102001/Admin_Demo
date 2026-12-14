 import React, {useEffect, useState} from 'react';
import SubHeader from "../../../common/components/sub-header";
import Header from "../../../common/components/header";
import UAvatar from "ubs-framework/v2/UAvatar";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import {affiliateData, affiliateUpdateStatus, deletePartner, generatePartnerPassword} from "../../../store/action/affiliate";
import {useDispatch, useSelector} from "react-redux";
import NoDataFound from "ubs-framework/v2/no-data-found";
import {COLOR, constant, FORMAT, PAYOUT_STATUS} from "../../../common/constant";
import moment from 'moment';
import {getThumbor, notificationToast, navigateTo} from "ubs-framework/v2/common/function";
import useUAlert from "ubs-framework/v2/UAlert";
import * as Icon from 'ubs-icons';
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import UPopup from "ubs-framework/v2/UPopup";
import {useHistory} from "react-router-dom";
import Select from "react-select";
import Pagination from 'ubs-framework/v2/common/UPagination';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import AddPartner from "./component/add-partner";
import EditProfile from "./component/component/edit-profile";

const AffiliateList = () => {
    const dispatch = useDispatch()
    const history = useHistory()
    const alert = useUAlert();
    const _AD = useSelector((e) => e.auth.affiliateData)

    const [loader, setLoader] = useState(true);
    const [search, setSearch] = useState('');
    const [openAddPartner, setOpenAddPartner] = useState(false);
    const [editPartner, setEditPartner] = useState(null);
    const [filter, setFilter] = useState({
        search: '',
        status: ''
    });

    const getData = () => {
        setLoader(true)
        let data = {
            limit: _AD?.limit,
            currentPage: _AD?.currentPage
        }
        if (filter?.search) data.search = filter?.search
        if (filter?.status !== '') data.status = filter?.status
        dispatch(affiliateData(data, res => {
            setLoader(false)
        }))
    }

    useEffect(() => {
        getData()
    }, [filter?.search, filter?.status]);

    const handle = {
        viewProfile: (item) => {
            navigateTo(`/affiliate/affiliate-user/${item._id}`);
        },
        change: (id, status, company) => {
            alert.show({
                title: `Partners`,
                description: `<h6>${status?.value === 1 ? 'Activated Partner Program' : 'Deactivated Partner Program'}</h6>`,
                icon: <span className={`u_m-auto ${status?.value === 1 ? 'u_green-bgicon' : 'u_red-bgicon'}`}>
                    {status?.value === 1 ? <Icon.CheckMark fill={"#60B158"} size={34}/> :
                        <Icon.Close fill={"#FF6961"} size={34}/>}
                </span>,
                onSubmit: () => {
                    dispatch(affiliateUpdateStatus({user: id, status: status?.value}, res => {
                        if (res?.statusCode === 200) {
                            notificationToast("success", 'Success', `${res?.result}`)
                            getData()
                        }
                    }))
                }
            })
        },
        filter: (e, name) => {
            if (name === 'search') setFilter({...filter, search: e = e.replace(/^\s+/g, '')})
            if (name === 'status') setFilter({...filter, status: e?.value})
        },
        delete: (id, name) => {
            alert.show({
                title: `Delete Partner`,
                description: `<h6>Permanently delete <strong>${name}</strong>?</h6><p>This will also remove the partner from any assigned companies and delete all related earnings, payouts, statistics, and documents.<br/><strong>This action cannot be undone.</strong></p>`,
                icon: <span className="u_m-auto u_red-bgicon"><Icon.Delete fill={COLOR.u_red} size={30}/></span>,
                onSubmit: () => {
                    dispatch(deletePartner({user: id}, res => {
                        if (res?.statusCode === 200) {
                            notificationToast("success", 'Deleted', `${res?.result}`)
                            getData()
                        } else if (res?.error) {
                            notificationToast("warning", 'Error', `${res?.error}`)
                        }
                    }))
                }
            })
        },
        generatePassword: (id, name, email) => {
            alert.show({
                title: `Generate Password`,
                description: `<h6>Generate password for <strong>${name}</strong>?</h6><p>A new password will be created and emailed to <strong>${email}</strong>. This can be done only once.</p>`,
                icon: <span className="u_m-auto u_blue-bgicon"><Icon.Key fill={COLOR.u_blue} size={30}/></span>,
                onSubmit: () => {
                    dispatch(generatePartnerPassword({user: id}, res => {
                        if (res?.statusCode === 200) {
                            notificationToast("success", 'Sent', `${res?.result}`)
                            getData()
                        } else if (res?.error) {
                            notificationToast("warning", 'Error', `${res?.error}`)
                        }
                    }))
                }
            })
        }
    }

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        setLoader(true)
        dispatch(affiliateData({limit: data?.limit, currentPage: data?.currentPage}, res => {
            if (res.statusCode === 200) {
                setLoader(false)
            }
        }))
    };

    return (
        <React.Fragment>
            <Header text={`Partners`}/>
            <div className="u_layout-storage">
                <div className="u_header-filters u_version-btn">
                    <SubHeader text={`${_AD?.totalRecords || 0} Partners`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_header-filters-list u_filters-searchbar">
                                <UFilterSearch
                                    search={filter?.search}
                                    onSearch={e => handle.filter(e, 'search')}
                                />
                            </div>
                            <div
                                className={`u_filters u_mr-10 ${filter?.status !== '' ? 'u_filters-select-active' : ''} `}>
                                <Select
                                    classNamePrefix="u_select"
                                    options={PAYOUT_STATUS}
                                    isSearchable={true}
                                    value={PAYOUT_STATUS.find(e => e.value === filter.status)}
                                    placeholder="Status"
                                    onChange={e => handle.filter(e, 'status')}
                                    menuPlacement={'auto'}
                                    isClearable
                                >
                                </Select>
                            </div>
                            <UPopup params={{className: "u_tooltip"}} desc={<span>Add Partner</span>}>
                                <span className="u_add-btn u_flex u_cp u_ml-10" onClick={() => setOpenAddPartner(true)}>
                                    <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white}/>
                                </span>
                            </UPopup>
                        </div>
                    </div>
                </div>
                {openAddPartner && (
                    <AddPartner
                        onClose={(shouldRefetch) => {
                            setOpenAddPartner(false)
                            if (shouldRefetch) getData()
                        }}
                    />
                )}
                {editPartner && (
                    <EditProfile
                        user={editPartner}
                        onClose={(shouldRefetch) => {
                            setEditPartner(null)
                            if (shouldRefetch) getData()
                        }}
                    />
                )}
                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_employee-list-section">
                            <div
                                className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_first-column-sticky">
                                <table>
                                    <thead className="u_table-resource-header">
                                    <tr>
                                        <th style={{minWidth: '200px'}}>Name</th>
                                        <th>Email</th>
                                        <th>Referral Code</th>
                                        <th>Contact Number</th>
                                        <th>Company Name</th>
                                        <th>Position</th>
                                        <th>Location</th>
                                        <th style={{minWidth: '200px'}}>status</th>
                                        <th>Created At</th>
                                        <th>Action</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {loader ? <TSkeleton col={10}/> :
                                    _AD?.list?.length !== 0 && _AD?.list?.map((data, i) => {
                                        return <tr key={i}>
                                            <td className="u_ws-initial u_cp" onClick={() => handle.viewProfile(data)}>
                                                <div className="u_flex u_align-center">
                                                    <UAvatar name={`${data?.firstName} ${data?.lastName}`} width={30}
                                                             thumb={48}
                                                             image={data?.profileImage} s3Url={constant.S3_URL}
                                                             thumbor={getThumbor()}/>
                                                    <p className="u_small-font u_color-title u_one-line u_pl-10">{`${data?.firstName} ${data?.lastName}`}</p>
                                                </div>
                                            </td>
                                            <td>{data?.email || '-'}</td>
                                            <td>{data?.referralCode || '-'}</td>
                                            <td>{data?.contactNumber || '-'}</td>
                                            <td>{data?.companyName || '-'}</td>
                                            <td>{data?.position || '-'}</td>
                                            <td>{data?.location || '-'}</td>
                                            <td className="u_text-left" style={{width: '200px', minWidth: '200px'}}>
                                                <Select options={PAYOUT_STATUS}
                                                        isSearchable={false}
                                                        value={PAYOUT_STATUS.find(e => e.value === data?.status)}
                                                        onChange={(e) => handle.change(data?._id, e, data?.companyName)}
                                                        menuPlacement={'auto'}
                                                        maxMenuHeight={120}
                                                        menuPosition="fixed"
                                                        closeMenuOnScroll={() => true}
                                                        className={`u_input-select-inner u_${PAYOUT_STATUS.find(e => e.value === data?.status)?.label?.toLowerCase() || ''}`}
                                                        classNamePrefix="u_select"
                                                />
                                            </td>
                                            <td className="u_text-left">{moment(data?.createdAt).format(FORMAT?.DATE_TIME)}</td>
                                            <td className="u_ws-initial">
                                                <div className="u_table-resource-action">

                                                    <div className="u_cp u_table-resource-menu">
                                                        <span className="u_more-menu-icon">
                                                            <Icon.HorizontalMenu size={20} fill="#1E2538"/>
                                                        </span>
                                                    </div>

                                                    <div className="u_table-resource-buttons">
                                                        <UPopup
                                                            params={{className: "u_tooltip"}}
                                                            desc={<span>View</span>}
                                                        >
                                                            <span className="u_icon-rollover u_cp u_ml-5"
                                                                  onClick={() => handle.viewProfile(data)}>
                                                                <Icon.Eye size={16} fill={COLOR.u_blue}/></span>
                                                        </UPopup>
                                                        <UPopup
                                                            params={{className: "u_tooltip"}}
                                                            desc={<span>Edit</span>}
                                                        >
                                                            <span className="u_icon-rollover u_cp u_ml-5"
                                                                  onClick={() => setEditPartner(data)}>
                                                                <Icon.Edit size={16} fill={COLOR.u_blue}/></span>
                                                        </UPopup>
                                                        {!data?.hasPassword && (
                                                            <UPopup
                                                                params={{className: "u_tooltip"}}
                                                                desc={<span>Generate Password</span>}
                                                            >
                                                                <span className="u_icon-rollover u_cp u_ml-5"
                                                                      onClick={() => handle.generatePassword(data?._id, `${data?.firstName} ${data?.lastName}`, data?.email)}>
                                                                    <Icon.Key size={16} fill={COLOR.u_blue}/></span>
                                                            </UPopup>
                                                        )}
                                                        <UPopup
                                                            params={{className: "u_tooltip"}}
                                                            desc={<span>Delete</span>}
                                                        >
                                                            <span className="u_icon-rollover u_cp u_ml-5"
                                                                  onClick={() => handle.delete(data?._id, `${data?.firstName} ${data?.lastName}`)}>
                                                                <Icon.Delete size={16} fill={COLOR.u_red}/></span>
                                                        </UPopup>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    })}
                                    </tbody>
                                </table>
                                {_AD?.list?.length === 0 && <NoDataFound/>}
                            </div>
                        </div>
                    </UCustomScrollBar>
                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange} pageCount={_AD?.totalRecords} page={_AD?.currentPage} limit={_AD?.limit}/>
            </div>
        </React.Fragment>
    );
};

export default AffiliateList;
