/**
 * MCP Reports — Daily summary + recent errors. Reads from mcp_daily_summary + mcp_error_logs.
 */
import React, {useEffect, useState, useRef} from 'react';
import * as Icon from 'ubs-icons';
import Select from 'react-select';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import {notificationToast} from 'ubs-framework/v2/common/function';
import SubHeader from '../../../common/components/sub-header';
import NoDataFound from '../../../common/components/no-data-found';
import TSkeleton from '../../../common/components/skeleton/table-skeleton';
import Pagination from 'ubs-framework/v2/common/UPagination';
import mcpService from './service';
import {useMcpAccess} from './mcp-access';

const VIEW_OPTIONS = [
    {value: 'summary', label: 'Daily Summary'},
    {value: 'errors', label: 'Recent Errors'},
];

const STATUS_LABEL = {1: 'Success', 2: 'Error', 3: 'Denied', 4: 'Rate Limited'};

const formatToolName = (name) => {
    if (!name) return '-';
    if (!name.includes('|') && !name.includes('_')) return name;
    const parts = name.split(/[|_]/).filter(Boolean);
    if (parts.length <= 1) return name;
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    return parts.slice(-2).map(cap).join(' ');
};

const MCPReports = () => {
    // Daily Summary needs MCP > Analytics View, Recent Errors MCP > Audit Log View; only allowed views are offered.
    const canMcp = useMcpAccess();
    const viewOptions = VIEW_OPTIONS.filter(o => canMcp(o.value === 'summary' ? 'analytics' : 'auditLog'));
    const [picked, setView] = useState(null);
    const view = viewOptions.some(o => o.value === picked) ? picked : (viewOptions[0]?.value || 'summary');
    const [loading, setLoading] = useState(true);
    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const searchTimer = useRef(null);

    const fetchData = () => {
        setLoading(true);
        const params = {limit, currentPage};
        if (search) params.toolName = search;

        const apiCall = view === 'summary' ? mcpService.reports(params) : mcpService.errors(params);
        apiCall.then(res => {
            if (res?.statusCode === 200) {
                setList(res?.data?.list || []);
                setTotalRecords(res?.data?.totalRecords || 0);
            }
            setLoading(false);
        }).catch(() => { setLoading(false); });
    };

    useEffect(() => { fetchData(); }, [view, search, currentPage, limit]);

    const handleSearch = (val) => {
        setSearchInput(val);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => { setSearch(val); setCurrentPage(1); }, 400);
    };

    const handleExport = () => {
        mcpService.reports({limit: 500}).then(res => {
            if (res?.statusCode === 200 && res?.data?.list?.length) {
                const rows = res.data.list.map(r => ({
                    Date: r.date || '', Tool: r.toolReadableName || r.toolName || '', Module: r.module || '',
                    Calls: r.totalCalls || 0, Success: r.successCount || 0, Errors: r.failCount || 0,
                }));
                const headers = Object.keys(rows[0]);
                const csv = [headers.join(','), ...rows.map(r => headers.map(h => `"${r[h] || ''}"`).join(','))].join('\n');
                const blob = new Blob([csv], {type: 'text/csv'});
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a'); a.href = url; a.download = 'mcp-report.csv'; a.click();
                URL.revokeObjectURL(url);
            } else notificationToast('info', 'Export', 'No data.');
        }).catch(() => {});
    };

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <SubHeader text={`${totalRecords} ${view === 'summary' ? 'Summary Entries' : 'Error Logs'}`}/>
                <div className="u_header-filters-list">
                    <div className="u_flex u_align-center u_content-end">
                        {view === 'summary' && (
                            <span className="u_cp u_color-blue u_font u_fw-600 u_mr-15" onClick={handleExport}>
                                <Icon.Download size={14} fill="#007aff" className="u_mr-5"/> Export
                            </span>
                        )}
                        <div className="u_header-filters-list u_filters-searchbar">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <input type="text" placeholder="Search tool..." value={searchInput}
                                       onChange={(e) => handleSearch(e?.target?.value)} autoComplete="off"/>
                                {searchInput && <span className="u_delete-icon u_cp" onClick={() => { setSearchInput(''); setSearch(''); setCurrentPage(1); }}>
                                    <Icon.Close size={14} fill="#c7c7c7"/></span>}
                            </div>
                        </div>
                        <div className="u_filters u_filters-select-active">
                            <div className="u_form-group">
                                <Select classNamePrefix="u_select" value={viewOptions.find(o => o.value === view)}
                                        options={viewOptions} onChange={(e) => { setView(e?.value || 'summary'); setCurrentPage(1); }}/>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    <div className="u_employee-list-section">
                        {view === 'summary' ? (
                            <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                <table>
                                    <thead className="u_table-resource-header">
                                        <tr>
                                            <th>Date</th>
                                            <th>Tool</th>
                                            <th>Module</th>
                                            <th className="u_text-right">Calls</th>
                                            <th className="u_text-right">Success</th>
                                            <th className="u_text-right">Errors</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loading ? <TSkeleton col={6}/> : list.length > 0 ? list.map((r, i) => (
                                            <tr key={i}>
                                                <td><span className="u_font u_color-title">{r.date || '-'}</span></td>
                                                <td><span className="u_fw-600 u_color-title">{r.toolReadableName || r.toolName || '-'}</span></td>
                                                <td><span className="u_font u_bg-blue-1 u_color-blue u_radius-3 u_px-5 u_py-2">{(r.module || '').toUpperCase()}</span></td>
                                                <td className="u_text-right"><span className="u_font u_fw-600 u_color-title">{r.totalCalls || 0}</span></td>
                                                <td className="u_text-right"><span className="u_font u_fw-600 u_color-green">{r.successCount || 0}</span></td>
                                                <td className="u_text-right"><span className={`u_font u_fw-600 ${(r.failCount || 0) > 0 ? 'u_color-red' : 'u_color-font'}`}>{r.failCount || 0}</span></td>
                                            </tr>
                                        )) : null}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                <table>
                                    <thead className="u_table-resource-header">
                                        <tr>
                                            <th>Time</th>
                                            <th>Tool</th>
                                            <th>Error Message</th>
                                            <th className="u_text-center">Status</th>
                                            <th>IP Address</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loading ? <TSkeleton col={5}/> : list.length > 0 ? list.map((e, i) => (
                                            <tr key={i}>
                                                <td className="u_last-modify"><span>{e.timestamp ? new Date(e.timestamp).toLocaleDateString('en-IN', {day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'}) : '-'}</span></td>
                                                <td><span className="u_fw-600 u_color-title">{formatToolName(e.toolName)}</span></td>
                                                <td><span className="u_font u_color-red">{e.errorMessage || '-'}</span></td>
                                                <td className="u_text-center"><span className="u_font u_fw-600 u_color-font">{STATUS_LABEL[e.responseStatus] || '-'}</span></td>
                                                <td className="u_last-modify"><span>{e.ipAddress || '-'}</span></td>
                                            </tr>
                                        )) : null}
                                    </tbody>
                                </table>
                            </div>
                        )}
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

export default MCPReports;
