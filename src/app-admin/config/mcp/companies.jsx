/**
 * MCP Companies — List with bulk select, search, filter, pagination, drill-down.
 */
import React, {useEffect, useState, useRef} from 'react';
import * as Icon from 'ubs-icons';
import Select from 'react-select';
import UToggleSwitch from 'ubs-framework/v2/UToggleSwitch';
import UButton from 'ubs-framework/v2/UButton';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import useUAlert from 'ubs-framework/v2/UAlert';
import {notificationToast} from 'ubs-framework/v2/common/function';
import SubHeader from '../../../common/components/sub-header';
import NoDataFound from '../../../common/components/no-data-found';
import TSkeleton from '../../../common/components/skeleton/table-skeleton';
import Pagination from 'ubs-framework/v2/common/UPagination';
import CompanyDetail from './company-detail';
import mcpService from './service';
import {useMcpAccess} from './mcp-access';

const STATUS_OPTIONS = [
    {value: '', label: 'All Status'},
    {value: 'true', label: 'Enabled'},
    {value: 'false', label: 'Disabled'},
];

const MCPCompanies = () => {
    const alert = useUAlert();
    // MCP > Companies Edit turns companies on/off (one at a time or in bulk); View alone only lists them.
    const canMcp = useMcpAccess();
    const canEdit = canMcp('companies', 'update');
    const [loading, setLoading] = useState(true);
    const [companies, setCompanies] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('true');
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const [detailCompany, setDetailCompany] = useState(null);
    const [selected, setSelected] = useState([]);
    const [selectAll, setSelectAll] = useState(false);
    const searchTimer = useRef(null);

    const fetchCompanies = () => {
        setLoading(true);
        const params = {limit, currentPage};
        if (search) params.search = search;
        if (statusFilter) params.isEnabled = statusFilter;
        mcpService.getCompanies(params).then(res => {
            if (res?.statusCode === 200) {
                setCompanies(res?.data?.list || []);
                setTotalRecords(res?.data?.totalRecords || 0);
            }
            setLoading(false);
        }).catch(() => { setLoading(false); });
    };

    useEffect(() => { fetchCompanies(); }, [search, statusFilter, currentPage, limit]);

    const handleSearchInput = (val) => {
        setSearchInput(val);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => { setSearch(val); setCurrentPage(1); }, 400);
    };

    const handleToggle = (c) => {
        if (!canEdit) return;
        const dbId = c.dbId || c._id;
        mcpService.updateConfig(dbId, {isEnabled: !c.isEnabled}).then(res => {
            if (res?.statusCode === 200) {
                setCompanies(prev => prev.map(x => (x.dbId || x._id) === dbId ? {...x, isEnabled: !x.isEnabled} : x));
                notificationToast('success', !c.isEnabled ? 'Enabled' : 'Disabled', 'MCP status updated.');
            } else notificationToast('error', 'Error', res?.message || 'MCP status was not changed.');
        }).catch(() => notificationToast('error', 'Error', 'Failed.'));
    };

    // Bulk selection
    const toggleSelect = (id) => {
        setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const toggleSelectAll = () => {
        if (selectAll) { setSelected([]); }
        else { setSelected(companies.map(c => c.dbId || c._id)); }
        setSelectAll(!selectAll);
    };

    const handleBulkAction = (enable) => {
        if (selected.length === 0) return;
        alert.show({
            title: `${enable ? 'Enable' : 'Disable'} MCP`,
            description: `${enable ? 'Enable' : 'Disable'} MCP for <strong>${selected.length}</strong> companies?`,
            icon: <span className={`u_icon ${enable ? 'u_green-bgicon' : 'u_red-bgicon'} u_m-auto`}>
                {enable ? <Icon.ReleaseNote fill="#60B158" size={30}/> : <Icon.Warning fill="#FF6961" size={30}/>}
            </span>,
            onSubmit: () => {
                const apiCall = enable ? mcpService.bulkEnable({dbIds: selected}) : mcpService.bulkDisable({dbIds: selected});
                apiCall.then(res => {
                    if (res?.statusCode === 200) {
                        notificationToast('success', enable ? 'Enabled' : 'Disabled', `MCP ${enable ? 'enabled' : 'disabled'} for ${res?.data?.processed || selected.length} companies.`);
                        setSelected([]); setSelectAll(false);
                        fetchCompanies();
                    } else notificationToast('error', 'Error', res?.message || 'Bulk operation failed.');
                }).catch(() => notificationToast('error', 'Error', 'Failed.'));
            }
        });
    };

    if (detailCompany) return <CompanyDetail company={detailCompany} onClose={() => { setDetailCompany(null); fetchCompanies(); }}/>;

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <SubHeader text={`${totalRecords} ${totalRecords === 1 ? 'Company' : 'Companies'}`}/>
                <div className="u_header-filters-list">
                    <div className="u_flex u_align-center u_content-end">
                        {/* Bulk actions */}
                        {canEdit && selected.length > 0 && (
                            <div className="u_flex u_align-center u_mr-15">
                                <span className="u_font u_fw-600 u_color-title u_mr-10">{selected.length} selected</span>
                                <UButton variant="green" type="Enable MCP" cn="u_mr-5" onClick={() => handleBulkAction(true)}/>
                                <UButton variant="red" type="Disable MCP" onClick={() => handleBulkAction(false)}/>
                            </div>
                        )}
                        <div className="u_header-filters-list u_filters-searchbar">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <input type="text" placeholder="Search company..." value={searchInput}
                                       onChange={(e) => handleSearchInput(e?.target?.value)} autoComplete="off"/>
                                {searchInput && <span className="u_delete-icon u_cp" onClick={() => { setSearchInput(''); setSearch(''); setCurrentPage(1); }}>
                                    <Icon.Close size={14} fill="#c7c7c7"/></span>}
                            </div>
                        </div>
                        <div className="u_filters u_filters-select-active">
                            <div className="u_form-group">
                                <Select classNamePrefix="u_select" value={STATUS_OPTIONS.find(o => o.value === statusFilter) || STATUS_OPTIONS[0]}
                                        options={STATUS_OPTIONS} onChange={(e) => { setStatusFilter(e?.value || ''); setCurrentPage(1); }}/>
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
                                    <col width="40"/>
                                    <col width="30%"/>
                                    <col width="20%"/>
                                    <col width="120"/>
                                    <col/>
                                    <col width="80"/>
                                </colgroup>
                                <thead className="u_table-resource-header">
                                    <tr>
                                        <th>
                                            <div className="u_checkbox">
                                                <input type="checkbox" id="selectAll" checked={selectAll} disabled={!canEdit} onChange={toggleSelectAll}/>
                                                <label htmlFor="selectAll"/>
                                            </div>
                                        </th>
                                        <th>Company</th>
                                        <th>Org ID</th>
                                        <th className="u_text-center">Status</th>
                                        <th>Modules</th>
                                        <th className="u_text-center">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? <TSkeleton col={6}/> : companies.length > 0 ? companies.map((c, i) => {
                                        const cId = c.dbId || c._id;
                                        return (
                                            <tr key={c._id || i}>
                                                <td>
                                                    <div className="u_checkbox">
                                                        <input type="checkbox" id={`chk_${cId}`} checked={selected.includes(cId)} disabled={!canEdit} onChange={() => toggleSelect(cId)}/>
                                                        <label htmlFor={`chk_${cId}`}/>
                                                    </div>
                                                </td>
                                                <td><span className="u_fw-600 u_color-title">{c.company || '-'}</span></td>
                                                <td><span className="u_font u_color-font">{c.orgId || '-'}</span></td>
                                                <td className="u_text-center u_table-status">
                                                    <UToggleSwitch id={`mcp_${c._id}`} checked={!!c.isEnabled} disabled={!canEdit} onChange={() => handleToggle(c)}/>
                                                </td>
                                                <td>
                                                    {(c.enabledModules || []).length > 0
                                                        ? (c.enabledModules || []).slice(0, 4).map((m, j) => (
                                                            <span key={j} className="u_font u_bg-blue-1 u_color-blue u_radius-3 u_px-5 u_py-2 u_mr-4">{(m||'').toUpperCase()}</span>
                                                        ))
                                                        : <span className="u_font u_color-font">All</span>}
                                                </td>
                                                <td className="u_text-center">
                                                    <span className="u_icon-rollover u_cp" onClick={() => setDetailCompany(c)}>
                                                        <Icon.Eye size={16} fill="#007aff"/>
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    }) : null}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    {!loading && companies.length === 0 && <NoDataFound/>}
                </UCustomScrollBar>
            </div>

            <Pagination onChange={(data) => { setLimit(data?.limit || 20); setCurrentPage(data?.currentPage || 1); }}
                        onPageChange={() => document.querySelector('.u_employee-list-section')?.scrollIntoView({behavior: 'smooth'})}
                        pageCount={totalRecords} page={currentPage} limit={limit}/>
        </div>
    );
};

export default MCPCompanies;
