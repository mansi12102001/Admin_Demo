import React, {useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import Popup from "reactjs-popup";
import * as Icon from 'ubs-icons';
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import useUAlert from "ubs-framework/v2/UAlert";
import {notificationToast} from "ubs-framework/v2/common/function";
import {COLOR, SAVED_FILTER_NAME_MAX, SAVED_FILTER_PAGE} from "../../../../common/constant";
import {getPaginationOrg} from "../../../../store/action/auth";
import {createSavedFilter, deleteSavedFilter, listSavedFilters, updateSavedFilter} from "../../../../store/action/users";
import {SAVED_FILTER_DEFAULTS, applySavedFilter, findSavedFilter, hasFilter, isSameFilter, nameKey, pickSavedFilter} from "./saved-filter";

const PAGE = SAVED_FILTER_PAGE.COMPANY_LIST;
const MAX_SAVED = 25;
const CHIP = 'u_flex u_align-center u_b-light u_radius-8 u_px-10 u_py-6 u_bg-white u_cp';
const MENU_STYLE = {padding: '0px', border: 'none', background: 'transparent'};
const DUPLICATE = 'A saved filter with this name already exists';
const NO_NAME = 'Enter a filter name';
const LIMIT_REACHED = `You can keep up to ${MAX_SAVED} saved filters. Delete one to save a new one.`;

const errorOf = (res, fallback) => (typeof res?.message === 'string' && res.message) || (typeof res?.error === 'string' && res.error) || fallback;
const byName = (a, b) => (nameKey(a.name) < nameKey(b.name) ? -1 : 1);
const cleanName = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const onKey = (handler) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handler(e); } };
const countLabel = (n) => `${n} ${n === 1 ? 'filter' : 'filters'}`;

let rememberedId = '';
let defaultChecked = false;

export const defaultFilterChecked = () => defaultChecked;

