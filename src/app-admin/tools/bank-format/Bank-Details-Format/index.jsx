import React, {useEffect, useRef, useState} from 'react';
import Header from "../../../../common/components/header";
import UInput from "ubs-framework/v2/UInput";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import {BANK_DATA_TYPE_OPTION, COLOR, FORMAT_OPTIONS} from "../../../../common/constant";
import {addBankFormat, fetchBankFormat, getBankFieldList, getBanks, updateBankFormat} from "../../../../store/action/banks";
import {useHistory, useParams} from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import Select from "react-select";
import * as Icon from 'ubs-icons';
import Validator from "simple-react-validator";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import UPopup from "ubs-framework/v2/UPopup";
import {notificationToast, isMobileDevice} from "ubs-framework/v2/common/function";
import UTabs from 'ubs-framework/v2/UTabs';
import TabHeader from 'ubs-framework/v2/UTabs/TabHeader';
import TabContent from 'ubs-framework/v2/UTabs/TabContent';
import {DragDropContext, Draggable, Droppable} from "react-beautiful-dnd";

const reorder = (list, startIndex, endIndex) => {
    const result = Array.from(list);
    const [removed] = result.splice(startIndex, 1);
    result.splice(endIndex, 0, removed);
    return result;
};

const BankFormatDetails = () => {
    const history = useHistory();
    const {id} = useParams();
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const _BFL = useSelector((e) => e.auth.bankFieldList);
    const _BL = useSelector((e) => e.auth.banks);
    const [flag, setflag] = useState(true);
    const [allValues, setAllValues] = useState({});
    const [employeeRows, setEmployeeRows] = useState([]);
    const [companyRows, setCompanyRows] = useState([]);
    const [activeTab, setActiveTab] = useState(0);

    const defaultData = [{header: '', field: '', type: '', format: ''},
        {header: '', field: '', type: '', format: ''},
        {header: '', field: '', type: '', format: ''},]
    useEffect(() => {
        getBank();
        getBankField();
    }, []);


    useEffect(() => {
        if (id && _BL?.data?.length && _BFL?.data?.length) {
            dispatch(fetchBankFormat({_id: id}, res => {
                if (res.statusCode === 200) {
                    setAllValues({
                        ...allValues,
                        bank: _BL?.data?.find(_ => _?.value === res?.data?.bank) || '',
                        description: res?.data?.description,
                        format: res?.data?.format,
                        isPrivate: res?.data?.isPrivate,
                        isShufflePayMethod: res?.data?.isShufflePayMethod,
                        isSeparateCreditDebitRows: res?.data?.isSeparateCreditDebitRows,
                        endOfDelimiter: res?.data?.endOfDelimiter
                    });

                    const mapFields = (items = [], isCompany = false) => 
                        items?.map(e => ({
                            format: FORMAT_OPTIONS?.find(opt => opt?.value === e?.format),
                            field: {
                                ..._BFL?.data?.find(field => field?.value === e?.ubsName),
                                type: BANK_DATA_TYPE_OPTION?.find(type => type?.value === e?.type),
                                sub: e?.options,
                            },
                            header: e?.name,
                            ...(isCompany && { rowNo: e?.rowNo })
                        })) || [];

                    const empList = mapFields(res?.data?.fields);
                    const comList = mapFields(res?.data?.companyFileHeader, true);

                    setEmployeeRows(empList);
                    setCompanyRows(comList);
                }
            }))
        }
        if (!id) {
            setEmployeeRows([...defaultData]);
            setCompanyRows([]);
        }
    }, [id, _BL, _BFL])

    const getBank = () => {
        dispatch(getBanks({}, res => {
            if (res.statusCode === 200) {
                setflag(false);
            }
        }))
    }
    const getBankField = () => {
        dispatch(getBankFieldList({}, res => {
            if (res.statusCode === 200) {
                setflag(false);
            }
        }))
    }

    const handle = {
        change: (e, name) => {
            setAllValues({...allValues, [name]: e});
        },
        changeSub: (e, name, i, flag, j, type) => {
            let row = type === 'company' ? JSON.parse(JSON?.stringify(companyRows)) : JSON.parse(JSON?.stringify(employeeRows));
            if (flag && row?.[i]?.field?.sub[j]) {
                row[i].field.sub[j].value = e
            } else {
                if (row?.[i]) row[i][name] = e;
            }
            if (type === 'company') setCompanyRows(row);
            else setEmployeeRows(row);
        },
        removeField: (i, type) => {
            let row = type === 'company' ? JSON.parse(JSON?.stringify(companyRows)) : JSON.parse(JSON?.stringify(employeeRows));
            if (row?.[i]) {
                if (validator?.current) {
                    validator.current.fields = {}
                }
                row?.splice(i, 1);
                if (type === 'company') setCompanyRows(row);
                else setEmployeeRows(row);
            }
        },
        addRow: (type) => {
            const isCompany = type === 'company';
            const rows = isCompany ? companyRows : employeeRows;
            
            let sectionValid = true;
            rows.forEach((_, index) => {
                if (!validator.current.fieldValid(`${type} header ${index}`)) sectionValid = false;
                if (!validator.current.fieldValid(`${type} field ${index}`)) sectionValid = false;
                if (isCompany && !validator.current.fieldValid(`${type} rowNo ${index}`)) sectionValid = false;
            });

            if (sectionValid) {
                let row = JSON.parse(JSON.stringify(rows));
                row.push({header: '', field: '', type: '', format: '', ...(isCompany && {rowNo: ''})});
                if (isCompany) setCompanyRows(row);
                else setEmployeeRows(row);
            } else {
                validator?.current?.showMessages();
            }
        },
        reorderRows: (result, type) => {
            const {source, destination} = result;
            if (!destination || source?.index === destination?.index) return;
            if (validator?.current) validator.current.fields = {};
            const setRows = type === 'company' ? setCompanyRows : setEmployeeRows;
            setRows(prev => reorder(prev, source.index, destination.index));
        },
        save: () => {
            if (validator?.current?.allValid()) {

                const mapRowsToFields = (rows = [], section) =>
                    rows.map(e => ({
                        type: e?.type?.value || 1,
                        options: e?.field?.sub,
                        format: e?.format?.value || '',
                        ubsName: e?.field?.value || '',
                        name: e?.header,
                        ...(section === 'company' && {rowNo: e?.rowNo})
                    }));

                const listEmployee = mapRowsToFields(employeeRows, 'employee');
                const listCompany = mapRowsToFields(companyRows, 'company');

                let param = {
                    bank: allValues?.bank?.value,
                    format: allValues?.format,
                    description: allValues?.description,
                    fields: listEmployee,
                    isPrivate: allValues?.isPrivate || false,
                    isShufflePayMethod: allValues?.isShufflePayMethod || false,
                    isSeparateCreditDebitRows: allValues?.isSeparateCreditDebitRows || false,
                }
                if(!!listCompany?.length) param.companyFileHeader = listCompany;
                if(allValues?.endOfDelimiter) param.endOfDelimiter = allValues?.endOfDelimiter;

                if (!id) {
                    dispatch(addBankFormat(param, res => {
                        if (res.statusCode === 200) {
                            notificationToast("success", "Added", "Successfully Added");
                            setflag(false);
                            history?.goBack();
                        }
                    }))
                } else {
                    param._id = id;
                    dispatch(updateBankFormat(param, res => {
                        if (res.statusCode === 200) {
                            setflag(false);
                            notificationToast("success", "Update", "Successfully Updated");
                            history?.goBack();
                        }
                    }))
                }
            } else {
                validator?.current?.showMessages();
            }
        }
    }
    return (
        <React.Fragment>
            <Header text={"bank list"}/>
            <div className="u_layout-list">
                <div className="u_header-filters u_align-center u_content-end">
                    <div className="u_header-filters-title">
                        <h5 className="u_flex u_align-center">
                            Bank Details Format
                        </h5>
                        <p>Add/Edit your bank details format</p>
                    </div>
                    <div className="u_flex u_align-center u_content-end">
                        <div className="u_flex">
                            <button className={`u_setting-btn u_btn__blue`}
                                    onClick={() => handle?.save()}>{`${id ? "Update" : "Save"}`}
                            </button>
                            <button className={`u_setting-btn u_btn__white u_ml-10`}
                                    onClick={() => history?.goBack()}>Cancel
                            </button>
                        </div>
                    </div>
                </div>
                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_p-20">
                            <div className="u_row u_mb-20">
                                <div className="u_col-4 u_mb-20">
                                    <UInput label="Bank Name" select asterisk selectValue={allValues?.bank}
                                            hasError={validator?.current.message('bank name', allValues?.bank, 'required')}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={_BL?.data}
                                            placeholder=" "
                                            name='bank'
                                            value={allValues?.bank}
                                            onChange={(e) => handle.change(e, 'bank')}
                                            maxMenuHeight={120}
                                        />
                                    </UInput>
                                </div>
                                <div className="u_col-4 u_mb-20">
                                    <UInput className="" label="Bank Format Name" asterisk
                                            hasError={validator?.current.message('format name', allValues?.format, 'required')}>
                                        <input name="text" placeholder=" " value={allValues?.format}
                                               onChange={(e) => handle.change(e?.target?.value, 'format')}
                                               className="u_login-input"/>
                                    </UInput>
                                </div>
                                <div className="u_col-4 u_mb-20">
                                    <UInput className="" label="End of Delimiter" 
                                            hasError={false}>
                                        <input name="text" placeholder=" " value={allValues?.endOfDelimiter}
                                               onChange={(e) => handle.change(e?.target?.value, 'endOfDelimiter')}
                                               className="u_login-input"/>
                                    </UInput>
                                </div>
                                <div className="u_col-4">
                                    <UInput label="Descriptions" textarea hasError={false}>
                                        <textarea maxLength={500}
                                                  onChange={(e) => handle.change(e?.target?.value, 'description')}
                                                  value={allValues?.description}
                                                  className="u_textarea u_textarea-six-rows" name="description"
                                                  placeholder=" "/>
                                    </UInput>
                                </div>
                                <div className='u_col-12 u_ib u_ml-15 u_flex u_align-center u_mt-20'>
                                    <UCheckBox
                                        id={'isPrivate'}
                                        label={'Enable this option to make the bank format Private. Only the assigned organisation can use it.'}
                                        checked={allValues?.isPrivate}
                                        onChange={(e) => setAllValues({...allValues, isPrivate: e.target.checked})}
                                    />
                                </div>
                                <div className='u_col-12 u_ib u_ml-15 u_flex u_align-center u_mt-20'>
                                    <UCheckBox
                                        id={'isShufflePayMethod'}
                                        label={'Enable this option to shuffle the payment methods in the downloaded bank format.'}
                                        checked={allValues?.isShufflePayMethod}
                                        onChange={(e) => setAllValues({...allValues, isShufflePayMethod: e.target.checked})}
                                    />
                                    <UPopup
                                        params={{className: "u_tooltip u_tooltip-full"}}
                                        desc={<span>Note: This option is effective only for payment records where the payment mode is WIB or IFT.</span>}
                                    >
                                        <div className="u_rollover u_cp u_ml-5 u_lh-0">
                                            <span className="u_cp"><Icon.InfoTooltip fill={COLOR.u_icon_bg} size={18}/></span>
                                        </div>
                                    </UPopup>
                                </div>
                                <div className='u_col-12 u_ib u_ml-15 u_flex u_align-center u_mt-20'>
                                    <UCheckBox
                                        id={'isSeparateCreditDebitRows'}
                                        label={'Enable this option to create separate credit and debit rows for each employee.'}
                                        checked={allValues?.isSeparateCreditDebitRows}
                                        onChange={(e) => setAllValues({...allValues, isSeparateCreditDebitRows: e.target.checked})}
                                    />
                                </div>
                            </div>
                            <UTabs
                                func={() => { }}
                                selectedTab={activeTab}
                                contentClass="u_hrms"
                            >
                                <TabHeader>
                                    <a>Employee Details</a>
                                    <a>Company Details</a>
                                </TabHeader>
                                <TabContent className="u_hrms">
                                    <div className="u_mb-20 animation-fade-in">
                                        <DraggableFieldList
                                            type="employee"
                                            rows={employeeRows}
                                            handle={handle}
                                            validator={validator}
                                            addLabel="Add New Employee Field"
                                        />
                                    </div>
                                    {activeTab === 0 && (
                                        <div className="u_mb-30 animation-fade-in">
                                            <DraggableFieldList
                                                type="company"
                                                rows={companyRows}
                                                handle={handle}
                                                validator={validator}
                                                addLabel="Add New Company Field"
                                            />
                                        </div>
                                    )}

                                </TabContent>
                            </UTabs>
                           
                        </div>
                    </UCustomScrollBar>
                </div>
            </div>
        </React.Fragment>
    );
};

