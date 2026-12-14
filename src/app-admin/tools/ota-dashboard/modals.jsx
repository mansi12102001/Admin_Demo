import React, {useEffect, useState} from 'react';
import * as Icon from 'ubs-icons';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UInput from "ubs-framework/v2/UInput";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import {copyToClipboard} from "ubs-framework/v2/common/function/clipboard";
import {notificationToast, setDate} from "ubs-framework/v2/common/function";
import {COLOR, OTA_DATE_FORMAT as DATE_FORMAT, OTA_REGEX} from "../../../common/constant";
import {Btn, MAX_NOTE_LENGTH, MAX_NOTES, fileAppName, otaRequest, formatBytes} from "./utils";

export const copy = (value, what = 'Copied') => {
    copyToClipboard(value);
    notificationToast("success", "Copied", what);
};

export const CopyField = ({label, value}) => (
    <div className="u_mb-15">
        <p className="u_font-12 u_color-font u_mb-5">{label}</p>
        <div className="u_flex u_align-center u_b-light u_radius-8 u_p-10 u_bg-thead">
            <span className="u_flex-1 u_font-12 u_color-title u_word-break u_ws-pre-line">{value}</span>
            <span className="u_icon-rollover u_cp u_ml-10" onClick={() => copy(value, label)}>
                <Icon.Copy size={16} fill={COLOR.u_blue}/>
            </span>
        </div>
    </div>
);

const ModalFooter = ({onClose, busy, children}) => (
    <div className="u_flex u_align-center u_content-end u_gap-10 u_px-20 u_py-15 u_bt-light">
        <Btn variant="white" onClick={onClose} disabled={busy}>Cancel</Btn>
        {children}
    </div>
);

export const ConfigModal = ({url, history, appVersion, onClose}) => (
    <UModal open onClose={onClose} maxWidth={820} header={<p className="u_font-16 u_fw-500 u_color-title">OTA config file</p>} footer={''}>
        <div className="u_p-20">
            <CopyField label="Public URL (what phones read)" value={url}/>
            <span className="u_ib u_mb-15"><a className="u_btn u_btn__white u_btn__smallBtn" href={url} target="_blank" rel="noopener noreferrer">Open in a new tab</a></span>
            {history
                ? <UInput label="OTA config JSON" textarea hasError={false}>
                    <textarea readOnly className="u_textarea u_minh-300 u_maxh-500" rows={18} placeholder=" " value={JSON.stringify(history, null, 2)}/>
                </UInput>
                : <p className="u_font-14 u_color-font">Nothing published for app version {appVersion} on this channel yet.</p>}
        </div>
    </UModal>
);

export const PublishModal = ({app, onClose}) => (
    <UModal open onClose={onClose} maxWidth={640} header={<p className="u_font-16 u_fw-500 u_color-title">New release · {app?.name}</p>} footer={''}>
        <div className="u_p-20">
            <p className="u_font-14 u_color-font u_mb-15">
                Releases are built and published from the app folder (the bundle is compiled there), not from the dashboard. After changing JS / TS / images:
            </p>
            <CopyField label="Commands" value={(app?.publish || []).join('\n')}/>
            <p className="u_font-14 u_color-font">
                Then press Refresh here to see the release. Native changes (new native packages, permissions, version bump) need a new store build instead.
            </p>
        </div>
    </UModal>
);

