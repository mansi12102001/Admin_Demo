import React, { useState } from 'react';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import UButton from "ubs-framework/v2/UButton";
import * as Icon from 'ubs-icons';
import {COLOR, PRODUCT_ITEMS, PAYMENT_DURATION } from "../../../../../common/constant";
import { notificationToast } from "ubs-framework/v2/common/function";
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import Select from "react-select";
import URadio from "ubs-framework/v2/URadio";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import { istDayToPicker, pickerToIstDay } from "../../../../config/wallet-billing";

const INITIAL_FIELDS = {
    pricingRule: false,
    billingCycle: false,
    startDate: false,
    endDate: false,
    minEmployee: false,
    price: false,
    lastBillingFrom: false,
    lastBillingDate: false,
    lastBilledEmployees: false,
};

const COUNT_ERROR = "Enter a whole number, 0 or more";
const isValidCount = (value) => value === '' || value === null || value === undefined || (Number.isInteger(Number(value)) && Number(value) >= 0);

const CopyToAllModal = ({ open, onClose, sourceProduct, currentPlanData, upcomingPlanData, isEditingCurrentPlan, onApply, availableProducts: propAvailableProducts }) => {
    const [step, setStep] = useState(1);
    const [selectedFields, setSelectedFields] = useState(INITIAL_FIELDS);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const [productData, setProductData] = useState({}); // Stores per-product field values
    const _P_PI = useUAC("billing", "proformaInvoice")

    const getProductDisplayName = (name) => {
        if (!name) return name;

        const normalized = name.trim().toLowerCase();
        const compact = normalized.replace(/\s+/g, "");

        if (compact === "pms") return `Super Project`;
        if (compact === "recruit") return `Super ATS`;
        
        // For other products, capitalize first letter and ensure "Super " prefix if not present
        const displayName = name.replace(/\b\w/g, (c) => c.toUpperCase());
        return displayName.startsWith("Super") ? displayName : `Super ${displayName}`;
    };

    // Get available products based on context
    const availableProducts = (propAvailableProducts || (isEditingCurrentPlan
        ? currentPlanData?.filter(p => p.appName !== sourceProduct?.appName) || []
        : upcomingPlanData?.filter(p => p.appName !== sourceProduct?.appName) || []))


    const isAllFieldsSelected = Object.values(selectedFields).every(v => v);
    const hasInvalidCount = selectedFields.lastBilledEmployees && selectedProducts.some(id => !isValidCount(productData[id]?.lastBilledEmployees));
    const isAllProductsSelected = availableProducts.length > 0 && selectedProducts.length === availableProducts.length;

    const handleSelectAllFields = (e) => {
        const checked = e.target.checked;
        const newFields = {};
        Object.keys(selectedFields).forEach(key => {
            newFields[key] = checked;
        });
        setSelectedFields(newFields);
    };

    const handleSelectAllProducts = (e) => {
        const checked = e.target.checked;
        if (checked) {
            setSelectedProducts(availableProducts.map(p => p._id));
        } else {
            setSelectedProducts([]);
        }
    };



    const handleFieldChange = (field) => {
        setSelectedFields(prev => ({
            ...prev,
            [field]: !prev[field]
        }));
    };

    const handleProductChange = (productId) => {
        setSelectedProducts(prev => {
            if (prev.includes(productId)) {
                return prev.filter(id => id !== productId);
            } else {
                return [...prev, productId];
            }
        });
    };

    const handleNext = () => {
        const hasSelectedFields = Object.values(selectedFields).some(v => v);
        if (!hasSelectedFields) {
            notificationToast("error", "Selection Required", "Please select at least one field to copy");
            return;
        }

        // Initialize product data for all available products
        const initialProductData = {};
        availableProducts.forEach(product => {
            initialProductData[product._id] = {
                pricingRule: sourceProduct?.isPricingRule || 1,
                billingCycle: sourceProduct?.payment_duration || null,
                startDate: sourceProduct?.start || null,
                endDate: sourceProduct?.end || null,
                minEmployee: sourceProduct?.minEmployee || 0,
                price: sourceProduct?.price || 0,
                lastBillingFrom: sourceProduct?.lastBillingFrom || null,
                lastBillingDate: sourceProduct?.lastBillingDate || null,
                lastBilledEmployees: sourceProduct?.lastBilledEmployees ?? '',
            };
        });
        setProductData(initialProductData);
        setStep(2);
    };

    const handleBack = () => {
        setStep(1);
    };

    const handleApply = () => {
        if (selectedProducts.length === 0) {
            notificationToast("error", "Selection Required", "Please select at least one product");
            return;
        }

        onApply && onApply(selectedFields, selectedProducts, productData);
        handleClose();
    };

    const handleProductDataChange = (productId, field, value) => {
        setProductData(prev => ({
            ...prev,
            [productId]: {
                ...prev[productId],
                [field]: value
            }
        }));
    };

    const handleClose = () => {
        setStep(1);
        setSelectedFields(INITIAL_FIELDS);
        setSelectedProducts([]);
        onClose();
    };

    const icon = (key) => {
        if (key === 'chat') return <Icon.UbsChat size={18} />
        if (key === 'pms') return <Icon.PMS size={18} />
        if (key === 'hrms') return <Icon.HRMS size={18} />
        if (key === 'payroll') return <Icon.PayrollLogo size={18} />
        if (key === 'recruit') return <Icon.ATSLogo size={18} />
        if (key === 'assets') return <Icon.AssetsLogo size={18} />
        if (key === 'performance') return <Icon.Performance size={18} />
        if (key === 'survey') return <Icon.SurveyLogo size={18} />
        if (key === 'track') return <Icon.SuperTrack size={18} />
        if (key === 'vms') return <Icon.VMS size={18} />
        if (key === 'compliance') return <Icon.Compliance size={18} />
        return <Icon.Superworks size={18} />
    };

    return (
        <UModal
            open={open}
            onClose={handleClose}
            header={step === 1 ? "Copy Configuration" : "Select Products & Review"}
            maxWidth={step === 2 ? 800 : 600}
        >
            {step === 1 ? (
                <div className="u_p-20">
                    <div className="u_flex-align u_content-between u_mb-15">
                        <p className="u_font-14 u_text-bold">Select fields to copy:</p>
                        <UCheckBox
                            id="select-all-fields"
                            label="Select All"
                            checked={isAllFieldsSelected}
                            onChange={handleSelectAllFields}
                        />
                    </div>

                    <div className="u_mb-15">
                        <UCheckBox
                            id="copy-pricing-rule"
                            label="Pricing Rule"
                            checked={selectedFields.pricingRule}
                            onChange={() => handleFieldChange('pricingRule')}
                        />
                    </div>

                    <div className="u_mb-15">
                        <UCheckBox
                            id="copy-billing-cycle"
                            label="Billing Cycle"
                            checked={selectedFields.billingCycle}
                            onChange={() => handleFieldChange('billingCycle')}
                        />
                    </div>

                    <div className="u_mb-15">
                        <UCheckBox
                            id="copy-start-date"
                            label="Invoice Start Date"
                            checked={selectedFields.startDate}
                            onChange={() => handleFieldChange('startDate')}
                        />
                    </div>

                    <div className="u_mb-15">
                        <UCheckBox
                            id="copy-end-date"
                            label="Invoice End Date"
                            checked={selectedFields.endDate}
                            onChange={() => handleFieldChange('endDate')}
                        />
                    </div>

                    <div className="u_mb-15">
                        <UCheckBox
                            id="copy-min-employee"
                            label="Minimum Employee"
                            checked={selectedFields.minEmployee}
                            onChange={() => handleFieldChange('minEmployee')}
                        />
                    </div>

                    {_P_PI?.read && <div className="u_mb-15">
                        <UCheckBox
                            id="copy-price"
                            label="Price"
                            checked={selectedFields.price}
                            onChange={() => handleFieldChange('price')}
                        />
                    </div>}

                    <div className="u_mb-15">
                        <UCheckBox
                            id="copy-last-billing-from"
                            label="Last Billing From"
                            checked={selectedFields.lastBillingFrom}
                            onChange={() => handleFieldChange('lastBillingFrom')}
                        />
                    </div>

                    <div className="u_mb-15">
                        <UCheckBox
                            id="copy-last-billing-to"
                            label="Last Billing To"
                            checked={selectedFields.lastBillingDate}
                            onChange={() => handleFieldChange('lastBillingDate')}
                        />
                    </div>

                    <div className="u_mb-15">
                        <UCheckBox
                            id="copy-last-invoice-employees"
                            label="Last Invoice Employees"
                            checked={selectedFields.lastBilledEmployees}
                            onChange={() => handleFieldChange('lastBilledEmployees')}
                        />
                    </div>
                </div>
            ) : (
                <div className="u_p-20" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    <div className="u_flex-align u_content-between u_mb-15">
                        <p className="u_font-14 u_text-bold">Select products and customize values:</p>
                        {availableProducts.length > 0 && (
                            <UCheckBox
                                id="select-all-products"
                                label="Select All"
                                checked={isAllProductsSelected}
                                onChange={handleSelectAllProducts}
                            />
                        )}
                    </div>

                    {availableProducts.length > 0 ? (
                        availableProducts.map((product) => {
                            const isSelected = selectedProducts.includes(product._id);
                            const data = productData[product._id];

                            return (
                                <div key={product._id} className={`u_mb-15 u_radius-8 u_b-light`} style={{ overflow: 'hidden' }}>
                                    <div
                                        className={`u_p-15 u_flex-align u_content-between u_cp ${isSelected ? "u_bg-item-active" : "u_bg-white"}`}
                                        onClick={() => handleProductChange(product._id)}
                                        style={{ borderBottom: isSelected ? '1px solid #e1e4e8' : 'none' }}
                                    >
                                        <div className="u_flex-align">
                                            <span className="u_plan_view_icon u_mr-10">{icon(product.appName)}</span>
                                            <span className="u_font-14 u_text-bold">{getProductDisplayName(product.appName)}</span>
                                        </div>
                                        <UCheckBox
                                            id={`product-${product._id}`}
                                            label=""
                                            checked={isSelected}
                                            onChange={() => handleProductChange(product._id)}
                                        />
                                    </div>

                                    {isSelected && data && (
                                        <div className="u_p-20 u_bg-white" style={{ borderTop: '1px solid #e1e4e8' }}>
                                            <div className="u_row" style={{ rowGap: '20px' }}>
                                                {selectedFields.pricingRule && (
                                                    <div className="u_col-12 u_mb-5">
                                                        <div className="u_flex-align u_mb-10">
                                                            <p className="u_small-font u_text-bold u_color-title">Pricing Rule:</p>
                                                        </div>
                                                        <div className="u_flex u_w-full" style={{ columnGap: '20px' }}>
                                                            <div
                                                                style={{ backgroundColor: data.pricingRule === 1 ? '#ebf2fc' : '#FFFFFF' }}
                                                                className={`u_flex-align u_p-10 u_radius-5 u_b-light u_cp u_w-40 ${data.pricingRule === 1 ? "u_b-blue" : ""}`}
                                                                onClick={(e) => { e.stopPropagation(); handleProductDataChange(product._id, 'pricingRule', 1); }}
                                                            >
                                                                <URadio id={`rule-1-${product._id}`} checked={data.pricingRule === 1} onChange={() => { }} />
                                                                <span className="u_font-12 u_ml-5 u_color-title">Standard</span>
                                                            </div>
                                                            <div
                                                                style={{ backgroundColor: data.pricingRule === 2 ? '#ebf2fc' : '#FFFFFF' }}
                                                                className={`u_flex-align u_p-10 u_radius-5 u_b-light u_cp u_w-40 ${data.pricingRule === 2 ? "u_b-blue" : ""}`}
                                                                onClick={(e) => { e.stopPropagation(); handleProductDataChange(product._id, 'pricingRule', 2); }}
                                                            >
                                                                <URadio id={`rule-2-${product._id}`} checked={data.pricingRule === 2} onChange={() => { }} />
                                                                <span className="u_font-12 u_ml-5 u_color-title">Up To Free</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}

                                                {selectedFields.billingCycle && (
                                                    <div className="u_col-4">
                                                        <UInput label="Billing Cycle" asterisk select selectValue={data.billingCycle}>
                                                            <Select
                                                                className="u_input-select-inner u_input-small"
                                                                classNamePrefix="u_select"
                                                                options={PAYMENT_DURATION}
                                                                value={PAYMENT_DURATION.find(opt => opt.value === data.billingCycle)}
                                                                onChange={(e) => handleProductDataChange(product._id, 'billingCycle', e?.value)}
                                                                menuPosition={'fixed'}
                                                            />
                                                        </UInput>
                                                    </div>
                                                )}

                                                {selectedFields.startDate && (
                                                    <div className="u_col-4">
                                                        <UInput label="Invoice Start Date" asterisk datepicker selectDate={data.startDate}>
                                                            <UDatePicker
                                                                className="u_input-small"
                                                                selected={data.startDate ? new Date(data.startDate) : null}
                                                                onChange={(date) => handleProductDataChange(product._id, 'startDate', date?.toISOString())}
                                                                dateFormat="dd-MM-yyyy"
                                                                popperPlacement="bottom-start"
                                                                showYearDropdown
                                                                scrollableYearDropdown
                                                            />
                                                        </UInput>
                                                    </div>
                                                )}

                                                {selectedFields.endDate && (
                                                    <div className="u_col-4">
                                                        <UInput label="Invoice End Date" datepicker selectDate={data.endDate}>
                                                            <UDatePicker
                                                                className="u_input-small"
                                                                selected={data.endDate ? new Date(data.endDate) : null}
                                                                onChange={(date) => handleProductDataChange(product._id, 'endDate', date?.toISOString())}
                                                                dateFormat="dd-MM-yyyy"
                                                                popperPlacement="bottom-start"
                                                                showYearDropdown
                                                                scrollableYearDropdown
                                                            />
                                                        </UInput>
                                                    </div>
                                                )}

                                                {selectedFields.minEmployee && (
                                                    <div className="u_col-4">
                                                        <UInput label="Min. Employee" asterisk>
                                                            <input
                                                                type="number"
                                                                className="u_input-small"
                                                                value={data.minEmployee}
                                                                onWheel={(e) => e.target.blur()}
                                                                onChange={(e) => handleProductDataChange(product._id, 'minEmployee', e.target.value)}
                                                            />
                                                        </UInput>
                                                    </div>
                                                )}

                                                {selectedFields.price && (
                                                    <>
                                                        {_P_PI?.read && <div className="u_col-4">
                                                            <UInput label="Price" asterisk>
                                                                <input
                                                                    type="number"
                                                                    className="u_input-small"
                                                                    value={data.price}
                                                                    onWheel={(e) => e.target.blur()}
                                                                    onChange={(e) => handleProductDataChange(product._id, 'price', e.target.value)}
                                                                />
                                                            </UInput>
                                                        </div>}
                                                    </>
                                                )}

                                                {selectedFields.lastBillingFrom && (
                                                    <div className="u_col-4">
                                                        <UInput label="Last Billing From" datepicker selectDate={data.lastBillingFrom}>
                                                            <UDatePicker
                                                                className="u_input-small"
                                                                selected={istDayToPicker(data.lastBillingFrom)}
                                                                onChange={(date) => handleProductDataChange(product._id, 'lastBillingFrom', pickerToIstDay(date))}
                                                                dateFormat="dd-MM-yyyy"
                                                                popperPlacement="bottom-start"
                                                                showYearDropdown
                                                                scrollableYearDropdown
                                                            />
                                                        </UInput>
                                                    </div>
                                                )}

                                                {selectedFields.lastBillingDate && (
                                                    <div className="u_col-4">
                                                        <UInput label="Last Billing To" datepicker selectDate={data.lastBillingDate}>
                                                            <UDatePicker
                                                                className="u_input-small"
                                                                selected={istDayToPicker(data.lastBillingDate)}
                                                                onChange={(date) => handleProductDataChange(product._id, 'lastBillingDate', pickerToIstDay(date))}
                                                                dateFormat="dd-MM-yyyy"
                                                                popperPlacement="bottom-start"
                                                                showYearDropdown
                                                                scrollableYearDropdown
                                                            />
                                                        </UInput>
                                                    </div>
                                                )}

                                                {selectedFields.lastBilledEmployees && (
                                                    <div className="u_col-4">
                                                        <UInput label="Last Invoice Employees" hasError={isValidCount(data.lastBilledEmployees) ? undefined : COUNT_ERROR}>
                                                            <input
                                                                type="number"
                                                                className="u_input-small"
                                                                step="1"
                                                                min="0"
                                                                value={data.lastBilledEmployees ?? ''}
                                                                onWheel={(e) => e.target.blur()}
                                                                onChange={(e) => handleProductDataChange(product._id, 'lastBilledEmployees', e.target.value)}
                                                            />
                                                        </UInput>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    ) : (
                        <div className="u_text-center u_py-20">
                            <p className="u_font u_color-font">No other products available</p>
                        </div>
                    )}
                </div>
            )}

            <div className="u_modal-buttons">
                {step === 1 ? (
                    <>
                        <UButton variant="white" type="Cancel" onClick={handleClose} />
                        <UButton variant="blue" type="Next" onClick={handleNext} disabled={!Object.values(selectedFields).some(v => v)} />
                    </>
                ) : (
                    <>
                        <UButton variant="white" type="Back" onClick={handleBack} />
                        <UButton variant="blue" type="Apply" onClick={handleApply} disabled={selectedProducts.length === 0 || hasInvalidCount} />
                    </>
                )}
            </div>
        </UModal>
    );
};

export default CopyToAllModal;
