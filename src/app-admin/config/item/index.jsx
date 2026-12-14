/**
 * =========================================================================================
 * Component - Business Category List
 * =========================================================================================
 *
 **/

import React, { useEffect, useState } from 'react';
import * as Icon from "ubs-icons";
import { useHistory, useRouteMatch } from "react-router-dom";
import { useDispatch } from "react-redux";
import { COLOR } from "ubs-framework/v2/common/constant";
import { errorFocus, isMobileDevice, notificationToast } from "ubs-framework/v2/common/function";
import useUAlert from "ubs-framework/v2/UAlert";
import UInput from "ubs-framework/v2/UInput";
import UPopup from "ubs-framework/v2/UPopup";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import Validator from "simple-react-validator";
import { useRef } from "react";
import { useForceUpdate } from "ubs-framework/v2/hooks/useForceUpdate";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import Pagination from 'ubs-framework/v2/common/UPagination';
import SubHeader from "../../../common/components/sub-header";
import { PAGINATION } from "../../../common/constant";
import Skeleton from "ubs-framework/v2/skeleton";
import { createItem, deleteItem, readItems, updateItem } from "../../../store/action/setting";

const Item = () => {
    const alert = useUAlert();
    const { path } = useRouteMatch();
    const dispatch = useDispatch();
    const history = useHistory();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message) => <div className="u_error">{message}</div>,
        autoForceUpdate: { forceUpdate }
    }));
    const [dataLoading, setDataLoading] = useState(true);
    const [list, setList] = useState([]);
    const [filter, setFilter] = useState({
        type: 'all',
        search: "",
        currentPage: PAGINATION?.CURRENT_PAGE,
        limit: PAGINATION?.LIMIT,
    });
    const [name, setName] = useState('');
    const [totalRecord, setTotalRecord] = useState(0);
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState("");
    const _S_IL = useUAC("settings", "item");

    const getData = () => {
        setDataLoading(true);
        dispatch(readItems({
            currentPage: filter.currentPage,
            limit: filter.limit,
            search: filter.search
        }, (res) => {
            setList(res?.data?.result || []);
            setTotalRecord(res?.data?.totalRecords || []);
            setDataLoading(false);
        }));
    };
    const onPageChange = () => {
        document.querySelector(`.u_employee-fields-common`)?.scrollIntoView({ behavior: "smooth" });
    };
    const onChangePagination = (data) => {
        setFilter(prev => ({
            ...prev,
            currentPage: data?.currentPage,
            limit: data?.limit,
        }));
    };

    useEffect(() => {
        getData()
    }, [filter]);

    const handle = {
        change: (e) => setFilter({ type: e?.value }),
        edit: (id) => history.push(`${path}/edit/${id}`),
        keyDown: e => {
            if (e.keyCode === 13) handle.add()
        },
        add: () => {
            if (validator?.current?.allValid()) {
                dispatch(createItem({
                    name
                }, (res) => {
                    if (res?.statusCode === 412) {
                        alert.show({ title: 'Field Already Exists.', description: res?.message });
                    }
                    if (res?.statusCode === 200) {
                        notificationToast("success", "Created", "Item Created successfully!");
                        getData();
                    }
                }));
                setName('');
                setFilter(prev => ({ ...prev, search: '' }));
                validator.current.hideMessages();
                getData();
            } else {
                validator.current.showMessages();
                errorFocus();
            }
        },
        search: (value) => {
            setFilter(prev => ({ ...prev, search: value, currentPage: 1 }));
        },
        delete: (id) => {
            alert.show({
                title: `Delete Item`,
                description: `Are you sure you want to delete this Item?`,
                icon: (
                    <span className="u_m-auto u_red-bgicon">
                        <Icon.Delete fill="#FF6961" size={34} />
                    </span>
                ),
                onSubmit: () => {
                    dispatch(deleteItem({ _id: id }, (res) => {
                        if (res?.statusCode === 409) {
                            alert.show({
                                title: "Field Already in Use",
                                description: "You can't delete this Item because it is already in use."
                            });
                        } else if (res?.statusCode === 200) {
                            notificationToast("success", "Deleted", "Item deleted successfully!");
                            getData();
                        }
                    }));
                }
            });
        },
        Update: (item) => {
            setEditingId(null);
            const trimmed = editName.trim();
            if (!trimmed || trimmed === item.name) return;
            dispatch(updateItem({
                _id: item._id,
                name: trimmed,
            }, (res) => {
                if (res?.statusCode === 200) {
                    notificationToast("success", "Updated", "Item updated successfully!");
                    getData();
                }
                if (res?.statusCode === 412) {
                    alert.show({ title: 'Filed Already Exists.', description: res?.message });
                }
            }));
        },
    };

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader text={`${totalRecord} Items`} />
                    <div className="u_flex u_align-center">
                        <UFilterSearch search={filter?.search} onSearch={handle.search} />
                        {_S_IL?.create && <UInput label="New Item"
                            hasError={validator.current.message('name', name, 'required|between:1,50,string')}
                            className="u_ml-10">
                            <input
                                placeholder=" "
                                // className="u_input-small"
                                value={name}
                                autoComplete="off"
                                onChange={e => setName(e.target.value)}
                                onKeyDown={handle.keyDown}
                                autoFocus={!isMobileDevice()}
                            />
                        </UInput>}
                        {_S_IL?.create && <span className="u_add-btn u_flex u_cp u_ml-10" onClick={handle.add}>
                            <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white} />
                        </span>}
                    </div>
                </div>
                <div className="u_employee-fields-master">
                    <UCustomScrollBar>
                        <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Item Name</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dataLoading ? (
                                        <tr><td colSpan="2"><Skeleton height={30} /></td></tr>
                                    ) : list?.length === 0 ? (
                                        <div>
                                            <UNoDataFound image="/images/no-data-found.svg" message="No data to display" />
                                        </div>
                                    ) : (
                                        list.map((item) => {
                                            return (
                                                <tr key={item?._id}>
                                                    <td>
                                                        {editingId === item._id ? (
                                                            <UInput hasError={false}>
                                                                <input
                                                                    className="u_input-small"
                                                                    type="text"
                                                                    value={editName}
                                                                    onChange={(e) => setEditName(e.target.value)}
                                                                    onBlur={() => handle.Update(item)}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === "Enter") handle.Update(item);
                                                                    }}
                                                                    autoFocus
                                                                />
                                                            </UInput>
                                                        ) : (
                                                            <span className={`u_cp fields ${_S_IL?.update ? "" : "u_disable"}`} onClick={() => { setEditingId(item._id); setEditName(item.name); }}>
                                                                {item.name}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <div className="u_table-resource-action">
                                                            <div className="u_cp u_table-resource-menu">
                                                                <span className="u_more-menu-icon">
                                                                    <Icon.HorizontalMenu fill={COLOR.u_icon_bg} size={20} />
                                                                </span>
                                                            </div>
                                                            {_S_IL?.delete && <div className="u_table-resource-buttons">
                                                                <UPopup params={{ className: "u_tooltip", disabled: isMobileDevice() }} desc={<span>Delete Item</span>}>
                                                                    <span className="u_icon-rollover u_cp" onClick={() => { handle.delete(item?._id); }}>
                                                                        <Icon.Delete size={16} fill={COLOR.u_blue} />
                                                                    </span>
                                                                </UPopup>
                                                            </div>}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </UCustomScrollBar>
                </div>
                <Pagination
                    onChange={onChangePagination}
                    onPageChange={onPageChange}
                    pageCount={totalRecord}
                    page={filter?.currentPage}
                    limit={filter?.limit}
                />
            </div>
        </React.Fragment>
    );
};

export default Item;
