/**
 * =========================================================================================
 * Component - UAssign - Assign Employees
 * =========================================================================================
 *
 **/

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useSelector} from "react-redux";
import PropTypes from 'prop-types';
import Select from "react-select";
import * as Icon from 'ubs-icons';
import UAvatar from "ubs-framework/v2/UAvatar";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UButton from "ubs-framework/v2/UButton";
import {getKeyName, getKeyValue} from "ubs-framework/v2/common/function";
import {COLOR, EMP_STATUS} from "../../constant";
import LSkeleton from "ubs-framework/v2/skeleton/list-skeleton";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import NoDataFound from "ubs-framework/v2/no-data-found";

const EmployeeGroupList = React.memo((props) => {

    const [open, setOpen] = useState(props?.index === 0)
    const count = useMemo(() => {
        let i = 0
        props?.list?.forEach(e => {
            if (props?.column === 'right' ? props?.assigned.includes(e?._id) : !props?.assigned.includes(e?._id)) i++
        })
        return i
    }, [props?.list])

    const handleOpen = () => {
        if (props?.groupBy) setOpen(!open)
    }

    useEffect(() => {
        setOpen(props?.groupBy ? props?.index === 0 : true)
    }, [props?.groupBy])

    return <>
        <div
            className={`u_assign-list__header ${props?.groupBy ? 'u_assign-list__header-group' : ''} ${count === 0 ? 'u_event-none' : ''}`}>
            <div className={`u_dashboard-title ${props?.groupBy ? 'u_cp' : ''}`} onClick={handleOpen}>
                <span className="u_one-line">{props?.groupName}</span>
                <p>({count})</p>
            </div>

            <div className="u_flex u_align-center">
                <span className="u_assign-list__header-btn" onClick={() => props?.onClick(props?.list)}>
                    {props?.column === 'right' ? "Remove All" : "Add All"}
                </span>

                {props?.groupBy &&
                <i className="u_ml-10" onClick={handleOpen}><Icon.DownArrow fill={COLOR?.u_font} size={14}/></i>}
            </div>

        </div>

        <div className={`u_assign-list__employees ${open ? 'active' : ''}`}>
            {open && props?.list?.map(data => {
                if (props?.column === 'right' ? props?.assigned.includes(data?._id) : !props?.assigned.includes(data?._id)) {
                    return <EmployeeList
                        key={data?._id}
                        userId={data?._id}
                        userName={`${data?.company}`}
                        profileImage={data?.logoURL}
                        active={data?.isEnabled}
                        assigned={props?.assigned.includes(data?._id)}
                        onClick={() => props?.onClick([data])}
                    />
                } else return null
            })}

        </div>
    </>
}, (prevProps, nextProps) => prevProps?.list === nextProps?.list)

EmployeeGroupList.propTypes = {
    index: PropTypes.number,
    groupName: PropTypes.string,
    list: PropTypes.arrayOf(PropTypes.object),
    column: PropTypes.string,
    onClick: PropTypes.func
}

EmployeeGroupList.defaultProps = {
    index: 0,
    groupName: '',
    list: [],
    column: 'right',
    onClick: () => {
    }
};

const EmployeeList = React.memo((props) => {

    return <div className={`u_assign-employee ${props?.active ? '' : 'u_assign-employee-inactive'}`}>
        <div className="u_ae__name">
            <UAvatar name={props?.userName}/>
            <div className="u_ae__info">
                <div className="u_ae__info-name">
                    <p className="u_one-line u_table-one-line"> {props?.userName} </p>
                    <span className="u_ae__info-shift">{props?.uacInfo?.name ? `(${props?.uacInfo?.name})` : ''}</span>
                </div>

                <span className="u_ae__info-job">{props?.department}</span>
            </div>
        </div>
        <button className={`u_ae__emp-action ${props?.assigned ? 'u_ae__emp-remove' : 'u_ae__emp-add'}`}
                onClick={() => props?.onClick()}>
            {
                props?.assigned ?
                    <Icon.Delete fill="#FF6961" size="14"/> :
                    <Icon.Plus fill="#FFFFFF" size="10"/>
            }
        </button>
    </div>
}, (prevProps, nextProps) => prevProps?.assigned === nextProps?.assigned)

