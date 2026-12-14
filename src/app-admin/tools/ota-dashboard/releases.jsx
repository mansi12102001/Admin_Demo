import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as Icon from 'ubs-icons';
import UPopup from "ubs-framework/v2/UPopup";
import UTags from "ubs-framework/v2/UTags";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import UToggleSwitch from "ubs-framework/v2/UToggleSwitch";
import {setDate} from "ubs-framework/v2/common/function";
import * as UTable from "ubs-framework/v2/common/UTable";
import ConfirmationModal from "../../../common/components/UPopup/ConfirmationModal";
import {COLOR, OTA_BULK_LABELS as BULK_LABELS, OTA_DATE_FORMAT as DATE_FORMAT} from "../../../common/constant";
import {Btn, STATUS, downloadSize, otaRequest, formatBytes} from "./utils";
import {NotesModal} from "./modals";

const sizeBreakdown = (release) => [
    release.diffSize !== undefined ? `Phones on OTA ${release.diffFrom}: ${formatBytes(release.diffSize)} (asset diff)` : '',
    release.patchSize !== undefined ? `Phones on the store build or an older OTA: ${formatBytes(release.patchSize)} (patch)` : '',
    release.size !== undefined ? `Fallback for every phone: ${formatBytes(release.size)} (full zip)` : '',
].filter(Boolean);

const StatusTag = ({status}) => (
    <UPopup params={{className: "u_tooltip"}} desc={<span>{STATUS[status]?.hint}</span>}>
        <span className="u_ib"><UTags title={STATUS[status]?.label} color={STATUS[status]?.color}/></span>
    </UPopup>
);

export const RowMenu = ({items, trigger}) => {
    const ref = useRef(null);
    return (
        <UPopup
            params={{position: 'bottom right', on: ['click'], ref}}
            desc={<div className="u_popover u_minw-230">
                <ul className="u_more-member-popover">
                    {items.map(item => (
                        <li key={item.label} className={`u_flex u_align-center ${item.disabled ? 'u_disabled' : 'u_hover_bg u_cp'}`}
                            onClick={() => {
                                if (item.disabled) return;
                                ref.current?.close?.();
                                item.onSelect();
                            }}>
                            {item.icon}
                            <p className={`u_ml-10 u_flex-1 u_text-left ${item.danger ? 'u_color-red' : ''}`}>{item.label}</p>
                        </li>
                    ))}
                </ul>
            </div>}
        >
            {trigger || <span className="u_more-menu-icon u_cp u_flex u_content-end"><Icon.VerticalMenu size={18} fill={COLOR.u_icon_bg}/></span>}
        </UPopup>
    );
};

