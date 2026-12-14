import React, {useEffect, useState} from 'react';
import ReleaseList from "./ReleaseList";
import Header from "../../../common/components/header";
import SubHeader from "../../../common/components/sub-header";
import {useParams} from "react-router-dom"
import {useDispatch, useSelector} from "react-redux";
import {clearCache, deleteVersionList, getVersionList} from "../../../store/action/release";
import Pagination from 'ubs-framework/v2/common/UPagination';
import * as Icon from "ubs-icons"
import AddReleaseComponent from "./addRelease";
import useDebouncedEffect from "use-debounced-effect";
import {LIMIT, PAGINATION, RELEASE_FILTER} from "../../../common/constant";
import ConfirmationModal from "../../../common/components/UPopup/ConfirmationModal";
import {notificationToast, fixed} from "ubs-framework/v2/common/function";
import Select from "react-select";
import {getKeyName} from "ubs-framework/v2/common/function";
import UButton from "ubs-framework/v2/UButton";
import useUAlert from "ubs-framework/v2/UAlert";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const NewRelease = () => {
    const dispatch = useDispatch()
    const alert = useUAlert();
    const _N_PR = useUAC("newRelease", "productReleases")
    const _VD = useSelector((e) => e.auth.versionData)
    const _VF = useSelector((e) => e.auth.versionFilter)
    const {module} = useParams()
    const [addNew, setAddNew] = useState(false);
    const [editProps, setEditProps] = useState({});
    const [search, setSearch] = useState('');
    const [deleteData, setDeleteData] = useState({
        open: false,
        id: "",
        version: ""
    });
    useDebouncedEffect(() => {
        dispatch({
            type: "VERSION_FILTER",
            payload: {search: search, limit: PAGINATION?.LIMIT, currentPage: PAGINATION?.CURRENT_PAGE}
        })
    }, LIMIT.DE_BOUNCING_TIME_OUT, [search])
    const handle = {
        change: (e) => {
            dispatch({
                type: "VERSION_FILTER",
                payload: {
                    status: e.value,
                    currentPage: PAGINATION?.CURRENT_PAGE
                }
            })
        },
        updateVersion: e => {
            alert.show({
                title: `Are you sure?`,
                description: `<h6>Are you sure you want to publish this release?</h6>`,
                icon: <span className="u_icon u_green-bgicon u_m-auto">
                    <Icon.ReleaseNote fill="#60B158" size={30}/>
                </span>,
                onSubmit: () => {
                    let appName = module.toUpperCase()
                    dispatch(clearCache(appName, res => {
                        notificationToast("success", "Success", "Cache Cleared Successfully!")
                    }))
                }
            })
        }
    }

    const sendParams = () => {
        const params = {
            appName: module?.toUpperCase(),
            limit: _VF.limit,
            currentPage: _VF.currentPage,
            status: _VF.status,
        }
        if (_VF?.search) {
            params["search"] = _VF?.search
            params["action"] = 'version'
        }
        dispatch(getVersionList(params, res => {
        }))
    }

    useEffect(() => {
        sendParams()
    }, [_VF, module]);

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        dispatch({type: "VERSION_FILTER", payload: {limit: data.limit, currentPage: data.currentPage}})
    }
    const deleteRelease = (data) => {
        setDeleteData({open: true, id: data?._id, version: data?.versions})
    }
    const openCreateModal = (editData) => {
        setAddNew(true)
        if (editData?._id) {
            setEditProps(editData)
        } else {
            setEditProps("")
        }
    }
    const deleteVersion = () => {
        dispatch(deleteVersionList({id: deleteData?.id}, res => {
            if (res?.statusCode === 200) {
                notificationToast("success", "Deleted", "Version deleted!")
                setDeleteData({open: false})
                dispatch({
                    type: "VERSION_FILTER",
                    payload: {
                        limit: _VF?.limit,
                        currentPage: (_VD?.versions?.length === 1 && _VF?.currentPage > 1) ? _VF?.currentPage - 1 : _VF?.currentPage
                    }
                })
            }
        }))
    }

    return (<React.Fragment>
        <Header text={"Versions"}/>
        <div className="u_layout-list">
            <div className="u_header-filters u_version-btn">
                <div className="u_flex u_align-center">
                    <SubHeader text={`${module === 'chat' ? 'Chat' : module.toUpperCase()}`}/>
                    {_N_PR?.update && <UButton variant="blue" type="Update Version" onClick={() => handle.updateVersion()}/>}
                </div>

                <div className="u_header-filters-list">
                    <div className="u_flex u_align-center u_content-end">
                        <div className="u_header-filters-list u_filters-searchbar">
                            <div className="u_form-group u_flex u_align-center u_content-end">
                                <input type="text"
                                       className={` u_input-search ${search.length !== 0 && 'u_focused-input'}`}
                                       placeholder="Search"
                                       onInput={(e) => e.target.value = e.target.value.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1')}
                                       name="search" onChange={(e) => setSearch(e.target.value)} value={search}
                                       maxLength={100} autoComplete='off'/>
                                {
                                    search.length !== 0 &&
                                    <span className="u_delete-icon u_cp" onClick={() => setSearch('')}>
                                        <Icon.Close size={14} fill="#4e525f"/></span>
                                }
                            </div>
                        </div>
                        <div className={`u_filters u_filters-select-active`}>
                            <div className="u_form-group">
                                <Select classNamePrefix="u_select"
                                        value={getKeyName(RELEASE_FILTER, _VF?.status)}
                                        options={RELEASE_FILTER}
                                        onChange={(e) => handle.change(e)}
                                        menuPlacement={'auto'}
                                        maxMenuHeight={150}
                                >
                                </Select>
                            </div>
                        </div>
                        {_N_PR?.create && <span className="u_add-btn u_flex u_cp u_ml-10" onClick={openCreateModal}>
                            <Icon.Plus size={16} className="u_m-auto" fill="#FFFFFF"/>
                        </span>}
                    </div>
                </div>
            </div>
            <ReleaseList delete={deleteRelease} editRelease={openCreateModal}/>
            {addNew && <AddReleaseComponent edit={editProps} openModal={addNew} onClose={() => {
                setAddNew(false)
            }}/>}
            {deleteData?.open &&
            <ConfirmationModal open={deleteData?.open} close={() => setDeleteData({open: false})}
                               description={`Are you sure want to delete the `}
                               header={`Delete Version`}
                               name={fixed(deleteData?.version, 2)}
                               icon={<span
                                   className="u_icon u_red-bgicon u_m-auto"><Icon.Delete
                                   fill="#FF6961" size={34}/></span>}
                               confirmationButton={<button onClick={deleteVersion} className="u_btn u_btn__lightblue"
                               >Delete</button>}

            />}
            <Pagination onChange={onChangePagination} onPageChange={onPageChange} pageCount={_VD?.totalRecords}
                        page={_VF?.currentPage} limit={_VF?.limit}/>
        </div>
    </React.Fragment>);
};

export default NewRelease;
