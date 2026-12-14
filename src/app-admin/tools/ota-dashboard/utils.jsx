import React, {useEffect, useState} from 'react';
import {OTA_BTN_VARIANTS, OTA_CHANNEL_LABEL, OTA_FILTERS, OTA_LIMITS, OTA_PLATFORM_LABEL, OTA_REGEX, OTA_STATUS} from "../../../common/constant";
import {otaService} from "../../../store/service";

export const Btn = ({variant = 'white', pill, small, icon, className = '', disabled, onClick, children, ...rest}) => (
    <span
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        className={`u_inline-flex u_align-center u_ws-nowrap u_fw-500 ${small ? 'u_font-12 u_px-10 u_py-2' : 'u_font-14 u_px-15 u_py-8'} ${pill ? 'u_border-radius-12' : 'u_radius-8'} ${OTA_BTN_VARIANTS[variant]} ${disabled ? 'u_disabled' : 'u_cp'} ${className}`}
        onClick={disabled ? undefined : onClick}
        onKeyDown={(e) => {
            if (disabled || (e.key !== 'Enter' && e.key !== ' ')) return;
            e.preventDefault();
            onClick?.(e);
        }}
        {...rest}
    >
        {icon && <span className="u_lh-0 u_mr-5">{icon}</span>}
        <span>{children}</span>
    </span>
);

const FULL_ACCESS = {read: true, update: true, delete: true};
export const useOtaAccess = () => FULL_ACCESS;

const ENVIRONMENT = window.location.href.includes('.superworks.net') ? 'staging' : window.location.href.includes('.superworks.app') ? 'beta' : window.location.href.includes('.superworks.com') ? 'production' : 'local';
export const ENV_CHANNEL = ENVIRONMENT === 'production' ? 'production' : 'staging';
export const CHANNELS = [ENV_CHANNEL];
export const MAX_NOTES = OTA_LIMITS.notes;
export const MAX_NOTE_LENGTH = OTA_LIMITS.noteLength;

export const CHANNEL_LABEL = OTA_CHANNEL_LABEL;
export const PLATFORM_LABEL = OTA_PLATFORM_LABEL;

export const STATUS = OTA_STATUS;

export const FILTERS = OTA_FILTERS;

export const otaRequest = (method, payload = {}) => otaService[method](payload).then(res => {
    if (res?.statusCode === 200) return res?.data;
    throw new Error(res?.message || res?.error || 'Request failed');
});

export const toSemver = (version = '') => {
    const parts = String(version).trim().split('.');
    while (parts.length < 3) parts.push('0');
    return parts.slice(0, 3).join('.');
};

export const compareSemver = (a, b) => {
    const pa = toSemver(a).split('.').map(Number);
    const pb = toSemver(b).split('.').map(Number);
    for (let i = 0; i < 3; i += 1) {
        if (pa[i] !== pb[i]) return pa[i] - pb[i];
    }
    return 0;
};

export const isVersion = (value = '') => OTA_REGEX.version.test(String(value).trim());

export const fileAppName = (app) => (app?.prefix || '').slice((app?.prefix || '').lastIndexOf('/') + 1);

export const configPath = (app, channel, platform, appVersion) =>
    `${channel}/${platform}/${toSemver(appVersion)}/${fileAppName(app)}-ota-config.json`;

export const defaultAppVersion = (app, platform) => app?.appVersions?.[platform]?.[0] || '1.0.0';

export const formatBytes = (bytes) => {
    if (bytes === undefined || bytes === null || Number.isNaN(Number(bytes))) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const shortHash = (hash = '') => hash.length > 16 ? `${hash.slice(0, 12)}…${hash.slice(-4)}` : hash;

export const summarize = (history, appVersion) => {
    const binary = toSemver(appVersion);
    const versions = Object.keys(history || {}).filter(v => v !== binary).sort((a, b) => compareSemver(b, a));
    return {
        live: versions.find(v => history[v]?.enabled),
        total: versions.length,
        disabled: versions.filter(v => !history[v]?.enabled).length,
    };
};

export const buildReleases = (history, files, appVersion) => {
    const binary = toSemver(appVersion);
    const versions = Object.keys(history || {}).sort((a, b) => compareSemver(b, a));
    const active = versions.find(v => v !== binary && history[v]?.enabled);

    return versions.map((version) => {
        const entry = history[version] || {};
        const status = version === binary ? 'binary' : !entry.enabled ? 'disabled' : version === active ? 'active' : 'previous';
        const previous = versions.slice(versions.indexOf(version) + 1).find(older => older !== binary && history[older]?.packageHash);
        const diffUrl = previous ? entry.diffPackages?.[history[previous].packageHash] : undefined;
        const full = files?.[entry.downloadUrl] || {};
        const patch = files?.[entry.binaryPatchDownloadUrl] || {};
        const diff = files?.[diffUrl] || {};
        return {
            ...entry,
            version,
            status,
            size: full.size,
            uploadedAt: full.modified,
            patchSize: patch.size,
            diffSize: diff.size,
            diffFrom: diff.size !== undefined ? previous : undefined,
        };
    });
};

export const downloadSize = (release) => release?.diffSize ?? release?.patchSize ?? release?.size;

const CONFIG_KEY = OTA_REGEX.configKey;

export const publishedFromTree = (files = []) => {
    const published = {};
    files.forEach((file) => {
        const match = CONFIG_KEY.exec(file?.key || '');
        if (match) (published[`${match[1]}/${match[2]}`] = published[`${match[1]}/${match[2]}`] || []).push({version: match[3], updatedAt: file.modified});
    });
    Object.values(published).forEach(list => list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '') || compareSemver(b.version, a.version)));
    return published;
};

export const publishedFor = (published, channel, platform) => published?.[`${channel}/${platform}`] || [];

export const latestChannel = (published, platform) => {
    let best = ENV_CHANNEL;
    let bestAt = '';
    CHANNELS.forEach((channel) => {
        const at = publishedFor(published, channel, platform)[0]?.updatedAt || '';
        if (at > bestAt) {
            best = channel;
            bestAt = at;
        }
    });
    return best;
};

export const latestVersion = (app, published, channel, platform) =>
    publishedFor(published, channel, platform)[0]?.version || defaultAppVersion(app, platform);

export const useOtaApps = (nonce = 0) => {
    const [state, setState] = useState({apps: undefined, error: ''});
    useEffect(() => {
        let cancelled = false;
        otaRequest('apps')
            .then(data => !cancelled && setState({apps: data?.apps || [], error: ''}))
            .catch(e => !cancelled && setState({apps: [], error: e?.message}));
        return () => {
            cancelled = true;
        };
    }, [nonce]);
    return state;
};

const treeCache = new Map();

export const loadTree = (appId, fresh = false) => {
    if (fresh) treeCache.delete(appId);
    if (!treeCache.has(appId)) {
        const pending = otaRequest('tree', {appId}).catch((e) => {
            treeCache.delete(appId);
            throw e;
        });
        treeCache.set(appId, pending);
    }
    return treeCache.get(appId);
};

export const usePublished = (appId, nonce = 0) => {
    const [published, setPublished] = useState(undefined);
    useEffect(() => {
        if (!appId) return undefined;
        let cancelled = false;
        setPublished(undefined);
        loadTree(appId, nonce > 0)
            .then(data => !cancelled && setPublished(publishedFromTree(data?.files)))
            .catch(() => !cancelled && setPublished(null));
        return () => {
            cancelled = true;
        };
    }, [appId, nonce]);
    return published;
};