const SavedFilterMenu = ({onReady}) => {
    const dispatch = useDispatch();
    const alert = useUAlert();
    const _OF = useSelector(e => e.auth.orgFilter);
    const [list, setList] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [notice, setNotice] = useState('');
    const [selectedId, setSelectedId] = useState(rememberedId);
    const [mode, setMode] = useState('choose');
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [formNote, setFormNote] = useState('');
    const [editing, setEditing] = useState(null);
    const [makeDefault, setMakeDefault] = useState(false);
    const [listError, setListError] = useState('');
    const defaultBusy = useRef(false);
    const mounted = useRef(true);
    const renameBusy = useRef(false);
    const renameCancelled = useRef(false);

    const select = (id) => {
        rememberedId = id || '';
        setSelectedId(rememberedId);
    };

    const filtered = hasFilter(_OF);
    const matched = findSavedFilter(list, _OF);
    const selected = filtered ? list.find(item => item._id === selectedId) || null : null;
    const applied = matched || null;
    const changed = !matched && !!selected && !isSameFilter(_OF, selected.filter);
    const current = applied || (changed ? selected : null);
    const canSaveNew = loaded && filtered && !applied && !changed;
    const appliedCount = Object.keys(pickSavedFilter(_OF)).length;
    const currentDefault = list.find(item => item.isDefault) || null;

    useEffect(() => {
        mounted.current = true;
        dispatch(listSavedFilters({page: PAGE}, (res) => {
            if (!mounted.current) return;
            if (res?.statusCode === 200) {
                const rows = [...(res.result || [])].sort(byName);
                setList(rows);
                if (!defaultChecked) {
                    defaultChecked = true;
                    const preset = rows.find(item => item.isDefault);
                    if (preset) {
                        select(preset._id);
                        dispatch(getPaginationOrg(applySavedFilter(preset.filter)));
                    }
                }
            } else {
                setNotice(errorOf(res, 'Could not load your saved filters'));
            }
            setLoaded(true);
            if (onReady) onReady();
        }));
        return () => { mounted.current = false; };
    }, []);

    useEffect(() => {
        if (matched && matched._id !== selectedId) select(matched._id);
        else if (selectedId && (!filtered || (loaded && !list.some(item => item._id === selectedId)))) select('');
    }, [matched?._id, selectedId, filtered, loaded, list]);

    const isTaken = (value, exceptId) => list.some(item => item._id !== exceptId && nameKey(item.name) === nameKey(value));
    const replaceRow = (row) => setList(prev => prev.map(item => (item._id === row._id ? {...item, ...row} : (row.isDefault ? {...item, isDefault: false} : item))).sort(byName));
    const dropRow = (id) => setList(prev => prev.filter(item => item._id !== id));
    const clearFilters = () => {
        select('');
        dispatch(getPaginationOrg({...SAVED_FILTER_DEFAULTS, currentPage: 1}));
    };

    const resetSave = () => {
        setMode('choose');
        setName('');
        setSaveError('');
        setFormNote('');
        setMakeDefault(false);
    };

    const createNew = (close) => {
        if (busy) return;
        const value = cleanName(name);
        if (!value) return setSaveError(NO_NAME);
        if (isTaken(value)) return setSaveError(DUPLICATE);
        if (list.length >= MAX_SAVED) return setSaveError(LIMIT_REACHED);
        setBusy(true);
        setSaveError('');
        dispatch(createSavedFilter({page: PAGE, name: value, filter: pickSavedFilter(_OF), isDefault: makeDefault}, (res) => {
            if (!mounted.current) return;
            setBusy(false);
            if (res?.statusCode !== 200) return setSaveError(errorOf(res, 'Could not save the filter, please try again'));
            setList(prev => [...prev.map(item => (res.result.isDefault ? {...item, isDefault: false} : item)), res.result].sort(byName));
            select(res.result._id);
            setNotice('');
            close();
            notificationToast("success", "Filter saved", res.result.isDefault ? `"${res.result.name}" is saved as your default filter.` : `"${res.result.name}" is now in Saved filters.`);
        }));
    };

    const updateCurrent = (close) => {
        if (busy || !selected) return;
        setBusy(true);
        setSaveError('');
        dispatch(updateSavedFilter({page: PAGE, id: selected._id, filter: pickSavedFilter(_OF)}, (res) => {
            if (!mounted.current) return;
            setBusy(false);
            if (res?.statusCode === 200) {
                replaceRow(res.result);
                close();
                return notificationToast("success", "Filter updated", `"${res.result.name}" now has the filters applied now.`);
            }
            if (res?.statusCode === 404) {
                dropRow(selected._id);
                select('');
                return setFormNote(`"${selected.name}" no longer exists. Save these filters with a new name.`);
            }
            setSaveError(errorOf(res, 'Could not update the filter, please try again'));
        }));
    };

    const apply = (item, close) => {
        close();
        setNotice('');
        select(item._id);
        dispatch(getPaginationOrg(applySavedFilter(item.filter)));
    };

    const clear = (e) => {
        e.stopPropagation();
        clearFilters();
    };

    const startRename = (e, item) => {
        e.stopPropagation();
        renameCancelled.current = false;
        setEditing({id: item._id, name: item.name, error: ''});
    };

    const finishRename = () => {
        if (!editing || renameBusy.current || renameCancelled.current) return;
        const item = list.find(row => row._id === editing.id);
        const value = cleanName(editing.name);
        if (!item || value === item.name) return setEditing(null);
        if (!value) return setEditing(prev => ({...prev, error: NO_NAME}));
        if (isTaken(value, item._id)) return setEditing(prev => ({...prev, error: DUPLICATE}));
        renameBusy.current = true;
        dispatch(updateSavedFilter({page: PAGE, id: item._id, name: value}, (res) => {
            renameBusy.current = false;
            if (!mounted.current) return;
            if (res?.statusCode === 200) {
                replaceRow(res.result);
                return setEditing(null);
            }
            if (res?.statusCode === 404) {
                dropRow(item._id);
                setNotice(errorOf(res, 'This saved filter no longer exists'));
                return setEditing(null);
            }
            setEditing(prev => (prev ? {...prev, error: errorOf(res, 'Could not rename the filter, please try again')} : prev));
        }));
    };

    const toggleDefault = (e, item) => {
        e.stopPropagation();
        if (defaultBusy.current) return;
        defaultBusy.current = true;
        setListError('');
        dispatch(updateSavedFilter({page: PAGE, id: item._id, isDefault: !item.isDefault}, (res) => {
            defaultBusy.current = false;
            if (!mounted.current) return;
            if (res?.statusCode === 200) {
                replaceRow(res.result);
                return notificationToast("success", res.result.isDefault ? "Default filter set" : "Default filter removed", res.result.isDefault ? `Companies will open with "${res.result.name}".` : 'Companies will open without a saved filter.');
            }
            if (res?.statusCode === 404) dropRow(item._id);
            setListError(errorOf(res, 'Could not change the default filter, please try again'));
        }));
    };

    const cancelRename = () => {
        renameCancelled.current = true;
        setEditing(null);
    };

    const remove = (e, item, close) => {
        e.stopPropagation();
        close();
        const inUse = current?._id === item._id;
        alert.show({
            title: 'Delete saved filter',
            description: [
                `Delete "${item.name}"?`,
                inUse ? 'It is applied now, so its filters will be cleared from the company list too.' : '',
                item.isDefault ? 'It is your default filter, so Companies will open without a saved filter.' : '',
            ].filter(Boolean).join(' '),
            submit: 'Delete',
            asyncSubmit: true,
            onSubmit: () => new Promise((resolve) => {
                dispatch(deleteSavedFilter({page: PAGE, id: item._id}, (res) => {
                    resolve();
                    if (!mounted.current) return;
                    if (res?.statusCode !== 200 && res?.statusCode !== 404) return setNotice(errorOf(res, 'Could not delete the filter, please try again'));
                    dropRow(item._id);
                    setNotice('');
                    if (inUse) clearFilters();
                    if (res?.statusCode === 200) notificationToast("success", "Filter deleted", inUse ? `"${item.name}" was deleted and its filters were cleared.` : `"${item.name}" was removed from Saved filters.`);
                }));
            }),
        });
    };

    const nameForm = (close) => (
        <React.Fragment>
            {formNote && <p className="u_font-12 u_color-red u_mb-10">{formNote}</p>}
            <p className="u_font-14 u_color-title u_fw-600">{changed ? 'Save as new filter' : 'Name your filter'}</p>
            <p className="u_font-12 u_color-font u_pt-2 u_mb-15">Saves the {countLabel(appliedCount)} applied now.{changed ? ` "${selected.name}" stays as it is.` : ''}</p>
            <UInput label="Filter name" asterisk hasError={saveError || undefined}>
                <input
                    type="text"
                    className="u_input-small"
                    placeholder=" "
                    autoComplete="off"
                    autoFocus
                    maxLength={SAVED_FILTER_NAME_MAX}
                    value={name}
                    onChange={(e) => { setName(e.target.value); setSaveError(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); createNew(close); } }}
                />
            </UInput>
            {saveError && <p className="u_font-12 u_color-red u_pt-5">{saveError}</p>}
            <div className="u_mt-10">
                <UCheckBox id="saved-filter-default" label="Make this my default filter" checked={makeDefault} disabled={busy} onChange={(e) => setMakeDefault(e.target.checked)}/>
                <p className="u_font-12 u_color-font u_pt-2">Companies opens with it every time you log in or reload the page.</p>
                {makeDefault && currentDefault && <p className="u_font-12 u_color-orange u_pt-2">This replaces "{currentDefault.name}" as your default.</p>}
            </div>
            <div className="u_flex u_content-end u_mt-15">
                <UButton variant="white" type="Cancel" cn="u_mr-10" disabled={busy} onClick={changed ? () => { setMode('choose'); setSaveError(''); } : close}/>
                <UButton variant="blue" type="Save" loading={busy} disabled={busy} onClick={() => createNew(close)}/>
            </div>
        </React.Fragment>
    );

    const changeChoice = (close) => (
        <React.Fragment>
            <p className="u_font-12 u_color-font u_px-10 u_pt-5 u_pb-5">You changed the filters of "{selected.name}".</p>
            <div role="button" tabIndex={0} className={`u_action-menu-item${busy ? ' u_disabled' : ''}`} onClick={() => updateCurrent(close)} onKeyDown={onKey(() => updateCurrent(close))}>
                <p className="u_font-14 u_color-title">{busy ? 'Updating...' : `Update "${selected.name}"`}</p>
                <p className="u_font-12 u_color-font u_pt-2">Replace its filters with the {countLabel(appliedCount)} applied now</p>
            </div>
            <div role="button" tabIndex={0} className={`u_action-menu-item${busy ? ' u_disabled' : ''}`} onClick={() => { if (!busy) setMode('new'); }} onKeyDown={onKey(() => { if (!busy) setMode('new'); })}>
                <p className="u_font-14 u_color-title">Save as new filter</p>
                <p className="u_font-12 u_color-font u_pt-2">Keep "{selected.name}" as it is</p>
            </div>
            {saveError && <p className="u_font-12 u_color-red u_px-10 u_pt-5">{saveError}</p>}
        </React.Fragment>
    );

    if (!filtered && !list.length && !notice) return null;

    return (
        <div className="u_flex u_align-center u_mr-10">
            {notice && <span className="u_small-font u_color-red u_mr-10">{notice}</span>}
            {(canSaveNew || changed) && (
                <Popup
                    trigger={
                        <div className={`${CHIP} u_mr-10`}>
                            <Icon.Pin fill={COLOR.u_blue} size={14}/>
                            <span className="u_font-14 u_color-blue u_ml-8">{changed ? 'Save changes' : 'Save filter'}</span>
                        </div>
                    }
                    position="bottom right"
                    on="click"
                    closeOnDocumentClick
                    closeOnEscape
                    arrow={false}
                    contentStyle={MENU_STYLE}
                    onClose={resetSave}
                >
                    {(close) => (
                        <div className="u_action-menu u_mt-5">
                            <div className={changed && mode === 'choose' ? '' : 'u_p-10'}>
                                {changed && mode === 'choose' ? changeChoice(close) : nameForm(close)}
                            </div>
                        </div>
                    )}
                </Popup>
            )}
            {list.length > 0 && (
                <Popup
                    trigger={
                        <div className={CHIP}>
                            <Icon.Filter fill={current ? COLOR.u_blue : COLOR.u_icon_bg} size={14}/>
                            <span className={`u_font-14 u_ml-8 u_one-line u_maxw-180 ${current ? 'u_color-blue' : 'u_color-title'}`}>{current ? `Saved: ${current.name}` : `Saved filters (${list.length})`}</span>
                            {changed && <span className="u_font-12 u_color-orange u_ml-5 u_flex-shrink">Changed</span>}
                            {current && (
                                <span role="button" tabIndex={0} className="u_lh-0 u_cp u_ml-8" onClick={clear} onKeyDown={onKey(clear)}>
                                    <Icon.Close fill={COLOR.u_blue} size={12}/>
                                </span>
                            )}
                        </div>
                    }
                    position="bottom right"
                    on="click"
                    closeOnDocumentClick
                    closeOnEscape
                    arrow={false}
                    contentStyle={MENU_STYLE}
                    onClose={() => { cancelRename(); setListError(''); }}
                >
                    {(close) => (
                        <div className="u_action-menu u_mt-5">
                            <p className="u_font-12 u_color-font u_px-10 u_pt-5 u_pb-5">Saved filters ({list.length}/{MAX_SAVED}). The star marks your default.</p>
                            {listError && <p className="u_font-12 u_color-red u_px-10 u_pb-5">{listError}</p>}
                            <div className="u_maxh-300 u_overflow-y-auto">
                                {list.map(item => (editing?.id === item._id ? (
                                    <div key={item._id} className="u_px-5 u_py-5">
                                        <UInput label="Filter name" hasError={editing.error || undefined}>
                                            <input
                                                type="text"
                                                className="u_input-small"
                                                placeholder=" "
                                                autoComplete="off"
                                                autoFocus
                                                maxLength={SAVED_FILTER_NAME_MAX}
                                                value={editing.name}
                                                onChange={(e) => { const value = e.target.value; setEditing(prev => ({...prev, name: value, error: ''})); }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') { e.preventDefault(); finishRename(); }
                                                    if (e.key === 'Escape') { e.stopPropagation(); cancelRename(); }
                                                }}
                                                onBlur={finishRename}
                                            />
                                        </UInput>
                                        {editing.error && <p className="u_font-12 u_color-red u_pt-5">{editing.error}</p>}
                                    </div>
                                ) : (
                                    <div
                                        key={item._id}
                                        role="button"
                                        tabIndex={0}
                                        className={`u_action-menu-item u_flex u_align-center u_content-between${current?._id === item._id ? ' u_bg-lightblue' : ''}`}
                                        onClick={() => apply(item, close)}
                                        onKeyDown={onKey(() => apply(item, close))}
                                    >
                                        <div className="u_flex-1 u_minw-5">
                                            <p className="u_font-14 u_color-title u_one-line u_word-breakall">{item.name}</p>
                                            {item.isDefault && <p className="u_font-12 u_color-orange u_pt-2">Default</p>}
                                        </div>
                                        <div className="u_flex u_align-center u_flex-shrink u_ml-10">
                                            {applied?._id === item._id && <Icon.CheckMark fill={COLOR.u_blue} size={12}/>}
                                            <span role="button" tabIndex={0} className="u_lh-0 u_cp u_ml-10" onClick={(e) => toggleDefault(e, item)} onKeyDown={onKey((e) => toggleDefault(e, item))}>
                                                {item.isDefault ? <Icon.StarFill fill={COLOR.u_orange} size={14}/> : <Icon.Star fill={COLOR.u_icon_bg} size={14}/>}
                                            </span>
                                            <span role="button" tabIndex={0} className="u_lh-0 u_cp u_ml-10" onClick={(e) => startRename(e, item)} onKeyDown={onKey((e) => startRename(e, item))}>
                                                <Icon.Edit fill={COLOR.u_blue} size={14}/>
                                            </span>
                                            <span role="button" tabIndex={0} className="u_lh-0 u_cp u_ml-10" onClick={(e) => remove(e, item, close)} onKeyDown={onKey((e) => remove(e, item, close))}>
                                                <Icon.Delete fill={COLOR.u_red} size={14}/>
                                            </span>
                                        </div>
                                    </div>
                                )))}
                            </div>
                        </div>
                    )}
                </Popup>
            )}
        </div>
    );
};

export default SavedFilterMenu;
