/**
 * MCP — Company-level MCP configuration.
 * Enable/disable, module access toggles.
 */
import React, {useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import * as Icon from 'ubs-icons';
import UButton from 'ubs-framework/v2/UButton';
import UToggleSwitch from 'ubs-framework/v2/UToggleSwitch';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import {notificationToast} from 'ubs-framework/v2/common/function';
import NoDataFound from '../../../../../../common/components/no-data-found';
import TSkeleton from '../../../../../../common/components/skeleton/table-skeleton';
import mcpService from '../../../../../config/mcp/service';
import {useMcpAccess} from '../../../../../config/mcp/mcp-access';

const ALL_MODULES = ['hrms','payroll','pms','chat','recruit','performance','survey','assets','lms','onboarding','knowledge','utility'];
const MODULE_NAMES = {
    hrms:'HRMS', pms:'Projects', payroll:'Payroll', chat:'Chat', recruit:'Recruit',
    performance:'Performance', survey:'Survey', assets:'Assets', lms:'LMS',
    onboarding:'Onboarding', knowledge:'Knowledge', utility:'Utilities'
};

const McpConfig = () => {
    const companyDbId = useSelector((e) => e.auth.companyDetail?._id);
    // Changing this company's MCP switch and products needs MCP > Companies Edit.
    const canMcp = useMcpAccess();
    const canEdit = canMcp('companies', 'update');

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [config, setConfig] = useState(null);

    useEffect(() => {
        if (!companyDbId) return;
        setLoading(true);
        mcpService.getConfig(companyDbId).then(res => {
            if (res?.statusCode === 200) {
                const cfg = res.data || res.config || {};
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
            setLoading(false);
        }).catch(() => setLoading(false));
    }, [companyDbId]);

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
        if (!companyDbId) return;
        setSaving(true);
        mcpService.updateConfig(companyDbId, {isEnabled: config?.isEnabled, modules: config?.modules}).then(res => {
            if (res?.statusCode === 200) notificationToast('success', 'Saved', 'MCP configuration updated.');
            else notificationToast('error', 'Error', res?.message || res?.error || 'Failed.');
            setSaving(false);
        }).catch(() => { setSaving(false); });
    };

    const modules = config?.modules || {};

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <div className="u_header-filters-title u_flex">
                    <h5 className="u_flex u_align-center"><strong>MCP</strong></h5>
                </div>
                <div className="u_header-filters-list">
                    {config && canEdit && (
                        <UButton variant="blue" type="Save Changes" onClick={handleSave} loading={saving}/>
                    )}
                </div>
            </div>

            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    {loading ? (
                        <div className="u_p-20">
                            <div className="u_table-resource"><table><tbody><TSkeleton col={3}/></tbody></table></div>
                        </div>
                    ) : !config ? (
                        <div className="u_p-20"><NoDataFound/></div>
                    ) : (
                        <div className="u_p-15">
                            {/* MCP Master Toggle */}
                            <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                                <div className="u_flex u_align-center u_content-between u_px-15 u_py-12">
                                    <div>
                                        <p className="u_fw-600 u_color-title u_font-14">MCP Access</p>
                                        <p className="u_font u_color-font u_mt-2">
                                            {config.isEnabled ? 'Enabled' : 'Disabled for this company'}
                                        </p>
                                    </div>
                                    <UToggleSwitch id="mcp_master" checked={!!config.isEnabled} disabled={!canEdit} onChange={toggleEnabled}/>
                                </div>
                            </div>

                            {/* Module toggles — only when enabled */}
                            {config.isEnabled && (
                                <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                                    <div className="u_px-15 u_py-10 u_bb-light">
                                        <label className="u_fw-600 u_color-title u_font-14">Module Access</label>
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
                            )}
                        </div>
                    )}
                </UCustomScrollBar>
            </div>
        </div>
    );
};

export default McpConfig;
