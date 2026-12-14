/**
 * MCP Knowledge Gaps — List of missing/outdated knowledge reported by AI clients.
 * Filter by status, priority, source. Click row to expand details. Mark as done.
 */
import React, {useEffect, useState, useRef} from 'react';
import * as Icon from 'ubs-icons';
import Select from 'react-select';
import UButton from 'ubs-framework/v2/UButton';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import useUAlert from 'ubs-framework/v2/UAlert';
import {notificationToast} from 'ubs-framework/v2/common/function';
import SubHeader from '../../../common/components/sub-header';
import NoDataFound from '../../../common/components/no-data-found';
import TSkeleton from '../../../common/components/skeleton/table-skeleton';
import Pagination from 'ubs-framework/v2/common/UPagination';
import mcpService from './service';
import {useMcpAccess} from './mcp-access';

const STATUS_OPTIONS = [
    {value: '', label: 'All Status'},
    {value: 'pending', label: 'Pending'},
    {value: 'done', label: 'Done'},
];

const PRIORITY_OPTIONS = [
    {value: '', label: 'All Priority'},
    {value: 'high', label: 'High'},
    {value: 'medium', label: 'Medium'},
    {value: 'low', label: 'Low'},
];

const SOURCE_OPTIONS = [
    {value: '', label: 'All Sources'},
    {value: 'claude', label: 'Claude'},
    {value: 'chatgpt', label: 'ChatGPT'},
    {value: 'user_reported', label: 'User Reported'},
];

const PRIORITY_CLS = {
    high: 'u_bg-red-1 u_color-red',
    medium: 'u_bg-blue-1 u_color-blue',
    low: 'u_bg-green-1 u_color-green',
};

const SOURCE_LABEL = {
    claude: 'Claude',
    chatgpt: 'ChatGPT',
    user_reported: 'User Reported',
};

