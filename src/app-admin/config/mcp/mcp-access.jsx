import {useCallback} from 'react';
import {useSelector} from 'react-redux';

// MCP admin permissions from the staff member's access level (Settings > Access Level > MCP). The server applies the
// same rule: Add / Edit / Delete count only together with View on the same module.
const allowed = (modules, module, action) => !!(modules?.[module]?.action?.read?.value === true && modules?.[module]?.action?.[action]?.value === true);

// Modules with a tab on this panel's MCP page (access rules, AI apps, Reports and Billing live in the Developer Portal).
const PANEL_MODULES = ['companies', 'settings', 'auditLog', 'analytics', 'knowledgeGaps'];

export const hasAnyMcp = (uacRole) => PANEL_MODULES.some(module => allowed(uacRole?.mcp?.modules, module, 'read'));

// For menus and routes that already hold the role (`state.auth.uacRole`).
export const canMcpIn = (uacRole, module, action = 'read') => allowed(uacRole?.mcp?.modules, module, action);

// canMcp('companies') -> View; canMcp('companies', 'update') -> Edit.
export const useMcpAccess = () => {
    const modules = useSelector(e => e?.auth?.uacRole?.mcp?.modules);
    return useCallback((module, action = 'read') => allowed(modules, module, action), [modules]);
};
