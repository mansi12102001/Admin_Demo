import React, {useEffect, useState} from 'react';
import {useHistory} from "react-router-dom";
import * as Icon from 'ubs-icons';
import UIcon from "ubs-framework/v2/UIcon";
import UPopup from "ubs-framework/v2/UPopup";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import useWindowSize from "ubs-framework/v2/hooks/useWindowSize";
import Header from "../../../common/components/header";
import {COLOR} from "../../../common/constant";
import {Btn, CHANNEL_LABEL, CHANNELS, PLATFORM_LABEL, latestVersion, otaRequest, summarize, useOtaApps, usePublished} from "./utils";

const PlatformIcon = ({platform, color}) => platform === 'ios'
    ? <Icon.Apple size={20} fill={color}/>
    : <Icon.Android size={20} fill={color}/>;

const ChannelCell = ({app, channel, platform, published, col}) => {
    const history = useHistory();
    const appVersion = latestVersion(app, published, channel, platform);
    const [state, setState] = useState({loading: true});

    useEffect(() => {
        let cancelled = false;
        setState({loading: true});
        otaRequest('config', {appId: app.id, channel, platform, appVersion})
            .then(data => !cancelled && setState({summary: data?.history ? summarize(data.history, appVersion) : null}))
            .catch(() => !cancelled && setState({error: true}));
        return () => {
            cancelled = true;
        };
    }, [app.id, channel, platform, appVersion]);

    const {summary} = state;
    const color = channel === 'production' ? COLOR.u_red : COLOR.u_blue;
    const open = () => history.push(`/tools/ota-dashboard/${app.id}?${new URLSearchParams({platform, channel, version: appVersion})}`);
    const value = state.loading ? 'Loading…'
        : state.error ? 'Could not read S3'
            : summary?.live ? `OTA ${summary.live}`
                : summary ? 'No OTA live' : 'Nothing published';

    return (
        <div className={`${col} u_mb-20`}>
            <div className="u_details-inner u_cp u_h-full" onClick={open}>
                <div className="u_flex">
                    <UIcon color={color} thumb={48} icon={<PlatformIcon platform={platform} color={color}/>}/>
                    <div className="u_pl-15 u_w-calc-65">
                        <p className="u_font-16 u_fw-500 u_color-title u_one-line">{value}</p>
                        <span className="u_font-14 u_fw-500 u_color-font">{CHANNEL_LABEL[channel]} · {PLATFORM_LABEL[platform]}</span>
                    </div>
                </div>
                <ul className="u_details-text">
                    <li>Store build: <span>{appVersion}</span></li>
                    <li>OTAs: <span>{summary ? summary.total : '-'}</span></li>
                    <li>Disabled: <span>{summary ? summary.disabled : '-'}</span></li>
                </ul>
            </div>
        </div>
    );
};

const AppPanel = ({app, nonce}) => {
    const history = useHistory();
    const published = usePublished(app.id, nonce);
    const width = useWindowSize();
    const col = width < 768 ? 'u_col-12' : width < 1200 ? 'u_col-6' : 'u_col-3';

    return (
        <div className="u_mb-10">
            <div className="u_flex u_align-center u_flex-wrap u_gap-10 u_mb-15">
                <UIcon color={COLOR.u_orange} thumb={48} icon={<Icon.Mobile size={20} fill={COLOR.u_orange}/>}/>
                <div className="u_pl-15 u_flex-1">
                    <p className="u_font-16 u_fw-500 u_color-title">{app.name}</p>
                    <span className="u_font-14 u_fw-500 u_color-font">{app.prefix}/</span>
                </div>
                <Btn onClick={() => history.push(`/tools/ota-dashboard/${app.id}`)}>Open</Btn>
            </div>
            {published === undefined ? <table className="u_w-full"><tbody><TSkeleton col={4}/></tbody></table> : (
                <div className="u_details u_row">
                    {[...CHANNELS].reverse().flatMap(channel => (app.platforms || []).map(platform => (
                        <ChannelCell key={`${channel}-${platform}`} app={app} channel={channel} platform={platform} published={published} col={col}/>
                    )))}
                </div>
            )}
        </div>
    );
};

const OtaDashboard = () => {
    const [nonce, setNonce] = useState(0);
    const {apps, error} = useOtaApps(nonce);

    return (
        <React.Fragment>
            <Header text={"OTA Dashboard"}/>
            <div className="u_layout-storage">
                <div className="u_header-filters u_flex-wrap u_gap-10">
                    <p className="u_font-18 u_fw-500 u_color-title">All Applications</p>
                    <UPopup params={{className: "u_tooltip"}} desc={<span>Refresh</span>}>
                        <div className="u_refresh-btn u_cp u_rollover" onClick={() => setNonce(value => value + 1)}>
                            <Icon.Reload size={18} fill={COLOR.u_icon_bg}/>
                        </div>
                    </UPopup>
                </div>
                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_p-20 u_overflow-x-hidden">
                            {apps === undefined && <table className="u_w-full"><tbody><TSkeleton col={4}/></tbody></table>}
                            {apps?.map(app => <AppPanel key={`${app.id}-${nonce}`} app={app} nonce={nonce}/>)}
                            {apps?.length === 0 && (
                                <UNoDataFound image="/images/no-data-found.svg"
                                              message={error ? `Could not load OTA apps: ${error}` : 'No OTA apps configured'}/>
                            )}
                        </div>
                    </UCustomScrollBar>
                </div>
            </div>
        </React.Fragment>
    );
};

export default OtaDashboard;
