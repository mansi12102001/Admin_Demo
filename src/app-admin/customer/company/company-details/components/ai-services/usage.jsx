/**
 * MCP Usage — recent tool-call usage for MCP.
 */
import React, {useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import * as Icon from 'ubs-icons';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import {COLOR} from '../../../../../../common/constant';
import mcpService from '../../../../../config/mcp/service';
import TSkeleton from '../../../../../../common/components/skeleton/table-skeleton';

const AiUsage = () => {
    const companyDbId = useSelector((e) => e.auth.companyDetail?._id);

    const [loading, setLoading] = useState(true);
    const [mcpUsage, setMcpUsage] = useState([]);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        if (!companyDbId) return;
        setLoading(true);
        mcpService.reports({dbId: companyDbId, limit: 30}).catch(() => null).then((mcpRes) => {
            if (mcpRes?.statusCode === 200) setMcpUsage(mcpRes?.data?.list || []);
            setLoading(false);
        });
    }, [companyDbId, refreshKey]);

    const formatNumber = (n) => {
        if (!n) return '0';
        if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
        if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
        return n.toString();
    };

    const mcpTotals = mcpUsage.reduce((acc, u) => ({
        calls: acc.calls + (u.totalCalls || 0),
        errors: acc.errors + (u.failCount || 0),
    }), {calls: 0, errors: 0});

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <div className="u_header-filters-title u_flex">
                    <h5 className="u_flex u_align-center"><strong>Usage</strong></h5>
                </div>
                <div className="u_header-filters-list">
                    <span className="u_cp u_flex u_align-center u_color-blue u_font-14 u_fw-600"
                          onClick={() => setRefreshKey(k => k + 1)}>
                        <Icon.Reload size={14} fill={COLOR.u_blue}/>&nbsp;Refresh
                    </span>
                </div>
            </div>

            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    {loading ? (
                        <div className="u_p-20">
                            <div className="u_table-resource"><table><tbody><TSkeleton col={4}/></tbody></table></div>
                        </div>
                    ) : (
                        <div className="u_p-15">
                            {/* Summary Cards */}
                            <div className="u_row u_mb-5">
                                <div className="u_col-3">
                                    <div className="u_bg-white u_radius-8 u_b-light u_p-15 u_mb-15">
                                        <span className="u_font u_color-font">MCP Calls</span>
                                        <p className="u_font-18 u_fw-700 u_color-title u_mt-5">{formatNumber(mcpTotals.calls)}</p>
                                        <span className={`u_font ${mcpTotals.errors > 0 ? 'u_color-red' : 'u_color-font'}`}>
                                            {mcpTotals.errors} errors
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* MCP Usage Table */}
                            <div className="u_bg-white u_radius-8 u_b-light">
                                <div className="u_flex u_align-center u_content-between u_p-15 u_bb-light">
                                    <span className="u_font-14 u_fw-700 u_color-title">MCP — Recent Usage</span>
                                    <span className="u_font u_color-font">{mcpUsage.length} entries</span>
                                </div>
                                {mcpUsage.length > 0 ? (
                                    <div className="u_table-resource u_table-resource-nowrap">
                                        <table>
                                            <colgroup>
                                                <col width="20%"/>
                                                <col/>
                                                <col width="15%"/>
                                                <col width="15%"/>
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
                                                {mcpUsage.slice(0, 15).map((u, i) => (
                                                    <tr key={i}>
                                                        <td className="u_fw-500">{u.date || '-'}</td>
                                                        <td className="u_fw-600 u_color-title">{u.toolReadableName || u.toolName || '-'}</td>
                                                        <td className="u_text-right u_fw-500">{u.totalCalls || 0}</td>
                                                        <td className={`u_text-right ${(u.failCount || 0) > 0 ? 'u_color-red u_fw-600' : ''}`}>{u.failCount || 0}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : <div className="u_p-15 u_text-center u_color-font u_font">No MCP usage data</div>}
                            </div>
                        </div>
                    )}
                </UCustomScrollBar>
            </div>
        </div>
    );
};

export default AiUsage;
