import React, { useMemo, useState } from 'react';
import HighchartsReact from "highcharts-react-official";
import Highcharts from "highcharts";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import Skeleton from "ubs-framework/v2/skeleton";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import { COLOR } from "ubs-framework/v2/common/constant";

const Chart = ({ list = [], yearlyGrandTotal = [], loader, amountFormat = 'full' }) => {
    const [activeTab, setActiveTab] = useState('MRR (Without GST)');

    const tabs = ['MRR (Without GST)', 'MRR (With GST)'];

    /** ================== DATA SORTING & CATEGORIES ================== */
    const categories = useMemo(() => {
        return list.map(item => item.companyName || '-');
    }, [list]);

    /** ================== FORMATTING HELPER ================== */
    const formatAmount = (val, decimals = 2) => {
        const value = Number(val || 0);
        if (amountFormat === 'full') {
            return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
        }
        
        if (value === 0) return '₹0';
        
        if (value >= 10000000) { // 1 Crore
            return `₹${(value / 10000000).toFixed(decimals)}cr`;
        } else if (value >= 100000) { // 1 Lakh
            return `₹${(value / 100000).toFixed(decimals)}L`;
        } else {
            return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
        }
    };

    /** ================== BAR CHART OPTIONS ================== */
    const barChartOptions = useMemo(() => {
        if (!yearlyGrandTotal.length) return {};

        const isWithGST = activeTab === 'MRR (With GST)';
        const dataKey = isWithGST ? 'totalMRRWithGST' : 'totalMRRWithoutGST';
        const seriesName = isWithGST ? 'Total MRR (With GST)' : 'Total MRR (Without GST)';
        const seriesColor = isWithGST ? COLOR.u_green : COLOR.u_blue;

        return {
            chart: {
                type: 'column',
                height: 400,
                backgroundColor: 'transparent',
                style: { fontFamily: 'inherit' }
            },
            title: {
                text: `Monthly MRR`,
                align: 'left',
                style: { color: '#333', fontSize: '18px', fontWeight: '600' }
            },
            xAxis: {
                categories: yearlyGrandTotal.map(item => item.monthName || ''),
                labels: {
                    style: { color: '#666', fontSize: '12px' }
                },
                gridLineWidth: 0,
                lineColor: '#eee'
            },
            yAxis: {
                title: { text: '' },
                labels: {
                    style: { color: '#666' },
                    formatter: function () {
                        return formatAmount(this.value);
                    }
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
                    if (!this.points || !this.points.length) return '';
                    const pointIndex = this.points[0].point.index;
                    const item = yearlyGrandTotal[pointIndex];
                    let s = `<div style="padding: 8px;"><div style="font-weight: 600; margin-bottom: 4px;">${this.x}</div>`;
                    this.points.forEach(point => {
                        s += `<div style="display: flex; gap: 8px; margin-bottom: 4px;">
                                <span style="color:${point.color}">●</span> ${point.series.name}: <b>${formatAmount(point.y)}</b>
                              </div>`;
                    });
                    
                    if (item && item.totalCompanies !== undefined) {
                        s += `<div style="display: flex; gap: 8px;">
                                <span style="color:#666">●</span> Companies: <b>${item.totalCompanies}</b>
                              </div>`;
                    } else if (item && item.companies !== undefined) {
                        s += `<div style="display: flex; gap: 8px;">
                                <span style="color:#666">●</span> Companies: <b>${item.companies}</b>
                              </div>`;
                    }
                    
                    return s + '</div>';
                }
            },
            legend: { enabled: false },
            series: [
                {
                    name: seriesName,
                    data: yearlyGrandTotal.map(item => item[dataKey] || 0),
                    color: seriesColor,
                    borderRadius: 4
                }
            ],
            credits: { enabled: false }
        };
    }, [yearlyGrandTotal, activeTab, amountFormat]);

    /** ================== LINE CHART OPTIONS ================== */
    const chartOptions = useMemo(() => {
        if (!list.length) return {};

        const isWithGST = activeTab === 'MRR (With GST)';
        const dataKey = isWithGST ? 'mrrWithGST' : 'mrrWithoutGST';
        const seriesName = isWithGST ? 'MRR (With GST)' : 'MRR (Without GST)';
        const seriesColor = isWithGST ? COLOR.u_green : COLOR.u_blue;

        return {
            chart: {
                type: 'line',
                height: 450,
                backgroundColor: 'transparent',
                style: { fontFamily: 'inherit' }
            },
            title: {
                text: `${seriesName} by Company`,
                align: 'left',
                style: { color: '#333', fontSize: '18px', fontWeight: '600' }
            },
            xAxis: {
                categories,
                labels: {
                    rotation: -45,
                    style: { color: '#666', fontSize: '11px' }
                },
                gridLineWidth: 0,
                lineColor: '#eee'
            },
            yAxis: {
                title: { text: '' },
                labels: {
                    style: { color: '#666' },
                    formatter: function () {
                        return formatAmount(this.value);
                    }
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
                                <span style="color:${point.color}">●</span> ${point.series.name}: <b>${formatAmount(point.y)}</b>
                              </div>`;
                    });
                    return s + '</div>';
                }
            },
            legend: { enabled: false },
            series: [
                {
                    name: seriesName,
                    data: list.map(item => item[dataKey] || 0),
                    color: seriesColor,
                    lineWidth: 3,
                    marker: {
                        radius: 4,
                        lineWidth: 2,
                        lineColor: '#fff',
                        fillColor: seriesColor
                    }
                }
            ],
            credits: { enabled: false }
        };
    }, [list, categories, activeTab, amountFormat]);

    if (loader) return <div className="u_p-20">{[...Array(5)].map((_, i) => (<Skeleton className="u_mb-10" key={i} height={60} />))}</div>;
    if (!list.length) return <UNoDataFound image="/images/no-data-found.svg" message="No data to display" />;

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
                                    border: activeTab === tab ? `2px solid ${tab === 'MRR (With GST)' ? COLOR.u_green : COLOR.u_blue }` : '2px solid #eee',
                                    backgroundColor: activeTab === tab ? (tab === 'MRR (With GST)' ? 'rgba(46, 204, 113, 0.1)' : 'rgba(0, 122, 255, 0.1)') : 'transparent',
                                    color: activeTab === tab ? (tab === 'MRR (With GST)' ? COLOR.u_green : COLOR.u_blue) : '#888',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {tab}
                            </div>
                        ))}
                    </div>

                    {/* DEBUG INFO */}
                    <div style={{display:'none'}}>
                        Log: {JSON.stringify(yearlyGrandTotal)}
                    </div>

                    {/* BAR CHART CARD */}
                    <div className="u_chart-container u_mb-20">
                        <div className="u_chart-card" style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #eee' }}>
                            {yearlyGrandTotal && yearlyGrandTotal.length > 0 ? (
                                <HighchartsReact highcharts={Highcharts} options={barChartOptions} />
                            ) : (
                                <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
                                    No data available for Monthly MRR (Check API response)
                                </div>
                            )}
                        </div>
                    </div>

                    {/* LINE CHART CARD */}
                    <div className="u_chart-container">
                        <div className="u_chart-card" style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #eee' }}>
                            <HighchartsReact highcharts={Highcharts} options={chartOptions} />
                        </div>
                    </div>
                </div>
            </UCustomScrollBar>
        </div>
    );
};

export default Chart;
