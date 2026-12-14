/**
 * MCP Admin Service — API calls to /api/mcp/admin/* endpoints.
 * Uses the same base URL as the admin app (MCP routes are mounted on all backends).
 */
import {api} from '../../../store/service';

const statusCheck = { validateStatus: () => true };
const onSuccess = (res) => res.data;
const onError = (res) => res?.data || res;

const mcpService = {
    // Global Config (super admin)
    getGlobalConfig: () => api.get('api/mcp/admin/global-config', statusCheck).then(onSuccess, onError),
    updateGlobalConfig: (data) => api.put('api/mcp/admin/global-config', data, statusCheck).then(onSuccess, onError),

    // Companies
    getCompanies: (params) => api.get('api/mcp/admin/companies', { params, ...statusCheck }).then(onSuccess, onError),
    bulkEnable: (data) => api.post('api/mcp/admin/companies/bulk-enable', data, statusCheck).then(onSuccess, onError),
    bulkDisable: (data) => api.post('api/mcp/admin/companies/bulk-disable', data, statusCheck).then(onSuccess, onError),
    getConfig: (dbId) => api.get(`api/mcp/admin/config/${dbId}`, statusCheck).then(onSuccess, onError),
    updateConfig: (dbId, data) => api.put(`api/mcp/admin/config/${dbId}`, data, statusCheck).then(onSuccess, onError),

    // Tools
    getTools: (params) => api.get('api/mcp/admin/tools', { params, ...statusCheck }).then(onSuccess, onError),

    // Permissions
    getPermissions: (type, id, params) => api.get(`api/mcp/admin/permissions/${type}/${id}`, { params, ...statusCheck }).then(onSuccess, onError),
    setPermissions: (type, id, data) => api.put(`api/mcp/admin/permissions/${type}/${id}`, data, statusCheck).then(onSuccess, onError),

    // Analytics
    dashboard: (params) => api.get('api/mcp/admin/analytics/dashboard', { params, ...statusCheck }).then(onSuccess, onError),
    toolPopularity: (params) => api.get('api/mcp/admin/analytics/tools', { params, ...statusCheck }).then(onSuccess, onError),
    companyComparison: (params) => api.get('api/mcp/admin/analytics/companies', { params, ...statusCheck }).then(onSuccess, onError),
    healthMetrics: (params) => api.get('api/mcp/admin/analytics/health', { params, ...statusCheck }).then(onSuccess, onError),
    exportAnalytics: (params) => api.get('api/mcp/admin/analytics/export', { params, ...statusCheck }).then(onSuccess, onError),

    // Reports (daily summary)
    reports: (params) => api.get('api/mcp/admin/reports', { params, ...statusCheck }).then(onSuccess, onError),

    // Error logs (recent errors for debugging)
    errors: (params) => api.get('api/mcp/admin/errors', { params, ...statusCheck }).then(onSuccess, onError),

    // Audit Logs (backward compat — reads from error_logs)
    auditLogs: (params) => api.get('api/mcp/admin/audit-logs', { params, ...statusCheck }).then(onSuccess, onError),

    // Knowledge Gaps
    getKnowledgeGaps: (params) => api.get('api/mcp/admin/knowledge-gaps', { params, ...statusCheck }).then(onSuccess, onError),
    updateKnowledgeGap: (id, data) => api.put(`api/mcp/admin/knowledge-gaps/${id}`, data, statusCheck).then(onSuccess, onError),
};

export default mcpService;
