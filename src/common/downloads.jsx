import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as Icon from 'ubs-icons';
import UPopup from "ubs-framework/v2/UPopup";
import UBadge from "ubs-framework/v2/UBadge";
import UDownloadPopupList from "ubs-framework/v2/UDownloadPopupList";
import { COLOR } from "./constant";
import { organizationService } from "../store/service";

export const DOWNLOAD_LIST_EVENT = 'admin|exports|logs|list';
const POLL_MS = 5000;
const MAX_RETRY_MS = 60000;
const STATUS = { PENDING: 1, SUCCESS: 3 };
const COUNT_KEY = 'download_count';
const ACTIVITY_COOKIE = 'download_activity';

const listeners = new Set();
let pollTimer = null;
let lastPayload = { limit: 20, currentPage: 1 };
let retryMs = POLL_MS;
let hasList = false;
let hasPending = false;
let panelOpen = false;

const emit = (res) => [...listeners].forEach(fn => { try { fn(res); } catch (e) { } });

const stopPolling = () => {
    if (pollTimer) clearTimeout(pollTimer);
    pollTimer = null;
};

const schedule = (ms) => {
    stopPolling();
    pollTimer = setTimeout(() => { pollTimer = null; sendAdminDownloadEvent(DOWNLOAD_LIST_EVENT, lastPayload); }, ms);
};

function onFailure(res) {
    if (res?.statusCode === 401 || res === 'Unauthorized') return stopPolling();
    if (!hasList || hasPending) {
        retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
        schedule(retryMs);
    }
}

export function sendAdminDownloadEvent(event, payload) {
    if (event !== DOWNLOAD_LIST_EVENT) return;
    lastPayload = { limit: payload?.limit || 20, currentPage: payload?.currentPage || 1 };
    organizationService.exportLogsList(lastPayload).then((res) => {
        if (res?.statusCode !== 200) return onFailure(res);
        hasList = true;
        retryMs = POLL_MS;
        const rows = Array.isArray(res.result) ? res.result : [];
        hasPending = rows.some(r => r.status === STATUS.PENDING);
        emit({ event, data: { result: rows, totalRecords: res.totalRecords } });
        if (hasPending && !panelOpen) schedule(POLL_MS);
        else stopPolling();
    }, onFailure);
}

function setPanelOpen(open) {
    panelOpen = open;
    if (open) stopPolling();
    else if (hasPending) schedule(POLL_MS);
}

function resetPolling() {
    stopPolling();
    panelOpen = false;
    hasPending = false;
    hasList = false;
    retryMs = POLL_MS;
}

export function useAdminDownloadEvents(callback) {
    const latest = useRef(callback);
    latest.current = callback;
    const handler = useRef((res) => latest.current && latest.current(res)).current;
    return { on: () => listeners.add(handler), off: () => listeners.delete(handler) };
}

export const notifyDownloadStarted = () => emit({ event: 'admin|exports|started', data: { message: 'Export started' } });

const hasActivityCookie = () => !!document.cookie.split('; ').find(row => row.startsWith(`${ACTIVITY_COOKIE}=`));
const readCount = () => { try { return parseInt(localStorage.getItem(COUNT_KEY), 10) || 0; } catch (e) { return 0; } };

const DownloadsContext = createContext(null);

export const useDownloads = () => useContext(DownloadsContext);

export function DownloadsProvider({ userId, children }) {
    const [openDownloadPopup, setOpenDownloadPopup] = useState(false);
    const [downloadCount, setDownloadCount] = useState(readCount);
    const [showDownloadIcon, setShowDownloadIcon] = useState(hasActivityCookie);

    const openList = useCallback(() => {
        setOpenDownloadPopup(true);
        setDownloadCount(0);
        try { localStorage.removeItem(COUNT_KEY); } catch (e) { }
        sendAdminDownloadEvent(DOWNLOAD_LIST_EVENT, { limit: 20, currentPage: 1 });
    }, []);

    useEffect(() => { setPanelOpen(openDownloadPopup); }, [openDownloadPopup]);
    useEffect(() => resetPolling, []);

    const value = useMemo(() => ({ showDownloadIcon, downloadCount, openList }), [showDownloadIcon, downloadCount, openList]);

    return (
        <DownloadsContext.Provider value={value}>
            {children}
            <UDownloadPopupList
                openDownloadPopup={openDownloadPopup}
                setOpenDownloadPopup={setOpenDownloadPopup}
                setShowDownloadIcon={setShowDownloadIcon}
                setDownloadCount={setDownloadCount}
                downloadCount={downloadCount}
                useSocket={useAdminDownloadEvents}
                sendData={sendAdminDownloadEvent}
                apiEvent={DOWNLOAD_LIST_EVENT}
                userId={userId}
            />
        </DownloadsContext.Provider>
    );
}

export function DownloadIcon() {
    const downloads = useDownloads();
    if (!downloads) return null;
    return (
        <div className="u_pl-15 u_relative u_flex-shrink">
            <div className="u_relative" onClick={downloads.openList}>
                {downloads.downloadCount !== 0 && <div className="u_notification-badge"><UBadge count={downloads.downloadCount >= 100 ? '99+' : downloads.downloadCount} /></div>}
                <UPopup params={{ className: "u_tooltip" }} desc={<span>Recent downloads</span>}>
                    <span className="u_flex u_cp"><Icon.FileDown color={COLOR.u_icon_bg} size={20} /></span>
                </UPopup>
            </div>
        </div>
    );
}
