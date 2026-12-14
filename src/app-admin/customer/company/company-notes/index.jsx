import React, {useState, useRef, useMemo, useEffect} from 'react'
import * as Icon from 'ubs-icons'
import UDateRangePicker from 'ubs-framework/v2/UDateRangePicker';
import { COLOR } from "../../../../common/constant";
import AddNotes from './AddNotes';
import { getNote, editNote, deleteNote } from '../../../../store/action/notes';
import { useDispatch, useSelector } from 'react-redux';
import useUAlert from "ubs-framework/v2/UAlert";
import { useParams } from 'react-router-dom';
import { notificationToast } from 'ubs-framework/v2/common/function';
import NotesFeed from './components/NotesFeed';
import PinnedNotesSection from './components/PinnedNotesSection';
import {getAdminUserList} from "../../../../store/action/setting";
import {getKeyName} from "ubs-framework/v2/common/function";
import { FilterSelect } from "ubs-framework/v2/common/UFilters/FilterSelect/filter-select";
const CompanyNotes = () => {
    const [openModal, setOpenModal] = useState(false)
    const [editProps, setEditProps] = useState(null)
    const [viewMode, setViewMode] = useState(false)
    const [clearDate, setClearDate] = useState(false)
    const dispatch = useDispatch()
    const noteList = useSelector(state => state.auth.noteList)
    const _NF = useSelector(state => state.auth.NoteFilter)
    const _AUD = useSelector(e => e.auth.adminUserData);

    const allUserList = Array.isArray(_AUD?.organizations)
        ? _AUD.organizations.map(user => ({
            label: `${user.firstName} ${user.lastName}`.trim(),
            value: user._id,
        })).sort((a, b) => a.label.localeCompare(b.label))
        : [];

    const { orgId } = useParams()
    const alert = useUAlert()

    useEffect(() => {
        dispatch(getAdminUserList({}, res => {
            if (res?.statusCode === 200) {
            }
        }))
    }, []);

    const pinnedNotes = useMemo(() => {
        if (!noteList?.list) return [];
        return noteList.list.filter(note => note.isPinned);
    }, [noteList?.list]);

    const allNotes = useMemo(() => {
        if (!noteList?.list) return [];
        return noteList?.list?.filter(note => !note?.isPinned);
    }, [noteList?.list]);

    const handle = {
        togglePin: (data) => {
            const formData = new FormData();
            formData.append('noteId', data.note_id || data._id);
            formData.append('orgId', orgId);
            formData.append('isPinned', !data.isPinned);
            formData.append('note', data.note || '');
            formData.append('title', data.title || '');
            formData.append('category', data.category || '');

            dispatch(editNote(formData, (res) => {
                if (res?.statusCode === 200) {
                    notificationToast('success', 'Updated', `Note ${!data.isPinned ? 'pinned' : 'unpinned'} successfully!`);
                    fetchNotes();
                }
            }));
        },
        edit: (data) => {
            // Set edit data for inline editor (no popup)
            setEditProps(data)
            setViewMode(false)
        },
        view: (data) => {
            setOpenModal(true)
            setEditProps(data)
            setViewMode(true)
        },
        closeModal: () => {
            setOpenModal(false)
            setEditProps(null)
            setViewMode(false)
        },
        cancelEdit: () => {
            setEditProps(null)
        },
        delete: (data) => {
            alert.show({
                title: 'Are you sure?',
                description: 'You want to delete this note?',
                onConfirm: () => {
                    const payload = {
                        noteId: data._id,
                        orgId: orgId
                    }
                    dispatch(deleteNote(payload, (res) => {
                        if (res?.statusCode === 200) {
                            notificationToast('success', 'Delete', `Note deleted successfully`);
                            fetchNotes();
                        }
                    }))
                }
            })
        },
        dateChange: (dates) => {
            if (dates?.startDate && dates?.endDate) {
                dispatch({
                    type: "NOTE_FILTER",
                    payload: {
                        startDate: dates.startDate,
                        endDate: dates.endDate
                    }
                });
                setClearDate(false);
            } else {
                // Clear dates
                dispatch({
                    type: "NOTE_FILTER",
                    payload: {
                        startDate: null,
                        endDate: null
                    }
                });
                setClearDate(true);
            }
        },
        change: (e)=> {
            dispatch({
                type: "NOTE_FILTER",
                payload: {user: e}
            });
        }
    }

    const fetchNotes = () => {
        const params = {
            orgId: orgId
        };
        if (_NF?.search) params.search = _NF?.search
        if (_NF?.startDate) params.startDate = _NF?.startDate
        if (_NF?.endDate) params.endDate = _NF?.endDate
        if (_NF?.user) params.filter = {userId:_NF?.user?.value}

        dispatch(getNote(params));
    };
    useEffect(() => {
        fetchNotes();
    }, [orgId,_NF])


    return (
        <React.Fragment>
            <div className="u_layout-list u_bt-light u_h-full u_flex u_flex-col">
                {/* Header Section */}
                <div className="u_header-filters u_content-header">
                    <h2>Notes</h2>
                    <div className="u_flex u_align-center">
                        <div className={`u_filters ${_NF?.user ? 'u_filters-select-active' : ''}`}>
                            <FilterSelect
                                params={{
                                    options: allUserList,
                                    value: getKeyName(allUserList, _NF?.user || ''),
                                    onChange: (e) => handle.change(e, 'user'),
                                    isClearable: true,
                                    placeholder: 'user'
                                }}
                                type="user"
                            />
                        </div>
                        <div className={`u_filter u_filter-daterange`}>
                            <UDateRangePicker
                                startDate={_NF?.startDate}
                                endDate={_NF?.endDate}
                                onClose={handle.dateChange}
                                maxDate={new Date()}
                                tooltipClass="u_dateRange-tooltip"
                                clearState={clearDate}
                                isClearable={true}
                            />
                        </div>
                    </div>
                </div>

                {/* 60/40 Split Layout */}
                <div className="u_notes-chat-container u_flex u_flex-1 u_overflow-hidden">
                    {/* Left Section - 65% - All Notes Feed */}
                    <div style={{width: '65%'}} className={"u_br-light u_bg-thead"}>
                        <NotesFeed
                            notes={allNotes}
                            dataLoading={false}
                            onTogglePin={handle.togglePin}
                            onEdit={handle.edit}
                            onView={handle.view}
                            onDelete={handle.delete}
                            orgId={orgId}
                            onNoteAdded={fetchNotes}
                            editProps={editProps}
                            onCancelEdit={handle.cancelEdit}
                        />
                    </div>

                    {/* Right Section - 35% - Pinned Notes */}
                    <div style={{maxWidth:'35%'}} className={"u_w-full"}>
                        <PinnedNotesSection
                            notes={pinnedNotes}
                            onTogglePin={handle.togglePin}
                            onEdit={handle.edit}
                            onView={handle.view}
                            onDelete={handle.delete}
                        />
                    </div>
                </div>
            </div>
            {openModal && viewMode && <AddNotes openModal={openModal} onClose={handle.closeModal} orgId={orgId} editProps={editProps} setEditProps={setEditProps} viewMode={viewMode}/>}
        </React.Fragment>
    )
}

export default CompanyNotes
