import React, { useMemo, useState } from 'react';
import HighchartsReact from "highcharts-react-official";
import Highcharts from "highcharts";
import moment from 'moment';
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import Skeleton from "ubs-framework/v2/skeleton";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import {COLOR} from "ubs-framework/v2/common/constant";

const Chart = ({ list = [], loader, amountFormat = 'compact' }) => {
    const [activeTab, setActiveTab] = useState('MRR Trend');

    const tabs = ['MRR Trend', 'Revenue vs MRR', 'Pending & Overdue', 'Paying Companies'];

    /** ================== DATA SORTING & CATEGORIES ================== */
    const sortedList = useMemo(() => {
        return [...list].sort(
            (a, b) => new Date(a.year, a.month - 1) - new Date(b.year, b.month - 1)
        );
    }, [list]);

    const categories = useMemo(() => {
        return sortedList.map(item => moment(`${item.year}-${item.month}`, "YYYY-M").format("MMM 'YY"));
    }, [sortedList]);

    /** ================== FORMATTING HELPER ================== */
    const formatAmount = (val, decimals = 2) => {
        if (amountFormat === 'full') {
            return `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
        }
        
        const value = Number(val || 0);
        if (value === 0) return '₹0';
        
        if (value >= 10000000) { // 1 Crore
            return `₹${(value / 10000000).toFixed(decimals)}cr`;
        } else {
            return `₹${(value / 100000).toFixed(decimals)}L`;
        }
    };

    /** ================== GENERIC OPTION GENERATORS ================== */

    const getMrrTrendOptions = (isWithGST) => {
        if (!sortedList.length) return {};
        const suffix = isWithGST ? 'WithGST' : 'WithoutGST';
        const label = isWithGST ? 'With GST' : 'Without GST';

        return {
            chart: { type: 'spline', height: 350, backgroundColor: 'transparent', style: { fontFamily: 'inherit' } },
            title: { text: `MRR Trend (${label})`, align: 'left', style: { color: '#333', fontSize: '16px', fontWeight: '600' } },
            xAxis: { categories, labels: { style: { color: '#666' } }, gridLineWidth: 0, lineColor: '#eee' },
            yAxis: {
                title: { text: '' },
                labels: {
                    style: { color: '#666' },
                    formatter: function() { return formatAmount(this.value, 1); }
                },
                gridLineDashStyle: 'Dash',
                gridLineColor: '#eee'
            },
            tooltip: {
                shared: true,
                backgroundColor: '#fff',
                borderColor: '#eee',
                borderRadius: 8,
                useHTML: true,
                formatter: function () {
                    let s = `<div style="padding: 8px;"><div style="font-weight: 600; margin-bottom: 4px;">${this.x}</div>`;
                    this.points.forEach(point => {
                        s += `<div style="display: flex; gap: 8px;">
                                <span style="color:${point.color}">●</span> ${point.series.name}: <b>${formatAmount(point.y, 2)}</b>
                              </div>`;
                    });
                    return s + '</div>';
                }
            },
            legend: { itemStyle: { color: '#666', fontWeight: 'normal' } },
            series: [
                { name: 'Total MRR', data: sortedList.map(item => item[`totalMRR${suffix}`] || 0), color: COLOR.u_blue },
                { name: 'Payable MRR', data: sortedList.map(item => item[`payableMrr${suffix}`] || 0), color: '#9b59b6' }
            ],
            credits: { enabled: false }
        };
    };

    const getRevenueVsMrrOptions = (isWithGST) => {
        if (!sortedList.length) return {};
        const suffix = isWithGST ? 'WithGST' : 'WithoutGST';
        const label = isWithGST ? 'With GST' : 'Without GST';

        return {
            chart: { height: 350, backgroundColor: 'transparent', style: { fontFamily: 'inherit' } },
            title: { text: `Revenue vs MRR (${label})`, align: 'left', style: { color: '#333', fontSize: '16px', fontWeight: '600' } },
            xAxis: { categories, labels: { style: { color: '#666' } }, gridLineWidth: 0, lineColor: '#eee' },
            yAxis: {
                title: { text: '' },
                labels: {
                    style: { color: '#666' },
                    formatter: function() { return formatAmount(this.value, 1); }
                },
                gridLineDashStyle: 'Dash',
                gridLineColor: '#eee'
            },
            tooltip: {
                shared: true,
                backgroundColor: '#fff',
                borderColor: '#eee',
                borderRadius: 8,
                useHTML: true,
                formatter: function () {
                    let s = `<div style="padding: 8px;"><div style="font-weight: 600; margin-bottom: 4px;">${this.x}</div>`;
                    this.points.forEach(point => {
                        s += `<div style="display: flex; gap: 8px;">
                                <span style="color:${point.color}">●</span> ${point.series.name}: <b>${formatAmount(point.y, 2)}</b>
                              </div>`;
                    });
                    return s + '</div>';
                }
            },
            legend: { itemStyle: { color: '#666', fontWeight: 'normal' } },
            plotOptions: { column: { borderRadius: 4, borderWidth: 0 } },
            series: [
                { type: 'column', name: 'Total MRR', data: sortedList.map(item => item[`totalMRR${suffix}`] || 0), color: COLOR.u_blue },
                { type: 'column', name: 'Revenue Collected', data: sortedList.map(item => item[`totalRevenue${suffix}`] || 0), color: '#27ae60' },
                { type: 'spline', name: 'Payable MRR', data: sortedList.map(item => item[`payableMrr${suffix}`] || 0), color: '#f39c12' }
            ],
            credits: { enabled: false }
        };
    };

    const getPendingOverdueOptions = (isWithGST) => {
        if (!sortedList.length) return {};
        const suffix = isWithGST ? 'WithGST' : 'WithoutGST';
        const label = isWithGST ? 'With GST' : 'Without GST';

        return {
            chart: { type: 'column', height: 350, backgroundColor: 'transparent', style: { fontFamily: 'inherit' } },
            title: { text: `Pending & Overdue (${label})`, align: 'left', style: { color: '#333', fontSize: '16px', fontWeight: '600' } },
            xAxis: { categories, labels: { style: { color: '#666' } }, gridLineWidth: 0, lineColor: '#eee' },
            yAxis: {
                title: { text: '' },
                labels: {
                    style: { color: '#666' },
                    formatter: function() { return formatAmount(this.value, 1); }
                },
                gridLineDashStyle: 'Dash',
                gridLineColor: '#eee'
            },
            tooltip: {
                shared: true,
                backgroundColor: '#fff',
                borderColor: '#eee',
                borderRadius: 8,
                useHTML: true,
                formatter: function () {
                    let s = `<div style="padding: 8px;"><div style="font-weight: 600; margin-bottom: 4px;">${this.x}</div>`;
                    this.points.forEach(point => {
                        s += `<div style="display: flex; gap: 8px;">
                                <span style="color:${point.color}">●</span> ${point.series.name}: <b>${formatAmount(point.y, 2)}</b>
                              </div>`;
                    });
                    return s + '</div>';
                }
            },
            legend: { itemStyle: { color: '#666', fontWeight: 'normal' } },
            plotOptions: { column: { stacking: 'normal', borderRadius: 4, borderWidth: 0 } },
            series: [
                { name: 'Pending', data: sortedList.map(item => item[`totalPending${suffix}`] || 0), color: '#f39c12' },
                { name: 'Overdue', data: sortedList.map(item => item[`totalOverdue${suffix}`] || 0), color: '#e74c3c' }
            ],
            credits: { enabled: false }
        };
    };

    const payingCompaniesOptions = useMemo(() => {
        if (!sortedList.length) return {};
        return {
            chart: { type: 'spline', height: 400, backgroundColor: 'transparent', style: { fontFamily: 'inherit' } },
            title: { text: 'Paying Companies Count', align: 'left', style: { color: '#333', fontSize: '18px', fontWeight: '600' } },
            xAxis: { categories, labels: { style: { color: '#666' } }, gridLineWidth: 0, lineColor: '#eee' },
            yAxis: { title: { text: 'Count' }, min: 0, allowDecimals: false, gridLineDashStyle: 'Dash' },
            tooltip: {
                backgroundColor: '#fff',
                formatter: function () {
                    return `<div style="padding: 8px;"><b>${this.x}</b><br/>${this.series.name}: <b>${this.y}</b></div>`;
                }
            },
            legend: { enabled: false },
            series: [{ name: 'Paying Companies', data: sortedList.map(item => item.payingCompaniesCount || 0), color: '#2ecc71' }],
            credits: { enabled: false }
        };
    }, [sortedList, categories]);

    if (loader) return <div className="u_p-20">{[...Array(5)].map((_, i) => (<Skeleton className="u_mb-10" key={i} height={60}/>))}</div>;
    if (!list.length) return <UNoDataFound image="/images/no-data-found.svg" message="No data to display"/>;

    return (
        <div className="u_layout-scrollview">
            <UCustomScrollBar>
                <div className="u_p-20" style={{ minHeight: '100%', backgroundColor: '#fff' }}>
                    {/* TABS SECTION */}
                    <div className="u_flex u_mb-20" style={{ gap: '12px' }}>
                        {tabs.map(tab => (
                            <div
                                key={tab}
                                className={`u_view-button ${activeTab === tab ? 'u_active' : ''}`}
                                onClick={() => setActiveTab(tab)}
                                style={{ 
                                    padding: '8px 24px', borderRadius: '100px', cursor: 'pointer', fontSize: '14px',
                                    fontWeight: activeTab === tab ? '600' : '500',
                                    border: activeTab === tab ? `2px solid ${COLOR.u_blue}` : '2px solid transparent',
                                    backgroundColor: activeTab === tab ? 'rgba(0, 122, 255, 0.1)' : 'transparent',
                                    color: activeTab === tab ? COLOR.u_blue : '#888',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {tab}
                            </div>
                        ))}
                    </div>

                    {/* CHART CARD(S) */}
                    <div className="u_chart-container" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                        {activeTab === 'MRR Trend' && (
                            <>
                                <div className="u_chart-card" style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #eee' }}>
                                    <HighchartsReact highcharts={Highcharts} options={getMrrTrendOptions(true)} />
                                </div>
                                <div className="u_chart-card" style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #eee' }}>
                                    <HighchartsReact highcharts={Highcharts} options={getMrrTrendOptions(false)} />
                                </div>
                            </>
                        )}
                        {activeTab === 'Revenue vs MRR' && (
                            <>
                                <div className="u_chart-card" style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #eee' }}>
                                    <HighchartsReact highcharts={Highcharts} options={getRevenueVsMrrOptions(true)} />
                                </div>
                                <div className="u_chart-card" style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #eee' }}>
                                    <HighchartsReact highcharts={Highcharts} options={getRevenueVsMrrOptions(false)} />
                                </div>
                            </>
                        )}
                        {activeTab === 'Pending & Overdue' && (
                            <>
                                <div className="u_chart-card" style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #eee' }}>
                                    <HighchartsReact highcharts={Highcharts} options={getPendingOverdueOptions(true)} />
                                </div>
                                <div className="u_chart-card" style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #eee' }}>
                                    <HighchartsReact highcharts={Highcharts} options={getPendingOverdueOptions(false)} />
                                </div>
                            </>
                        )}
                        {activeTab === 'Paying Companies' && (
                            <div className="u_chart-card" style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #eee' }}>
                                <HighchartsReact highcharts={Highcharts} options={payingCompaniesOptions} />
                            </div>
                        )}
                    </div>
                </div>
            </UCustomScrollBar>
        </div>
    );
};

export default Chart;
