/**
 * MCP Analytics — Command center for 1000+ companies.
 * Layout: 4 stat cards → two-column grid (left: daily trend + top tools | right: insights + top companies).
 * Everything visible at once — clean, aligned, instant understanding.
 */
import React, {useEffect, useState, useMemo} from 'react';
import * as Icon from 'ubs-icons';
import Select from 'react-select';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import {notificationToast} from 'ubs-framework/v2/common/function';
import SubHeader from '../../../common/components/sub-header';
import NoDataFound from '../../../common/components/no-data-found';
import TSkeleton from '../../../common/components/skeleton/table-skeleton';
import mcpService from './service';

const PERIODS = [
    {value: '7d', label: '7 Days'},
    {value: '30d', label: '30 Days'},
    {value: '90d', label: '90 Days'},
];

const fmt = (n) => {
    if (n == null) return '0';
    return Number(n).toLocaleString('en-IN');
};

const MCPAnalytics = () => {
    const [period, setPeriod] = useState(PERIODS[1]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [topTools, setTopTools] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [health, setHealth] = useState([]);

    useEffect(() => {
        setLoading(true);
        const p = {period: period?.value || '30d'};
        Promise.all([
            mcpService.dashboard(p), mcpService.toolPopularity(p),
            mcpService.companyComparison(p), mcpService.healthMetrics(p),
        ]).then(([d, t, c, h]) => {
            if (d?.statusCode === 200) setStats(d?.data);
            if (t?.statusCode === 200) setTopTools(t?.data || []);
            if (c?.statusCode === 200) setCompanies(c?.data || []);
            if (h?.statusCode === 200) setHealth(h?.data || []);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, [period]);

    const handleExport = () => {
        mcpService.exportAnalytics({period: period?.value}).then(res => {
            if (res?.statusCode === 200 && res?.data?.length) {
                const rows = res.data;
                const h = Object.keys(rows[0]);
                const csv = [h.join(','), ...rows.map(r => h.map(k => `"${r[k] || ''}"`).join(','))].join('\n');
                const blob = new Blob([csv], {type: 'text/csv'});
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a'); a.href = url; a.download = `mcp-analytics.csv`; a.click();
                URL.revokeObjectURL(url);
            } else notificationToast('info', 'Export', 'No data.');
        }).catch(() => {});
    };

    // Derived insights
    const totalCalls = stats?.totalCalls || 0;
    const errorRate = stats?.errorRate || '0%';
    const errPct = parseFloat(errorRate) || 0;
    const topCompany = companies.length > 0 ? companies[0] : null;
    const topTool = topTools.length > 0 ? topTools[0] : null;
    const errorTools = useMemo(() =>
        topTools.filter(t => (t.errorCount || 0) > 0).sort((a, b) => b.errorCount - a.errorCount),
    [topTools]);
    const healthToday = health.length > 0 ? health[0] : null;
    const avgMs = healthToday?.avgResponseMs || (totalCalls > 0 ? '—' : '0');

    const STAT_CARDS = [
        {label: 'Total API Calls',    value: fmt(totalCalls),              sub: `Today: ${fmt(stats?.todayCalls || 0)}`, icon: 'Report',     color: '#007aff', bg: 'u_bg-blue-1'},
        {label: 'Active Companies',   value: fmt(stats?.enabledCompanies || 0), sub: `${fmt(stats?.activeKeys || 0)} API keys`,  icon: 'Enterprise', color: '#60b158', bg: 'u_bg-green-1'},
        {label: 'Error Rate',         value: errorRate,                    sub: errPct > 5 ? 'Needs attention' : 'Healthy', icon: 'Warning',    color: errPct > 5 ? '#ff6961' : '#60b158', bg: errPct > 5 ? 'u_bg-red-1' : 'u_bg-green-1'},
        {label: 'Avg Response Time',  value: `${avgMs} ms`,               sub: 'Across all tools',                        icon: 'Activities', color: '#9a5bff', bg: 'u_bg-blue-1'},
    ];

    return (
        <div className="u_layout-storage">
            <div className="u_header-filters">
                <SubHeader text="MCP Analytics"/>
                <div className="u_header-filters-list">
                    <div className="u_flex u_align-center u_content-end">
                        <span className="u_cp u_color-blue u_font-14 u_fw-600 u_mr-10 u_flex u_align-center" onClick={handleExport}>
                            <Icon.Download size={14} fill="#007aff" className="u_mr-5"/> Export CSV
                        </span>
                        <div className="u_filters u_filters-select-active">
                            <div className="u_form-group">
                                <Select classNamePrefix="u_select" value={period} options={PERIODS}
                                        onChange={(e) => setPeriod(e)} isSearchable={false}/>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    <div className="u_p-15">

                        {/* ═══ 4 STAT CARDS — equal width, consistent height ═══ */}
                        <div className="u_row u_mb-15">
                            {STAT_CARDS.map((s, i) => {
                                const Ic = Icon[s.icon];
                                return (
                                    <div key={i} className="u_col-3">
                                        <div className="u_bg-white u_radius-8 u_b-light u_p-15 u_flex u_align-center">
                                            <div className={`u_round-radius u_flex u_align-center u_content-center ${s.bg}`}
                                                 data-w="44" data-h="44">
                                                <div className="u_width-22 u_h-22 u_round-radius u_flex u_align-center u_content-center">
                                                    {Ic && <Ic size={18} fill={s.color}/>}
                                                </div>
                                            </div>
                                            <div className="u_ml-12 u_flex-1">
                                                <p className="u_font u_color-font u_mb-2">{s.label}</p>
                                                <p className="u_fw-700 u_color-title u_font-18">{s.value}</p>
                                                <p className="u_font u_color-font u_mt-2">{s.sub}</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* ═══ TWO COLUMN GRID ═══ */}
                        <div className="u_row">

                            {/* LEFT COLUMN — 58% */}
                            <div className="u_col-7">

                                {/* Daily Trend — last 7 days */}
                                <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                                    <div className="u_flex u_align-center u_content-between u_px-15 u_py-10 u_bb-light">
                                        <label className="u_fw-600 u_color-title u_font-14">Daily Trend</label>
                                        <span className="u_font u_color-font">Last {health.length || 0} days</span>
                                    </div>
                                    {loading ? (
                                        <div className="u_table-resource"><table><tbody><TSkeleton col={5}/></tbody></table></div>
                                    ) : health.length > 0 ? (
                                        <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                            <table>
                                                <thead className="u_table-resource-header">
                                                    <tr>
                                                        <th>Date</th>
                                                        <th className="u_text-right">Calls</th>
                                                        <th className="u_text-right">Errors</th>
                                                        <th className="u_text-right">Error %</th>
                                                        <th className="u_text-right">Avg ms</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {health.slice(0, 10).map((h, i) => (
                                                        <tr key={i}>
                                                            <td><span className="u_font u_color-title">{h.date}</span></td>
                                                            <td className="u_text-right"><span className="u_font u_fw-600 u_color-title">{fmt(h.totalCalls)}</span></td>
                                                            <td className="u_text-right"><span className={`u_font u_fw-600 ${(h.errorCount||0) > 0 ? 'u_color-red' : 'u_color-font'}`}>{h.errorCount || 0}</span></td>
                                                            <td className="u_text-right"><span className={`u_font ${(h.errorRate||0) > 5 ? 'u_color-red u_fw-600' : 'u_color-font'}`}>{h.errorRate || 0}%</span></td>
                                                            <td className="u_text-right"><span className="u_font u_color-font">{h.avgResponseMs || 0}</span></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : <div className="u_p-15"><NoDataFound/></div>}
                                </div>

                                {/* Top 10 Tools */}
                                <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                                    <div className="u_flex u_align-center u_content-between u_px-15 u_py-10 u_bb-light">
                                        <label className="u_fw-600 u_color-title u_font-14">Top 10 Tools</label>
                                        <span className="u_font u_color-font">{topTools.length} tools tracked</span>
                                    </div>
                                    {loading ? (
                                        <div className="u_table-resource"><table><tbody><TSkeleton col={4}/></tbody></table></div>
                                    ) : topTools.length > 0 ? (
                                        <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                            <table>
                                                <thead className="u_table-resource-header">
                                                    <tr>
                                                        <th className="u_text-center">#</th>
                                                        <th>Tool Name</th>
                                                        <th className="u_text-right">Calls</th>
                                                        <th className="u_text-right">Errors</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {topTools.slice(0, 10).map((t, i) => (
                                                        <tr key={i}>
                                                            <td className="u_text-center"><span className="u_font u_color-font">{i + 1}</span></td>
                                                            <td><span className="u_fw-600 u_color-title">{t.tool}</span></td>
                                                            <td className="u_text-right"><span className="u_font u_fw-600 u_color-title">{fmt(t.count)}</span></td>
                                                            <td className="u_text-right"><span className={`u_font u_fw-600 ${(t.errorCount||0) > 0 ? 'u_color-red' : 'u_color-font'}`}>{t.errorCount || 0}</span></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : <div className="u_p-15"><NoDataFound/></div>}
                                </div>
                            </div>

                            {/* RIGHT COLUMN — 42% */}
                            <div className="u_col-5">

                                {/* Quick Insights — 4 key takeaways */}
                                <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                                    <div className="u_px-15 u_py-10 u_bb-light">
                                        <label className="u_fw-600 u_color-title u_font-14">Quick Insights</label>
                                    </div>
                                    <div className="u_px-15">
                                        <div className="u_flex u_align-center u_py-10 u_bb-light">
                                            <div className="u_width-16 u_h-16 u_round-radius u_bg-blue-1 u_flex u_align-center u_content-center u_flex-shrink u_mr-10">
                                                <Icon.Enterprise size={12} fill="#007aff"/>
                                            </div>
                                            <div className="u_flex-1">
                                                <p className="u_font u_color-font">Most Active Company</p>
                                                <p className="u_fw-600 u_color-title u_mt-2">{topCompany?.companyName || topCompany?.orgId || '—'}{topCompany ? ` · ${fmt(topCompany.totalCalls)} calls` : ''}</p>
                                            </div>
                                        </div>
                                        <div className="u_flex u_align-center u_py-10 u_bb-light">
                                            <div className="u_width-16 u_h-16 u_round-radius u_bg-green-1 u_flex u_align-center u_content-center u_flex-shrink u_mr-10">
                                                <Icon.Report size={12} fill="#60b158"/>
                                            </div>
                                            <div className="u_flex-1">
                                                <p className="u_font u_color-font">Most Used Tool</p>
                                                <p className="u_fw-600 u_color-title u_mt-2">{topTool?.tool || '—'}{topTool ? ` · ${fmt(topTool.count)} calls` : ''}</p>
                                            </div>
                                        </div>
                                        <div className="u_flex u_align-center u_py-10 u_bb-light">
                                            <div className="u_width-16 u_h-16 u_round-radius u_bg-red-1 u_flex u_align-center u_content-center u_flex-shrink u_mr-10">
                                                <Icon.Warning size={12} fill="#ff6961"/>
                                            </div>
                                            <div className="u_flex-1">
                                                <p className="u_font u_color-font">Top Error Tool</p>
                                                <p className={`u_fw-600 u_mt-2 ${errorTools.length > 0 ? 'u_color-red' : 'u_color-green'}`}>
                                                    {errorTools.length > 0 ? `${errorTools[0].tool} · ${errorTools[0].errorCount} errors` : 'All clean — no errors'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="u_flex u_align-center u_py-10">
                                            <div className={`u_width-16 u_h-16 u_round-radius u_flex u_align-center u_content-center u_flex-shrink u_mr-10 ${errPct > 5 ? 'u_bg-red-1' : 'u_bg-green-1'}`}>
                                                <Icon.CheckMark size={12} fill={errPct > 5 ? '#ff6961' : '#60b158'}/>
                                            </div>
                                            <div className="u_flex-1">
                                                <p className="u_font u_color-font">System Health</p>
                                                <p className={`u_fw-600 u_mt-2 ${errPct > 5 ? 'u_color-red' : 'u_color-green'}`}>
                                                    {errPct > 5 ? 'Needs Attention' : 'Healthy'} · {errorRate} error rate
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Top Companies */}
                                <div className="u_bg-white u_radius-8 u_b-light u_mb-15">
                                    <div className="u_flex u_align-center u_content-between u_px-15 u_py-10 u_bb-light">
                                        <label className="u_fw-600 u_color-title u_font-14">Top Companies</label>
                                        <span className="u_font u_color-font">By usage</span>
                                    </div>
                                    {loading ? (
                                        <div className="u_table-resource"><table><tbody><TSkeleton col={3}/></tbody></table></div>
                                    ) : companies.length > 0 ? (
                                        <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                            <table>
                                                <thead className="u_table-resource-header">
                                                    <tr>
                                                        <th>Company</th>
                                                        <th className="u_text-right">Calls</th>
                                                        <th className="u_text-right">Errors</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {companies.slice(0, 8).map((c, i) => (
                                                        <tr key={i}>
                                                            <td>
                                                                <div className="u_flex u_align-center">
                                                                    <span className="u_font u_fw-600 u_color-font u_mr-8">{i + 1}.</span>
                                                                    <span className="u_fw-600 u_color-title">{c.companyName || c.orgId || '-'}</span>
                                                                </div>
                                                            </td>
                                                            <td className="u_text-right"><span className="u_font u_fw-600 u_color-title">{fmt(c.totalCalls)}</span></td>
                                                            <td className="u_text-right"><span className={`u_font u_fw-600 ${(c.errorCount||0) > 0 ? 'u_color-red' : 'u_color-font'}`}>{c.errorCount || 0}</span></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : <div className="u_p-15"><NoDataFound/></div>}
                                </div>

                                {/* Error Hotspots — only if errors exist */}
                                {errorTools.length > 0 && (
                                    <div className="u_bg-white u_radius-8 u_b-light">
                                        <div className="u_flex u_align-center u_content-between u_px-15 u_py-10 u_bb-light">
                                            <label className="u_fw-600 u_color-title u_font-14">Error Hotspots</label>
                                            <span className="u_font u_color-red u_fw-600">{errorTools.length} tools</span>
                                        </div>
                                        <div className="u_px-15">
                                            {errorTools.slice(0, 5).map((t, i) => (
                                                <div key={i} className={`u_flex u_align-center u_content-between u_py-10 ${i < Math.min(errorTools.length, 5) - 1 ? 'u_bb-light' : ''}`}>
                                                    <div className="u_flex u_align-center">
                                                        <span className="u_font u_fw-600 u_color-font u_mr-8">{i + 1}.</span>
                                                        <span className="u_font u_fw-600 u_color-title">{t.tool}</span>
                                                    </div>
                                                    <span className="u_font u_color-red u_fw-600">{t.errorCount}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </UCustomScrollBar>
            </div>
        </div>
    );
};

export default MCPAnalytics;