EmployeeList.propTypes = {
    userName: PropTypes.string,
    profileImage: PropTypes.string,
    assigned: PropTypes.bool,
    active: PropTypes.bool,
    department: PropTypes.string,
    onClick: PropTypes.func
}

EmployeeList.defaultProps = {
    userName: '',
    profileImage: '',
    assigned: false,
    active: true,
    department: '-',
    onClick: () => {
    }
};

const UAssign = React.memo((props) => {
    const _DL_KV = useSelector(e => getKeyValue(e?.hrms?.departmentList));
    const _LL_KV = useSelector(e => getKeyValue(e?.hrms?.branchList));
    const _LL_SV = useSelector(e => getKeyValue(e?.hrms?.shiftList?.shiftList));

    const [groupBy, setGroupBy] = useState(null)
    const [filterBy, setFilterBy] = useState('active')
    const [search, setSearch] = useState('')
    const [employeeList, setEmployeeList] = useState([])
    const [employeeTab, setEmployeeTab] = useState('left')
    const [assigned, setAssigned] = useState([...props?.assignEmployee])
    const [dataLoading, setDataLoading] = useState(props?.loading)

    const addEmployee = useCallback((data) => {
        const ids = []
        data?.forEach(e => ids.push(e?._id))
        setAssigned(prevState => [...prevState, ...ids])
    }, [])
    const removeEmployee = useCallback((data) => {
        const ids = []
        data?.forEach(e => ids.push(e?._id))
        setAssigned(prevState => prevState?.filter(e => !ids.includes(e)))
    }, [])
    const save = () => {
        const newAssign = assigned?.filter(x => !props?.assignEmployee?.includes(x));
        const removeAssign = props?.assignEmployee?.filter(x => !assigned?.includes(x));
        props.save({
            newAssign,
            removeAssign,
            _id: props?._id,
            module: props?.module
        })
    }
    useEffect(() => {
        setAssigned([...props?.assignEmployee])
    }, [props?.assignEmployee])

    useEffect(() => {
        if (!props?.loading) {
            const result = []
            const filteredList = []
            props?.user?.forEach(e => {
                const name = `${e?.company}`?.toLocaleLowerCase()
                const param = search?.toLocaleLowerCase()
                if ((search?.length ? name?.includes(param) : true) && (filterBy === "all" || (filterBy === "active" && e?.isEnabled) || (filterBy === "inactive" && !e.isEnabled))) filteredList.push(e)
            })
            const list = filteredList?.reduce((r, a) => {
                const key = groupBy === 'location' ? a?.location : (groupBy === 'shift' ? a?.shift : (groupBy === 'department' ? a?.department : null));
                r[key] = [...r[key] || [], a];
                return r
            }, []);

            for (let key in list) {
                if (list.hasOwnProperty(key)) result.push({[groupBy]: key, list: list[key]});
            }
            setEmployeeList(result)
            setDataLoading(false)
        }
    }, [groupBy, search, assigned, filterBy]);
    return (
        <UModal
            open={true}
            maxWidth={900}
            className="u_assign_employees u_sidebar-modal"
            onClose={() => props?.close()}
            position={'right'}
            header={
                <div className="u_assign-header">
                    <div className="u_assign-header__title">
                        <h4>Assign Organizations</h4>
                        <p className="u_mt-5 u_one-line">{props?.header} - {props?.name}</p>
                    </div>
                    <div className="u_assign-header__filters">
                        <UFilterSearch search={search} onSearch={search => setSearch(search)}/>

                        <div className={`u_filters u_mr-10 ${filterBy ? 'u_filters-select-active' : ''}`}>
                            <Select
                                classNamePrefix="u_select"
                                options={EMP_STATUS}
                                placeholder=" "
                                value={getKeyName(EMP_STATUS, filterBy)}
                                onChange={(e) => setFilterBy(e?.value)}
                                inputProps={{autoComplete: 'off'}}
                            />
                        </div>

                    </div>
                </div>
            }
            footer={<div className="u_row u_pl-20 u_pr-20">
                <div className="u_col-8"/>
                <div className="u_col-2">
                    <UButton variant="white" type="cancel" onClick={() => props.close()}/>
                </div>
                <div className="u_col-2">
                    <UButton variant="blue" type="save" onClick={() => save()}/> {/*u_btn__disabled*/}
                </div>
            </div>}
        >
            <>
                <div className="u_assign-emp-body">
                    <div className="u_assign-tab u_route-tabs u_bb-light">
                        <ul className="u_flex u_align-center">
                            <li onClick={() => setEmployeeTab('left')}><span
                                className={`${employeeTab === 'left' ? 'active' : ''}`}>Unassigned</span></li>
                            <li onClick={() => setEmployeeTab('right')}><span
                                className={`${employeeTab === 'right' ? 'active' : ''}`}>Assigned</span></li>
                        </ul>
                    </div>
                    <div className="u_flex u_h-full">
                        <div
                            className={`u_assign-list u_assign-list-left ${groupBy ? 'u_assign-list-group' : ''} ${employeeTab === 'left' ? 'active' : ''}`}>
                            <UCustomScrollBar>
                                {groupBy && <div className="u_assign-list__header">
                                    <h6>All Organizations</h6>
                                </div>}
                                {dataLoading ? <LSkeleton col={1}/> : <React.Fragment>
                                    {employeeList.length === 0 ? (<NoDataFound/>) : employeeList?.map((list, i) =>
                                        <EmployeeGroupList
                                            key={list?._id}
                                            index={i}
                                            column="left"
                                            list={list?.list}
                                            assigned={assigned}
                                            groupName={list?.location ? (_LL_KV[list?.location] || 'Unassigned') : (list?.department ? (_DL_KV[list?.department] || 'Unassigned') : (list?.shift ? (_LL_SV[list?.shift] || 'Unassigned') : "All Organizations"))}
                                            onClick={(data) => addEmployee(data)}
                                            groupBy={groupBy}
                                        />)}
                                </React.Fragment>}
                            </UCustomScrollBar>
                        </div>

                        <div
                            className={`u_assign-list u_assign-list-right ${groupBy ? 'u_assign-list-group' : ''} ${employeeTab === 'right' ? 'active' : ''}`}>
                            <UCustomScrollBar>
                                {groupBy && <div className="u_assign-list__header">
                                    <h6>Assigned Organizations</h6>
                                </div>}
                                {dataLoading ? <LSkeleton/> : <React.Fragment>
                                    {employeeList.length === 0 ? (<NoDataFound/>) : employeeList?.map((list, i) =>
                                        <EmployeeGroupList
                                            key={list?._id}
                                            index={i}
                                            column="right"
                                            list={list?.list}
                                            assigned={assigned}
                                            groupName={list?.location ? (_LL_KV[list?.location] || 'Unassigned') : (list?.department ? (_DL_KV[list?.department] || 'Unassigned') : (list?.shift ? (_LL_SV[list?.shift] || 'Unassigned') : "Assigned Organizations"))}
                                            onClick={(data) => removeEmployee(data)}
                                            groupBy={groupBy}
                                        />)}
                                </React.Fragment>}
                            </UCustomScrollBar>
                        </div>
                    </div>
                </div>
            </>
        </UModal>
    );
});

UAssign.propTypes = {
    user: PropTypes.arrayOf(PropTypes.object),
    assignEmployee: PropTypes.arrayOf(PropTypes.string),
    loading: PropTypes.bool,
    close: PropTypes.func,
}

UAssign.defaultProps = {
    user: [],
    assignEmployee: [],
    loading: false,
    close: () => {
    },
};

export default UAssign;
