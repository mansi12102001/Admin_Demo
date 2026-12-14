import React, { useState } from 'react';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UButton from "ubs-framework/v2/UButton";
import URadio from "ubs-framework/v2/URadio";
import UInput from "ubs-framework/v2/UInput";
import Select from "react-select";
import { useDispatch } from "react-redux";
import { planDetails } from "../../../../../store/action/plan";
import { notificationToast } from 'ubs-framework/v2/common/function';
import ProductDetails from "./product-details";

const UpgradeModel = ({open, onClose, templateList, moduleKey, currentTemplateDetails, validator, companyAutoInvoice, onConfirm, existingPlans}) => {
    const dispatch = useDispatch();
    
    const [upgradeOptions, setUpgradeOptions] = useState({
        continueWithPrevious: true, // true = Continue, false = Fresh Start
    });
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [newTemplateDetails, setNewTemplateDetails] = useState(null);
    const [showProductDetails, setShowProductDetails] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleUpgradeOptionChange = (value) => {
        setUpgradeOptions({
            continueWithPrevious: value
        });
        // Reset template selection when switching options
        setSelectedTemplate(null);
        setNewTemplateDetails(null);
    };

    const handleTemplateSelect = (templateId) => {
        setLoading(true);
        
        // Fetch plan details for the selected template
        dispatch(planDetails({ planId: templateId, isHistory: false }, res => {
            const moduleData = res?.[moduleKey];
            
            // Check if module exists and has access
            if (!moduleData || moduleData?.default?.access === false) {
                const moduleName =  moduleKey;
                notificationToast("error", "Access Denied", `No Super ${moduleName} found`);
                
                // Don't set the template selection
                setSelectedTemplate(null);
                setNewTemplateDetails(null);
                setLoading(false);
                return;
            }
            
            // Access is granted, proceed with template assignment
            setSelectedTemplate(templateId);
            
            const { default: defaultData, ...restModuleData } = moduleData;
            
            const flattenedData = {
                ...restModuleData,
                ...moduleData?.default,
                appName: moduleKey,
                planId: templateId  // ✅ Add planId to track template
            };
            
            setNewTemplateDetails(flattenedData);
            setLoading(false);
        }));
    };

    const handleConfirmClick = () => {
        if (upgradeOptions.continueWithPrevious) {
            // Show ProductDetails with current template details
            setShowProductDetails(true);
        } else {
            // Start Fresh - need to select template first
            if (!selectedTemplate) {
                // Show error or validation message
                return;
            }
            // Show ProductDetails with new template details
            setShowProductDetails(true);
        }
    };

    const handleProductDetailsSave = (updatedProductDetails) => {
        // Pass the updated details back to parent (without continueWithPrevious)
        onConfirm({
            ...updatedProductDetails
        });
        
        // Close everything
        setShowProductDetails(false);
        onClose();
    };

    const handleCloseProductDetails = () => {
        setShowProductDetails(false);
    };

    // Determine which product details to show
    const productDetailsToShow = upgradeOptions.continueWithPrevious 
        ? currentTemplateDetails 
        : newTemplateDetails;

    return (
        <React.Fragment>
            {/* Upgrade Plan Options Modal */}
            <UModal
                open={open && !showProductDetails}
                header={'Upgrade Plan Options'}
                maxWidth={500}
                onClose={onClose}
            >
                <div className="u_p-20">
                    <p className="u_font-14 u_text-bold u_mb-15">Choose Plan Type:</p>
                    
                    {/* Continue with Previous Option */}
                    <div 
                        style={{ backgroundColor: upgradeOptions.continueWithPrevious ? '#ebf2fc' : '#FFFFFF'}} 
                        className={`u_mb-15 u_b-light u_col-12 u_p-20 ${upgradeOptions.continueWithPrevious ? "u_b-blue" : "u_b-light"} u_radius-5 u_flex u_cp`}
                        onClick={() => handleUpgradeOptionChange(true)}
                    >
                        <URadio
                            id="continue_previous"
                            name="planType"
                            checked={upgradeOptions.continueWithPrevious === true}
                            onChange={() => handleUpgradeOptionChange(true)}
                        />
                        <div className={""}>
                            <p className="u_small-font u_color-title u_mb-5">Continue with Previous</p>
                            <p className="u_font u_color-font u_mt-5">Keep existing plan data and continue with upgrades</p>
                        </div>
                    </div>
                    
                    {/* Start Fresh Option */}
                    <div 
                        style={{ backgroundColor: !upgradeOptions.continueWithPrevious ? '#ebf2fc' : '#FFFFFF'}} 
                        className={`u_mb-15 u_b-light u_col-12 u_p-20 ${!upgradeOptions.continueWithPrevious ? "u_b-blue" : "u_b-light"} u_radius-5 u_flex u_cp`}
                        onClick={() => handleUpgradeOptionChange(false)}
                    >
                        <URadio
                            id="start_fresh"
                            name="planType"
                            checked={upgradeOptions.continueWithPrevious === false}
                            onChange={() => handleUpgradeOptionChange(false)}
                        />
                        <div className={""}>
                            <p className="u_small-font u_color-title u_mb-5">Start Fresh</p>
                            <p className="u_font u_color-font u_mt-5">Start with new plan configuration from scratch</p>
                        </div>
                    </div>
                    
                    {/* Template Selection - Only show when Start Fresh is selected */}
                    {!upgradeOptions.continueWithPrevious && (
                        <div className={""}>
                            <UInput 
                                label="Select Template" 
                                asterisk 
                                select 
                                password 
                                selectValue={templateList?.find(_ => _?.value === selectedTemplate) || null} 
                                hasError={false}
                            >
                                <Select
                                    className="u_input-select-inner u_input-small"
                                    classNamePrefix="u_select"
                                    options={templateList}
                                    placeholder="Select a template"
                                    name='plan'
                                    value={templateList?.find(_ => _?.value === selectedTemplate) || null}
                                    onChange={(e) => handleTemplateSelect(e?.value)}
                                    maxMenuHeight={120}
                                    isDisabled={loading}
                                />
                            </UInput>
                        </div>
                    )}
                </div>

                <div className="u_modal-buttons">
                    <UButton 
                        variant="white" 
                        type="Cancel" 
                        onClick={onClose}
                    />
                    <UButton
                        variant="blue"
                        type="Confirm"
                        onClick={handleConfirmClick}
                        loading={loading}
                        disabled={!upgradeOptions.continueWithPrevious && !newTemplateDetails}
                    />
                </div>
            </UModal>

            {/* ProductDetails Modal */}
            {showProductDetails && productDetailsToShow && (
                <ProductDetails
                    open={showProductDetails}
                    onClose={handleCloseProductDetails}
                    productDetail={productDetailsToShow}
                    validator={validator}
                    readonly={false}
                    companyAutoInvoice={companyAutoInvoice}
                    onSave={handleProductDetailsSave}
                    loading={false}
                    existingPlans={existingPlans || []}
                    isAssign={true}
                />
            )}
        </React.Fragment>
    );
};

export default UpgradeModel;