export const NotesModal = ({release, saving, error, production, where, onSave, onClose}) => {
    const [draft, setDraft] = useState((release?.releaseNotes || []).join('\n'));
    const [problem, setProblem] = useState('');

    const submit = () => {
        const notes = draft.split('\n').map(point => point.trim()).filter(Boolean);
        if (notes.length > MAX_NOTES) return setProblem(`At most ${MAX_NOTES} points (one per line).`);
        if (notes.some(point => point.length > MAX_NOTE_LENGTH)) return setProblem(`Each point can be at most ${MAX_NOTE_LENGTH} characters.`);
        setProblem('');
        return onSave(notes);
    };

    return (
        <UModal
            open
            onClose={onClose}
            maxWidth={820}
            header={<p className="u_font-16 u_fw-500 u_color-title">Release notes · {release?.version}</p>}
            footer={<ModalFooter onClose={onClose} busy={saving}>
                <Btn variant="blue" onClick={submit} disabled={saving}>{saving ? 'Saving…' : production ? 'Save to production' : 'Save notes'}</Btn>
            </ModalFooter>}
        >
            <div className="u_p-20">
                {production && (
                    <div className="u_b-light u_radius-8 u_p-10 u_mb-15 u_bg-red-1">
                        <p className="u_font-14 u_fw-500 u_color-red">PRODUCTION — this reaches live users.</p>
                        <p className="u_font-12 u_color-font">{where}</p>
                    </div>
                )}
                <p className="u_font-12 u_color-font u_mb-10">
                    One point per line, up to {MAX_NOTES}. Shown under "What's new" in the app. Leave empty to remove.
                </p>
                <UInput label="Release notes" textarea hasError={problem}>
                    <textarea className="u_textarea u_minh-300 u_maxh-500" rows={14} placeholder=" " value={draft} autoFocus onChange={e => setDraft(e?.target?.value)}/>
                </UInput>
                {error && (
                    <div className="u_b-light u_radius-8 u_p-10 u_mt-15 u_bg-red-1">
                        <p className="u_font-14 u_fw-500 u_color-red">Notes not saved.</p>
                        <p className="u_font-12 u_color-font">{error}</p>
                    </div>
                )}
            </div>
        </UModal>
    );
};

export const DeleteAppModal = ({app, onClose, onDeleted}) => {
    const folderName = fileAppName(app);
    const [files, setFiles] = useState({loading: true});
    const [typed, setTyped] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState(undefined);

    useEffect(() => {
        otaRequest('appFiles', {appId: app.id})
            .then(data => setFiles({data}))
            .catch(e => setFiles({error: e?.message}));
    }, [app.id]);

    const remove = () => {
        setBusy(true);
        setError('');
        otaRequest('deleteApp', {appId: app.id, confirm: typed})
            .then(data => setDone(data?.removedFiles || 0))
            .catch(e => setError(e?.message))
            .finally(() => setBusy(false));
    };

    if (done !== undefined) {
        return (
            <UModal open onClose={onDeleted} maxWidth={560} header={<p className="u_font-16 u_fw-500 u_color-title">Deleted · {app.name}</p>}
                    footer={<div className="u_flex u_content-end u_px-20 u_py-15 u_bt-light"><Btn variant="blue" onClick={onDeleted}>Done</Btn></div>}>
                <p className="u_p-20 u_font-14 u_color-font">
                    {done > 0 ? `${done} file(s) deleted from ${app.prefix}/. ` : ''}
                    {app.name} is removed from this dashboard and nothing of it is left in S3. The next OTA starts again at the store build version + 1. It shows here again after the next publish.
                </p>
            </UModal>
        );
    }

    const data = files.data;
    return (
        <UModal
            open
            onClose={onClose}
            maxWidth={640}
            header={<p className="u_font-16 u_fw-500 u_color-title">Delete project · {app.name}</p>}
            footer={data ? <ModalFooter onClose={onClose} busy={busy}>
                <Btn variant="red" onClick={remove} disabled={busy || typed !== folderName}>
                    {busy ? 'Deleting…' : data.files > 0 ? `Delete ${data.files} file(s) & project` : 'Remove project'}
                </Btn>
            </ModalFooter> : ''}
        >
            <div className="u_p-20">
                {files.loading && <table><tbody><TSkeleton col={2}/></tbody></table>}
                {files.error && <p className="u_font-14 u_color-red">{files.error}</p>}
                {data && <React.Fragment>
                    <p className="u_font-14 u_color-font u_mb-15">
                        {data.files > 0
                            ? <>Deletes everything of {app.name} in S3 (<span>{app.prefix}/</span>): {data.files} file(s), {formatBytes(data.bytes || 0)} — every channel, platform and store build version, with all configs, zips, store bundles and the list of used OTA numbers — and removes the project from this dashboard. There is no undo. Phones keep running the OTA they have until the next publish.</>
                            : <>Nothing of {app.name} is in S3, so only the project is removed from this dashboard.</>}
                    </p>
                    {data.folders?.length > 0 && (
                        <ul className="u_b-light u_radius-8 u_p-10 u_mb-15 u_overflow-auto u_maxh-200">
                            {data.folders.map(folder => (
                                <li key={folder} className={`u_font-12 u_py-5 ${folder.startsWith('production/') ? 'u_color-red' : 'u_color-title'}`}>{folder}</li>
                            ))}
                        </ul>
                    )}
                    {data.production && (
                        <div className="u_radius-8 u_p-10 u_mb-15 u_bg-red-1 u_b-red-5 u_b-light">
                            <p className="u_font-14 u_fw-500 u_color-red">Includes PRODUCTION.</p>
                            <p className="u_font-12 u_color-font">Live users stop getting OTAs; they keep running what they have. Rollback / disable is no longer possible.</p>
                        </div>
                    )}
                    <UInput label={`Type "${folderName}" to confirm`} hasError={error}>
                        <input className="u_login-input" placeholder=" " autoComplete="off" value={typed} onChange={e => setTyped(e?.target?.value)}/>
                    </UInput>
                </React.Fragment>}
            </div>
        </UModal>
    );
};

