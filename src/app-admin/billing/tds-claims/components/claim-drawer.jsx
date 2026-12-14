import React from 'react';
import moment from 'moment';
import * as Icon from 'ubs-icons';
import UModal from 'ubs-framework/v2/UModal/NewUModal';
import UButton from 'ubs-framework/v2/UButton';
import UTags from 'ubs-framework/v2/UTags';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import TSkeleton from 'ubs-framework/v2/skeleton/table-skeleton';
import {getKeyName, numberWithComaToFixed} from 'ubs-framework/v2/common/function';
import {COLOR, FORMAT} from 'ubs-framework/v2/common/constant';
import AttachmentThumbs from '../../../customer/company/wallet/components/attachment-thumbs';
import {ActivityItem} from '../../../customer/company/wallet/components/activity-timeline';
import {TDS_STATUS, TDS_STATUS_OPTIONS, TDS_PAYOUT_MODE_LABEL, withCdnUrl} from './constants';

const Detail = ({label, children, wide = false}) => (
    <div className={`${wide ? 'u_col-12' : 'u_col-4'} u_mb-10`}>
        <p className="u_font-12 u_color-font u_pb-2">{label}</p>
        <p className="u_font-14 u_fw-600 u_color-title u_ws-pre-line">{children}</p>
    </div>
);

const ACTIVITY_META = {
    SUBMITTED: {label: 'Submitted', icon: (p) => <Icon.Plus {...p}/>, color: COLOR.u_green, cls: 'u_color-green'},
    APPROVED_PAID: {label: 'Approved & paid', icon: (p) => <Icon.CheckMark {...p}/>, color: COLOR.u_green, cls: 'u_color-green'},
    REJECTED: {label: 'Rejected', icon: (p) => <Icon.Close {...p}/>, color: COLOR.u_red, cls: 'u_color-red'},
    CANCELLED: {label: 'Cancelled', icon: (p) => <Icon.Close {...p}/>, color: COLOR.u_red, cls: 'u_color-red'},
    RECEIPT_TDS_ALREADY_SET: {label: 'Receipt note', icon: (p) => <Icon.Info {...p}/>, color: COLOR.u_orange, cls: 'u_color-orange'},
};
const DEFAULT_META = {label: 'Updated', icon: (p) => <Icon.Edit {...p}/>, color: COLOR.u_blue, cls: 'u_color-blue'};

