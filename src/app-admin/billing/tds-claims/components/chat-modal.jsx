import React, {useEffect, useRef, useState} from 'react';
import {useDispatch} from 'react-redux';
import moment from 'moment';
import * as Icon from 'ubs-icons';
import UModal from 'ubs-framework/v2/UModal/NewUModal';
import UButton from 'ubs-framework/v2/UButton';
import UInput from 'ubs-framework/v2/UInput';
import UAvatar from 'ubs-framework/v2/UAvatar';
import UTags from 'ubs-framework/v2/UTags';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import TSkeleton from 'ubs-framework/v2/skeleton/table-skeleton';
import {getKeyName, numberWithComaToFixed} from 'ubs-framework/v2/common/function';
import {COLOR} from 'ubs-framework/v2/common/constant';
import AttachmentThumbs from '../../../customer/company/wallet/components/attachment-thumbs';
import {walletTdsClaimDetail, walletTdsClaimComment} from '../../../../store/action/billing-wallet';
import {TDS_STATUS, TDS_STATUS_OPTIONS, TDS_ACTOR, withCdnUrl} from './constants';

const MAX_FILES = 3;
const MAX_FILE_MB = 3;
const FILE_ACCEPT = '.png, .jpg, .jpeg, .pdf';

const ChatModal = ({claimId, canComment, onClose, onThread}) => {
    const dispatch = useDispatch();

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [data, setData] = useState(null);

    const [message, setMessage] = useState('');
    const [files, setFiles] = useState([]);
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState('');
    const [checking, setChecking] = useState(false);

    const bottomRef = useRef(null);
    const fileInputRef = useRef(null);
    const filesRef = useRef([]);
    filesRef.current = files;

    useEffect(() => () => {
        filesRef.current.forEach(f => { if (f?.url) URL.revokeObjectURL(f.url); });
    }, []);

    const handlePickFiles = (fileList) => {
        const selected = Array.from(fileList || []);
        if (!selected.length) return;
        if (files.length + selected.length > MAX_FILES) {
            setSendError(`Attach up to ${MAX_FILES} files per message.`);
            return;
        }
        const tooBig = selected.find(f => f.size / 1024 / 1024 > MAX_FILE_MB);
        if (tooBig) {
            setSendError(`"${tooBig.name}" is over ${MAX_FILE_MB}MB — each file must be smaller than ${MAX_FILE_MB}MB.`);
            return;
        }
        const unsupported = selected.find(f => !/\.(png|jpe?g|pdf)$/i.test(f.name));
        if (unsupported) {
            setSendError(`"${unsupported.name}" is not supported — only PNG, JPG and PDF files are allowed.`);
            return;
        }
        setSendError('');
        setFiles(prev => [...prev, ...selected.map(f => ({
            fileObj: f,
            url: URL.createObjectURL(f),
            isPdf: /\.pdf$/i.test(f.name),
        }))]);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const removeFileAt = (index) => {
        const removed = files[index];
        if (removed?.url) URL.revokeObjectURL(removed.url);
        setFiles(prev => prev.filter((_, i) => i !== index));
        setSendError('');
    };

    const fetchThread = (silent = false) => {
        if (silent) setChecking(true); else setLoading(true);
        setLoadError('');
        dispatch(walletTdsClaimDetail({claimId}, (res) => {
            if (res?.result?._id) {
                setData(res.result);
                setLoadError('');
            } else {
                setLoadError(res?.message ?? res?.error ?? 'Could not load the conversation - please retry');
            }
            setLoading(false);
            setChecking(false);
        }));
    };

    useEffect(() => {
        fetchThread();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [claimId]);

    const comments = data?.comments || [];
    const isPending = data?.status === TDS_STATUS.PENDING && data?.isCancelled !== true;
    const statusMeta = getKeyName(TDS_STATUS_OPTIONS, data?.status ?? TDS_STATUS.PENDING);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({block: 'end'});
    }, [comments.length, loading]);

    const send = () => {
        if (sending) return;
        const text = message.trim();
        if (text.length < 2 && files.length === 0) {
            setSendError('Write a message or attach a file.');
            return;
        }
        setSending(true);
        setSendError('');
        const formData = new FormData();
        formData.append('claimId', String(claimId));
        if (text) formData.append('message', text);
        files.forEach(f => formData.append('tdsChat', f.fileObj));
        dispatch(walletTdsClaimComment(formData, (res) => {
            setSending(false);
            if (res?.result?._id) {
                const thread = res.result.comments || [];
                setMessage('');
                files.forEach(f => { if (f?.url) URL.revokeObjectURL(f.url); });
                setFiles([]);
                setData(prev => prev ? {...prev, comments: thread} : prev);
                onThread?.(claimId, thread);
            } else {
                setSendError(res?.message ?? res?.error ?? 'Could not send the message - please retry');
            }
        }));
    };

    const composer = (!loading && !loadError && data) ? (
        isPending && canComment ? (
            <div className="u_p-10 u_bt-light">
                {sendError && <p className="u_font-12 u_fw-600 u_color-red u_mb-6">{sendError}</p>}
                {files.length > 0 && (
                    <div className="u_flex u_align-center u_flex-wrap u_mb-6">
                        {files.map((f, i) => (
                            <div key={`pf-${i}`} className="u_flex u_align-center u_b-light u_radius-4 u_p-6 u_mr-6 u_mb-4">
                                {f.isPdf
                                    ? <Icon.PDF size={14} fill={COLOR.u_red}/>
                                    : <img src={f.url} alt="" style={{height: '20px', width: '20px', objectFit: 'cover', borderRadius: '3px'}}/>}
                                <span className="u_font-12 u_color-title u_ml-4 u_one-line" style={{maxWidth: '120px'}}>{f.fileObj?.name}</span>
                                <span className="u_cp u_ml-6 u_flex" onClick={() => !sending && removeFileAt(i)}>
                                    <Icon.Close size={10} fill={COLOR.u_font}/>
                                </span>
                            </div>
                        ))}
                    </div>
                )}
                <div className="u_flex u_align-center u_gap-10">
                    <input type="file" hidden ref={fileInputRef} accept={FILE_ACCEPT} multiple
                        onClick={(e) => { e.target.value = ''; }}
                        onChange={(e) => handlePickFiles(e.target.files)}/>
                    <span className={`u_icon-rollover u_flex u_flex-shrink ${sending || files.length >= MAX_FILES ? '' : 'u_cp'}`}
                        onClick={() => { if (!sending && files.length < MAX_FILES) fileInputRef.current?.click(); }}>
                        <Icon.Attachment size={18} fill={files.length >= MAX_FILES ? COLOR.u_icon_bg : COLOR.u_blue}/>
                    </span>
                    <div className="u_flex-1">
                        <UInput textarea>
                            <textarea
                                className="u_textarea u_textarea-two-rows"
                                value={message}
                                maxLength={500}
                                onChange={(e) => { setMessage(e.target.value); setSendError(''); }}
                                placeholder="Reply to the client..."
                                autoComplete="off"
                                disabled={sending}
                            />
                        </UInput>
                    </div>
                    <UButton cn="u_maxw-100 u_ws-nowrap" variant="blue" title={sending ? 'Sending...' : 'Send'} disabled={sending} loading={sending} onClick={send}/>
                </div>
                <p className="u_font-12 u_color-font u_mt-4">PNG, JPG or PDF, up to 3 files (3MB each) per message. The client is emailed for every message and replies from their Billing &gt; TDS Claim page.</p>
            </div>
        ) : (
            <div className="u_p-10 u_bt-light">
                <p className="u_font-12 u_fw-600 u_color-font u_t-center">
                    {isPending
                        ? 'You have view-only access — messaging needs the approve or reject permission.'
                        : `This claim has been ${data.isCancelled ? 'cancelled' : (data.status === TDS_STATUS.PAID ? 'paid' : 'rejected')} — the conversation is closed (history stays visible).`}
                </p>
            </div>
        )
    ) : '';

    return (
        <UModal open onClose={() => { if (!sending) onClose(); }} position="right" maxWidth={560}
            header={<h4 className="u_flex u_align-center u_gap-10">Conversation
                {data && <UTags className="u_ib" color={data.isCancelled ? COLOR.u_font : statusMeta?.color} title={data.isCancelled ? 'Cancelled' : statusMeta?.label}/>}
                {data && <span className="u_font-12 u_fw-500 u_color-font">{numberWithComaToFixed(data.claimAmount ?? 0, data.currency || 'INR')} · {data.companyName || ''}</span>}
                {data && !loading && (
                    <span className="u_flex u_align-center u_cp u_ml-10" onClick={() => { if (!checking) fetchThread(true); }}>
                        <Icon.Reload size={13} fill={COLOR.u_blue}/>
                        <span className="u_font-12 u_fw-600 u_color-blue u_ml-4 u_ws-nowrap">{checking ? 'Checking...' : 'Check for new messages'}</span>
                    </span>
                )}
            </h4>}
            footer={composer}>
            <UCustomScrollBar>
                <div className="u_p-20 u_h-full">
                    {loading && <TSkeleton/>}
                    {!loading && loadError && (
                        <div className="u_bg-red-1 u_radius-4 u_p-10 u_flex u_align-center u_content-between">
                            <p className="u_font-12 u_fw-700 u_color-red u_mr-10">{loadError}</p>
                            <span className="u_font-12 u_fw-700 u_color-blue u_cp u_ws-nowrap" onClick={() => fetchThread()}>Retry</span>
                        </div>
                    )}
                    {!loading && !loadError && data && comments.length === 0 && (
                        <div className="u_flex u_direction-column u_align-center u_content-center u_h-full u_text-center">
                            <Icon.CommentFill size={34} fill={COLOR.u_icon_bg}/>
                            <p className="u_small-font u_fw-600 u_color-title u_mt-10">No messages yet</p>
                            <p className="u_font-12 u_color-font u_mt-4 u_maxw-320">
                                Ask the client for a clarification — they get an email for every message and can reply with files from their Billing &gt; TDS Claim page.
                            </p>
                        </div>
                    )}
                    {!loading && !loadError && comments.map((c, i) => {
                        const team = c?.byType === TDS_ACTOR.ADMIN;
                        const day = c?.at ? moment(c.at).format('DD MMM YYYY') : '';
                        const prevDay = (i > 0 && comments[i - 1]?.at) ? moment(comments[i - 1].at).format('DD MMM YYYY') : null;
                        return (
                            <React.Fragment key={`m-${i}`}>
                                {day && day !== prevDay && (
                                    <div className="u_flex u_align-center u_my-10">
                                        <div className="u_flex-1 u_bb-light"/>
                                        <span className="u_font-12 u_color-font u_mx-10 u_ws-nowrap">{day}</span>
                                        <div className="u_flex-1 u_bb-light"/>
                                    </div>
                                )}
                                <div className={`u_flex u_align-end u_mb-10 ${team ? 'u_content-end' : ''}`}>
                                    {!team && <div className="u_flex-shrink u_mr-6"><UAvatar name={c?.name || 'Client'} width={28}/></div>}
                                    <div className={`u_radius-8 u_p-10 u_maxw-380 ${team ? 'u_bg-blue-1' : 'u_bg-thead'}`}>
                                        <p className="u_font-12 u_fw-600 u_color-title">
                                            {c?.name || (team ? 'Superworks Team' : 'Client')}
                                            <span className="u_fw-500 u_color-font u_ml-6">{team ? 'Team' : 'Client'}</span>
                                            <span className="u_fw-500 u_color-font u_ml-6">{c?.at ? moment(c.at).format('hh:mm A') : ''}</span>
                                        </p>
                                        {c?.message && <p className="u_font-12 u_color-title u_mt-2 u_ws-pre-line">{c.message}</p>}
                                        {(c?.attachments || []).length > 0 && (
                                            <div className="u_mt-6">
                                                <AttachmentThumbs attachments={(c.attachments || []).map(withCdnUrl)}/>
                                            </div>
                                        )}
                                    </div>
                                    {team && <div className="u_flex-shrink u_ml-6"><UAvatar name={c?.name || 'Superworks Team'} width={28}/></div>}
                                </div>
                            </React.Fragment>
                        );
                    })}
                    <div ref={bottomRef}/>
                </div>
            </UCustomScrollBar>
        </UModal>
    );
};

export default ChatModal;
