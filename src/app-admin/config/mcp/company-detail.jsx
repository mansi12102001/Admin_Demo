/**
 * MCP Company Detail — drill-down with config, modules, usage, errors.
 */
import React, {useEffect, useState} from 'react';
import * as Icon from 'ubs-icons';
import UToggleSwitch from 'ubs-framework/v2/UToggleSwitch';
import UButton from 'ubs-framework/v2/UButton';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import {notificationToast} from 'ubs-framework/v2/common/function';
import SubHeader from '../../../common/components/sub-header';
import NoDataFound from '../../../common/components/no-data-found';
import TSkeleton from '../../../common/components/skeleton/table-skeleton';
import mcpService from './service';
import {useMcpAccess} from './mcp-access';

const ALL_MODULES = ['hrms','payroll','pms','chat','recruit','performance','survey','assets','lms','onboarding','knowledge','utility'];
const MODULE_NAMES = {
    hrms:'HRMS', pms:'Projects', payroll:'Payroll', chat:'Chat', recruit:'Recruit',
    performance:'Performance', survey:'Survey', assets:'Assets', lms:'LMS',
    onboarding:'Onboarding', knowledge:'Knowledge', utility:'Utilities'
};

const formatToolName = (name) => {
    if (!name) return '-';
    if (!name.includes('|') && !name.includes('_')) return name;
    const parts = name.split(/[|_]/).filter(Boolean);
    if (parts.length <= 1) return name;
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    return parts.slice(-2).map(cap).join(' ');
};

