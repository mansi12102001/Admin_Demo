import React, {useCallback, useEffect, useRef, useState} from 'react'
import UCheckBox from "ubs-framework/v2/UCheckBox";
import * as Icon from 'ubs-icons';
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import UInput from "ubs-framework/v2/UInput";
import SWModuleCheckbox from './SWModuleCheckbox';
import UDatePicker from "ubs-framework/v2/UDatePicker";
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import {useParams} from "react-router-dom";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import {PAYMENT_DURATION, PRODUCT_LIST} from "../../../../common/constant";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR} from "ubs-framework/v2/common/constant";
import {getKeyName} from "ubs-framework/v2/common/function";
import Select from "react-select";
const PlanProduct = ({planKeys, setPlanKeys, setIsChange, selectedProduct, validator, readonly, companyAutoInvoice,_P_PI}) => {
    const {orgId} = useParams();
    const [search, setSearch] = useState('')
    const [allModuleSelect, setAllModuleSelect] = useState(false)
    const [copyProduct, setCopyProduct] = useState(false)
    const [copyProductList, setCopyProductList] = useState([]);
    const [copyLoading, setCopyLoading] = useState(false);

    const searchByFiltersChange = (value) => {
        let newData = {...planKeys}
        setSearch(value)

        Object.keys(newData[selectedProduct]).map(planKey => {
            if (planKey !== 'default' && !newData[selectedProduct][planKey]?.title?.toLowerCase()?.includes(value?.toLowerCase())) {
                newData[selectedProduct][planKey].hide = true
            } else {
                newData[selectedProduct][planKey].hide = false
            }
        })
        setPlanKeys(newData)
        setIsChange(true)
    }

    const handle = {
        selectAllModel: (e) => {
            if (readonly || !selectedProduct) return;
            let newData = {...planKeys}
            const {checked} = e.target;

            Object.entries(newData[selectedProduct]).map(([key, value]) => {
                if (key !== 'default' && !newData[selectedProduct][key]?.disabled) {
                    newData[selectedProduct][key].value = checked
                }
            })
            setPlanKeys(newData)
            setIsChange(true)
        },
        selectOneModel: (e, _o) => {
            if (readonly || !selectedProduct) return;
            let newData = {...planKeys}
            const {checked} = e.target;

            newData[selectedProduct][_o].value = checked
            setPlanKeys(newData)
            setIsChange(true)
        },
        change: (val, name, key) => {
            let newData = { ...planKeys };
            const target = newData[key].default;

            target[name] = (name === 'start' || name === 'end')
                ? (val ? (val instanceof Date ? val.toISOString() : new Date(val).toISOString()) : null)
                : val;

            const duration = target.payment_duration;
            if (duration) {
                if (['start', 'payment_duration'].includes(name) && target.start) {
                    const newEnd = calculateEndDate(new Date(target.start), duration);
                    if (newEnd) target.end = newEnd.toISOString();
                }
            }
            setPlanKeys(newData);
            setIsChange(true);
        },
        inputChange: (e, _o) => {
            if (!selectedProduct) return;
            let newData = {...planKeys}
            const {name, value} = e.target;

            newData[selectedProduct][_o][name] = value
            setPlanKeys(newData)
            setIsChange(true)
        },
        delete: (_o) => {
            if (!selectedProduct) return;
            let newData = {...planKeys}
            newData[selectedProduct][_o].limit = 0
            newData[selectedProduct][_o].price = 0
            setPlanKeys(newData)
            setIsChange(true)
        },
        openCopyModal: () => {
            setCopyProduct(true);
            setCopyProductList([]);
            setIsChange(true)
        },
        selectAllCopy: (e) => {
            const { checked } = e.target;
            const availableProducts = PRODUCT_LIST.filter(
                (key) => key !== selectedProduct && key !== 'payroll' && planKeys[key]?.default?.access === true
            );
            if (checked) {
                setCopyProductList(availableProducts);
            } else {
                setCopyProductList([]);
            }
        },
        selectCopy: (productKey) => {
            setCopyProductList(prev => {
                if (prev.includes(productKey)) {
                    return prev.filter(key => key !== productKey);
                } else {
                    return [...prev, productKey];
                }
            });
            setIsChange(true)
        },
        submitCopy: () => {
            if (!selectedProduct || copyProductList.length === 0) {
                return;
            }

            setCopyLoading(true);

            let newData = JSON.parse(JSON.stringify(planKeys));
            const sourceProduct = newData[selectedProduct];

            copyProductList?.forEach(targetProductKey => {
                if (newData[targetProductKey] && newData[targetProductKey].default) {
                    newData[targetProductKey].default = {
                        ...newData[targetProductKey].default,
                        minEmployee: sourceProduct.default.minEmployee,
                        price: sourceProduct.default.price,
                        start: sourceProduct.default.start,
                        end: sourceProduct.default.end,
                        note: sourceProduct.default.note,
                        payment_duration: sourceProduct.default.payment_duration
                    };
                    Object.keys(sourceProduct)?.forEach(moduleKey => {
                        if (moduleKey !== 'default' && newData[targetProductKey][moduleKey]) {
                            newData[targetProductKey][moduleKey] = {
                                ...newData[targetProductKey][moduleKey],
                                value: sourceProduct[moduleKey].value,
                                limit: sourceProduct[moduleKey].limit ?? 0
                            };
                        }
                    });
                    if (validator?.current?.fields) {
                        const fieldsToClear = [`${targetProductKey}_minEmployee`, `${targetProductKey}_price`, `${targetProductKey}_start` ,`${targetProductKey}_end` ,`${targetProductKey}_payment_duration`];
                        if(fieldsToClear){
                            fieldsToClear?.forEach(field => {
                                validator.current.fields[field] = true;
                            });
                        }
                    }
                }
            });
            setPlanKeys(newData);
            setCopyLoading(false);
            setCopyProduct(false);
            setCopyProductList([]);
        },
        closeCopyModal: () => {
            setCopyProduct(false);
            setCopyProductList([]);
        }
    }

    const calculateEndDate = (startDate, durationMonths) => {
        if (!startDate || !durationMonths) return null;
        const date = new Date(startDate);
        date.setMonth(date.getMonth() + parseInt(durationMonths));
        date.setDate(date.getDate() - 1);
        return date;
    };

    const icon = useCallback((key) => {
        if (key === 'chat') return <Icon.UbsChat size={18}/>
        if (key === 'pms') return <Icon.PMS size={18}/>
        if (key === 'hrms') return <Icon.HRMS size={18}/>
        if (key === 'payroll') return <Icon.PayrollLogo size={18}/>
        if (key === 'recruit') return <Icon.ATSLogo size={18}/>
        if (key === 'assets') return <Icon.AssetsLogo size={18}/>
        if (key === 'performance') return <Icon.Performance size={18}/>
        if (key === 'survey') return <Icon.SurveyLogo size={18}/>
        if (key === 'track') return <Icon.SuperTrack size={18}/>
        if (key === 'vms') return <Icon.VMS size={18}/>
        if (key === 'compliance') return <Icon.Compliance size={18} />
        return <Icon.Superworks size={18}/>
    }, []);

    useEffect(() => {
        if (selectedProduct) {
            let isModuleTrue = Object.values(planKeys[selectedProduct]).filter(d => d.title && !d.value && !d.disabled);
            if (isModuleTrue.length) {
                setAllModuleSelect(false)
            } else {
                setAllModuleSelect(true)
            }
        }
    }, [selectedProduct, planKeys])

    if (!selectedProduct || !planKeys[selectedProduct]?.default?.access) {
        return (
            <div className='u_flex u_content-center u_my-40 u_w-100'>
                <div className=' u_p-20  u_mt-30'>
                    <UNoDataFound width={300} image="/images/no-data-found.svg" message="No data to display" description={"Please select an active product to configure its product list"}/>
                </div>
            </div>
        )
    }
    const currentProduct = planKeys[selectedProduct];
    return (
        <div className='u_plan_add'>
            <div className='org_main'>
                <div className='org_section' >
                    {/* Product Header */}
                    <div className='u_p-15 u_bb-light u_flex-align u_content-between'>
                        <div className='u_flex-align'>
                            <span className='u_plan_view_icon u_mr-10'>{icon(selectedProduct)}</span>
                            <div>
                                <h4 className='u_semilarge-font u_text-bold u_mb-4'>Super {currentProduct.default.name} Configuration</h4>
                                <p className={"u_font-14"}>Configure modules and settings for this product</p>
                            </div>
                        </div>
                        {currentProduct.default?.minEmployee >= 1 && selectedProduct !== 'payroll' && currentProduct.default?.price !== "" && currentProduct.default?.start && currentProduct.default?.end && <div className={`u_flex-align ${readonly ? "u_disable" : ""}`}>
                            {orgId &&  <UPopup params={{className: "u_tooltip u_tooltip-full "}}
                                               desc={<span>Copy Input Configuration</span>}>
                                <div className="u_cp u_mr-12" onClick={handle.openCopyModal}>
                                    <Icon.Copy size={18} /></div>
                            </UPopup>}
                            {orgId && <UPopup params={{className: "u_tooltip u_tooltip-full", on: ['click', 'hover']}} desc={<span className='u_text-c'>Quickly replicate input field values such as Min Employee, Price, Start Date, and End Date from one product to another.
                                </span>}>
                                <span className="  u_cp">
                                    <Icon.InfoTooltip size={14} fill={COLOR.u_icon_bg}/>
                                </span>
                            </UPopup>}
                        </div>}

                    </div>

                    {/* Product Configuration - Hidden for Payroll */}
                    {selectedProduct !== 'payroll' && (
                        <div className='org_filter u_pt-15'>
                            <div className='u_row u_px-10' style={{columnGap:"15px"}}>

                                <div className='u_mb-15'>
                                    <UInput label="Min. Employee" asterisk
                                            hasError={validator?.current?.message(`${selectedProduct}_minEmployee`, currentProduct.default?.minEmployee, "required|min:1,num")}>
                                        <input type="number" name="minEmployee" placeholder=" "
                                               value={currentProduct.default?.minEmployee ?? ''}
                                               onChange={(e) => handle.change(e?.target?.value, 'minEmployee', selectedProduct)}
                                               className="u_login-input" disabled={readonly}
                                        />
                                    </UInput>
                                </div>
                                <div className='u_mb-15'>
                                    <UInput label="Max. Employee" note="Highest number of active employees allowed on this product. Leave blank for unlimited."
                                            hasError={validator?.current?.message(`${selectedProduct}_maxEmployee`, currentProduct.default?.maxEmployee, `integer|min:${Math.max(Number(currentProduct.default?.minEmployee) || 0, 1)},num`)}>
                                        <input type="number" name="maxEmployee" placeholder=" " step="1" min="1"
                                               value={currentProduct.default?.maxEmployee ?? ''}
                                               onChange={(e) => handle.change(e?.target?.value, 'maxEmployee', selectedProduct)}
                                               className="u_login-input" disabled={readonly}
                                        />
                                    </UInput>
                                </div>
                               {_P_PI?.read && <div className='u_mb-15'>
                                    <UInput label="Price" asterisk
                                            hasError={validator?.current?.message(`${selectedProduct}_price`, currentProduct.default?.price, "required")}>
                                        <input type="number" name="price" placeholder=" "
                                               value={currentProduct.default?.price ?? ''}
                                               onChange={(e) => handle.change(e?.target?.value, 'price', selectedProduct)}
                                               className="u_login-input" disabled={readonly}
                                        />
                                    </UInput>
                                </div>}
                                 <div className="u_mb-15">
                                     <UInput label="Billing Cycle" asterisk={companyAutoInvoice} select
                                            selectValue={currentProduct.default?.payment_duration} hasError={companyAutoInvoice ? validator?.current?.message(`${selectedProduct}_payment_duration`, currentProduct.default?.payment_duration, "required") : false}>
                                        <Select
                                            className="u_input-select-inner"
                                            classNamePrefix="u_select"
                                            options={PAYMENT_DURATION}
                                            placeholder=" "
                                            name='paymentDuration'
                                            value={PAYMENT_DURATION?.find(option => option.value === currentProduct.default?.payment_duration) || null}
                                            onChange={(e) => handle.change(e?.value ?? null, 'payment_duration',selectedProduct)}
                                            isDisabled={readonly}
                                            isClearable={true}
                                        />
                                    </UInput>
                                </div>
                                {orgId && <div className='u_mb-15'>
                                    <UInput label="Invoice Start Date" asterisk datepicker
                                            hasError={validator?.current?.message(`${selectedProduct}_start`, currentProduct.default?.start, "required")}
                                            selectDate={currentProduct.default?.start}>
                                        <UDatePicker
                                            selected={currentProduct.default?.start ? new Date(currentProduct.default.start) : null}
                                            onChange={(e) => handle.change(e, 'start', selectedProduct)}
                                            name="startDate"
                                            dateFormat="dd-MM-yyyy"
                                            popperPlacement="bottom-start"
                                            disabled={readonly}
                                            showYearDropdown
                                            scrollableYearDropdown
                                            yearDropdownItemNumber={100}
                                        />
                                    </UInput>
                                </div>}
                                {orgId && <div className='u_mb-15'>
                                    <UInput label="Invoice End Date" asterisk datepicker
                                            hasError={validator?.current?.message(`${selectedProduct}_end`, currentProduct.default?.end, "required")}
                                            selectDate={currentProduct.default?.end}>
                                        <UDatePicker
                                            selected={currentProduct.default?.end ? new Date(currentProduct.default.end) : null}
                                            onChange={(e) => handle.change(e, 'end', selectedProduct)}
                                            name="endDate"
                                            dateFormat="dd-MM-yyyy"
                                            popperPlacement="bottom-start"
                                            disabled={readonly || companyAutoInvoice}
                                            minDate={currentProduct.default?.start ? new Date(new Date(currentProduct.default.start).setDate(new Date(currentProduct.default.start).getDate() + 1)) : new Date()}
                                            showYearDropdown
                                            scrollableYearDropdown
                                            yearDropdownItemNumber={100}
                                            minYear={currentProduct.default?.start ? new Date(currentProduct.default.start).getFullYear() : new Date().getFullYear()}
                                            maxYear={new Date().getFullYear() + 50}
                                        />
                                    </UInput>
                                </div>}
                                {orgId && <div className='u_mb-15'>
                                    <UInput label="Product Notes" textarea hasError={false}>
                                        <textarea maxLength={500}
                                                  onChange={(e) => handle.change(e?.target?.value, 'note', selectedProduct)}
                                                  value={currentProduct.default?.note || ''}
                                                  className="u_textarea u_textarea-six-rows" name="note"
                                                  placeholder=""
                                                  disabled={readonly}/>
                                    </UInput>
                                </div>}
                            </div>
                        </div>
                    )}

                    {/* Modules Section */}
                    <div className='org_item u_row '>
                        <div className={`u_col-12 u_flex ${selectedProduct === 'payroll' ? "u_pt-15":""}`}>
                            <UCheckBox
                                id={selectedProduct + 'Module'}
                                label='Select All'
                                className='u_plan_card_all'
                                checked={allModuleSelect}
                                onChange={(e) => handle.selectAllModel(e)}
                                disableClass={readonly}
                            />
                            <div className={"u_ml-10"}>
                                <UFilterSearch
                                    search={search}
                                    onSearch={searchByFiltersChange}
                                    placeholder="Search modules..."
                                />
                            </div>
                        </div>
                        {Object.entries(currentProduct)?.filter(([key]) => key !== 'default')?.sort(([aKey], [bKey]) => aKey.localeCompare(bKey))?.map(([mKey, mValue]) => {
                            return (mValue.title && !mValue.hide) ?
                                <SWModuleCheckbox
                                    key={mKey}
                                    moduleKey={mKey}
                                    value={mValue}
                                    handle={handle}
                                    readonly={readonly}
                                    setIsChange={setIsChange}
                                    _P_PI={_P_PI}
                                /> : null})}
                    </div>
                </div>
            </div>

            {/* Copy Configuration Modal */}
            {copyProduct && (
                <UModal
                    open={true}
                    header={<h4>Copy Input Configuration to Other Products</h4>}
                    onClose={handle.closeCopyModal}
                    maxWidth={500}
                >
                    <div className="u_p-20">
                        <p className="u_mb-15">
                            Copy <strong>Super {currentProduct?.default?.name}</strong> configuration to:
                        </p>
                        <div className="u_mt-10">
                            {PRODUCT_LIST?.filter((key) => key !== selectedProduct && key !== 'payroll' && planKeys[key]?.default?.access === true).length > 0 && (
                                <div className="u_mb-15 u_pb-10 u_bb-light">
                                    <UCheckBox
                                        id="select_all_copy"
                                        label="Select All Products"
                                        checked={
                                            copyProductList.length > 0 &&
                                            copyProductList.length === PRODUCT_LIST.filter(
                                                (key) => key !== selectedProduct && key !== 'payroll' && planKeys[key]?.default?.access === true
                                            ).length
                                        }
                                        onChange={handle.selectAllCopy}
                                    />
                                </div>
                            )}
                            {PRODUCT_LIST?.filter((key) => key !== selectedProduct && key !== 'payroll' && planKeys[key]?.default?.access === true)?.map((key) => (
                                    <div key={key} className="u_mb-10">
                                        <UCheckBox
                                            id={`copy_${key}`}
                                            label={`Super ${planKeys[key]?.default?.name || key}`}
                                            checked={copyProductList.includes(key)}
                                            onChange={() => handle.selectCopy(key)}
                                        />
                                    </div>
                                ))}
                        </div>

                        {Object.keys(planKeys).filter((key) => key !== selectedProduct && key !== 'payroll' && planKeys[key]?.default?.access === true).length === 0 && (
                            <p className="u_text-muted u_mt-10">No other active products available to copy configuration.</p>
                        )}
                    </div>

                    <div className="u_modal-buttons">
                        <button
                            className="u_btn u_btn__smallBtn u_btn__white u_mr-10"
                            onClick={handle.closeCopyModal}
                        >
                            Cancel
                        </button>
                        <button
                            className={`u_btn u_btn__smallBtn u_btn__blue ${copyLoading ? 'u_btn__loading' : ''}`}
                            onClick={handle.submitCopy}
                            disabled={copyProductList.length === 0 || copyLoading}
                        >
                            {copyLoading ? 'Copying...' : `Copy to ${copyProductList.length} Product${copyProductList.length !== 1 ? 's' : ''}`}
                        </button>
                    </div>
                </UModal>
            )}
        </div>
    )
}

export default PlanProduct