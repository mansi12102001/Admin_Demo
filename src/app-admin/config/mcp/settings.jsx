/**
 * MCP Settings — Uses admin form patterns: UInput, UButton, u_row, u_col.
 */
import React, {useEffect, useState} from 'react';
import * as Icon from 'ubs-icons';
import UInput from 'ubs-framework/v2/UInput';
import UButton from 'ubs-framework/v2/UButton';
import UToggleSwitch from 'ubs-framework/v2/UToggleSwitch';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import useUAlert from 'ubs-framework/v2/UAlert';
import {notificationToast} from 'ubs-framework/v2/common/function';
import SubHeader from '../../../common/components/sub-header';
import {COLOR} from '../../../common/constant';
import mcpService from './service';
import {useMcpAccess} from './mcp-access';

const MCPSettings = () => {
    // Platform settings need MCP > Settings Edit, a company's defaults MCP > Companies Edit; each part changes only with its own.
    const canMcp = useMcpAccess();
    const canGlobal = canMcp('settings', 'update');
    const canCompany = canMcp('companies', 'update');
    const alert = useUAlert();
    const [loading, setLoading] = useState(true);
    const [changed, setChanged] = useState(false);
    const [globalConfig, setGlobalConfig] = useState({
        maintenanceMode: false, maintenanceMessage: '',
        globalDisabledTools: [], globalDisabledModules: [],
    });
    const [companyConfig, setCompanyConfig] = useState(null);
    const [dbId, setDbId] = useState(null);
    const [ipInput, setIpInput] = useState('');

    useEffect(() => {
        Promise.all([
            mcpService.getGlobalConfig(),
            mcpService.getCompanies({limit: 1, isEnabled: 'true'})
        ]).then(([gRes, cRes]) => {
            if (gRes?.statusCode === 200 && gRes?.data) {
                setGlobalConfig({
                    maintenanceMode: gRes.data.maintenanceMode || false,
                    maintenanceMessage: gRes.data.maintenanceMessage || '',
                    globalDisabledTools: gRes.data.globalDisabledTools || [],
                    globalDisabledModules: gRes.data.globalDisabledModules || [],
                });
            }
            if (cRes?.statusCode === 200 && cRes?.data?.list?.length > 0) {
                const first = cRes.data.list[0];
                setDbId(first.dbId || first._id);
                mcpService.getConfig(first.dbId || first._id).then(cfgRes => {
                    if (cfgRes?.statusCode === 200) setCompanyConfig(cfgRes.data);
                    setLoading(false);
                }).catch(() => setLoading(false));
            } else setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    const handleSave = () => {
        alert.show({
            title: 'Save MCP Settings',
            description: 'Global settings affect ALL companies. Continue?',
            icon: <span className="u_icon u_red-bgicon u_m-auto"><Icon.Warning fill={COLOR.u_red} size={30}/></span>,
            onSubmit: () => {
                const saveCompany = (doneText) => {
                    if (!(canCompany && dbId && companyConfig)) { notificationToast('success', 'Saved', doneText); setChanged(false); return; }
                    mcpService.updateConfig(dbId, companyConfig).then(cRes => {
                        if (cRes?.statusCode === 200) { notificationToast('success', 'Saved', 'All settings updated.'); setChanged(false); }
                        else notificationToast('error', 'Error', cRes?.message || 'Failed to save defaults.');
                    }).catch(() => notificationToast('error', 'Error', 'Failed to save defaults.'));
                };
                if (!canGlobal) return saveCompany('Company settings updated.');
                mcpService.updateGlobalConfig(globalConfig).then(gRes => {
                    if (gRes?.statusCode !== 200) return notificationToast('error', 'Error', gRes?.message || 'Failed to save global.');
                    saveCompany('Global settings updated.');
                }).catch(() => notificationToast('error', 'Error', 'Failed.'));
            }
        });
    };

    const onGlobal = (key, val) => { if (!canGlobal) return; setGlobalConfig(prev => ({...prev, [key]: val})); setChanged(true); };
    const onCompany = (key, val) => { if (!canCompany) return; setCompanyConfig(prev => ({...prev, [key]: val})); setChanged(true); };
    const onRate = (key, val) => {
        if (!canCompany) return;
        setCompanyConfig(prev => ({...prev, defaultRateLimit: {...(prev?.defaultRateLimit || {}), [key]: parseInt(val) || 0}}));
        setChanged(true);
    };

    const addIp = () => {
        const ip = ipInput.trim();
        if (!ip || !companyConfig) return;
        const list = companyConfig.globalIpWhitelist || [];
        if (list.includes(ip)) return;
        onCompany('globalIpWhitelist', [...list, ip]);
        setIpInput('');
    };

    if (loading) return <div className="u_p-20 u_text-center"><span className="u_color-font u_font-14">Loading...</span></div>;

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <SubHeader text="MCP Settings"/>
                {changed && (
                    <div className="u_flex u_align-center u_content-end">
                        <UButton variant="blue" type="Save" cn="u_ml-10" onClick={handleSave}/>
                    </div>
                )}
            </div>

            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    <div className="u_p-15">

                        {/* ═══ SECTION 1: GLOBAL SETTINGS ═══ */}
                        <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                            <div className="u_px-15 u_py-10 u_bb-light">
                                <p className="u_fw-600 u_color-title u_font-14">Global Settings</p>
                                <p className="u_font u_color-font u_mt-2">These affect ALL companies using MCP.</p>
                            </div>
                            <div className="u_p-15">
                                {/* Maintenance Mode */}
                                <div className="u_flex u_align-center u_content-between u_py-10 u_bb-light">
                                    <div className="u_flex-1">
                                        <p className="u_fw-600 u_color-title">Maintenance Mode</p>
                                        <p className="u_font u_color-font u_mt-2">All MCP requests will return 503 Service Unavailable.</p>
                                    </div>
                                    <UToggleSwitch id="g_maint" checked={globalConfig.maintenanceMode} disabled={!canGlobal}
                                                   onChange={() => onGlobal('maintenanceMode', !globalConfig.maintenanceMode)}/>
                                </div>
                                {globalConfig.maintenanceMode && (
                                    <div className="u_row u_py-10 u_bb-light">
                                        <div className="u_col-6">
                                            <UInput label="Maintenance Message">
                                                <input type="text" value={globalConfig.maintenanceMessage} placeholder=" " disabled={!canGlobal}
                                                       onChange={(e) => onGlobal('maintenanceMessage', e.target.value)}/>
                                            </UInput>
                                        </div>
                                    </div>
                                )}

                                {/* Global disabled counts */}
                                <div className="u_flex u_align-center u_py-10">
                                    <div className="u_flex u_align-center u_mr-30">
                                        <span className="u_font u_color-font u_mr-8">Disabled Modules:</span>
                                        <span className="u_fw-700 u_color-title">{globalConfig.globalDisabledModules.length}</span>
                                    </div>
                                    <div className="u_flex u_align-center u_mr-30">
                                        <span className="u_font u_color-font u_mr-8">Disabled Tools:</span>
                                        <span className="u_fw-700 u_color-title">{globalConfig.globalDisabledTools.length}</span>
                                    </div>
                                    <span className="u_font u_color-font">Manage in the <strong>Tools</strong> tab.</span>
                                </div>
                            </div>
                        </div>

                        {/* ═══ SECTION 2: RATE LIMITS ═══ */}
                        {companyConfig && (
                            <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                                <div className="u_px-15 u_py-10 u_bb-light">
                                    <p className="u_fw-600 u_color-title u_font-14">Rate Limits</p>
                                    <p className="u_font u_color-font u_mt-2">Default limits applied to new companies.</p>
                                </div>
                                <div className="u_p-15">
                                    <div className="u_row">
                                        <div className="u_col-4">
                                            <UInput label="Max Requests / Minute">
                                                <input type="number" value={companyConfig?.defaultRateLimit?.maxRequestsPerMinute || 60} placeholder=" " disabled={!canCompany}
                                                       onChange={(e) => onRate('maxRequestsPerMinute', e.target.value)}/>
                                            </UInput>
                                        </div>
                                        <div className="u_col-4">
                                            <UInput label="Max Requests / Hour">
                                                <input type="number" value={companyConfig?.defaultRateLimit?.maxRequestsPerHour || 1000} placeholder=" " disabled={!canCompany}
                                                       onChange={(e) => onRate('maxRequestsPerHour', e.target.value)}/>
                                            </UInput>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ═══ SECTION 3: KEY LIFECYCLE ═══ */}
                        {companyConfig && (
                            <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                                <div className="u_px-15 u_py-10 u_bb-light">
                                    <p className="u_fw-600 u_color-title u_font-14">API Key Lifecycle</p>
                                    <p className="u_font u_color-font u_mt-2">Auto-management rules for API keys. Set 0 to disable.</p>
                                </div>
                                <div className="u_p-15">
                                    <div className="u_row">
                                        <div className="u_col-4">
                                            <UInput label="Auto-expire Keys (days)">
                                                <input type="number" value={companyConfig?.autoExpireKeysDays || 0} placeholder=" " disabled={!canCompany}
                                                       onChange={(e) => onCompany('autoExpireKeysDays', parseInt(e.target.value) || 0)}/>
                                            </UInput>
                                        </div>
                                        <div className="u_col-4">
                                            <UInput label="Disable Inactive Keys (days)">
                                                <input type="number" value={companyConfig?.inactiveKeyDisableDays || 0} placeholder=" " disabled={!canCompany}
                                                       onChange={(e) => onCompany('inactiveKeyDisableDays', parseInt(e.target.value) || 0)}/>
                                            </UInput>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ═══ SECTION 4: IP WHITELIST ═══ */}
                        {companyConfig && (
                            <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                                <div className="u_px-15 u_py-10 u_bb-light">
                                    <div className="u_flex u_align-center u_content-between">
                                        <div>
                                            <p className="u_fw-600 u_color-title u_font-14">IP Whitelist</p>
                                            <p className="u_font u_color-font u_mt-2">
                                                {companyConfig?.ipWhitelistEnabled
                                                    ? `${(companyConfig?.globalIpWhitelist || []).length} IPs whitelisted`
                                                    : 'Disabled — all IPs are allowed'}
                                            </p>
                                        </div>
                                        <UToggleSwitch id="ip_wl" checked={companyConfig?.ipWhitelistEnabled || false} disabled={!canCompany}
                                                       onChange={() => onCompany('ipWhitelistEnabled', !companyConfig?.ipWhitelistEnabled)}/>
                                    </div>
                                </div>
                                {companyConfig?.ipWhitelistEnabled && (
                                    <div className="u_p-15">
                                        <div className="u_row u_mb-10">
                                            <div className="u_col-5">
                                                <UInput label="Add IP Address">
                                                    <input type="text" value={ipInput} placeholder=" " disabled={!canCompany}
                                                           onChange={(e) => setIpInput(e.target.value)}
                                                           onKeyDown={(e) => e.key === 'Enter' && addIp()}/>
                                                </UInput>
                                            </div>
                                            {canCompany && (
                                                <div className="u_col-2 u_flex u_align-center u_pt-10">
                                                    <UButton variant="blue" type="Add" onClick={addIp}/>
                                                </div>
                                            )}
                                        </div>
                                        {(companyConfig?.globalIpWhitelist || []).length > 0 && (
                                            <div className="u_flex u_flex-wrap u_align-center">
                                                {(companyConfig?.globalIpWhitelist || []).map((ip, i) => (
                                                    <span key={i} className="u_font u_bg-blue-1 u_color-blue u_radius-3 u_px-8 u_py-4 u_flex u_align-center u_mr-5 u_mb-5">
                                                        {ip}
                                                        {canCompany && (<span className="u_cp u_ml-5 u_color-red u_fw-700"
                                                              onClick={() => onCompany('globalIpWhitelist', (companyConfig?.globalIpWhitelist || []).filter(x => x !== ip))}>×</span>)}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </UCustomScrollBar>
            </div>
        </div>
    );
};

export default MCPSettings;