const CompanyDetail = ({company, onClose}) => {
    // Saving needs MCP > Companies Edit; usage needs Analytics View and errors Audit Log View, so neither is asked for without them.
    const canMcp = useMcpAccess();
    const canEdit = canMcp('companies', 'update');
    const canUsage = canMcp('analytics');
    const canErrors = canMcp('auditLog');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [config, setConfig] = useState(null);
    const [errors, setErrors] = useState([]);
    const [usage, setUsage] = useState([]);

    const dbId = company?.dbId || company?._id;

    useEffect(() => {
        if (!dbId) return;
        setLoading(true);
        Promise.all([
            mcpService.getConfig(dbId),
            canErrors ? mcpService.errors({dbId, limit: 5}) : Promise.resolve(null),
            canUsage ? mcpService.reports({dbId, limit: 10}) : Promise.resolve(null),
        ]).then(([cfgRes, errRes, usageRes]) => {
            if (cfgRes?.statusCode === 200) {
                const cfg = cfgRes.data || {};
                // If no structured modules, build from enabledModules/disabledTools
                if (!cfg.modules || Object.keys(cfg.modules).length === 0) {
                    const enabledMods = cfg.enabledModules || [];
                    const mods = {};
                    for (const mod of ALL_MODULES) {
                        mods[mod] = {
                            access: enabledMods.length === 0 || enabledMods.includes(mod),
                            tools: {}
                        };
                    }
                    cfg.modules = mods;
                }
                setConfig(cfg);
            }
            if (errRes?.statusCode === 200) setErrors(errRes?.data?.list || []);
            if (usageRes?.statusCode === 200) setUsage(usageRes?.data?.list || []);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, [dbId]);

    const toggleEnabled = () => setConfig(prev => ({...prev, isEnabled: !prev?.isEnabled}));

    const toggleModule = (mod) => {
        setConfig(prev => {
            const updated = {...prev, modules: {...(prev?.modules || {})}};
            if (!updated.modules[mod]) updated.modules[mod] = {access: true, tools: {}};
            updated.modules[mod] = {...updated.modules[mod], access: !updated.modules[mod].access};
            return updated;
        });
    };

    const handleSave = () => {
        setSaving(true);
        mcpService.updateConfig(dbId, {isEnabled: config?.isEnabled, modules: config?.modules}).then(res => {
            if (res?.statusCode === 200) notificationToast('success', 'Saved', 'Company config updated.');
            else notificationToast('error', 'Error', res?.message || 'Failed.');
            setSaving(false);
        }).catch(() => { setSaving(false); });
    };

    const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', {day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit'}) : '-';

    if (loading) return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <div className="u_flex u_align-center">
                    <span className="u_cp u_mr-10" onClick={onClose}><Icon.LeftArrow size={16} fill="#007aff"/></span>
                    <SubHeader text={company?.company || 'Loading...'}/>
                </div>
            </div>
            <div className="u_p-20"><div className="u_table-resource"><table><tbody><TSkeleton col={4}/></tbody></table></div></div>
        </div>
    );

    const modules = config?.modules || {};

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <div className="u_flex u_align-center">
                    <span className="u_cp u_mr-10" onClick={onClose}><Icon.LeftArrow size={16} fill="#007aff"/></span>
                    <SubHeader text={company?.company || company?.orgId || 'Company'}/>
                </div>
                <div className="u_header-filters-list">
                    <div className="u_flex u_align-center u_content-end">
                        {canEdit && <UButton variant="blue" type="Save" onClick={handleSave} disabled={saving} loading={saving}/>}
                    </div>
                </div>
            </div>

            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    <div className="u_p-15">
                        {/* MCP Master Toggle */}
                        <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                            <div className="u_flex u_align-center u_content-between u_px-15 u_py-12">
                                <div>
                                    <p className="u_fw-600 u_color-title u_font-14">MCP Access</p>
                                    <p className="u_font u_color-font u_mt-2">Enable or disable MCP for this company</p>
                                </div>
                                <UToggleSwitch id="mcp_master" checked={!!config?.isEnabled} disabled={!canEdit} onChange={toggleEnabled}/>
                            </div>
                        </div>

                        {/* Module toggles */}
                        <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                            <div className="u_px-15 u_py-10 u_bb-light">
                                <label className="u_fw-600 u_color-title u_font-14">Modules</label>
                            </div>
                            <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                <table>
                                    <colgroup>
                                        <col width="40%"/>
                                        <col width="30%"/>
                                        <col width="30%"/>
                                    </colgroup>
                                    <thead className="u_table-resource-header">
                                        <tr>
                                            <th>Module</th>
                                            <th className="u_text-center">Tools</th>
                                            <th className="u_text-center">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ALL_MODULES.map(mod => {
                                            const modCfg = modules[mod] || {};
                                            const access = modCfg.access !== false;
                                            const toolKeys = Object.keys(modCfg.tools || {});
                                            const enabledCount = toolKeys.filter(k => modCfg.tools[k] !== false).length;
                                            return (
                                                <tr key={mod}>
                                                    <td><span className="u_fw-600 u_color-title">{MODULE_NAMES[mod] || mod}</span></td>
                                                    <td className="u_text-center"><span className="u_font u_color-font">{toolKeys.length > 0 ? `${enabledCount}/${toolKeys.length}` : 'All'}</span></td>
                                                    <td className="u_text-center u_table-status">
                                                        <UToggleSwitch id={`mod_${mod}`} checked={access} disabled={!canEdit} onChange={() => toggleModule(mod)}/>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Usage Summary */}
                        {canUsage && (
                        <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                            <div className="u_flex u_align-center u_content-between u_px-15 u_py-10 u_bb-light">
                                <label className="u_fw-600 u_color-title u_font-14">Recent Usage</label>
                                <span className="u_font u_color-font">{usage.length} entries</span>
                            </div>
                            {usage.length > 0 ? (
                                <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                    <table>
                                        <colgroup>
                                            <col width="20%"/>
                                            <col/>
                                            <col width="100"/>
                                            <col width="100"/>
                                        </colgroup>
                                        <thead className="u_table-resource-header">
                                            <tr>
                                                <th>Date</th>
                                                <th>Tool</th>
                                                <th className="u_text-right">Calls</th>
                                                <th className="u_text-right">Errors</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {usage.map((u, i) => (
                                                <tr key={i}>
                                                    <td><span className="u_font u_color-title">{u.date || '-'}</span></td>
                                                    <td><span className="u_fw-600 u_color-title">{u.toolReadableName || u.toolName || '-'}</span></td>
                                                    <td className="u_text-right"><span className="u_font u_fw-600 u_color-title">{u.totalCalls || 0}</span></td>
                                                    <td className="u_text-right"><span className={`u_font u_fw-600 ${(u.failCount || 0) > 0 ? 'u_color-red' : 'u_color-font'}`}>{u.failCount || 0}</span></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : <div className="u_p-15"><NoDataFound/></div>}
                        </div>
                        )}

                        {/* Recent Errors */}
                        {canErrors && errors.length > 0 && (
                            <div className="u_bg-white u_radius-8 u_b-light">
                                <div className="u_flex u_align-center u_content-between u_px-15 u_py-10 u_bb-light">
                                    <label className="u_fw-600 u_color-title u_font-14">Recent Errors</label>
                                    <span className="u_font u_color-red u_fw-600">{errors.length} errors</span>
                                </div>
                                <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                    <table>
                                        <colgroup>
                                            <col width="20%"/>
                                            <col width="25%"/>
                                            <col/>
                                        </colgroup>
                                        <thead className="u_table-resource-header">
                                            <tr>
                                                <th>Time</th>
                                                <th>Tool</th>
                                                <th>Error Message</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {errors.map((e, i) => (
                                                <tr key={i}>
                                                    <td className="u_last-modify"><span>{fmtDate(e.timestamp)}</span></td>
                                                    <td><span className="u_fw-600 u_color-title">{formatToolName(e.toolName)}</span></td>
                                                    <td><span className="u_font u_color-red">{e.errorMessage || '-'}</span></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </UCustomScrollBar>
            </div>
        </div>
    );
};

export default CompanyDetail;
