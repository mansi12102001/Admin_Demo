import React, {useEffect, useState} from 'react';
import Header from "../../../common/components/header";
import {useParams} from "react-router-dom"
import VersionList from "./VersionList";
import SubHeader from "../../../common/components/sub-header";
import * as Icon from "ubs-icons"
import {getReleaseList} from "../../../store/action/release";
import {useDispatch, useSelector} from "react-redux";
import AddVersion from "./AddVersion";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const ShowRelease = () => {
    const _N_PR = useUAC("newRelease", "productReleases")
    const _RD = useSelector((e) => e.auth.releaseData?.release)
    const _RV = useSelector((e) => e.auth.releaseData?.version)
    const _RSL = useSelector((e) => e.auth.releaseData?.searchList)
    const _RF = useSelector((e) => e.auth.releaseFilter)
    const dispatch = useDispatch()
    const {module, id} = useParams()
    const [openModal, setOpenModal] = useState(false);
    const [search, setSearch] = useState("");
    const sendParams = () => {
        const params = {
            "id": id,
            "isActivated": "active"
        }
        dispatch(getReleaseList(params, res => {
            }
        ))
    }
    useEffect(() => {
        sendParams()
    }, [_RF]);
    const addNewVersion = () => {
        setOpenModal(true)
    }

    useEffect(() => {
        let arr = []
        if (search.length !== 0) {
            _RSL?.map((data) => {
                if (data.title.toLowerCase().includes(search.toLowerCase())) arr.push(data)
            })
        } else arr = _RSL
        dispatch({type: "RELEASE_DATA", payload: {release: arr}})
    }, [search]);
    return (
        <React.Fragment>
            <Header text={`${module} / Version ${_RV || ""}`} button={true} history={`/release/${module}`}/>
            <div className="u_layout-list">
                <div className="u_header-filters">
                    <SubHeader
                        text={`${_RD?.length || 0}  Release Notes`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_header-filters-list u_filters-searchbar">
                                <div className="u_form-group u_flex u_align-center u_content-end">
                                    <input type="text"
                                           className={` u_input-search ${search.length !== 0 && 'u_focused-input'}`}
                                           placeholder="Search"
                                           name="search" onChange={(e) => setSearch(e.target.value)} value={search}
                                           maxLength={100} autoComplete={"off"}/>
                                    {
                                        search.length !== 0 &&
                                        <span className="u_delete-icon u_cp" onClick={() => setSearch('')}>
                                            <Icon.Close size={14} fill="#4e525f"/></span>
                                    }
                                </div>
                            </div>
                            {_N_PR?.create && <span className="u_add-btn u_flex u_cp u_ml-10" onClick={addNewVersion}>
                                <Icon.Plus size={19} className="u_m-auto" fill="#FFFFFF"/>
                            </span>}
                        </div>
                    </div>
                </div>
                <VersionList/>
                {openModal && <AddVersion openModal={openModal} onClose={() => {
                    setOpenModal(false)
                }}/>}
            </div>

        </React.Fragment>
    );
};

export default ShowRelease;
