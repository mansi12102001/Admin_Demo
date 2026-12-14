import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useDispatch} from 'react-redux';
import {useHistory, useLocation} from 'react-router-dom';
import moment from 'moment';
import Select from 'react-select';
import * as UTable from 'ubs-framework/v2/common/UTable';
import UTags from 'ubs-framework/v2/UTags';
import UButton from 'ubs-framework/v2/UButton';
import UInput from 'ubs-framework/v2/UInput';
import useUAlert from 'ubs-framework/v2/UAlert';
import useUAC from 'ubs-framework/v2/hooks/useUAC';
import UDateRangePicker from 'ubs-framework/v2/UDateRangePicker';
import {FilterSelect} from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import {getKeyName, getDateList, notificationToast, numberWithComaToFixed} from 'ubs-framework/v2/common/function';
import {FORMAT} from 'ubs-framework/v2/common/constant';
import {PAGINATION} from '../../../common/constant';
import SubHeader from '../../../common/components/sub-header';
import {walletTdsClaimList, walletTdsClaimDetail, walletTdsClaimReject} from '../../../store/action/billing-wallet';
import {getOrganizationList} from '../../../store/action/organization';
import {TDS_STATUS, TDS_STATUS_OPTIONS, TDS_ACTOR} from './components/constants';
import ApproveModal from './components/approve-modal';
import PayoutEditModal from './components/payout-edit-modal';
import ClaimDrawer from './components/claim-drawer';
import ChatModal from './components/chat-modal';

