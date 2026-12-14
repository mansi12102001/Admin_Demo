/**
 * =========================================================================================
 * Sidebar collapse context
 * =========================================================================================
 **/

import { createContext, useContext } from 'react';

export const SidebarCollapseContext = createContext(null);

export const useSidebarCollapse = () => useContext(SidebarCollapseContext);