const SEMVER_INPUT = OTA_REGEX.semver;

const StoreField = ({label, value, onChange, error, placeholder}) => (
    <div className="u_mb-20">
        <UInput label={label} hasError={error}>
            <input className="u_login-input" placeholder={placeholder || ' '} value={value} onChange={e => onChange(e?.target?.value)}/>
        </UInput>
    </div>
);

export const StoreUpdateModal = ({app, channel, platform, channelLabel, platformLabel, onClose, onSaved}) => {
    const [state, setState] = useState({loading: true});
    const [form, setForm] = useState({latestVersion: '', title: 'Update Available', message: 'Get new features, fixes and more by upgrading to the new version.', storeUrl: ''});
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [confirmRemove, setConfirmRemove] = useState(false);
    const production = channel === 'production';
    const isOn = !!state.saved && state.saved.enabled !== false;
    const isRemoved = !!state.saved && state.saved.enabled === false;

    useEffect(() => {
        let cancelled = false;
        otaRequest('appUpdate', {appId: app.id, channel, platform})
            .then((data) => {
                if (cancelled) return;
                setState({loading: false, url: data?.url, etag: data?.etag, saved: data?.config});
                setForm(previous => ({
                    ...previous,
                    ...(data?.config || {}),
                    storeUrl: data?.config?.storeUrl || data?.defaults?.storeUrl || '',
                }));
            })
            .catch(e => !cancelled && setState({loading: false, error: e?.message}));
        return () => {
            cancelled = true;
        };
    }, [app.id, channel, platform]);

    const set = name => (value) => {
        setForm(previous => ({...previous, [name]: value}));
        setErrors(previous => (previous[name] ? {...previous, [name]: undefined} : previous));
    };

    const validate = () => {
        const next = {};
        if (!SEMVER_INPUT.test(form.latestVersion.trim())) next.latestVersion = 'Use a version like 1.0.39';
        if (!form.title.trim()) next.title = 'Title is required';
        if (!form.message.trim()) next.message = 'Message is required';
        if (!OTA_REGEX.storeUrl.test(form.storeUrl.trim())) next.storeUrl = 'Play Store, App Store or TestFlight link (https://)';
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const save = () => {
        if (!validate()) return;
        setSaving(true);
        setSaveError('');
        const {latestVersion, title, message, storeUrl} = form;
        otaRequest('saveAppUpdate', {appId: app.id, channel, platform, etag: state.etag || undefined, latestVersion: latestVersion.trim(), force: true, title, message, storeUrl})
            .then((data) => {
                notificationToast("success", "Saved", `Store update saved for ${channelLabel} · ${platformLabel}`);
                onSaved?.(data?.config);
                onClose();
            })
            .catch(e => setSaveError(e?.message))
            .finally(() => setSaving(false));
    };

    const remove = () => {
        if (!confirmRemove) {
            setConfirmRemove(true);
            return;
        }
        setSaving(true);
        setSaveError('');
        otaRequest('removeAppUpdate', {appId: app.id, channel, platform, etag: state.etag})
            .then((data) => {
                notificationToast("success", "Removed", `Update popup removed for ${channelLabel} · ${platformLabel}`);
                onSaved?.(data?.config);
                onClose();
            })
            .catch(e => setSaveError(e?.message))
            .finally(() => setSaving(false));
    };

    const latest = form.latestVersion.trim();
    const preview = SEMVER_INPUT.test(latest)
        ? `Phones below ${latest} see the update popup with only "Update" (blocked until they update). Phones on ${latest} or newer see nothing.`
        : '';

    return (
        <UModal
            open
            onClose={onClose}
            maxWidth={720}
            header={<p className="u_font-16 u_fw-500 u_color-title">Store update · {app.name} · {channelLabel} · {platformLabel}</p>}
            footer={state.loading || state.error ? '' : <ModalFooter onClose={onClose} busy={saving}>
                {isOn && (
                    <Btn variant="red" onClick={remove} disabled={saving}>{confirmRemove ? 'Yes, remove' : 'Remove'}</Btn>
                )}
                <Btn variant="blue" onClick={save} disabled={saving}>
                    {saving ? 'Saving…' : `${production ? 'Save to production' : 'Save'}${isRemoved ? ' & turn on' : ''}`}
                </Btn>
            </ModalFooter>}
        >
            <div className="u_p-20">
                {state.loading && <table className="u_w-full"><tbody><TSkeleton col={2}/></tbody></table>}
                {state.error && <p className="u_font-14 u_fw-500 u_color-red">{state.error}</p>}
                {!state.loading && !state.error && (
                    <React.Fragment>
                        {production && (
                            <div className="u_b-light u_radius-8 u_p-10 u_mb-15 u_bg-red-1">
                                <p className="u_font-14 u_fw-500 u_color-red">PRODUCTION — this reaches live users.</p>
                                <p className="u_font-12 u_color-font">Save only after this version is live in the {platformLabel === 'iOS' ? 'App Store' : 'Play Store'} — otherwise users are sent to a store that still has the old version.</p>
                            </div>
                        )}
                        <p className="u_font-14 u_fw-500 u_color-font u_mb-15">
                            {isRemoved
                                ? `Removed ${state.saved.updatedAt ? setDate(state.saved.updatedAt, DATE_FORMAT) : ''}: phones see no update popup. Save to turn it on again.`
                                : state.saved
                                    ? `Last saved ${state.saved.updatedAt ? setDate(state.saved.updatedAt, DATE_FORMAT) : ''} · latest ${state.saved.latestVersion} · ${state.saved.force === false ? 'optional' : 'force'}`
                                    : 'Not set yet: phones see no update popup until this is saved.'}
                        </p>
                        {confirmRemove && (
                            <div className="u_b-light u_radius-8 u_p-10 u_mb-15 u_bg-red-1">
                                <p className="u_font-14 u_fw-500 u_color-red">Remove the update popup{production ? ' for live users' : ''}?</p>
                                <p className="u_font-12 u_color-font">No phone on {channelLabel} · {platformLabel} will see the update popup, force or optional. An open popup closes when the app comes back to the foreground. Click "Yes, remove" to confirm.</p>
                            </div>
                        )}
                        <StoreField label={`Latest version in the ${platformLabel === 'iOS' ? 'App Store' : 'Play Store'}`} placeholder="1.0.39" value={form.latestVersion} onChange={set('latestVersion')} error={errors.latestVersion}/>
                        {preview && (
                            <div className="u_b-light u_radius-8 u_p-10 u_mb-20 u_bg-blue-1">
                                <p className="u_font-14 u_fw-500 u_color-title">{preview}</p>
                            </div>
                        )}
                        <StoreField label="Popup title" value={form.title} onChange={set('title')} error={errors.title}/>
                        <div className="u_mb-20">
                            <UInput label="Popup message" textarea hasError={errors.message}>
                                <textarea className="u_textarea u_textarea-six-rows" placeholder=" " value={form.message} onChange={e => set('message')(e?.target?.value)}/>
                            </UInput>
                        </div>
                        <StoreField label="Store URL" value={form.storeUrl} onChange={set('storeUrl')} error={errors.storeUrl}/>
                        {saveError && (
                            <div className="u_b-light u_radius-8 u_p-10 u_bg-red-1">
                                <p className="u_font-14 u_fw-500 u_color-red">Not saved.</p>
                                <p className="u_font-12 u_color-font">{saveError}</p>
                            </div>
                        )}
                    </React.Fragment>
                )}
            </div>
        </UModal>
    );
};
