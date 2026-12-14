import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import moment from "moment";
import UButton from "ubs-framework/v2/UButton";
import UPopup from "ubs-framework/v2/UPopup";
import UTags from "ubs-framework/v2/UTags";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import useUAlert from "ubs-framework/v2/UAlert";
import { showToastSuccess } from "ubs-framework/v2/common/function";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import ChangeHistoryModal from "../../../../../../common/components/change-history-modal";
import { billingDetailRead, billingDetailUpdate, billingDetailHistory, billingDetailGstinLookup } from "../../../../../../store/action/billing-detail";
import { getCountryInfo } from "../../../../../../store/action/services";
import { getCurrency } from "../../../../../../store/action/organization";
import { optionsByField, readFieldOptions } from "../../../../../../store/action/master-fields";
import { FIELDS } from "../../../../../../common/constant";
import UTabs from "ubs-framework/v2/UTabs";
import TabHeader from "ubs-framework/v2/UTabs/TabHeader";
import TabContent from "ubs-framework/v2/UTabs/TabContent";
import EntitySwitcher from "./entity-switcher";
import PrimarySection from "./sections/primary-section";
import ScopeSection from "./sections/scope-section";
import TaxSection from "./sections/tax-section";
import AddressSection from "./sections/address-section";
import ContactsSection from "./sections/contacts-section";
import RemarksSection from "./sections/remarks-section";
import DocumentsSection from "./sections/documents-section";
import ClassificationSection from "./sections/classification-section";
import BillingDetailView, { ClassificationCards } from "./view";
import GstinVerifyModal from "./gstin-verify-modal";
import PrefillModal from "./prefill-modal";
import { BILLING_MODE, COMPANY_ONLY_TABS, COOLDOWN_CODES, DEFAULT_COOLDOWN_SEC, ENTITY_GONE_MESSAGE, FORM_TABS, HISTORY_LIMIT, LOOKUP_MESSAGES } from "./const";
import { applyChange, applyPortalDetails, buildProfiles, errorTabs, historyEvents, isContactEmailError, isDirty, isFreshVerification, liveErrors, loadProfile, mapServerError, portalPatch, setPrimaryField, setPrimaryInvoice, toPayload, validate } from "./form";

const formatDate = (d) => moment(d).format("DD-MM-YYYY");
const formatDateTime = (d) => moment(d).format("DD-MM-YYYY HH:mm");
const messageOf = (res, fallback) => (typeof res?.message === "string" && res.message) || (typeof res?.error === "string" && res.error) || fallback;
const EMPTY_EDIT = { form: null, original: null, baseline: null, posAutoSet: false };

