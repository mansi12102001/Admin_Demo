/**
 * MCP Tool Management — Global only. Module cards + SideModal with tool toggles.
 * Toggle modules/tools globally — affects ALL companies.
 */
import React, {useEffect, useState, useMemo, useCallback} from 'react';
import * as Icon from 'ubs-icons';
import UToggleSwitch from 'ubs-framework/v2/UToggleSwitch';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import {notificationToast} from 'ubs-framework/v2/common/function';
import SubHeader from '../../../common/components/sub-header';
import NoDataFound from '../../../common/components/no-data-found';
import SideModal from '../../../common/components/side-modal';
import mcpService from './service';
import {useMcpAccess} from './mcp-access';

// Priority order — core modules first, support modules last
const MODULE_ORDER = ['hrms', 'payroll', 'pms', 'chat', 'recruit', 'performance', 'survey', 'assets', 'lms', 'onboarding', 'knowledge', 'utility'];

const MODULE_META = {
    hrms:        {name: 'HRMS',        icon: 'HRMS',        color: '#007aff', desc: 'Employee, attendance, leave'},
    payroll:     {name: 'Payroll',     icon: 'PayrollLogo', color: '#60b158', desc: 'Salary, tax, statutory'},
    pms:         {name: 'Projects',    icon: 'PMS',         color: '#9a5bff', desc: 'Tasks, boards, tracking'},
    chat:        {name: 'Chat',        icon: 'UbsChat',     color: '#0ea5a5', desc: 'Messages, rooms'},
    recruit:     {name: 'Recruit',     icon: 'ATSLogo',     color: '#ffa700', desc: 'Jobs, candidates, pipeline'},
    performance: {name: 'Performance', icon: 'Performance', color: '#ffa700', desc: 'Goals, OKRs, reviews'},
    survey:      {name: 'Survey',      icon: 'SurveyLogo',  color: '#e4518d', desc: 'Forms, responses'},
    assets:      {name: 'Assets',      icon: 'AssetsLogo',  color: '#73788b', desc: 'Tracking, vendors'},
    lms:         {name: 'LMS',         icon: 'LMS',         color: '#6366f1', desc: 'Courses, certificates'},
    onboarding:  {name: 'Onboarding',  icon: 'Enterprise',  color: '#06b6d4', desc: 'New hire workflows'},
    knowledge:   {name: 'Knowledge',   icon: 'Info',        color: '#007aff', desc: 'Platform guides'},
    utility:     {name: 'Utilities',   icon: 'Setting',     color: '#73788b', desc: 'System tools'},
};

const TYPE_CLS = {
    read: 'u_bg-blue-1 u_color-blue', create: 'u_bg-green-1 u_color-green',
    update: 'u_bg-orange-1 u_color-orange', delete: 'u_bg-red-1 u_color-red',
};