const TdsClaimsList = () => {
    const dispatch = useDispatch();
    const history = useHistory();
    const location = useLocation();
    const alert = useUAlert();

    const _P_TDS = useUAC('billing', 'tdsClaim');
    const _P_CR = useUAC('billing', 'creditRequest');
    const canApprove = (_P_TDS?.approve ?? _P_CR?.approve) === true;
    const canReject = (_P_TDS?.reject ?? _P_CR?.reject) === true;

    const [dataLoading, setDataLoading] = useState(true);
    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [filter, setFilter] = useState({
        status: TDS_STATUS.PENDING,
        company: null,
        startDate: null,
        endDate: null,
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
    });

    const [companyOptions, setCompanyOptions] = useState([]);
    const [companySearching, setCompanySearching] = useState(false);
    const companySearchRef = useRef({timer: null, seq: 0, failsafe: null});
    const searchCompanies = (text) => {
        const value = String(text || '').trim();
        if (value.length < 3) return;
        const ref = companySearchRef.current;
        if (ref.timer) clearTimeout(ref.timer);
        ref.timer = setTimeout(() => {
            const seq = ++ref.seq;
            setCompanySearching(true);
            if (ref.failsafe) clearTimeout(ref.failsafe);
            ref.failsafe = setTimeout(() => { if (seq === ref.seq) setCompanySearching(false); }, 8000);
            dispatch(getOrganizationList({search: value, action: 'company', limit: 20, currentPage: 1}, (res) => {
                if (seq !== ref.seq) return;
                if (ref.failsafe) clearTimeout(ref.failsafe);
                setCompanySearching(false);
                setCompanyOptions((res?.organizations?.result || []).map(o => ({value: String(o._id), label: o.company || o.companyDisplayName || o.orgId})));
            }));
        }, 400);
    };

    const [detailState, setDetailState] = useState(null);
    const [approveClaim, setApproveClaim] = useState(null);
    const [editPayoutClaim, setEditPayoutClaim] = useState(null);
    const [chatClaimId, setChatClaimId] = useState(null);

    const [listError, setListError] = useState(null);
    const listSeqRef = useRef(0);
    const rejectingRef = useRef(false);

    const getData = () => {
        const seq = ++listSeqRef.current;
        setDataLoading(true);
        setListError(null);
        const params = {filter: {}, pagination: {limit: filter.limit, currentPage: filter.currentPage}};
        if (filter.status) params.filter.status = filter.status;
        if (filter.company?.value) params.filter.dbId = filter.company.value;
        if (filter.startDate && filter.endDate) {
            params.filter.startDate = moment(filter.startDate).startOf('day').toISOString();
            params.filter.endDate = moment(filter.endDate).endOf('day').toISOString();
        }
        dispatch(walletTdsClaimList(params, (res) => {
            if (seq !== listSeqRef.current) return;
            if (Array.isArray(res?.result)) {
                setList(res.result);
                setTotalRecords(res?.totalRecords ?? 0);
            } else {
                setList([]);
                setTotalRecords(0);
                setListError(res?.message ?? res?.error ?? 'Could not load TDS claims');
                notificationToast('error', 'Oops', res?.message ?? res?.error ?? 'Could not load TDS claims');
            }
            setDataLoading(false);
        }));
    };

    useEffect(() => { getData(); }, [filter]);

    const openDetail = (claimId) => {
        setDetailState({claimId, loading: true, error: null, data: null});
        dispatch(walletTdsClaimDetail({claimId}, (res) => {
            setDetailState(prev => {
                if (!prev || prev.claimId !== claimId) return prev;
                if (res?.result?._id) return {claimId, loading: false, error: null, data: res.result};
                return {claimId, loading: false, error: res?.message ?? res?.error ?? 'Could not load the claim', data: null};
            });
        }));
    };

    useEffect(() => {
        const claimId = new URLSearchParams(location.search).get('claimId');
        if (claimId && /^[a-f0-9]{24}$/i.test(claimId)) {
            openDetail(claimId);
            history.replace({pathname: location.pathname, search: ''});
        }
    }, []);

    const afterDecision = () => {
        getData();
        if (detailState?.claimId) openDetail(detailState.claimId);
    };

    const handle = {
        approve: (claim) => setApproveClaim(claim),
        reject: (claim) => {
            alert.comment({
                title: 'Reject TDS Claim',
                fieldName: 'Rejection Reason',
                fieldValue: '',
                type: 'reject',
                description: `Reject the ${numberWithComaToFixed(claim?.claimAmount ?? 0, claim?.currency || 'INR')} claim of ${claim?.companyName || 'this company'}? The reason below is mailed to the client.`,
                onSubmit: (reason) => {
                    if (rejectingRef.current) return;
                    rejectingRef.current = true;
                    notificationToast('info', 'Rejecting', 'Sending the rejection...');
                    dispatch(walletTdsClaimReject({claimId: claim?._id, rejectReason: reason}, (res) => {
                        rejectingRef.current = false;
                        if (res?.result?._id) {
                            notificationToast('success', 'Rejected', 'Claim rejected - the client has been notified');
                            afterDecision();
                        } else {
                            notificationToast('error', 'Oops', res?.message ?? res?.error ?? 'Could not reject the claim');
                        }
                    }));
                },
            });
        },
        date: (date) => {
            if (getDateList(date?.startDate, date?.endDate)?.length <= 365) {
                setFilter(prev => ({...prev, startDate: date?.startDate ?? null, endDate: date?.endDate ?? null, currentPage: 1}));
            } else {
                alert.show({title: 'Oops...!', description: 'Maximum 365 dates range are allowed'});
            }
        },
        directToCompany: (orgId) => {
            if (orgId) window.open(`/customer/${orgId}/company/dashboard`, '_blank', 'noopener');
        },
    };

    const header = useMemo(() => [
        {
            title: 'Date',
            param: 'createdAt',
            render: data => data?.createdAt ? (
                <div>
                    <p className="u_color-title u_small-font u_ws-nowrap">{moment(data.createdAt).format(FORMAT.DATE_TIME)}</p>
                    {data?.status === TDS_STATUS.PENDING && (
                        <p className="u_color-font u_font-12 u_ws-nowrap">{moment(data.createdAt).fromNow()}</p>
                    )}
                </div>
            ) : '-',
        },
        {
            title: 'Company',
            param: 'companyName',
            render: data => (
                <a
                    className="u_table-long-text u_ib u_cp u_color-blue u_text-bold"
                    href={`/customer/${data?.orgId}/company/dashboard`}
                    onClick={(e) => {
                        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
                        e.preventDefault();
                        handle.directToCompany(data?.orgId);
                    }}
                >
                    <span className="u_one-line">{data?.companyName || '-'}</span>
                </a>
            ),
        },
        {
            title: 'Org ID',
            param: 'orgId',
            render: data => data?.orgId || '-',
        },
        {
            title: 'Payment / Invoice',
            param: 'receiptNumber',
            render: data => data?.isDirect ? (
                <div>
                    <p className="u_color-title u_small-font">Direct payment</p>
                    <p className="u_color-font u_small-font">{data?.settlementReference || '-'}</p>
                </div>
            ) : (
                <div>
                    <p className="u_color-title u_small-font">{data?.receiptNumber || '-'}</p>
                    <p className="u_color-font u_small-font">{data?.invoiceNumber || ''}</p>
                </div>
            ),
        },
        {
            title: 'Claim Amount',
            param: 'claimAmount',
            render: data => numberWithComaToFixed(data?.claimAmount ?? 0, data?.currency || 'INR'),
        },
        {
            title: 'Status',
            param: 'status',
            render: data => <UTags className="u_ib u_mb-5" color={getKeyName(TDS_STATUS_OPTIONS, data?.status ?? TDS_STATUS.PENDING)?.color} title={getKeyName(TDS_STATUS_OPTIONS, data?.status ?? TDS_STATUS.PENDING)?.label}/>,
        },
        {
            title: 'Updates',
            param: 'commentCount',
            render: data => (data?.commentCount ?? 0) > 0 ? (
                <div>
                    <p className="u_color-title u_small-font u_ws-nowrap">{data.commentCount} comment{data.commentCount > 1 ? 's' : ''}</p>
                    {data?.status === TDS_STATUS.PENDING && data?.lastCommentByType === TDS_ACTOR.CLIENT && (
                        <p className="u_font-12 u_fw-600 u_color-orange u_ws-nowrap">Client replied</p>
                    )}
                </div>
            ) : '-',
        },
        {
            title: 'Payment Ref',
            param: 'payment',
            render: data => data?.status === TDS_STATUS.PAID ? (
                <div>
                    <p className="u_color-title u_small-font">{data?.payment?.referenceNumber || '-'}</p>
                    <p className="u_color-font u_small-font">{data?.payment?.paidAt ? moment(data.payment.paidAt).format(FORMAT.DATE) : ''}</p>
                </div>
            ) : '-',
        },
        {
            title: 'Action',
            param: 'action',
            render: (data) => <UTable.Action>
                <UTable.ActionItem text="View" type="view" onClick={() => openDetail(data?._id)}/>
                <UTable.ActionItem text="Conversation" type="comment" onClick={() => setChatClaimId(String(data?._id))}/>
                {data?.status === TDS_STATUS.PENDING && canApprove && <UTable.ActionItem text="Approve as Paid" type="approve" onClick={() => handle.approve(data)}/>}
                {data?.status === TDS_STATUS.PENDING && canReject && <UTable.ActionItem text="Reject" type="close" onClick={() => handle.reject(data)}/>}
            </UTable.Action>,
        },
    ], [canApprove, canReject, filter, detailState?.claimId]);

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader text={`${totalRecords ?? 0} TDS Claims`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_maxw-300 u_minw-260 u_mr-10">
                                <UInput label="" select selectValue={filter.company || {value: null, label: 'All companies'}}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={[{value: null, label: 'All companies'}, ...companyOptions]}
                                        placeholder=" "
                                        name="tdsCompany"
                                        isLoading={companySearching}
                                        value={filter.company || {value: null, label: 'All companies'}}
                                        onInputChange={(text, meta) => { if (meta?.action === 'input-change') searchCompanies(text); }}
                                        onChange={(e) => setFilter(prev => ({...prev, company: e?.value ? e : null, currentPage: 1}))}
                                        noOptionsMessage={() => 'Type at least 3 letters of the company name'}
                                        filterOption={() => true}
                                        maxMenuHeight={240}
                                    />
                                </UInput>
                            </div>

                            <div className="u_filter u_filter-daterange">
                                <UDateRangePicker
                                    startDate={filter.startDate}
                                    endDate={filter.endDate}
                                    onClose={handle.date}
                                    maxDate={new Date()}
                                    tooltipClass="u_dateRange-tooltip"
                                    clearState={true}
                                />
                            </div>

                            <FilterSelect
                                params={{
                                    options: TDS_STATUS_OPTIONS,
                                    value: getKeyName(TDS_STATUS_OPTIONS, filter.status),
                                    onChange: (e) => setFilter(prev => ({...prev, status: e?.value ?? null, currentPage: 1})),
                                    placeholder: 'Status',
                                }}
                                type="status"
                            />
                        </div>
                    </div>
                </div>
                {listError && !dataLoading && (
                    <div className="u_flex u_align-center u_content-between u_bg-red-1 u_radius-4 u_p-10 u_mb-15">
                        <p className="u_font-12 u_fw-600 u_color-red">{listError}</p>
                        <UButton cn="u_maxw-100" variant="white" type="Retry" onClick={() => getData()} />
                    </div>
                )}
                <UTable.Table
                    header={header}
                    data={list}
                    dataLoading={dataLoading}
                    skeletonColumn={9}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-no-capitilized'}
                    onPagination={(payload) => setFilter(prev => ({...prev, ...payload}))}
                    totalRecords={totalRecords}
                    limit={filter.limit}
                    currentPage={filter.currentPage}
                />
            </div>

            {detailState && (
                <ClaimDrawer
                    state={detailState}
                    onClose={() => setDetailState(null)}
                    canApprove={canApprove}
                    canReject={canReject}
                    onApprove={(claim) => handle.approve(claim)}
                    onReject={(claim) => handle.reject(claim)}
                    onEditPayout={(claim) => setEditPayoutClaim(claim)}
                />
            )}

            {approveClaim && (
                <ApproveModal
                    claim={approveClaim}
                    onClose={() => setApproveClaim(null)}
                    onDone={afterDecision}
                />
            )}

            {editPayoutClaim && (
                <PayoutEditModal
                    claim={editPayoutClaim}
                    onClose={() => setEditPayoutClaim(null)}
                    onDone={afterDecision}
                />
            )}

            {chatClaimId && (
                <ChatModal
                    claimId={chatClaimId}
                    canComment={canApprove || canReject}
                    onClose={() => setChatClaimId(null)}
                    onThread={(claimId, comments) => {
                        setDetailState(prev => (prev?.data && String(prev.claimId) === String(claimId)) ? {...prev, data: {...prev.data, comments}} : prev);
                        const last = comments[comments.length - 1];
                        setList(prev => prev.map(row => String(row?._id) === String(claimId)
                            ? {...row, commentCount: comments.length, lastCommentByType: last?.byType ?? null, lastCommentAt: last?.at ?? null}
                            : row));
                    }}
                />
            )}
        </React.Fragment>
    );
};

export default TdsClaimsList;
