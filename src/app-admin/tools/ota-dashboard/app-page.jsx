import React, {useEffect, useState} from 'react';
import {Redirect, useHistory, useLocation, useParams} from "react-router-dom";
import * as Icon from 'ubs-icons';
import UPopup from "ubs-framework/v2/UPopup";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import {FilterSelect} from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import useWindowSize from "ubs-framework/v2/hooks/useWindowSize";
import {setDate} from "ubs-framework/v2/common/function";
import Header from "../../../common/components/header";
import {COLOR, OTA_DATE_FORMAT as DATE_FORMAT} from "../../../common/constant";
import Releases from "./releases";
import {ConfigModal, StoreUpdateModal} from "./modals";
import {Btn, CHANNEL_LABEL, CHANNELS, FILTERS, PLATFORM_LABEL, buildReleases, configPath, downloadSize, latestChannel, latestVersion, otaRequest, publishedFor, toSemver, useOtaAccess, useOtaApps, usePublished, formatBytes} from "./utils";

const Select = ({label, options, value, onChange, className, clearTo}) => (
    <div className={className}>
        <FilterSelect params={{
            options,
            value: options.find(option => option.value === value) || null,
            onChange: e => (e?.value ? onChange(e.value) : clearTo && onChange(clearTo)),
            placeholder: label,
            isClearable: !!clearTo && value !== clearTo,
        }} type="type"/>
    </div>
);

const Summary = ({label, children}) => (
    <span className="u_font-14 u_fw-500 u_color-font u_ws-nowrap">
        {label}: <span className="u_color-title">{children}</span>
    </span>
);

