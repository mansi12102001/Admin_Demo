/**
 * MCP Admin — Super admin panel with tabs.
 * Tabs: Companies | Tools | Reports | Analytics | Settings
 */
import React, {useState} from 'react';

import MCPCompanies from './companies';
import MCPTools from './tools';
import MCPAuditLogs from './audit-logs';
import MCPAnalytics from './analytics';
import MCPSettings from './settings';
import MCPKnowledgeGaps from './knowledge-gaps';
import {useMcpAccess} from './mcp-access';

// `modules`: the tab shows when the access level has View on any of them (Reports shows the error log and usage reports).
const TABS = [
    {key: 'companies', label: 'Companies', modules: ['companies']},
    {key: 'tools', label: 'Tools', modules: ['settings']},
    {key: 'reports', label: 'Reports', modules: ['auditLog', 'analytics']},
    {key: 'analytics', label: 'Analytics', modules: ['analytics']},
    {key: 'knowledge-gaps', label: 'Knowledge Gaps', modules: ['knowledgeGaps']},
    {key: 'settings', label: 'Settings', modules: ['settings']},
];

const MCPAdmin = () => {
    const canMcp = useMcpAccess();
    const tabs = TABS.filter(tab => tab.modules.some(module => canMcp(module)));
    const [picked, setActiveTab] = useState(null);
    const activeTab = tabs.some(tab => tab.key === picked) ? picked : tabs[0]?.key;

    if (tabs.length === 0) {
        return (
            <div className="u_p-20">
                <p className="u_font-14 u_color-font">Your access level has no MCP pages in this panel. MCP policies and OAuth clients are managed in the Developer Portal.</p>
            </div>
        );
    }

    return (
        <React.Fragment>
            <div className="u_flex u_bg-white u_bb-light u_px-15">
                {tabs.map(tab => (
                    <span key={tab.key}
                          className={`u_cp u_font-14 u_py-10 u_px-15 ${activeTab === tab.key ? 'u_color-blue u_fw-700' : 'u_color-font u_fw-500'}`}
                          onClick={() => setActiveTab(tab.key)}>
                        {tab.label}
                    </span>
                ))}
            </div>

            {activeTab === 'companies' && <MCPCompanies/>}
            {activeTab === 'tools' && <MCPTools/>}
            {activeTab === 'reports' && <MCPAuditLogs/>}
            {activeTab === 'analytics' && <MCPAnalytics/>}
            {activeTab === 'knowledge-gaps' && <MCPKnowledgeGaps/>}
            {activeTab === 'settings' && <MCPSettings/>}
        </React.Fragment>
    );
};

export default MCPAdmin;