const MCPTools = () => {
    // Platform-wide tool switches are MCP > Settings Edit; View alone only shows them.
    const canMcp = useMcpAccess();
    const canEdit = canMcp('settings', 'update');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [toolsByModule, setToolsByModule] = useState({});
    const [search, setSearch] = useState('');
    const [globalDisabledTools, setGlobalDisabledTools] = useState([]);
    const [globalDisabledModules, setGlobalDisabledModules] = useState([]);
    const [panelOpen, setPanelOpen] = useState(false);
    const [panelMod, setPanelMod] = useState(null);

    useEffect(() => {
        setLoading(true);
        mcpService.getTools({}).then(res => {
            if (res?.statusCode === 200) {
                setToolsByModule(res?.data?.toolsByModule || {});
                setGlobalDisabledTools(res?.data?.globalDisabledTools || []);
                setGlobalDisabledModules(res?.data?.globalDisabledModules || []);
            }
            setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    // Sort by business priority, not alphabetical
    const moduleNames = MODULE_ORDER.filter(m => toolsByModule[m]);
    const totalTools = moduleNames.reduce((s, m) => s + (toolsByModule[m]?.tools?.length || 0), 0);
    const disabledCount = globalDisabledTools.length + moduleNames.filter(m => globalDisabledModules.includes(m)).reduce((s, m) => s + (toolsByModule[m]?.tools?.length || 0), 0);

    const filteredModules = useMemo(() => {
        if (!search) return moduleNames;
        const q = search.toLowerCase();
        return moduleNames.filter(m => {
            if ((MODULE_META[m]?.name || m).toLowerCase().includes(q)) return true;
            return (toolsByModule[m]?.tools || []).some(t => (t.name || '').toLowerCase().includes(q));
        });
    }, [moduleNames, toolsByModule, search]);

    const getModuleStats = (mod) => {
        const tools = toolsByModule[mod]?.tools || [];
        if (globalDisabledModules.includes(mod)) return {total: tools.length, enabled: 0, isOff: true};
        const enabled = tools.filter(t => !globalDisabledTools.includes(t.event)).length;
        return {total: tools.length, enabled, isOff: false};
    };

    const toggleGlobalModule = (mod) => {
        setGlobalDisabledModules(prev => prev.includes(mod) ? prev.filter(m => m !== mod) : [...prev, mod]);
    };

    const toggleGlobalTool = (event) => {
        setGlobalDisabledTools(prev => prev.includes(event) ? prev.filter(e => e !== event) : [...prev, event]);
    };

    const saveGlobal = () => {
        setSaving(true);
        mcpService.updateGlobalConfig({globalDisabledTools, globalDisabledModules}).then(res => {
            if (res?.statusCode === 200) notificationToast('success', 'Saved', 'Global tool settings updated.');
            else notificationToast('error', 'Error', res?.message || 'Failed.');
            setSaving(false);
        }).catch(() => { setSaving(false); });
    };

    const openPanel = useCallback((mod) => { setPanelMod(mod); setPanelOpen(true); }, []);
    const closePanel = useCallback(() => { setPanelOpen(false); setTimeout(() => setPanelMod(null), 200); }, []);

    const panelMeta = panelMod ? (MODULE_META[panelMod] || {name: panelMod, color: '#73788b'}) : null;
    const panelTools = panelMod ? (toolsByModule[panelMod]?.tools || []) : [];
    const panelStats = panelMod ? getModuleStats(panelMod) : null;

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <SubHeader text={`${totalTools - disabledCount}/${totalTools} Tools Active`}/>
                <div className="u_header-filters-list">
                    <div className="u_flex u_align-center u_content-end">
                        <div className="u_header-filters-list u_filters-searchbar">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <input type="text" placeholder="Search..." value={search}
                                       onChange={(e) => setSearch(e?.target?.value)} autoComplete="off"/>
                                {search && <span className="u_delete-icon u_cp" onClick={() => setSearch('')}>
                                    <Icon.Close size={14} fill="#c7c7c7"/></span>}
                            </div>
                        </div>
                        {canEdit && (
                            <span className="u_add-btn u_flex u_cp u_ml-10" onClick={saveGlobal} title="Save">
                                {saving ? <Icon.Reload size={16} fill="#ffffff" className="u_m-auto"/>
                                        : <Icon.CheckMark size={16} fill="#ffffff" className="u_m-auto"/>}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    {loading ? (
                        <div className="u_text-center u_py-30"><span className="u_color-font u_font-14">Loading...</span></div>
                    ) : (
                        <div className="u_p-15">
                            <div className="u_row">
                                {filteredModules.map(mod => {
                                    const meta = MODULE_META[mod] || {name: mod, icon: 'Dependency', color: '#73788b'};
                                    const Ic = Icon[meta.icon] || Icon.Dependency;
                                    const st = getModuleStats(mod);
                                    return (
                                        <div key={mod} className="u_col-3 u_mb-15">
                                            <div className="u_bg-white u_radius-8 u_b-light u_p-15 u_cp" onClick={() => openPanel(mod)}>
                                                <div className="u_flex u_align-center u_content-between u_mb-10">
                                                    <div className={`u_round-radius u_width-20 u_h-20 u_flex u_align-center u_content-center ${st.isOff ? 'u_bg-lightgray' : 'u_bg-blue-1'}`}>
                                                        <Ic size={18} fill={st.isOff ? '#c7c7c7' : meta.color}/>
                                                    </div>
                                                    <div onClick={(e) => e.stopPropagation()}>
                                                        <UToggleSwitch id={`mod_${mod}`} checked={!st.isOff} disabled={!canEdit} onChange={() => toggleGlobalModule(mod)}/>
                                                    </div>
                                                </div>
                                                <p className={`u_fw-600 u_font-14 u_mb-2 ${st.isOff ? 'u_color-font' : 'u_color-title'}`}>{meta.name}</p>
                                                {meta.desc && <p className="u_font u_color-font u_mb-8">{meta.desc}</p>}
                                                <div className="u_flex u_align-center u_content-between u_bt-light u_pt-8">
                                                    <span className={`u_font u_fw-600 ${st.isOff ? 'u_color-font' : 'u_color-blue'}`}>{st.enabled}/{st.total} tools</span>
                                                    <Icon.SortRightArrow size={12} fill="#c7c7c7"/>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            {filteredModules.length === 0 && <NoDataFound/>}
                        </div>
                    )}
                </UCustomScrollBar>
            </div>

            {panelOpen && panelMod && (
                <SideModal open={panelOpen} name={`${panelMeta?.name || panelMod} — ${panelStats?.enabled}/${panelStats?.total}`} onClose={closePanel} maxWidth={480}>
                    {panelTools.map((tool, ti) => {
                        const isModOff = globalDisabledModules.includes(panelMod);
                        const isToolOff = isModOff || globalDisabledTools.includes(tool.event);
                        const badge = TYPE_CLS[tool.action] || TYPE_CLS.read;
                        return (
                            <div key={ti} className="u_flex u_align-center u_content-between u_px-15 u_py-10 u_bb-light">
                                <div className="u_flex-1 u_mr-10">
                                    <p className={`u_font u_fw-600 ${isToolOff ? 'u_color-font' : 'u_color-title'}`}>{tool.name}</p>
                                    {tool.desc && <p className="u_font u_color-font u_mt-2">{tool.desc}</p>}
                                </div>
                                <span className={`u_font u_radius-3 u_px-5 u_py-2 u_mr-10 u_fw-600 ${badge}`}>{(tool.action || 'read').toUpperCase()}</span>
                                <UToggleSwitch id={`t_${panelMod}_${ti}`} checked={!isToolOff} disabled={isModOff || !canEdit} onChange={() => toggleGlobalTool(tool.event)}/>
                            </div>
                        );
                    })}
                </SideModal>
            )}
        </div>
    );
};

export default MCPTools;