const Releases = ({releases, target, access, query = '', filter = 'all', onReload}) => {
    const canUpdate = !!access?.update;
    const canDelete = !!access?.delete;
    const canSelect = canUpdate || canDelete;

    const [busy, setBusy] = useState('');
    const [error, setError] = useState('');
    const [editing, setEditing] = useState(undefined);
    const [confirm, setConfirm] = useState(undefined);
    const [selected, setSelected] = useState([]);

    useEffect(() => {
        setSelected(previous => previous.filter(version => releases.some(release => release.version === version)));
    }, [releases]);

    const releaseTarget = version => ({appId: target.app.id, channel: target.channel, platform: target.platform, appVersion: target.appVersion, version});
    const where = `${target.app.name} · ${target.channel} · ${target.platform} · app ${target.appVersion}`;
    const isProduction = target.channel === 'production';

    const shown = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return releases.filter((release) => {
            if (filter === 'mandatory' && !(release.mandatory && release.status !== 'binary')) return false;
            if (filter === 'with-notes' && !release.releaseNotes?.length) return false;
            if (!['all', 'mandatory', 'with-notes'].includes(filter) && release.status !== filter) return false;
            if (!needle) return true;
            return [release.version, release.packageHash, ...(release.releaseNotes || [])].some(text => text?.toLowerCase().includes(needle));
        });
    }, [releases, query, filter]);

    const run = async (key, jobs) => {
        setConfirm(undefined);
        setBusy(key);
        setError('');
        const failed = [];
        for (const job of jobs) {
            try {
                await job.call();
            } catch (e) {
                failed.push(jobs.length > 1 ? `${job.version}: ${e?.message}` : e?.message);
            }
        }
        setBusy('');
        if (failed.length) setError(failed.join(' · '));
        setSelected([]);
        onReload();
        return failed.length === 0;
    };

    const changeJob = (release, field, value) => ({
        version: release.version,
        call: () => otaRequest('updateRelease', {...releaseTarget(release.version), field, value}),
    });
    const deleteJob = release => ({version: release.version, call: () => otaRequest('deleteRelease', releaseTarget(release.version))});

    const ask = ({title, description, button, onConfirm}) => setConfirm({title, description, button, onConfirm});

    const change = (release, field, value) => {
        const what = field === 'enabled'
            ? value
                ? `Enable ${release.version}? Phones on app ${target.appVersion} will install it.`
                : `Disable ${release.version}? Phones move back to the previous enabled release (or the store build bundle).`
            : value
                ? `Make ${release.version} mandatory? It installs without asking.`
                : `Make ${release.version} optional? Users can choose "Later".`;
        ask({
            title: field === 'enabled' ? (value ? 'Enable release' : 'Disable release') : (value ? 'Make mandatory' : 'Make optional'),
            description: what,
            button: 'Confirm',
            onConfirm: () => run(`${release.version}:${field}`, [changeJob(release, field, value)]),
        });
    };

    const remove = release => ask({
        title: 'Delete release',
        description: `Delete OTA ${release.version}? This removes it from the config file and deletes its zips (full, patch, diffs) from S3. It cannot be undone; the version number is never published again.`,
        button: 'Delete',
        onConfirm: () => run(`${release.version}:delete`, [deleteJob(release)]),
    });

    const saveNotes = (release, notes) => run(`${release.version}:releaseNotes`, [changeJob(release, 'releaseNotes', notes)])
        .then(ok => ok && setEditing(undefined));

    const openNotes = (release) => {
        setError('');
        setEditing(release);
    };

    const menuFor = (release) => {
        const icon = (Svg, fill = COLOR.u_icon_bg) => <Svg size={14} fill={fill}/>;
        const items = [];
        if (canUpdate) {
            items.push(
                {label: release.mandatory ? 'Make optional' : 'Make mandatory', icon: icon(Icon.Checked), onSelect: () => change(release, 'mandatory', !release.mandatory)},
                {label: release.releaseNotes?.length ? 'Edit notes' : 'Add notes', icon: icon(Icon.Edit), onSelect: () => openNotes(release)},
            );
        }
        if (canDelete) {
            items.push(release.enabled
                ? {label: 'Delete (disable it first)', icon: icon(Icon.Delete), disabled: true, onSelect: () => undefined}
                : {label: 'Delete release', icon: icon(Icon.Delete, COLOR.u_red), danger: true, onSelect: () => remove(release)});
        }
        return items;
    };

    const picked = releases.filter(release => selected.includes(release.version) && release.status !== 'binary');
    const selectable = shown.filter(release => release.status !== 'binary');
    const allShownPicked = selectable.length > 0 && selectable.every(release => selected.includes(release.version));

    const toggle = version => setSelected(previous => previous.includes(version) ? previous.filter(v => v !== version) : [...previous, version]);
    const toggleAllShown = () => setSelected(previous => allShownPicked
        ? previous.filter(version => !selectable.some(release => release.version === version))
        : [...new Set([...previous, ...selectable.map(release => release.version)])]);

    const affected = action => picked.filter(release =>
        action === 'disable' ? release.enabled
            : action === 'enable' ? !release.enabled
                : action === 'mandatory' ? !release.mandatory
                    : action === 'optional' ? release.mandatory
                        : !release.enabled);

    const bulk = (action) => {
        const targets = affected(action);
        if (!targets.length) return;
        const jobs = targets.map(release => action === 'delete' ? deleteJob(release)
            : action === 'disable' || action === 'enable' ? changeJob(release, 'enabled', action === 'enable')
                : changeJob(release, 'mandatory', action === 'mandatory'));
        ask({
            title: `${BULK_LABELS[action]} ${targets.length} release(s)`,
            description: `${BULK_LABELS[action]} ${targets.map(release => release.version).join(', ')}?${action === 'delete' ? ' Deletes their zips from S3 too. It cannot be undone.' : ''}`,
            button: 'Confirm',
            onConfirm: () => run(`bulk:${action}`, jobs),
        });
    };

    const isBinary = release => release.status === 'binary';
    const notBinary = release => !isBinary(release);

    const header = [
        canSelect && {
            param: 'select',
            title: <UCheckBox id="ota-all" label="" checked={allShownPicked} disabled={!selectable.length} onChange={toggleAllShown}/>,
            render: release => isBinary(release) ? <span/>
                : <UCheckBox id={`ota-${release.version}`} label="" checked={selected.includes(release.version)} onChange={() => toggle(release.version)}/>,
        },
        {
            param: 'version',
            title: 'OTA Version',
            render: release => <span className={isBinary(release) ? 'u_color-font' : ''}>{release.version}</span>,
        },
        {param: 'status', title: 'Status', render: release => <StatusTag status={release.status}/>},
        {
            param: 'mandatory',
            title: 'Mandatory',
            colSpan: release => isBinary(release) ? (canUpdate ? 6 : 5) : undefined,
            dataClassName: release => isBinary(release) ? 'u_ws-initial u_text-left u_color-font' : '',
            render: release => isBinary(release)
                ? <span className="u_text-initial">Store build {release.version} itself (not an OTA) — phones run its own code until an OTA is installed, and return to it when every OTA is disabled.</span>
                : canUpdate
                    ? <UToggleSwitch id={`ota-mandatory-${release.version}`} checked={!!release.mandatory} disabled={!!busy}
                                     label={busy === `${release.version}:mandatory` ? 'Saving…' : release.mandatory ? 'Yes' : 'No'}
                                     onChange={() => change(release, 'mandatory', !release.mandatory)}/>
                    : release.mandatory ? 'Yes' : 'No',
        },
        {
            param: 'notes',
            title: 'Release Notes',
            dataVisible: notBinary,
            dataClassName: () => 'u_maxw-300',
            render: release => release.releaseNotes?.length ? (
                <UPopup params={{className: "u_tooltip u_tooltip-full"}} desc={<span className="u_ws-pre-line">{release.releaseNotes.join('\n')}</span>}>
                    <span className="u_one-line">
                        {release.releaseNotes[0]}
                        {release.releaseNotes.length > 1 && <em className="u_color-blue"> +{release.releaseNotes.length - 1}</em>}
                    </span>
                </UPopup>
            ) : '-',
        },
        {
            param: 'size',
            title: 'Size',
            dataVisible: notBinary,
            render: release => downloadSize(release) === undefined ? '-'
                : sizeBreakdown(release).length > 1
                    ? <UPopup params={{className: "u_tooltip u_tooltip-full"}} desc={<span className="u_ws-pre-line">{sizeBreakdown(release).join('\n')}</span>}>
                        <span className="u_cp">{formatBytes(downloadSize(release))}</span>
                    </UPopup>
                    : formatBytes(downloadSize(release)),
        },
        {
            param: 'uploaded',
            title: 'Uploaded',
            dataVisible: notBinary,
            render: release => release.uploadedAt ? setDate(release.uploadedAt, DATE_FORMAT) : '-',
        },
        canUpdate && {
            param: 'enabled',
            title: 'Enable / Disable',
            dataVisible: notBinary,
            render: release => (
                <UToggleSwitch id={`ota-enabled-${release.version}`} checked={!!release.enabled} disabled={!!busy}
                               label={busy === `${release.version}:enabled` ? 'Saving…' : release.enabled ? 'On' : 'Off'}
                               onChange={() => change(release, 'enabled', !release.enabled)}/>
            ),
        },
        {param: 'action', title: 'Action', dataVisible: notBinary, render: release => <RowMenu items={menuFor(release)}/>},
    ].filter(Boolean);

    return (
        <div className="u_layout-list">

            {canSelect && picked.length > 0 && (
                <div className="u_flex u_align-center u_flex-wrap u_gap-10 u_px-20 u_py-10 u_bb-light u_bg-blue-1">
                    <span className="u_font-14 u_fw-500 u_color-title">{picked.length} selected</span>
                    {canUpdate && ['disable', 'enable', 'mandatory', 'optional'].map(action => (
                        <Btn key={action} disabled={!!busy || affected(action).length === 0} onClick={() => bulk(action)}>
                            {busy === `bulk:${action}` ? 'Saving…' : `${BULK_LABELS[action]} (${affected(action).length})`}
                        </Btn>
                    ))}
                    {canDelete && (
                        <Btn variant="red" disabled={!!busy || affected('delete').length === 0} onClick={() => bulk('delete')}
                             title="Only disabled releases are deleted; disable the others first.">
                            {busy === 'bulk:delete' ? 'Deleting…' : `${BULK_LABELS.delete} (${affected('delete').length})`}
                        </Btn>
                    )}
                    <span className="u_ml-auto"><Btn onClick={() => setSelected([])} disabled={!!busy}>Clear</Btn></span>
                </div>
            )}

            {error && (
                <div className="u_px-20 u_py-10 u_bb-light u_bg-red-1">
                    <p className="u_font-14 u_fw-500 u_color-red">Change not saved.</p>
                    <p className="u_font-12 u_color-font">{error}</p>
                </div>
            )}

            <UTable.Table
                header={header}
                data={shown}
                className="u_table-resource-nowrap u_table-resource-no-sticky"
                rowClassName={release => selected.includes(release.version) ? 'u_bg-blue-1' : ''}
                dataLoading={false}
                skeletonColumn={header.length}
            />

            <p className="u_font-12 u_color-font u_px-20 u_py-10 u_bt-light">
                {canUpdate
                    ? 'The Enable / Disable and Mandatory toggles and the Action menu (three dots) change the config file in S3 right away.'
                    : 'Read-only: you need the OTA Dashboard update permission to change releases here. Copy the CLI commands from the Action menu (three dots) instead.'}
            </p>

            {editing && (
                <NotesModal release={editing} saving={busy === `${editing.version}:releaseNotes`} error={error}
                            production={isProduction} where={where}
                            onSave={notes => saveNotes(editing, notes)} onClose={() => setEditing(undefined)}/>
            )}

            {confirm && (
                <ConfirmationModal
                    open
                    header={confirm.title}
                    close={() => setConfirm(undefined)}
                    icon={<span className={`u_icon u_m-auto ${isProduction ? 'u_red-bgicon' : 'u_blue-bgicon'}`}><Icon.Warning size={30} fill={isProduction ? COLOR.u_red : COLOR.u_blue}/></span>}
                    description={confirm.description}
                    conMsg={<p className="u_text-center u_font-12 u_color-font u_mb-10">{where}</p>}
                    error={isProduction ? 'PRODUCTION — this reaches live users.' : ''}
                    confirmationButton={<button className="u_btn u_btn__lightblue" onClick={confirm.onConfirm}>{confirm.button}</button>}
                />
            )}
        </div>
    );
};

export default Releases;