export default BankFormatDetails;


const DraggableFieldList = ({type, rows, handle, validator, addLabel}) => (
    <React.Fragment>
        <DragDropContext onDragEnd={(result) => handle.reorderRows(result, type)}>
            <Droppable droppableId={`${type}-fields`} type={`${type}-field`}>
                {(provided) => (
                    <div ref={provided.innerRef} {...provided.droppableProps}>
                        {rows?.map((data, i) => (
                            <Draggable draggableId={`${type}-${i}`} index={i} key={`${type}-${i}`}>
                                {(dragProvided) => (
                                    <div ref={dragProvided.innerRef} {...dragProvided.draggableProps}>
                                        <MappedRow
                                            row={data}
                                            onChange={(e, name, idx, flag, subIdx) => handle?.changeSub(e, name, idx, flag, subIdx, type)}
                                            index={i}
                                            type={type}
                                            onDelete={(idx) => handle?.removeField(idx, type)}
                                            length={rows?.length}
                                            validator={validator}
                                            rows={rows}
                                            dragHandleProps={dragProvided.dragHandleProps}
                                        />
                                    </div>
                                )}
                            </Draggable>
                        ))}
                        {provided.placeholder}
                    </div>
                )}
            </Droppable>
        </DragDropContext>
        <div className="u_add-new-full u_text-center u_pb-10 u_pt-20">
            <div className="u_add-new u_ib u_cp">
                <div className="u_add-new-btn u_flex u_align-center" onClick={() => handle.addRow(type)}>
                    <Icon.Plus fill={COLOR.u_blue} size={16} />
                    <span className="u_ml-5">{addLabel}</span>
                </div>
            </div>
        </div>
    </React.Fragment>
);

