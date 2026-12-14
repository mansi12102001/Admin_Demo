/**
 * =========================================================================================
 * Company > API Usage > Select APIs
 * =========================================================================================
 * Which of the Superworks APIs this company sees on its developer portal.
 *
 **/

import React, {useEffect, useMemo, useState} from 'react';
import {useDispatch} from 'react-redux';
import {useParams} from 'react-router-dom';
import * as Icon from 'ubs-icons';
import UButton from 'ubs-framework/v2/UButton';
import UCheckBox from 'ubs-framework/v2/UCheckBox';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import Skeleton from 'ubs-framework/v2/skeleton';
import UToggleSwitch from 'ubs-framework/v2/UToggleSwitch';
import useUAC from 'ubs-framework/v2/hooks/useUAC';
import {COLOR} from 'ubs-framework/v2/common/constant';
import {notificationToast} from 'ubs-framework/v2/common/function';
import {selectAPIs, updateSelectAPIs} from '../../../../../../../store/action/api-charges';

const idsOf = (catalog = []) => catalog.flatMap(p => (p?.apis ?? []).map(a => a?.id));

const lockedIdsOf = (catalog = []) => catalog.flatMap(p => (p?.apis ?? []).filter(a => a?.locked).map(a => a.id));

const SelectAPIs = () => {
    const dispatch = useDispatch();
    const {orgId} = useParams();
    const _C_AUM = useUAC('companyOverview', 'attendanceServerApiKeys');

    const [products, setProducts] = useState([]);
    const [selected, setSelected] = useState([]);
    const [saved, setSaved] = useState([]);
    const [isVisible, setIsVisible] = useState(true);
    const [savedVisible, setSavedVisible] = useState(true);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const canUpdate = !!(_C_AUM?.update || _C_AUM?.create);
    const canEdit = canUpdate && !error;

    const getData = () => {
        setLoading(true);
        setError('');
        dispatch(selectAPIs({orgId}, res => {
            if (res?.statusCode === 200) {
                const catalog = res?.products ?? [];
                const notConfigured = res?.apis === null || res?.apis === undefined;
                const locked = lockedIdsOf(catalog);
                const list = notConfigured ? idsOf(catalog) : [...new Set([...locked, ...res.apis])];
                setProducts(catalog);
                setSelected(list);
                setSaved(list);
                setIsVisible(res?.isVisible !== false);
                setSavedVisible(res?.isVisible !== false);
            } else {
                setError(res?.error || res?.message || 'Could not load the saved selection.');
            }
            setLoading(false);
        }));
    };

    useEffect(() => {
        getData();
    }, [orgId]);

    const allIds = useMemo(() => idsOf(products), [products]);
    const lockedIds = useMemo(() => lockedIdsOf(products), [products]);

    const groups = useMemo(() => {
        const term = search.trim().toLowerCase();
        const matches = (api) => !term
            || api?.name?.toLowerCase().includes(term)
            || String(api?.path || '').toLowerCase().includes(term)
            || String(api?.scope || '').toLowerCase().includes(term);

        return products
            .map(product => ({...product, apis: (product?.apis ?? []).filter(matches)}))
            .filter(group => group.apis.length);
    }, [products, search]);

    const isChange = useMemo(() =>
        isVisible !== savedVisible
        || selected.length !== saved.length
        || selected.some(id => !saved.includes(id)),
        [selected, saved, isVisible, savedVisible]);

    const handle = {
        selectAll: (e) => {
            if (!canEdit) return;
            setSelected(e?.target?.checked ? [...allIds] : [...lockedIds]);
        },
        selectGroup: (e, apis) => {
            if (!canEdit) return;
            const ids = apis.map(a => a.id);
            const {checked} = e.target;
            setSelected(prev => checked
                ? [...prev, ...ids.filter(id => !prev.includes(id))]
                : prev.filter(id => !ids.includes(id) || lockedIds.includes(id)));
        },
        selectOne: (e, id) => {
            if (!canEdit || lockedIds.includes(id)) return;
            const {checked} = e.target;
            setSelected(prev => checked ? [...prev, id] : prev.filter(_id => _id !== id));
        },
        toggleVisible: (e) => {
            if (!canEdit) return;
            setIsVisible(!!e?.target?.checked);
        },
        cancel: () => {
            setSelected(saved);
            setIsVisible(savedVisible);
        },
        save: () => {
            setSaving(true);
            dispatch(updateSelectAPIs({orgId, apis: selected, isVisible}, res => {
                setSaving(false);
                if (res?.statusCode === 200) {
                    setSaved(res?.apis ?? selected);
                    setSelected(res?.apis ?? selected);
                    setSavedVisible(res?.isVisible !== false);
                    setIsVisible(res?.isVisible !== false);
                    notificationToast('success', 'Updated', 'API access updated successfully !');
                }
            }));
        },
    };

    const countIn = (apis) => apis.filter(a => selected.includes(a.id)).length;

    /** Per-group tally, coloured by state — a bare "3 / 6" reads the same whether a group is
     *  untouched or half-configured, and half-configured is the one worth spotting. */
    const groupTally = (apis) => {
        const count = countIn(apis);
        const tone = count === 0 ? 'u_color-font' : count === apis.length ? 'u_color-green' : 'u_color-orange';
        return <span className={`u_font-14 u_fw-600 ${tone}`}>{count} of {apis.length}</span>;
    };

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters u_content-header">
                    <div>
                        <h2>Select APIs</h2>
                    </div>

                    <div className="u_flex-align">
                        {/* Bare wrapper on purpose, so the search is :first-child of its own
                            container. `.u_filter` draws a left divider on :not(:first-child) to
                            separate stacked filters (_filters.scss:7) and there is nothing here to
                            separate it from. */}
                        {!loading && !error && isVisible &&
                            <div>
                                <UFilterSearch
                                    search={search}
                                    onSearch={setSearch}
                                    placeholder="Search APIs..."
                                    skipSearchCharacter
                                />
                            </div>}

                        {canEdit && isChange &&
                            <div className="u_flex u_ml-10">
                                <UButton type="cancel" variant="white" disabled={saving} onClick={handle.cancel}/>
                                <UButton type="Save" variant="blue" cn="u_ml-10" loading={saving} onClick={handle.save}>Save</UButton>
                            </div>}
                    </div>
                </div>

                <UCustomScrollBar>
                    <div className="u_p-20">
                        {!loading && !!error &&
                            <div className="u_flex-align u_content-between u_b-light u_border-radius-12 u_p-16 u_mb-20">
                                <div className="u_flex-align">
                                    <Icon.InfoTooltip size={14} fill={COLOR.u_red} className="u_flex-shrink u_mr-10"/>
                                    <p className="u_small-font u_color-red">{error}</p>
                                </div>
                                <UButton variant="white" cn="u_btn__filter" onClick={getData}>Retry</UButton>
                            </div>}

                        {loading && [1, 2, 3].map(i =>
                            <div key={i} className="u_mb-16"><Skeleton width="100%" height="120px"/></div>)}

                        {!loading && !error &&
                            <div className="u_flex-align u_content-between u_b-light u_bg-white u_border-radius-12 u_p-16 u_mb-16">
                                <div>
                                    <h4 className="u_fw-600 u_color-title u_font-16">API Details Visibility</h4>
                                    <p className="u_small-font u_color-font u_mt-4">
                                        {isVisible ? 'This company can open the Superworks APIs page and read the API details.' : 'Hidden for this company — the Superworks APIs page shows no API details.'}
                                    </p>
                                </div>
                                <UToggleSwitch
                                    id="api_docs_visibility"
                                    checked={isVisible}
                                    disabled={!canEdit}
                                    onChange={handle.toggleVisible}
                                />
                            </div>}

                        {!loading && !error && isVisible &&
                            <React.Fragment>
                                <div className="u_flex-align u_content-between u_bg-thead u_b-light u_border-radius-12 u_px-16 u_py-12 u_mb-16">
                                    <UCheckBox
                                        id="select_all_apis"
                                        label="Select all APIs"
                                        checked={!!allIds.length && selected.length === allIds.length}
                                        disabled={!canEdit}
                                        disableClass={!canEdit}
                                        onChange={handle.selectAll}
                                    />
                                    <span className="u_font-14 u_color-font">
                                        {allIds.length} APIs across {products.length} products
                                    </span>
                                </div>

                                {!groups.length &&
                                    <div className="u_text-center u_py-30">
                                        <p className="u_small-font u_color-font">No API matches “{search}”.</p>
                                    </div>}

                                {groups.map(group => (
                                    <div className="u_b-light u_bg-white u_border-radius-12 u_mb-16" key={group.key}>
                                        <div className="u_flex-align u_content-between u_bb-light u_bg-thead u_px-16 u_py-12">
                                            <UCheckBox
                                                id={`select_apis_${group.key}`}
                                                label={group.label}
                                                checked={countIn(group.apis) === group.apis.length}
                                                disabled={!canEdit || group.apis.every(a => a.locked)}
                                                disableClass={!canEdit || group.apis.every(a => a.locked)}
                                                onChange={(e) => handle.selectGroup(e, group.apis)}
                                            />
                                            {groupTally(group.apis)}
                                        </div>

                                        <div className="u_row u_p-12">
                                            {group.apis.map(api => (
                                                <div className="u_col-6 u_mb-6" key={api.id}>
                                                    <div className="u_hover_bg u_p-10">
                                                        <UCheckBox
                                                            id={api.id}
                                                            label={api.name}
                                                            checked={!!api.locked || selected.includes(api.id)}
                                                            disabled={!canEdit || !!api.locked}
                                                            disableClass={!canEdit || !!api.locked}
                                                            onChange={(e) => handle.selectOne(e, api.id)}
                                                        />
                                                        {/* Scope shown alongside the path: it is what an admin
                                                            reasons about when deciding access, and it was
                                                            already in the payload but never surfaced. */}
                                                        <div className="u_flex-align u_flex-wrap u_gap-8 u_ml-30 u_mt-4">
                                                            <span className="u_font-14 u_color-font">{api.path}</span>
                                                            {api.scope
                                                                ? <span className="u_font-14 u_fw-600 u_color-blue">{api.scope}</span>
                                                                : <span className="u_font-14 u_fw-600 u_color-orange">no scope</span>}
                                                            {!!api.locked &&
                                                                <span className="u_font-14 u_fw-600 u_color-green">always on</span>}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </React.Fragment>}
                    </div>
                </UCustomScrollBar>
            </div>
        </React.Fragment>
    );
};

export default SelectAPIs;