const BillingDetails = () => {
    const dispatch = useDispatch();
    const alert = useUAlert();
    const _CD = useSelector((e) => e.auth.companyDetail);
    const _C_CSI = useUAC("companyOverview", "companySettinginvoice");
    const dbId = _CD?._id;
    const canEdit = !!_C_CSI?.update;

    const [data, setData] = useState(null);
    const [loadedDbId, setLoadedDbId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [selected, setSelected] = useState(null);
    const [edit, setEdit] = useState(EMPTY_EDIT);
    const [showAll, setShowAll] = useState(false);
    const [serverErrors, setServerErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState({ text: "", reload: false });
    const [pendingVerification, setPendingVerification] = useState(null);
    const [lookup, setLookup] = useState({ loading: false, message: "", cooldownUntil: 0, result: null, open: false });
    const [now, setNow] = useState(Date.now());
    const [lists, setLists] = useState({ countries: [], indiaStates: [], statesByCountry: {}, currencies: [], masters: optionsByField(), errors: {} });
    const [history, setHistory] = useState({ open: false, loading: false, error: "", rows: [], notSaved: false });
    const [mode, setMode] = useState("view");
    const [activeTab, setActiveTab] = useState(0);
    const [prefillOpen, setPrefillOpen] = useState(false);
    const [touchedEmails, setTouchedEmails] = useState(() => new Set());
    const lookupSeq = useRef(0);
    const readSeq = useRef(0);
    const historySeq = useRef(0);
    const dbIdRef = useRef(dbId);
    dbIdRef.current = dbId;
    const gstinRef = useRef("");

    const form = edit.form;
    gstinRef.current = form?.gstin || "";
    const profiles = useMemo(() => buildProfiles(data), [data]);
    const current = profiles.find(p => p.subCompanyId === selected) || profiles[0] || null;
    const isCompany = !selected;
    const formTabs = isCompany ? FORM_TABS : FORM_TABS.filter(t => !COMPANY_ONLY_TABS.includes(t.key));
    const profileTitle = isCompany ? (data?.companyName || "the company") : (current?.name || "the legal entity");

    const openProfile = useCallback((profile, result) => {
        if (!profile) return;
        const { form: loaded, original } = loadProfile(profile.view, profile.subCompanyId ? null : result);
        lookupSeq.current += 1;
        setSelected(profile.subCompanyId);
        setEdit({ form: loaded, original, baseline: loaded, posAutoSet: false });
        setMode("view");
        setActiveTab(0);
        setPrefillOpen(false);
        setTouchedEmails(new Set());
        setShowAll(false);
        setServerErrors({});
        setSaveError({ text: "", reload: false });
        setPendingVerification(null);
        setLookup(l => ({ ...l, loading: false, message: "", result: null, open: false }));
    }, []);

    const onDocuments = useCallback(({ dbId: docDbId, subCompanyId: profileId, documents }) => {
        if (String(docDbId) !== String(dbIdRef.current)) return;
        const withDocs = (view) => ({ ...view, detail: { ...(view?.detail || {}), documents } });
        setData(prev => {
            if (!prev) return prev;
            if (!profileId) return { ...prev, company: withDocs(prev.company) };
            return { ...prev, entities: (prev.entities || []).map(e => (String(e.subCompanyId) === String(profileId) ? withDocs(e) : e)) };
        });
    }, []);

    const read = useCallback(({ initial = false, keep = null } = {}) => {
        if (!dbId) return;
        const seq = readSeq.current + 1;
        readSeq.current = seq;
        if (initial) setLoading(true);
        else setRefreshing(true);
        setLoadError("");
        dispatch(billingDetailRead({ dbId }, (res) => {
            if (seq !== readSeq.current) return;
            setLoading(false);
            setRefreshing(false);
            if (res?.statusCode !== 200 || !res?.result) {
                setLoadError(messageOf(res, "Could not load billing details"));
                return;
            }
            const result = res.result;
            const list = buildProfiles(result);
            setData(result);
            setLoadedDbId(dbId);
            openProfile(list.find(p => p.subCompanyId === keep) || list[0], result);
        }));
    }, [dbId, dispatch, openProfile]);

    useEffect(() => {
        setData(null);
        setLoadedDbId(null);
        setEdit(EMPTY_EDIT);
        read({ initial: true });
    }, [read]);

    useEffect(() => {
        dispatch(getCountryInfo({}, (res) => {
            if (res?.statusCode !== 200) {
                setLists(l => ({ ...l, errors: { ...l.errors, countries: true } }));
                return;
            }
            const countries = res?.results || [];
            const india = countries.find(c => String(c?.name || "").toLowerCase() === "india");
            setLists(l => ({ ...l, countries }));
            if (!india) return;
            dispatch(getCountryInfo({ country: india._id }, (stateRes) => {
                if (stateRes?.statusCode !== 200) {
                    setLists(l => ({ ...l, errors: { ...l.errors, indiaStates: true } }));
                    return;
                }
                const states = stateRes?.results || [];
                setLists(l => ({ ...l, indiaStates: states, statesByCountry: { ...l.statesByCountry, [String(india._id)]: states } }));
            }));
        }));
        dispatch(getCurrency({ currency: true }, (res) => {
            const currencies = (res?.currency || []).map(c => ({ ...c, label: `${c?.value}-${c?.obj?.code}-${c?.label}` }));
            setLists(l => ({ ...l, currencies }));
        }));
        dispatch(readFieldOptions(FIELDS.map(f => f.value), (res) => {
            if (res?.statusCode !== 200) {
                setLists(l => ({ ...l, errors: { ...l.errors, masters: true } }));
                return;
            }
            setLists(l => ({ ...l, masters: optionsByField(res?.data?.options) }));
        }));
    }, [dispatch]);

    const billingCountryId = form?.billingAddress?.countryId || null;
    useEffect(() => {
        if (!billingCountryId || lists.statesByCountry[billingCountryId]) return;
        dispatch(getCountryInfo({ country: billingCountryId }, (res) => {
            if (res?.statusCode !== 200) {
                setLists(l => ({ ...l, errors: { ...l.errors, [`states:${billingCountryId}`]: true } }));
                return;
            }
            setLists(l => ({ ...l, statesByCountry: { ...l.statesByCountry, [billingCountryId]: res?.results || [] } }));
        }));
    }, [billingCountryId, lists.statesByCountry, dispatch]);

    useEffect(() => {
        if (lookup.cooldownUntil <= Date.now()) return undefined;
        const timer = setInterval(() => {
            setNow(Date.now());
            if (Date.now() >= lookup.cooldownUntil) clearInterval(timer);
        }, 1000);
        return () => clearInterval(timer);
    }, [lookup.cooldownUntil]);

    const billingCountryName = lists.countries.find(c => String(c._id) === billingCountryId)?.name || "";
    const errors = useMemo(() => {
        if (!form) return {};
        return { ...(showAll ? validate(form, { billingCountryName, currencies: lists.currencies }) : liveErrors(form, touchedEmails)), ...serverErrors };
    }, [form, showAll, billingCountryName, lists.currencies, serverErrors, touchedEmails]);

    const freshVerification = isFreshVerification(pendingVerification, form?.gstin);
    const canSave = !!form && (isDirty(form, edit.original) || current?.view?.source === "NONE" || freshVerification);
    const hasEdits = !!form && (isDirty(form, edit.baseline) || freshVerification);
    const cooldownLeft = Math.max(0, Math.ceil((lookup.cooldownUntil - now) / 1000));
    const busy = saving || refreshing;

    const clearErrors = () => {
        setServerErrors({});
        setSaveError({ text: "", reload: false });
    };

    const onChange = (path, value) => {
        setEdit(prev => ({ ...prev, ...applyChange(prev, path, value, { indiaStates: lists.indiaStates }) }));
        clearErrors();
        if (path === "gstin") setLookup(l => ({ ...l, message: "" }));
    };

    const onPrimary = (field, value) => {
        setEdit(prev => ({ ...prev, form: setPrimaryField(prev.form, field, value) }));
        clearErrors();
    };

    const onPrimaryInvoice = (checked) => setEdit(prev => ({ ...prev, form: setPrimaryInvoice(prev.form, checked) }));

    const startEdit = () => {
        if (!canEdit) return;
        setMode("edit");
        setActiveTab(0);
    };

    const selectProfile = (id) => {
        if (id === selected) return;
        const target = profiles.find(p => p.subCompanyId === id);
        if (!target) return;
        if (!hasEdits) return openProfile(target, data);
        alert.show({
            title: `Discard unsaved changes to ${profileTitle}?`,
            description: "<h6>Your edits to this billing profile are not saved yet.</h6>",
            icon: <span className="u_icon u_red-bgicon u_m-auto"><Icon.Warning fill={COLOR.u_red} size={30} /></span>,
            close: "Keep editing",
            submit: "Discard",
            onSubmit: () => openProfile(target, data),
        });
    };

    const cancel = () => {
        if (!hasEdits) return openProfile(current, data);
        alert.show({
            title: `Discard unsaved changes to ${profileTitle}?`,
            description: "<h6>Your edits to this billing profile are not saved yet.</h6>",
            icon: <span className="u_icon u_red-bgicon u_m-auto"><Icon.Warning fill={COLOR.u_red} size={30} /></span>,
            close: "Keep editing",
            submit: "Discard",
            onSubmit: () => openProfile(current, data),
        });
    };

    const save = () => {
        if (!form || saving || loadedDbId !== dbId) return;
        setShowAll(true);
        setServerErrors({});
        const found = validate(form, { billingCountryName, currencies: lists.currencies });
        if (Object.keys(found).length) {
            const tabs = errorTabs(found, form);
            if (!tabs.has(formTabs[activeTab]?.key) && !tabs.has("primary")) {
                const first = formTabs.findIndex(t => tabs.has(t.key));
                if (first >= 0) setActiveTab(first);
            }
            setSaveError({ text: "Some fields need attention. Fix the ones marked in red, then save again.", reload: false });
            return;
        }
        setSaving(true);
        setSaveError({ text: "", reload: false });
        const keep = selected;
        const savedFor = dbId;
        dispatch(billingDetailUpdate(toPayload(form, { dbId, subCompanyId: selected, verification: pendingVerification }), (res) => {
            setSaving(false);
            if (res?.statusCode === 200) {
                showToastSuccess(`Billing details saved for ${profileTitle}`);
                if (typeof form.isNonEssEnabled === "boolean") dispatch({ type: "INVOICE_SETTING", payload: { dbId: savedFor, isNonEssEnabled: form.isNonEssEnabled } });
                if (dbIdRef.current === savedFor) read({ keep });
                return;
            }
            if (dbIdRef.current !== savedFor) return;
            const message = messageOf(res, "Please try again.");
            if (message === ENTITY_GONE_MESSAGE) {
                setSaveError({ text: "This legal entity was removed or deactivated in Company Details. Reload to refresh the list.", reload: true });
                return;
            }
            setServerErrors(mapServerError(message));
            setSaveError({ text: isContactEmailError(message) ? "Could not save. Fix the contact email marked in red." : `Could not save. ${message}`, reload: false });
        }));
    };

    const fetchDetails = (fromPrefill = "") => {
        if (!form || lookup.loading || cooldownLeft > 0) return;
        const gstin = fromPrefill || form.gstin;
        const seq = lookupSeq.current + 1;
        lookupSeq.current = seq;
        setLookup(l => ({ ...l, loading: true, message: "" }));
        dispatch(billingDetailGstinLookup({ dbId, subCompanyId: selected, gstin }, (res) => {
            if (seq !== lookupSeq.current || (!fromPrefill && gstinRef.current !== gstin)) {
                setLookup(l => ({ ...l, loading: false }));
                return;
            }
            const result = res?.result;
            if (res?.statusCode !== 200 || !result) {
                setLookup(l => ({ ...l, loading: false, message: messageOf(res, LOOKUP_MESSAGES.UNAVAILABLE) }));
                return;
            }
            if (result.ok) {
                setPendingVerification(result.verification);
                setPrefillOpen(false);
                setLookup(l => ({ ...l, loading: false, message: "", result, open: true }));
                return;
            }
            if (COOLDOWN_CODES.includes(result.code)) {
                const seconds = Number(result.retryAfterSec) > 0 ? Number(result.retryAfterSec) : DEFAULT_COOLDOWN_SEC;
                setNow(Date.now());
                setLookup(l => ({ ...l, loading: false, message: "", cooldownUntil: Date.now() + seconds * 1000 }));
                return;
            }
            setLookup(l => ({ ...l, loading: false, message: LOOKUP_MESSAGES[result.code] || (typeof result.error === "string" && result.error) || LOOKUP_MESSAGES.UNAVAILABLE }));
        }));
    };

    const portalLists = { countries: lists.countries, indiaStates: lists.indiaStates, currencies: lists.currencies };
    const applyPortal = () => {
        const result = lookup.result;
        if (result) setEdit(prev => ({ ...prev, form: applyPortalDetails(prev.form, result.data, result.decoded, portalLists), posAutoSet: false }));
        setLookup(l => ({ ...l, open: false }));
        clearErrors();
    };

    const closeHistory = () => {
        historySeq.current += 1;
        setHistory({ open: false, loading: false, error: "", rows: [], notSaved: false });
    };

    const openHistory = () => {
        const seq = historySeq.current + 1;
        historySeq.current = seq;
        if (current?.view?.source === "NONE") {
            setHistory({ open: true, loading: false, error: "", rows: [], notSaved: true });
            return;
        }
        setHistory({ open: true, loading: true, error: "", rows: [], notSaved: false });
        dispatch(billingDetailHistory({ dbId, subCompanyId: selected, pagination: { limit: HISTORY_LIMIT, currentPage: 1 } }, (res) => {
            if (seq !== historySeq.current) return;
            if (res?.statusCode !== 200) {
                setHistory({ open: true, loading: false, error: messageOf(res, "Could not load the change history"), rows: [], notSaved: false });
                return;
            }
            setHistory({ open: true, loading: false, error: "", rows: res?.result?.rows || [], notSaved: false });
        }));
    };

    if (loading || (data && loadedDbId !== dbId)) return <TSkeleton />;

    if (!data || !form) {
        return (
            <div className="u_flex u_align-center u_content-between u_bg-red-1 u_radius-4 u_p-10 u_m-10">
                <p className="u_font-12 u_fw-600 u_color-red">{loadError || "Could not load billing details"}</p>
                <UButton cn="u_maxw-100" variant="white" title="Retry" onClick={() => read({ initial: true })}>Retry</UButton>
            </div>
        );
    }

    const showSwitcher = data.billingMode === BILLING_MODE.ENTITY && (!isCompany || form.billingMode === BILLING_MODE.ENTITY);
    const editing = mode === "edit" && canEdit;
    const disabled = !canEdit || busy;
    const onEmailBlur = (id) => { if (id) setTouchedEmails(prev => (prev.has(id) ? prev : new Set([...prev, id]))); };
    const sectionProps = { form, errors, onChange, onEmailBlur, disabled };
    const allStates = Object.values(lists.statesByCountry).flat();
    const events = history.open ? historyEvents(history.rows, { countries: lists.countries, states: allStates, formatDateTime }) : [];
    const notSetUp = current?.view?.source === "NONE";
    const tabsWithErrors = showAll ? errorTabs(errors, form) : new Set();
    const tabLabel = (t) => (
        <a key={t.key} className="u_flex u_align-center u_gap-4">
            {t.label}
            {tabsWithErrors.has(t.key) && <span className="u_color-red u_fw-700">*</span>}
        </a>
    );
    const panels = {
        tax: (
            <TaxSection
                {...sectionProps}
                meta={{
                    indiaStates: lists.indiaStates,
                    statesError: !!(lists.errors.countries || lists.errors.indiaStates),
                    savedDetail: current?.view?.detail,
                    pendingVerification,
                    formatDate,
                    canFetch: canEdit,
                    onFetch: () => fetchDetails(),
                    lookup: { loading: lookup.loading, message: prefillOpen ? "" : lookup.message, cooldownLeft },
                    tax: current?.view?.tax,
                    dirty: canSave,
                    billingCountryName,
                    originalPan: edit.original?.pan,
                    isCompany,
                }}
            />
        ),
        address: (
            <AddressSection
                {...sectionProps}
                meta={{
                    countries: lists.countries,
                    countriesError: !!lists.errors.countries,
                    states: billingCountryId ? (lists.statesByCountry[billingCountryId] || []) : [],
                    statesError: !!(billingCountryId && lists.errors[`states:${billingCountryId}`]),
                }}
            />
        ),
        contacts: <ContactsSection {...sectionProps} isEntity={!!selected} />,
        classification: <ClassificationSection {...sectionProps} meta={{ masters: lists.masters, mastersError: !!lists.errors.masters }} />,
        remarks: <RemarksSection {...sectionProps} />,
        documents: <DocumentsSection key={`${dbId}:${selected || "company"}`} dbId={dbId} subCompanyId={selected || null} documents={current?.view?.detail?.documents} hasRecord={!!current?.view?.detail?._id} canEdit={canEdit} profileTitle={profileTitle} onChange={onDocuments} />,
    };
    const openPrefill = () => { setLookup(l => ({ ...l, message: "" })); setPrefillOpen(true); };
    const prefillCard = (
        <div className="u_flex u_align-center u_gap-15 u_bg-white u_b-light u_radius-8 u_px-20 u_py-15 u_mb-20">
            <span className="u_flex u_align-center u_content-center u_round-radius u_p-10 u_flex-shrink u_bg-blue-1">
                <Icon.Download fill={COLOR.u_blue} size={16} />
            </span>
            <div className="u_flex-1">
                <p className="u_font-14 u_color-title u_fw-600">Have the customer's GSTIN?</p>
                <p className="u_font-12 u_color-font u_mt-5">Fetch the legal name, PAN, state and address from the GST portal. You review every change before it is filled in.</p>
            </div>
            <div className="u_minw-170 u_maxw-170 u_flex-shrink">
                <UButton variant="blue" title="Prefill from GST" disabled={busy || lookup.loading} onClick={openPrefill}>
                    <span className="u_flex u_align-center u_content-center u_gap-10"><Icon.Download fill={COLOR.u_white} size={14} /><span>Prefill from GST</span></span>
                </UButton>
            </div>
        </div>
    );

    return (
        <div className="u_flex u_flex-col u_h-full u_overflow-hidden">
            <div className="u_header-filters u_content-header">
                <div className="u_flex u_align-center u_gap-10">
                    <h2>Billing Details</h2>
                    <UTags className="u_ib" color={notSetUp ? COLOR.u_orange : COLOR.u_green} title={notSetUp ? "Not set up" : "Set up"} />
                    {editing && <span className="u_font-12 u_color-font">Editing {profileTitle}</span>}
                </div>
                <div className="u_flex u_align-center u_gap-10">
                    <UPopup params={{ className: "u_tooltip" }} desc={<span>View change history</span>}>
                        <div className="u_icon-rollover u_filters-icon u_cp" onClick={openHistory}>
                            <Icon.History fill={COLOR.u_icon_bg} size={18} />
                        </div>
                    </UPopup>
                    {!editing && canEdit && !notSetUp && (
                        <div className="u_minw-120 u_maxw-120">
                            <UButton variant="blue" type="Edit" title="Edit" disabled={busy} onClick={startEdit} />
                        </div>
                    )}
                    {editing && (
                        <>
                            <div className="u_minw-110 u_maxw-110">
                                <UButton disabled={busy} variant="white" type="cancel" title="Cancel" onClick={cancel} />
                            </div>
                            <div className="u_minw-110 u_maxw-110">
                                <UButton disabled={busy || !canSave} loading={saving} variant="blue" type="Save" title="Save" onClick={save} />
                            </div>
                        </>
                    )}
                </div>
            </div>
            <div className="u_flex-1 u_overflow-hidden u_bg-layout">
                <UCustomScrollBar>
                    <div className="u_p-20">
                        {loadError && (
                            <div className="u_flex u_align-center u_content-between u_bg-red-1 u_radius-4 u_p-10 u_mb-20">
                                <p className="u_font-12 u_fw-600 u_color-red">{loadError}</p>
                                <div className="u_minw-100 u_maxw-100"><UButton variant="white" title="Retry" onClick={() => read({ keep: selected })}>Retry</UButton></div>
                            </div>
                        )}
                        {saveError.text && (
                            <div className="u_flex u_align-center u_content-between u_bg-red-1 u_radius-4 u_p-10 u_mb-20">
                                <p className="u_font-12 u_fw-600 u_color-red">{saveError.text}</p>
                                {saveError.reload && <div className="u_minw-100 u_maxw-100"><UButton variant="white" title="Reload" onClick={() => read({})}>Reload</UButton></div>}
                            </div>
                        )}
                        {editing && notSetUp && (
                            <div className="u_p-10 u_bg-orange-1 u_radius-4 u_mb-20">
                                <p className="u_font-12 u_color-font">New billing profile for {profileTitle}. Fill in the details and press Save. Invoices can be created once it is saved.</p>
                            </div>
                        )}
                        {editing && !String(form?.gstin || "").trim() && prefillCard}
                        <ScopeSection
                            billingMode={form.billingMode}
                            savedMode={data.billingMode}
                            onChange={onChange}
                            disabled={disabled}
                            editing={editing}
                            isCompany={isCompany}
                            switcher={showSwitcher ? <EntitySwitcher profiles={profiles} selected={selected} onSelect={selectProfile} disabled={busy} /> : null}
                        />

                        {!editing && notSetUp && (
                            <div className="u_bg-white u_b-light u_radius-8 u_py-30 u_px-20 u_flex u_direction-column u_align-center u_text-center">
                                <span className="u_flex u_align-center u_content-center u_round-radius u_bg-blue-1 u_p-15 u_mb-15"><Icon.Rupees fill={COLOR.u_blue} size={28} /></span>
                                <h4>{isCompany ? "Set up billing details" : "Set up this legal entity's billing details"}</h4>
                                <p className="u_font-14 u_color-font u_mt-10 u_maxw-560">
                                    {isCompany
                                        ? "This company has no billing profile yet, so invoices for it cannot be created. Add who we bill, the GST registration, the place of supply and the billing address."
                                        : "This legal entity has no billing profile yet. Add its legal name, GST registration and billing address."}
                                </p>
                                {canEdit ? (
                                    <div className="u_flex u_align-center u_gap-15 u_mt-20">
                                        <div className="u_minw-200 u_maxw-200">
                                            <UButton variant="white" title="Prefill from GST portal" disabled={busy} onClick={() => { startEdit(); openPrefill(); }}>Prefill from GST portal</UButton>
                                        </div>
                                        <div className="u_minw-200 u_maxw-200">
                                            <UButton variant="blue" title="Add manually" disabled={busy} onClick={startEdit}>Add manually</UButton>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="u_font-12 u_color-orange u_mt-15">Ask someone with Billing Details edit access to add it.</p>
                                )}
                            </div>
                        )}

                        {!editing && notSetUp && isCompany && (
                            <div className="u_row u_mt-20">
                                <ClassificationCards classification={data.classification} />
                            </div>
                        )}

                        {!editing && !notSetUp && (
                            <BillingDetailView
                                view={current?.view}
                                isCompany={isCompany}
                                billingMode={data.billingMode}
                                isNonEssEnabled={data.isNonEssEnabled === true}
                                classification={data.classification}
                                countries={lists.countries}
                                states={allStates}
                                formatDate={formatDate}
                            />
                        )}

                        {!editing && (
                            <div className="u_bg-white u_b-light u_radius-8 u_p-20 u_mb-20">
                                <DocumentsSection key={`${dbId}:${selected || "company"}:view`} dbId={dbId} subCompanyId={selected || null} documents={current?.view?.detail?.documents} hasRecord={!!current?.view?.detail?._id} readOnly profileTitle={profileTitle} />
                            </div>
                        )}

                        {editing && (
                            <>
                                <PrimarySection
                                    {...sectionProps}
                                    onPrimary={onPrimary}
                                    onPrimaryInvoice={onPrimaryInvoice}
                                    meta={{ isCompany, savedMode: data.billingMode, currencies: lists.currencies }}
                                />
                                <div className="u_bg-white u_b-light u_radius-8 u_mb-20">
                                    <UTabs selectedTab={activeTab} func={e => setActiveTab(e)} className="u_px-20">
                                        <TabHeader>{formTabs.map(tabLabel)}</TabHeader>
                                        <TabContent>{formTabs.map(t => <React.Fragment key={t.key}>{panels[t.key]}</React.Fragment>)}</TabContent>
                                    </UTabs>
                                </div>
                            </>
                        )}
                    </div>
                </UCustomScrollBar>
            </div>

            {prefillOpen && (
                <PrefillModal
                    initialGstin={form.gstin}
                    lookup={{ loading: lookup.loading, message: lookup.message, cooldownLeft }}
                    onFetch={(g) => fetchDetails(g)}
                    onClose={() => setPrefillOpen(false)}
                />
            )}

            {lookup.open && lookup.result && (
                <GstinVerifyModal
                    result={lookup.result}
                    changes={portalPatch(form, lookup.result.data, lookup.result.decoded, portalLists)}
                    formatDate={formatDate}
                    formatDateTime={formatDateTime}
                    onUse={applyPortal}
                    onClose={() => setLookup(l => ({ ...l, open: false }))}
                />
            )}

            <ChangeHistoryModal
                open={history.open}
                title={`Billing Details History - ${profileTitle}`}
                loading={history.loading}
                emptyText={history.notSaved ? "This profile is not saved yet, so it has no history." : history.error ? `${history.error} - close and try again.` : "No changes saved yet."}
                events={events}
                onClose={closeHistory}
            />
        </div>
    );
};

export default BillingDetails;