const MappedRow = React.memo(({rows, row, onChange, index, type, length, onDelete, validator, dragHandleProps}) => {
    const _BFL = useSelector((e) => e.auth.bankFieldList);
    return (
        <div className="u_bank-details">
            <div className="u_bank-details u_mb-10 u_flex u_align-center u_mt-10">
                {dragHandleProps &&
                    <UPopup params={{className: "u_tooltip"}} desc={<span>Drag to reorder</span>}>
                        <span className="u_lh-0 u_mr-5 u_cp u_pb-10" {...dragHandleProps}>
                            <Icon.ThreeDotsVertical size={14} fill={COLOR.u_icon_bg}/>
                        </span>
                    </UPopup>
                }
                <h3 className="u_detail-title u_detail-title-plain">Map Fields {index + 1}</h3>
                {
                    length > 1 &&
                    <UPopup params={{className: "u_tooltip"}} desc={<span>Delete</span>}>
                        <span className="u_cp u_ml-10 u_pb-5" onClick={() => onDelete(index)}><Icon.Delete size={14}
                                                                                                           fill={COLOR.u_blue}/></span>
                    </UPopup>
                }
            </div>
            <div className="u_row u_mt-20">
                <div className="u_col-3 u_mb-20">
                    <UInput className="" label="File Headers" asterisk
                            hasError={validator.current.message(`${type} header ${index}`, row?.header, 'required|between:1,50,string')}>
                        <input name="text" onChange={(e) => onChange(e?.target?.value, 'header', index)}
                               value={row?.header}
                               placeholder=" " className="u_login-input"/>
                    </UInput>
                </div>
                <div className="u_col-4 u_mb-20">
                    <UInput label="Superworks Fields" select selectValue={row?.field} asterisk
                            hasError={validator.current.message(`${type} field ${index}`, row?.field, 'required')}>
                        <Select
                            className="u_input-select-inner"
                            classNamePrefix="u_select"
                            options={_BFL?.data?.filter(e => type === 'company' ? e?.isCompanyBaseField : !e?.isCompanyBaseField)}
                            placeholder=" "
                            name='field'
                            value={row?.field}
                            onChange={(e) => onChange(e, 'field', index)}
                            maxMenuHeight={150}
                        />
                    </UInput>
                </div>
                {/* <div className="u_col-3 u_mb-20">
                    <UInput className="" label="Type" select selectValue={row?.type}>
                        <Select
                            className="u_input-select-inner"
                            classNamePrefix="u_select"
                            options={BANK_DATA_TYPE_OPTION}
                            placeholder=" "
                            name='type'
                            value={row?.type}
                            onChange={(e) => onChange(e, 'type', index)}
                            maxMenuHeight={120}
                        />
                    </UInput>
                </div>*/}
                <div className="u_col-4 u_mb-20  u_flex u_align-center">
                    <UInput className="u_w-full" label="Select Format" select selectValue={row?.format}>
                        <Select
                            className="u_input-select-inner"
                            classNamePrefix="u_select"
                            options={FORMAT_OPTIONS}
                            placeholder=" "
                            name='format'
                            value={row?.format}
                            onChange={(e) => onChange(e, 'format', index)}
                            maxMenuHeight={120}
                        />
                    </UInput>
                </div>
                {type === 'company' && <div className="u_col-3 u_mb-20">
                    <UInput className="" label="Row No." asterisk
                            hasError={validator.current.message(`${type} rowNo ${index}`, row?.rowNo, 'required')}>
                        <input name="number" type='number' onChange={(e) => onChange(e?.target?.value, 'rowNo', index)}
                               value={row?.rowNo}
                               placeholder=" " className="u_login-input"/>
                    </UInput>
                </div>}
                {/*</div>*/}

                {/*<div className="u_bank-details u_row u_mb-20 u_pl-10">*/}
                {
                    row?.field && row?.field?.sub?.map((item, i) => {
                        return (
                            <div className="u_col-2 u_mb-20" key={i}>
                                <UInput className="" label={item?.name} hasError={false}>
                                    <input name="text"
                                           onChange={(e) => onChange(e?.target?.value, item?.name, index, true, i)}
                                           value={item?.value} placeholder=" " className="u_login-input"/>
                                </UInput>
                            </div>
                        )
                    })
                }

            </div>
        </div>
    )
})