const AppPage = () => {
    const {appId} = useParams();
    const history = useHistory();
    const location = useLocation();
    const access = useOtaAccess();

    const [appsNonce] = useState(0);
    const {apps} = useOtaApps(appsNonce);
    const app = apps?.find(candidate => candidate.id === appId);

    const params = new URLSearchParams(location.search);
    const platformParam = params.get('platform');
    const platform = app?.platforms?.includes(platformParam) ? platformParam : (app?.platforms?.[0] || 'android');

    const [versionsNonce, setVersionsNonce] = useState(0);
    const published = usePublished(app?.id, versionsNonce);

    const channelParam = params.get('channel');
    const channel = CHANNELS.includes(channelParam) ? channelParam : latestChannel(published, platform);
    const publishedHere = publishedFor(published, channel, platform);
    const versionParam = params.get('version');
    const versionReady = (versionParam !== null && channelParam !== null) || published !== undefined;
    const appVersion = toSemver(versionParam || (app ? latestVersion(app, published, channel, platform) : '1.0.0'));

    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const width = useWindowSize();
    const isMobile = width < 768;
    const field = isMobile ? 'u_flex-1 u_minw-150' : 'u_minw-160';

    const [modal, setModal] = useState(null);
    const [nonce, setNonce] = useState(0);
    const [state, setState] = useState({loading: true});

    const loadedAppId = app?.id;
    useEffect(() => {
        if (!loadedAppId || !versionReady) return undefined;
        let cancelled = false;
        setState(previous => ({...previous, loading: true, error: ''}));
        otaRequest('config', {appId: loadedAppId, channel, platform, appVersion, withFiles: true})
            .then(data => !cancelled && setState({
                loading: false,
                url: data?.url,
                history: data?.history || null,
                releases: data?.history ? buildReleases(data.history, data?.files, appVersion) : [],
            }))
            .catch(e => !cancelled && setState({loading: false, error: e?.message}));
        return () => {
            cancelled = true;
        };
    }, [loadedAppId, channel, platform, appVersion, versionReady, nonce]);

    const [storeUpdate, setStoreUpdate] = useState(undefined);
    useEffect(() => {
        if (!loadedAppId) return undefined;
        let cancelled = false;
        setStoreUpdate(undefined);
        otaRequest('appUpdate', {appId: loadedAppId, channel, platform})
            .then(data => !cancelled && setStoreUpdate(data?.config || null))
            .catch(() => !cancelled && setStoreUpdate(null));
        return () => {
            cancelled = true;
        };
    }, [loadedAppId, channel, platform, nonce]);

    if (apps && !app) return <Redirect to="/tools/ota-dashboard"/>;

    const select = (next) => {
        const merged = new URLSearchParams(location.search);
        Object.entries(next).forEach(([name, value]) => merged.set(name, value));
        history.push(`${location.pathname}?${merged}`);
    };

    const versionOn = (nextChannel, nextPlatform) => publishedFor(published, nextChannel, nextPlatform).some(item => item.version === appVersion)
        ? appVersion : latestVersion(app, published, nextChannel, nextPlatform);

    const reload = () => {
        setVersionsNonce(value => value + 1);
        setNonce(value => value + 1);
    };

    const releases = state.releases || [];
    const otaReleases = releases.filter(release => release.status !== 'binary');
    const live = releases.find(release => release.status === 'active');
    const newest = otaReleases.reduce((latest, release) => (release.uploadedAt && (!latest?.uploadedAt || release.uploadedAt > latest.uploadedAt) ? release : latest), undefined);
    const relativePath = app ? configPath(app, channel, platform, appVersion) : '';
    const latestPublished = publishedHere[0]?.version;
    const versionOptions = [...new Set([appVersion, ...publishedHere.map(item => item.version), ...(app?.appVersions?.[platform] || [])])]
        .map(version => ({value: version, label: version === latestPublished ? `${version} (latest)` : version}));
    const loaded = state.history !== undefined;

    return (
        <React.Fragment>
            <Header text={"OTA Dashboard"} button history="/tools/ota-dashboard"/>
            <div className="u_layout-list">
                <div className="u_header-filters u_flex-wrap u_gap-10">
                    <div className="u_flex-1 u_minw-150">
                        <p className="u_font-18 u_fw-500 u_color-title">{app?.name || 'Loading…'}</p>
                        {!isMobile && <p className="u_font-12 u_fw-500 u_color-font u_one-line">{relativePath}</p>}
                    </div>
                    <div className="u_flex u_align-center u_gap-10">
                        <UPopup params={{className: "u_tooltip"}} desc={<span>Refresh</span>}>
                            <div className={`u_flex u_align-center u_content-center u_p-5 u_lh-0 u_b-light u_radius-3 u_bg-white u_cp u_hover_bg ${state.loading ? 'u_disabled' : ''}`} onClick={reload}>
                                <Icon.Reload size={18} fill={COLOR.u_icon_bg}/>
                            </div>
                        </UPopup>
                        {app && access?.update && (
                            <Btn className="u_h-30 u_radius-3" icon={<Icon.Mobile size={14} fill={COLOR.u_icon_bg}/>} onClick={() => setModal('store-update')}>
                                {isMobile ? 'Update' : 'Force update'}
                            </Btn>
                        )}
                    </div>
                </div>

                {!app ? <div className="u_p-20"><table className="u_w-full"><tbody><TSkeleton col={4}/></tbody></table></div> : (
                    <React.Fragment>
                        <div className="u_flex u_align-center u_flex-wrap u_gap-10 u_px-20 u_py-10 u_bb-light">
                            {app.platforms?.length > 1 && (
                                <Select label="Platform" className={field} value={platform}
                                        options={app.platforms.map(option => ({value: option, label: PLATFORM_LABEL[option]}))}
                                        onChange={option => select({platform: option, version: versionOn(channel, option)})}/>
                            )}
                            <Select label="Store build" className={field} value={appVersion} options={versionOptions}
                                    onChange={version => select({version: toSemver(version)})}/>
                            <Select label="All releases" className={field} value={filter} options={FILTERS} onChange={setFilter} clearTo="all"/>
                            <div className={isMobile ? 'u_w-full' : 'u_ml-auto'}>
                                <UFilterSearch search={query} placeholder="Search version or notes" onSearch={e => setQuery(e || '')}/>
                            </div>
                        </div>

                        <div className="u_flex u_align-center u_flex-wrap u_gap-20 u_px-20 u_py-10 u_bb-light">
                            <Summary label="Live OTA">{live ? live.version : 'None (store build runs)'}</Summary>
                            <Summary label="Releases">{loaded ? otaReleases.length : '-'}</Summary>
                            <Summary label="Disabled">{loaded ? otaReleases.filter(release => release.status === 'disabled').length : '-'}</Summary>
                            <Summary label="Last upload">
                                {newest?.uploadedAt ? `${setDate(newest.uploadedAt, DATE_FORMAT)} · v${newest.version}${downloadSize(newest) !== undefined ? ` · ${formatBytes(downloadSize(newest))}` : ''}` : '-'}
                            </Summary>
                            <Summary label="Store update">
                                {storeUpdate === undefined ? '…' : !storeUpdate
                                    ? 'Not set'
                                    : storeUpdate.enabled === false
                                        ? 'Removed'
                                        : `${storeUpdate.latestVersion} · ${storeUpdate.force === false ? 'optional' : 'force'}`}
                            </Summary>
                        </div>

                        {state.error && (
                            <div className="u_flex u_align-center u_content-between u_flex-wrap u_gap-10 u_px-20 u_py-10 u_bb-light u_bg-red-1">
                                <div>
                                    <p className="u_font-14 u_fw-500 u_color-red">Could not load this view.</p>
                                    <p className="u_font-12 u_fw-500 u_color-font">{state.error}</p>
                                </div>
                                <Btn onClick={reload}>Retry</Btn>
                            </div>
                        )}

                        {state.loading && !loaded && <div className="u_p-20"><table className="u_w-full"><tbody><TSkeleton col={8}/></tbody></table></div>}

                        {state.history === null && (
                            <div className="u_p-20">
                                <UNoDataFound image="/images/no-data-found.svg" message={`Nothing published for store build ${appVersion} on ${CHANNEL_LABEL[channel]} · ${PLATFORM_LABEL[platform]}`}/>
                            </div>
                        )}

                        {state.history && (
                            <Releases releases={releases} target={{app, channel, platform, appVersion}} access={access}
                                      query={query} filter={filter} onReload={reload}/>
                        )}
                    </React.Fragment>
                )}
            </div>

            {modal === 'config' && <ConfigModal url={state.url || ''} history={state.history} appVersion={appVersion} onClose={() => setModal(null)}/>}
            {modal === 'store-update' && (
                <StoreUpdateModal app={app} channel={channel} platform={platform}
                                  channelLabel={CHANNEL_LABEL[channel]} platformLabel={PLATFORM_LABEL[platform]}
                                  onClose={() => setModal(null)} onSaved={config => setStoreUpdate(config)}/>
            )}
        </React.Fragment>
    );
};

export default AppPage;