const MCPKnowledgeGaps = () => {
    // Marking a gap done or reopening it is MCP > Knowledge Gaps Edit.
    const canMcp = useMcpAccess();
    const canEdit = canMcp('knowledgeGaps', 'update');
    const alert = useUAlert();
    const [loading, setLoading] = useState(true);
    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const [statusFilter, setStatusFilter] = useState('pending');
    const [priorityFilter, setPriorityFilter] = useState('');
    const [sourceFilter, setSourceFilter] = useState('');
    const [expandedId, setExpandedId] = useState(null);
    const searchTimer = useRef(null);

    const fetchData = () => {
        setLoading(true);
        const params = {limit, currentPage};
        if (statusFilter) params.status = statusFilter;
        if (priorityFilter) params.priority = priorityFilter;
        if (sourceFilter) params.source = sourceFilter;
        if (search) params.search = search;

        mcpService.getKnowledgeGaps(params).then(res => {
            if (res?.statusCode === 200) {
                setList(res?.data?.list || []);
                setTotalRecords(res?.data?.totalRecords || 0);
            }
            setLoading(false);
        }).catch(() => { setLoading(false); });
    };

    useEffect(() => { fetchData(); }, [statusFilter, priorityFilter, sourceFilter, search, currentPage, limit]);

    const handleSearch = (val) => {
        setSearchInput(val);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => { setSearch(val); setCurrentPage(1); }, 400);
    };

    const handleMarkDone = (item) => {
        alert.show({
            title: 'Mark as Done',
            description: `Mark "${item.topic}" as resolved?`,
            onSubmit: () => {
                mcpService.updateKnowledgeGap(item._id, {
                    status: 'done',
                    resolvedBy: 'admin',
                }).then(res => {
                    if (res?.statusCode === 200) {
                        notificationToast('success', 'Knowledge Gap', 'Marked as done');
                        fetchData();
                    } else {
                        notificationToast('error', 'Error', res?.message || 'Failed to update');
                    }
                }).catch(() => { notificationToast('error', 'Error', 'Failed to update'); });
            }
        });
    };

    const handleReopen = (item) => {
        mcpService.updateKnowledgeGap(item._id, {
            status: 'pending',
            resolvedBy: '',
            resolution: '',
        }).then(res => {
            if (res?.statusCode === 200) {
                notificationToast('success', 'Knowledge Gap', 'Reopened');
                fetchData();
            } else {
                notificationToast('error', 'Error', res?.message || 'Failed to reopen');
            }
        }).catch(() => { notificationToast('error', 'Error', 'Failed to reopen'); });
    };

    const formatDate = (d) => {
        if (!d) return '-';
        return new Date(d).toLocaleDateString('en-IN', {day: '2-digit', month: 'short', year: 'numeric'});
    };

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <SubHeader text={`${totalRecords} Knowledge Gap${totalRecords !== 1 ? 's' : ''}`}/>
                <div className="u_header-filters-list">
                    <div className="u_flex u_align-center u_content-end">
                        <div className="u_header-filters-list u_filters-searchbar">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <input type="text" placeholder="Search topic..." value={searchInput}
                                       onChange={(e) => handleSearch(e?.target?.value)} autoComplete="off"/>
                                {searchInput && <span className="u_delete-icon u_cp" onClick={() => { setSearchInput(''); setSearch(''); setCurrentPage(1); }}>
                                    <Icon.Close size={14} fill="#c7c7c7"/></span>}
                            </div>
                        </div>
                        <div className="u_filters u_filters-select-active">
                            <div className="u_form-group">
                                <Select classNamePrefix="u_select" value={STATUS_OPTIONS.find(o => o.value === statusFilter)}
                                        options={STATUS_OPTIONS} onChange={(e) => { setStatusFilter(e?.value || ''); setCurrentPage(1); }}/>
                            </div>
                        </div>
                        <div className="u_filters u_filters-select-active">
                            <div className="u_form-group">
                                <Select classNamePrefix="u_select" value={PRIORITY_OPTIONS.find(o => o.value === priorityFilter)}
                                        options={PRIORITY_OPTIONS} onChange={(e) => { setPriorityFilter(e?.value || ''); setCurrentPage(1); }}/>
                            </div>
                        </div>
                        <div className="u_filters u_filters-select-active">
                            <div className="u_form-group">
                                <Select classNamePrefix="u_select" value={SOURCE_OPTIONS.find(o => o.value === sourceFilter)}
                                        options={SOURCE_OPTIONS} onChange={(e) => { setSourceFilter(e?.value || ''); setCurrentPage(1); }}/>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    <div className="u_employee-list-section">
                        <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                            <table>
                                <colgroup>
                                    <col width="22%"/>
                                    <col width="30%"/>
                                    <col width="10%"/>
                                    <col width="10%"/>
                                    <col width="10%"/>
                                    <col width="10%"/>
                                    <col width="8%"/>
                                </colgroup>
                                <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Topic</th>
                                        <th>Question</th>
                                        <th className="u_text-center">Priority</th>
                                        <th className="u_text-center">Source</th>
                                        <th className="u_text-center">Status</th>
                                        <th>Created</th>
                                        <th className="u_text-center">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? <TSkeleton col={7}/> : list.length > 0 ? list.map((item) => (
                                        <React.Fragment key={item._id}>
                                            <tr className="u_cp" onClick={() => setExpandedId(expandedId === item._id ? null : item._id)}>
                                                <td><span className="u_fw-600 u_color-title">{item.topic || '-'}</span></td>
                                                <td><span className="u_font u_color-font u_ellipse">{item.question || '-'}</span></td>
                                                <td className="u_text-center">
                                                    <span className={`u_font u_fw-600 u_radius-3 u_px-5 u_py-2 ${PRIORITY_CLS[item.priority] || ''}`}>
                                                        {(item.priority || '').charAt(0).toUpperCase() + (item.priority || '').slice(1)}
                                                    </span>
                                                </td>
                                                <td className="u_text-center"><span className="u_font u_color-font">{SOURCE_LABEL[item.source] || item.source || '-'}</span></td>
                                                <td className="u_text-center">
                                                    <span className={`u_font u_fw-600 u_radius-3 u_px-5 u_py-2 ${item.status === 'done' ? 'u_bg-green-1 u_color-green' : 'u_bg-red-1 u_color-red'}`}>
                                                        {item.status === 'done' ? 'Done' : 'Pending'}
                                                    </span>
                                                </td>
                                                <td><span className="u_font u_color-font">{formatDate(item.createdAt)}</span></td>
                                                <td className="u_text-center" onClick={(e) => e.stopPropagation()}>
                                                    {!canEdit ? <span className="u_font u_color-font">-</span> : item.status === 'pending' ? (
                                                        <UButton variant="green" size="small" onClick={() => handleMarkDone(item)}>Done</UButton>
                                                    ) : (
                                                        <span className="u_cp u_font u_color-blue u_fw-600" onClick={() => handleReopen(item)}>Reopen</span>
                                                    )}
                                                </td>
                                            </tr>
                                            {expandedId === item._id && (
                                                <tr>
                                                    <td colSpan={7} className="u_p-0">
                                                        <div className="u_bg-alice u_p-15">
                                                            {item.context && (
                                                                <div className="u_mb-10">
                                                                    <span className="u_fw-600 u_color-title u_font-14">Context: </span>
                                                                    <span className="u_font u_color-font">{item.context}</span>
                                                                </div>
                                                            )}
                                                            {item.currentKnowledge && (
                                                                <div className="u_mb-10">
                                                                    <span className="u_fw-600 u_color-title u_font-14">Current Knowledge: </span>
                                                                    <span className="u_font u_color-font">{item.currentKnowledge}</span>
                                                                </div>
                                                            )}
                                                            <div className="u_mb-10">
                                                                <span className="u_fw-600 u_color-title u_font-14">What's Missing: </span>
                                                                <span className="u_font u_color-font">{item.whatsMissing || '-'}</span>
                                                            </div>
                                                            {item.resolution && (
                                                                <div className="u_mb-10">
                                                                    <span className="u_fw-600 u_color-title u_font-14">Resolution: </span>
                                                                    <span className="u_font u_color-font">{item.resolution}</span>
                                                                </div>
                                                            )}
                                                            {item.resolvedBy && (
                                                                <div>
                                                                    <span className="u_fw-600 u_color-title u_font-14">Resolved By: </span>
                                                                    <span className="u_font u_color-font">{item.resolvedBy}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    )) : null}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    {!loading && list.length === 0 && <NoDataFound/>}
                </UCustomScrollBar>
            </div>

            <Pagination onChange={(data) => { setLimit(data?.limit || 20); setCurrentPage(data?.currentPage || 1); }}
                        onPageChange={() => document.querySelector('.u_employee-list-section')?.scrollIntoView({behavior: 'smooth'})}
                        pageCount={totalRecords} page={currentPage} limit={limit}/>
        </div>
    );
};

export default MCPKnowledgeGaps;
