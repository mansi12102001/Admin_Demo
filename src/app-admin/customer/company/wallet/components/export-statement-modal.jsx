/**
 * Wallet CA statement export (Round 32) — pick an IST period, download a CSV an
 * accountant can tie out: opening balance, every ledger row chronologically with a
 * server-RECOMPUTED running balance, receipt/invoice number cross-references,
 * deleted rows flagged (they never move the running balance), closing balance +
 * credit/debit totals. ALL numbers come from the server response verbatim — this
 * component only formats and escapes; it never does money math.
 */
import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import moment from 'moment-timezone';
import UInput from 'ubs-framework/v2/UInput';
import UDatePicker from 'ubs-framework/v2/UDatePicker';
import UButton from 'ubs-framework/v2/UButton';
import UModal from 'ubs-framework/v2/UModal/NewUModal';
import { notificationToast } from 'ubs-framework/v2/common/function';
import { walletHistoryExport } from '../../../../../store/action/billing-wallet';

// wallet billing runs on the IST calendar (backend walletPeriod / month buckets)
const BILLING_TZ = 'Asia/Kolkata';

// RFC-4180 escaping — quote when the value carries a comma/quote/newline
const csvCell = (value) => {
    const s = value === null || value === undefined ? '' : String(value);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const money2 = (value) => (value === null || value === undefined ? '' : Number(value).toFixed(2));

const ExportStatementModal = ({ dbId, companyName = '', typeOptions = [], onClose }) => {
    const dispatch = useDispatch();

    const [startDate, setStartDate] = useState(moment.tz(BILLING_TZ).startOf('month').format('YYYY-MM-DD'));
    const [endDate, setEndDate] = useState(moment.tz(BILLING_TZ).format('YYYY-MM-DD'));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const typeLabel = (type) => typeOptions.find(o => o.value === type)?.label || `Type ${type}`;

    const buildCsv = (report) => {
        const lines = [];
        lines.push(['Company', companyName].map(csvCell).join(','));
        lines.push(['Period (IST)', `${startDate} to ${endDate}`].map(csvCell).join(','));
        lines.push(['Currency', report.currency].map(csvCell).join(','));
        lines.push(['Opening Balance', money2(report.openingBalance)].map(csvCell).join(','));
        lines.push(['Closing Balance', money2(report.closingBalance)].map(csvCell).join(','));
        lines.push(['Total Credits', money2(report.totalCredits)].map(csvCell).join(','));
        lines.push(['Total Debits', money2(report.totalDebits)].map(csvCell).join(','));
        lines.push(['Entries', report.entryCount].map(csvCell).join(','));
        lines.push(['Reversed (deleted) entries', report.deletedCount].map(csvCell).join(','));
        lines.push('');
        lines.push([
            'Date (IST)', 'Type', 'Note', 'Reference', 'Invoice No', 'Invoice Period',
            'Receipt No', 'Payment Ref', 'Debit', 'Credit', 'Running Balance', 'Attachments', 'Deleted', 'Delete Reason',
        ].map(csvCell).join(','));
        for (const row of report.rows) {
            lines.push([
                moment.tz(row.date, BILLING_TZ).format('DD MMM YYYY, hh:mm A'),
                typeLabel(row.type),
                row.note,
                row.reference,
                row.invoiceNumber,
                row.invoicePeriod,
                row.receiptNumber,
                row.receiptReference,
                row.amount < 0 ? money2(Math.abs(row.amount)) : '',
                row.amount > 0 ? money2(row.amount) : '',
                money2(row.runningBalance),
                row.attachmentCount ? `${row.attachmentCount} attached (see admin panel)` : '',
                row.isDeleted ? 'YES' : '',
                row.deleteReason,
            ].map(csvCell).join(','));
        }
        return lines.join('\r\n');
    };

    const downloadCsv = (csv) => {
        // BOM so Excel reads the UTF-8 (₹ etc.) correctly
        const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wallet-statement-${(companyName || 'company').replace(/[^\w-]+/g, '-')}-${startDate}_to_${endDate}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleExport = () => {
        if (loading) return;
        setError(null);
        if (!startDate || !endDate) { setError('Pick both dates.'); return; }
        if (startDate > endDate) { setError('Start date must be on or before the end date.'); return; }

        setLoading(true);
        dispatch(walletHistoryExport({
            filter: {
                dbId,
                // the period is IST calendar days — convert the day boundaries to instants
                startDate: moment.tz(startDate, 'YYYY-MM-DD', BILLING_TZ).startOf('day').toISOString(),
                endDate: moment.tz(endDate, 'YYYY-MM-DD', BILLING_TZ).endOf('day').toISOString(),
            },
        }, (res) => {
            setLoading(false);
            if (res?.statusCode && res.statusCode !== 200) {
                setError(res?.message ?? res?.error ?? 'Could not build the statement - please retry');
                return;
            }
            const report = res?.result ?? res;
            if (!report?.rows) {
                setError('Could not build the statement - please retry');
                return;
            }
            downloadCsv(buildCsv(report));
            notificationToast({ type: 'success', message: `Statement exported (${report.entryCount} entries)` });
            onClose?.();
        }));
    };

    return (
        <UModal open onClose={() => !loading && onClose?.()} maxWidth={480} header={<h4>Export Wallet Statement</h4>}
            footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                <UButton cn="u_maxw-120 u_ws-nowrap" disabled={loading} variant="white" type="Cancel" onClick={() => onClose?.()} />
                <UButton cn="u_maxw-160 u_ws-nowrap" disabled={loading} loading={loading} variant="blue" type="Export CSV" onClick={handleExport} />
            </div>}>
            <div className="u_p-20">
                <p className="u_small-font u_color-font u_mb-16">
                    Ledger statement for the selected IST period — opening/closing balance, every entry with a
                    recomputed running balance, and receipt/invoice number references. Reversed entries are
                    included but flagged and never move the running balance.
                </p>
                <div className="u_mb-16">
                    <UInput label="From (IST)" datepicker selectDate={startDate}>
                        <UDatePicker
                            dateFormat="dd/MM/yyyy"
                            placeholderText="From Date"
                            selected={startDate ? moment(startDate, 'YYYY-MM-DD').toDate() : null}
                            onChange={(date) => { setStartDate(date ? moment(date).format('YYYY-MM-DD') : ''); setError(null); }}
                            maxDate={endDate ? moment(endDate, 'YYYY-MM-DD').toDate() : new Date()}
                            popperPlacement="bottom-start"
                        />
                    </UInput>
                </div>
                <div className="u_mb-16">
                    <UInput label="To (IST)" datepicker selectDate={endDate}>
                        <UDatePicker
                            dateFormat="dd/MM/yyyy"
                            placeholderText="To Date"
                            selected={endDate ? moment(endDate, 'YYYY-MM-DD').toDate() : null}
                            onChange={(date) => { setEndDate(date ? moment(date).format('YYYY-MM-DD') : ''); setError(null); }}
                            minDate={startDate ? moment(startDate, 'YYYY-MM-DD').toDate() : null}
                            maxDate={new Date()}
                            popperPlacement="bottom-end"
                        />
                    </UInput>
                </div>
                {error && (
                    <div className="u_bg-red-1 u_radius-4 u_p-10">
                        <p className="u_small-font u_fw-600 u_color-red">{error}</p>
                    </div>
                )}
            </div>
        </UModal>
    );
};

export default ExportStatementModal;