const ClaimDrawer = ({state, onClose, canApprove, canReject, onApprove, onReject, onEditPayout}) => {
    const {loading, error, data} = state || {};

    const statusMeta = getKeyName(TDS_STATUS_OPTIONS, data?.status ?? TDS_STATUS.PENDING);
    const isPending = data?.status === TDS_STATUS.PENDING && data?.isCancelled !== true;
    const currency = data?.currency || 'INR';
    const receiptBlocked = !data?.isDirect && data?.receipt && (data.receipt.tdsDeducted || (data.receipt.tdsAmount ?? 0) > 0);

    return (
        <UModal open onClose={onClose} position="right" maxWidth={560}
            header={<h4 className="u_flex u_align-center u_gap-10">TDS Claim
                {data && <UTags className="u_ib" color={data.isCancelled ? COLOR.u_font : statusMeta?.color} title={data.isCancelled ? 'Cancelled' : statusMeta?.label}/>}
                {data?.isDirect && <UTags className="u_ib" color={COLOR.u_font} title="Direct payment"/>}
            </h4>}
            footer={isPending && (canApprove || canReject) ? (
                <div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                    {canReject && <UButton cn="u_maxw-120 u_ws-nowrap" variant="white" title="Reject" onClick={() => onReject(data)}/>}
                    {canApprove && <UButton cn="u_maxw-160 u_ws-nowrap" variant="blue" title="Approve as Paid" onClick={() => onApprove(data)}/>}
                </div>
            ) : ''}>
            <UCustomScrollBar>
                <div className="u_p-20">
                    {loading && <TSkeleton/>}
                    {!loading && error && (
                        <div className="u_bg-red-1 u_radius-4 u_p-10">
                            <p className="u_font-12 u_fw-700 u_color-red">{error}</p>
                        </div>
                    )}
                    {!loading && !error && data && (
                        <React.Fragment>
                            {data.isCancelled && (
                                <div className="u_bg-red-1 u_radius-4 u_p-10 u_mb-15">
                                    <p className="u_font-12 u_fw-700 u_color-red">This claim was cancelled by the client — no action is needed.</p>
                                </div>
                            )}

                            <div className="u_flex u_content-between u_align-center u_pb-15 u_bb-light">
                                <div className="u_flex u_flex-col">
                                    <span className="u_fw-700 u_font-18 u_color-title">{numberWithComaToFixed(data.claimAmount ?? 0, currency)}</span>
                                    <span className="u_font-12 u_color-font u_pt-2">
                                        Submitted {data.createdAt ? moment(data.createdAt).format(FORMAT.DATE_TIME) : '-'}
                                    </span>
                                </div>
                                <div className="u_flex u_flex-col u_align-end">
                                    <UTags className="u_ib" color={data.isCancelled ? COLOR.u_font : statusMeta?.color} title={data.isCancelled ? 'Cancelled' : statusMeta?.label}/>
                                    {data.decidedAt && (
                                        <span className="u_font-12 u_color-font u_pt-5">
                                            Decided : <span className="u_fw-600 u_color-title">{moment(data.decidedAt).format(FORMAT.DATE_TIME)}</span>
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="u_row u_pt-15">
                                <Detail label="Company">{data.companyName || '-'}</Detail>
                                <Detail label="Submitted By">{data.submittedBy?.name || data.submittedBy?.email || '-'}</Detail>
                                <Detail label="Currency">{currency}</Detail>

                                {data.isDirect ? (
                                    <React.Fragment>
                                        <Detail label="Client Payment Reference">{data.settlementReference || '-'}</Detail>
                                        <Detail label="Client Payment Date">{data.settlementDate ? moment(data.settlementDate).format(FORMAT.DATE) : '-'}</Detail>
                                    </React.Fragment>
                                ) : (
                                    <React.Fragment>
                                        <Detail label="Receipt">{data.receiptNumber || '-'}</Detail>
                                        <Detail label="Invoice">{data.invoiceNumber || '-'}</Detail>
                                        {data.receipt && (
                                            <React.Fragment>
                                                <Detail label="Receipt Payment Date">{data.receipt.paymentDate ? moment(data.receipt.paymentDate).format(FORMAT.DATE) : '-'}</Detail>
                                                <Detail label="Receipt Amount">{numberWithComaToFixed(data.receipt.amount ?? 0, currency)}</Detail>
                                                {(data.receipt.refundedAmount ?? 0) > 0 && <Detail label="Refunded">{numberWithComaToFixed(data.receipt.refundedAmount, currency)}</Detail>}
                                                <Detail label="Eligible (Net Of Refunds)">{numberWithComaToFixed(data.receipt.eligibleAmount ?? 0, currency)}</Detail>
                                            </React.Fragment>
                                        )}
                                    </React.Fragment>
                                )}

                                {data.note && <Detail label="Client Note" wide>{data.note}</Detail>}
                            </div>

                            {receiptBlocked && (
                                <div className="u_bg-red-1 u_radius-4 u_p-10 u_mb-15">
                                    <p className="u_font-12 u_fw-700 u_color-red">
                                        TDS is already recorded on this receipt
                                        {(data.receipt.tdsAmount ?? 0) > 0 ? ` (${numberWithComaToFixed(data.receipt.tdsAmount, currency)})` : ''} — approving this
                                        claim would pay the TDS out twice. Reject it instead.
                                    </p>
                                </div>
                            )}
                            {!data.isDirect && data.receipt && (data.receipt.offlineRefunds ?? 0) > 0 && isPending && (
                                <div className="u_bg-thead u_radius-4 u_p-10 u_mb-15">
                                    <p className="u_font-12 u_fw-600 u_color-orange">
                                        This company has manual (offline) refunds of {numberWithComaToFixed(data.receipt.offlineRefunds, currency)} recorded after this payment.
                                        Offline refunds are not tied to receipts, so verify this payment was not refunded before approving.
                                    </p>
                                </div>
                            )}
                            {!data.isDirect && !data.receipt && isPending && (
                                <div className="u_bg-red-1 u_radius-4 u_p-10 u_mb-15">
                                    <p className="u_font-12 u_fw-700 u_color-red">The receipt behind this claim no longer exists — it can only be rejected.</p>
                                </div>
                            )}
                            {data.isDirect && isPending && (
                                <div className="u_bg-thead u_radius-4 u_p-10 u_mb-15">
                                    <p className="u_font-12 u_fw-600 u_color-orange">
                                        Direct payment claim — there is no recorded receipt behind it. Verify the client's reference against the attached certificate before deciding.
                                    </p>
                                </div>
                            )}

                            {(data.attachments || []).length > 0 && (
                                <div className="u_pb-15 u_bb-light">
                                    <p className="u_font-12 u_color-font u_pb-5">Certificates</p>
                                    <AttachmentThumbs attachments={(data.attachments || []).map(withCdnUrl)}/>
                                </div>
                            )}

                            {data.status === TDS_STATUS.PAID && (
                                <React.Fragment>
                                    <div className="u_flex u_content-between u_align-center u_pt-15">
                                        <p className="u_font-12 u_fw-700 u_color-title">Payout Record</p>
                                        {canApprove && onEditPayout && (
                                            <span className="u_cp u_color-blue u_font-12 u_fw-600" onClick={() => onEditPayout(data)}>Edit Payout</span>
                                        )}
                                    </div>
                                    <div className="u_row u_pt-10">
                                        <Detail label="Payout Mode">{TDS_PAYOUT_MODE_LABEL[data.payment?.mode] || '-'}</Detail>
                                        <Detail label="Payout Reference">{data.payment?.referenceNumber || '-'}</Detail>
                                        <Detail label="Paid On">{data.payment?.paidAt ? moment(data.payment.paidAt).format(FORMAT.DATE) : '-'}</Detail>
                                        {data.payment?.note && <Detail label="Payout Note" wide>{data.payment.note}</Detail>}
                                    </div>
                                    {(data.payment?.attachments || []).length > 0 && (
                                        <div className="u_pb-15 u_bb-light">
                                            <p className="u_font-12 u_color-font u_pb-5">Payout Proofs</p>
                                            <AttachmentThumbs attachments={(data.payment.attachments || []).map(withCdnUrl)}/>
                                        </div>
                                    )}
                                </React.Fragment>
                            )}
                            {data.status === TDS_STATUS.REJECTED && (
                                <div className="u_bg-red-1 u_radius-4 u_p-10 u_mt-10 u_mb-15">
                                    <p className="u_font-12 u_fw-700 u_color-red u_ws-pre-line">Rejected{data.decidedBy?.name ? ` by ${data.decidedBy.name}` : ''} — {data.rejectReason || 'no reason recorded'}</p>
                                </div>
                            )}

                            {(data.activity || []).length > 0 && (
                                <div className="u_pt-15">
                                    <p className="u_font-12 u_fw-700 u_color-title u_pb-10">Activity</p>
                                    <div className="u_pl-10 u_bl-light">
                                        {(data.activity || []).map((entry, i) => (
                                            <ActivityItem key={`act-${i}`}
                                                meta={ACTIVITY_META[entry?.action] || DEFAULT_META}
                                                byInfo={entry?.byInfo ? {firstName: entry.byInfo.name, lastName: ''} : null}
                                                at={entry?.at}
                                                rows={entry?.note ? [<span className="u_ws-pre-line">{entry.note}</span>] : []}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </React.Fragment>
                    )}
                </div>
            </UCustomScrollBar>
        </UModal>
    );
};

export default ClaimDrawer;
