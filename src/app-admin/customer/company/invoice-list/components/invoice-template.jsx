/**
 * =========================================================================================
 * Component - Invoice Template view
 * =========================================================================================
 **/
import React, {useEffect, useState, useMemo,useRef } from 'react';
import {useDispatch, useSelector} from "react-redux";
import {COLOR,CURRENCY_LOCALE } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import UPopup from "ubs-framework/v2/UPopup";
import Validator from "simple-react-validator";
import {useForceUpdate} from "ubs-framework/v2/hooks";
import {constant,PRODUCT_ITEMS} from "../../../../../common/constant";
import SideModal from "../../../../../common/components/side-modal";
import {getCountryInfo} from "../../../../../store/action/services";
import moment from "moment/moment";
import {proformaInvoiceDownload, proformaInvoiceEdit, proformaInvoiceLogView, proformaInvoiceView, taxInvoiceEdit, taxInvoiceView } from "../../../../../store/action/organization";
import {readItems} from "../../../../../store/action/setting";
import {notificationToast, numberWithComaToFixed, numberToWord, clearValidation } from 'ubs-framework/v2/common/function';
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import UButton from "ubs-framework/v2/UButton";
import Select from "react-select";



const InvoiceTemplate = ({ viewInvoice, setViewInvoice, companyInfo, invoiceType = 'Proforma Invoice', proformaLogView, TaxLogView, getPorformaInvoice, getTaxInvoice }) => {
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(
        new Validator({
            element: (message) => <div className="u_error">{message}</div>,
            autoForceUpdate: { forceUpdate }
        })
    );

    const _CI = useSelector(e => e?.auth?.countryInfo)
    const _GIS = useSelector((e) => e.auth.globalInvoiceSetting)
    const [loader, setLoader] = useState(false);
    const [invoiceData, setInvoiceData] = useState("");
    const [editableInvoice, setEditableInvoice] = useState(null);
    const [extraItems, setExtraItems] = useState([]);
    const [isNew, setIsNew] = useState(false);
    const [statesList, setStatesList] = useState([]);
    const [removeIds, setRemoveIds] = useState([]);
    const [masterItemsList, setMasterItemsList] = useState([]);

    useEffect(() => {
        if (viewInvoice?.open && viewInvoice?.isEdit) {
            dispatch(readItems({
                currentPage: 1,
                limit: 100, // Fetch enough items
                search: ""
            }, (res) => {
                setMasterItemsList(res?.data?.result || []);
            }));
        }
    }, [viewInvoice?.open]);

    const allProductOptions = useMemo(() => {
        const staticItem = { label: `Super HRMS + Payroll`, value: "hrms+payroll", originalLabel: "HRMS + Payroll", type: "product" };
        const products = PRODUCT_ITEMS.map(p => {
            let label = p.label;
            if (p.value === 'pms') label = 'Project';
            if (p.value === 'recruit') label = 'ATS';
            return { ...p, label: `Super ${label}`, type: 'product' };
        });
        const masters = masterItemsList.map(m => ({ label: m.name, value: m._id, type: 'master', _id: m._id, rate: 0 })); // Assuming rate 0 if not in master
        return [staticItem, ...products, ...masters];
    }, [masterItemsList, invoiceData?.items]);

    useEffect(() => {
        if(proformaLogView){
            dispatch(proformaInvoiceLogView({ _id: viewInvoice?._id, type: 1 }, (res) => {
                if (res?.statusCode === 200) {
                    setInvoiceData(res?.result);
                }
            }));
        }else if(TaxLogView) {
            dispatch(proformaInvoiceLogView({ _id: viewInvoice?._id, type: 2 }, (res) => {
                if(res?.statusCode === 200){
                    setInvoiceData(res?.result);
                }
            }));
        }else if(viewInvoice?.taxInvoice) {
            dispatch(taxInvoiceView({ _id: viewInvoice?._id }, (res) => {
                if(res?.statusCode === 200){
                    setInvoiceData(res?.result);
                }
            }));
        }else{
            dispatch(proformaInvoiceView({_id:viewInvoice?._id}, (res) => {
                if (res?.statusCode === 200) {
                    setInvoiceData(res?.result);
                }
            }));
        }

    }, [viewInvoice?._id, viewInvoice?.open]);

    const fetchStates = (countryId) => {
        dispatch(getCountryInfo({ country: countryId }, res => {
            if (res?.results) setStatesList(res.results);
        }));
    };

    // Preload data for Edit Mode to ensure values are visible
    useEffect(() => {
        if (viewInvoice?.isEdit || viewInvoice?.isTaxEdit) {
            if (editableInvoice?.billTo?.country) {
                fetchStates(editableInvoice.billTo.country);
            }
        }
    }, [viewInvoice?.isEdit, viewInvoice?.isTaxEdit, editableInvoice?.billTo?.country]);

    useEffect(() => {
        if (invoiceData) {
            setEditableInvoice(invoiceData);
        }
    }, [invoiceData]);


    // Helper function to get month name
    const getMonthName = (monthNumber) => {
        const months = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
            'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
        return months[monthNumber - 1] || '';
    };

    const handleAddRow = () => {
        const newRow = {
            id: `temp-${Date.now()}`,
            productKey: '',
            productName: '',
            description: '',
            period: { start: null, end: null },
            employees: '',
            rate: '',
            __source: 'local',
            isEditing: true
        };

        setExtraItems(prev => [...prev, newRow]);
        setIsNew(true);
        // Reset validation to prevent errors on new row appearing immediately
        if (validator.current) {
            validator.current.hideMessages();
            forceUpdate();
        }
    };

    const handleRemoveRow = (item, index) => {
        // If row is added locally
        if (item.__source === 'local') {
            setExtraItems(prev => prev.filter((i) => i.id !== item.id));
            setIsNew(false);
            validator.current.fields = {};
            clearValidation(validator, item[index])
            clearValidation(validator, item[index])
            forceUpdate();
            return;
        }

        // If row is from server
        const items = [...editableInvoice.items];
        items.splice(index, 1);
        setEditableInvoice(p => ({ ...p, items }));
        if (item._id) {
            setRemoveIds(prev => [...prev, item._id]);
        }
    };

    const handleDownload = () => {
        if (!viewInvoice?._id) return;
        setLoader(true)
        dispatch(
            proformaInvoiceDownload(viewInvoice._id, (res) => {
                if (res?.url) {
                    notificationToast("success", 'Success', `${res?.message}`)
                    window.open(res.url, "_blank");
                    setLoader(false);
                }
            })
        );
    };

    const prepareItemsForSave = () => {
        const serverItems =
            editableInvoice?.items?.map((item, index) => {
                if (item.isMasterItem) {
                    return {
                        _id: item._id, // Use the ID from the master item selection if new, or existing ID? careful here. If it's a NEW row, _id might be the Master Item ID, but backend expects Invoice Item ID?
                        // Wait, user said payload: _id, itemDescription, date, price, isMasterItem:true.
                        // Usually valid _id is for UPDATING existing invoice item. If new, no _id?
                        // Assuming 'item._id' maps correctly if it exists.

                        itemDescription: item.description,
                        period: { start: item.period?.start }, // Only send start date for Master Items
                        price: item.price || item.rate, // Ensure correct price field is used (rate vs price)
                        employees: item.employees,
                        isMasterItem: true
                    }
                }
                return {
                    _id: item._id,
                    productKey: item.productName || item.description,
                    productName: item.productName || item.description,
                    period: item.period,
                    employees: item.employees,
                    price: item.rate || item.price,
                    tax: {
                        cgstPercent: item.cgstPercent || item.tax?.cgstPercent,
                        sgstPercent: item.sgstPercent || item.tax?.sgstPercent,
                        igstPercent: item.igstPercent || item.tax?.igstPercent,
                        cgstAmount: item.cgstAmount || item.tax?.cgstAmount,
                        sgstAmount: item.sgstAmount || item.tax?.sgstAmount,
                        igstAmount: item.igstAmount || item.tax?.igstAmount
                    }
                };
            }) || [];

        const newItems = extraItems.map(item => {
            if (item.isMasterItem) {
                return {
                    masterItemId: item._id, // Master Item ID
                    productKey: item.description,
                    productName: item.description,
                    period: item.period,
                    employees: item.employees,
                    price: item.rate || item.price,
                    isMasterItem: true
                }
            }
            return {
                productKey: item.productName || item.description,
                productName: item.productName || item.description,
                period: item.period,
                employees: item.employees,
                price: item.rate,
                tax: {
                    cgstPercent: item.cgstPercent,
                    sgstPercent: item.sgstPercent,
                    igstPercent: item.igstPercent
                }
            };
        });
        return [...serverItems, ...newItems];
    };

    const handleEdit = () => {
        if (!viewInvoice?._id) return;

        if (validator.current.allValid()) {
            setLoader(true);

            const payload = {
                _id: viewInvoice._id,
                subject: editableInvoice.subjectDateRange,
                billTo: {
                    billingName: editableInvoice?.billTo?.billingName || "",
                    address1: editableInvoice?.billTo?.address1 || "",
                    city: editableInvoice?.billTo?.city || "",
                    state: editableInvoice?.billTo?.state || "",
                    country: editableInvoice?.billTo?.country || "",
                    zip: editableInvoice?.billTo?.zip || "",
                    gstin: editableInvoice?.billTo?.gstin || ""
                },
                items: prepareItemsForSave(),
                removeIds: removeIds
            };

            if (viewInvoice?.isTaxEdit) {
                dispatch(
                    taxInvoiceEdit(payload, res => {
                        if (res?.statusCode === 200) {
                            notificationToast('success', 'Success', res.message);
                            setLoader(false);
                            getTaxInvoice();
                            setViewInvoice(null);
                        }else if(res?.statusCode === 400) {
                            notificationToast('error', 'Error', res.message);
                            setLoader(false);
                        }
                    })
                );
            }else{
                dispatch(
                    proformaInvoiceEdit(payload, res => {
                        if (res?.statusCode === 200) {
                            notificationToast('success', 'Success', res.message);
                            setLoader(false);
                            getPorformaInvoice();
                            setViewInvoice(null);
                        }else if(res?.statusCode === 400){
                            notificationToast('error', 'Error', res.message);
                            setLoader(false);
                        }
                    })
                );
            }
        } else {
            validator.current.showMessages();
            forceUpdate();
        }
    };

    // Detect tax type from invoice data or based on country/state in edit mode
    const taxType = useMemo(() => {
        // In edit mode, determine tax type based on selected country and state
        if ((viewInvoice?.isEdit || viewInvoice?.isTaxEdit) && editableInvoice?.billTo) {
            const selectedCountry = _CI?.find(c => c._id === editableInvoice.billTo.country);
            const selectedState = statesList.find(s => s._id === editableInvoice.billTo.state);

            // Case 3: Country is not India - No tax
            if (selectedCountry && selectedCountry.name !== 'India') {
                return 'none';
            }

            // Case 1: Country is India and State is Gujarat - CGST + SGST
            if (selectedCountry && selectedCountry.name === 'India' && selectedState && selectedState.name === 'Gujarat') {
                return 'cgst_sgst';
            }
            
            // Case 2: Country is India but State is not Gujarat - IGST
            if (selectedCountry && selectedCountry.name === 'India' && selectedState && selectedState.name !== 'Gujarat') {
                return 'igst';
            }
            
            // Case 4: Country is India but State is not selected - Default to Gujarat (CGST + SGST)
            if (selectedCountry && selectedCountry.name === 'India' && !selectedState) {
                return 'cgst_sgst';
            }
            
            // Default to none if country not selected yet
            return 'none';
        }
        
        // In view mode, use the original backend tax data
        if (!invoiceData || !invoiceData.items || invoiceData.items.length === 0) {
            return 'none';
        }

        const firstItem = invoiceData.items[0];
        if (firstItem.tax?.cgstPercent || firstItem.tax?.sgstPercent) {
            return 'cgst_sgst'; // Same state - CGST + SGST
        } else if (firstItem.tax?.igstPercent) {
            return 'igst'; // Different state/country - IGST
        }
        return 'none'; // No tax
    }, [invoiceData, viewInvoice?.isEdit, viewInvoice?.isTaxEdit, editableInvoice?.billTo, _CI, statesList]);

    // Calculate column counts dynamically based on tax type
    const getColumnCounts = useMemo(() => {
        // Base columns: # | Description | Employees | Rate | Total = 5
        // CGST+SGST adds: CGST% | CGST₹ | SGST% | SGST₹ = 4 columns
        // IGST adds: IGST% | IGST₹ = 2 columns
        // None adds: 0 columns

        const baseColumns = 5; // #, Description, Employees, Rate, Total
        const taxColumns = taxType === 'cgst_sgst' ? 4 : taxType === 'igst' ? 2 : 0;
        const totalColumns = baseColumns + taxColumns;
        const leftColumns = totalColumns - 3; // Total columns minus (label + value + total)
        const leftEditColumns = taxType === 'cgst_sgst' ? leftColumns - 2 : leftColumns;

        return {
            total: totalColumns,
            left: leftColumns,
            leftEdit: leftEditColumns,
            base: baseColumns,
            tax: taxColumns
        };
    }, [taxType]);

    // Pro-rata calculation function (matches backend logic with month splitting)
    const calculateProRataAmount = (monthlyPrice, employees, startDate, endDate) => {
        if (!startDate || !endDate || !monthlyPrice || !employees) {
            return 0;
        }

        let current = moment(startDate).startOf('day');
        const end = moment(endDate).startOf('day');
        let totalAmount = 0;

        // Split into monthly periods (matches backend splitMonthlyPeriods)
        while (current.isSameOrBefore(end, 'day')) {
            const periodStart = current.clone();
            const monthEnd = current.clone().endOf('month').startOf('day');
            const periodEnd = moment.min(monthEnd, end);

            // Calculate for this month's period
            const daysInMonth = periodStart.daysInMonth();
            const activeDays = periodEnd.diff(periodStart, 'days') + 1;

            // Pro-rata: (price / daysInMonth) × activeDays × employees
            const perDayRate = monthlyPrice / daysInMonth;
            const monthAmount = perDayRate * activeDays * employees;

            totalAmount += monthAmount;

            // Move to next month
            current = periodEnd.clone().add(1, 'day');
        }

        return Number(totalAmount.toFixed(2));
    };

    // Transform backend data to invoice items format

    // Calculate dynamic amounts for each item
    const invoiceItems = useMemo(() => {
        const baseItems = ((viewInvoice?.isEdit || viewInvoice?.isTaxEdit) ? editableInvoice?.items : invoiceData?.items)?.map((item, index) => {
            // If editing, use the edited item data directly
            if ((viewInvoice?.isEdit || viewInvoice?.isTaxEdit) && item.__source !== 'local') {
                // Ensure period exists
                const period = item.period || { start: null, end: null };
                const calcEmployees = Number(item.employees) || 0;
                const calcRate = Number(item.rate || item.price) || 0;

                // Use backend amount if not modified, otherwise calculate
                // Full month rate: price × employees (no pro-rata)
                const amount = item.__modified ? (calcEmployees * calcRate)
                    : (Number(item.amount) || 0);
                // Apply dynamic tax percentages based on current taxType
                let cgstPercent = 0;
                let sgstPercent = 0;
                let igstPercent = 0;

                if (taxType === 'cgst_sgst') {
                    // Use _GIS values for CGST and SGST only if rate is > 0
                    cgstPercent = calcRate > 0 ? (Number(_GIS?.cgst) || 0) : 0;
                    sgstPercent = calcRate > 0 ? (Number(_GIS?.sgst) || 0) : 0;
                } else if (taxType === 'igst') {
                    // Use _GIS value for IGST only if rate is > 0
                    igstPercent = calcRate > 0 ? (Number(_GIS?.igst) || 0) : 0;
                }

                return {
                    ...item,
                    id: item._id || index + 1,
                    description: item.productName || item.description || "",
                    period: period,
                    periodText: period?.start && period?.end
                        ? `${moment(period.start).format('DD-MMM-YYYY')} to ${moment(period.end).format('DD-MMM-YYYY')}`
                        : '-',
                    employees: item.employees ?? '', // Keep raw value
                    rate: (item.rate !== undefined && item.rate !== null) ? item.rate : (item.price || ''), // Keep raw value, don't fallback if user cleared it
                    amount: amount,
                    // Apply dynamic tax percentages
                    cgstPercent: cgstPercent,
                    cgstAmount: (amount * cgstPercent) / 100,
                    sgstPercent: sgstPercent,
                    sgstAmount: (amount * sgstPercent) / 100,
                    igstPercent: igstPercent,
                    igstAmount: (amount * igstPercent) / 100,
                    __source: 'server'
                };
            }

            const product = PRODUCT_ITEMS.find(p => p.value?.toLowerCase() === item.productName?.toLowerCase());
            let labelToUse = product ? product.label : item.productName;

            if (item.productName?.toLowerCase() === 'pms') labelToUse = 'Project';
            if (item.productName?.toLowerCase() === 'recruit') labelToUse = 'ATS';

            const staticItem = item.productName?.toLowerCase().replace(/\s+/g, "") === "hrms+payroll" ? "Super HRMS + Payroll" : null;
            const displayProductName = staticItem || (product ? `Super ${labelToUse}` : item.productName);

            const monthName = getMonthName(item.month);
            const monthLine = item.isOverage === true ? '' : `\n${monthName} ${item.year}`;
            const description = `${displayProductName} ${item.addon ? ` ${item.addonName}` : ''
                }${monthLine}\nSAC: 997331`;

            return {
                id: item._id || index + 1,
                description,
                period: item.period || { start: null, end: null },
                periodText:
                    item.period?.start && item.period?.end
                        ? `${moment(item.period.start).format(
                            'DD-MMM-YYYY'
                        )} to ${moment(item.period.end).format(
                            'DD-MMM-YYYY'
                        )}`
                        : '-',
                employees: item.employees || '',
                rate: item.price || '',
                cgstPercent: item.tax?.cgstPercent || 0,
                cgstAmount: item.tax?.cgstAmount || 0,
                sgstPercent: item.tax?.sgstPercent || 0,
                sgstAmount: item.tax?.sgstAmount || 0,
                igstPercent: item.tax?.igstPercent || 0,
                igstAmount: item.tax?.igstAmount || 0,
                amount: item.amount || 0,
                __source: 'server'
            };
        }) || [];

        // Also calculate amounts for extra items (locally added)
        const calculatedExtraItems = extraItems.map(item => {
            const calcEmployees = Number(item.employees) || 0;
            const calcRate = Number(item.rate) || 0;

            // Full month rate: price × employees
            const calculatedAmount = calcEmployees * calcRate;

            // Apply dynamic tax percentages for new items too
            let cgstPercent = 0;
            let sgstPercent = 0;
            let igstPercent = 0;

            if (taxType === 'cgst_sgst') {
                cgstPercent = calcRate > 0 ? (Number(_GIS?.cgst) || 0) : 0;
                sgstPercent = calcRate > 0 ? (Number(_GIS?.sgst) || 0) : 0;
            } else if (taxType === 'igst') {
                igstPercent = calcRate > 0 ? (Number(_GIS?.igst) || 0) : 0;
            }

            return {
                ...item,
                amount: calculatedAmount,
                cgstPercent: cgstPercent,
                cgstAmount: (calculatedAmount * cgstPercent) / 100,
                sgstPercent: sgstPercent,
                sgstAmount: (calculatedAmount * sgstPercent) / 100,
                igstPercent: igstPercent,
                igstAmount: (calculatedAmount * igstPercent) / 100
            };
        });

        return [...baseItems, ...calculatedExtraItems];
    }, [invoiceData, extraItems, editableInvoice, viewInvoice?.isEdit, taxType, _GIS]);

    // Calculate dynamic subtotal
    const calculatedSubTotal = useMemo(() => {
        return invoiceItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    }, [invoiceItems]);

    // Calculate dynamic totals with taxes
    const calculatedTotals = useMemo(() => {
        const subTotal = calculatedSubTotal;

        // Calculate tax amounts based on subtotal and tax percentages
        let totalCgst = 0;
        let totalSgst = 0;
        let totalIgst = 0;

        invoiceItems.forEach(item => {
            const amount = Number(item.amount) || 0;
            if (taxType === 'cgst_sgst') {
                totalCgst += (amount * (Number(item.cgstPercent) || 0)) / 100;
                totalSgst += (amount * (Number(item.sgstPercent) || 0)) / 100;
            } else if (taxType === 'igst') {
                totalIgst += (amount * (Number(item.igstPercent) || 0)) / 100;
            }
        });

        const grandTotal = subTotal + totalCgst + totalSgst + totalIgst;

        return {
            subTotal,
            totalCgst,
            totalSgst,
            totalIgst,
            grandTotal
        };
    }, [invoiceItems, taxType]);

    // Determine currency code based on selected country in edit mode
    const currentCurrencyCode = useMemo(() => {
        let currencyCode = invoiceData?.billTo?.currencyToShow || "INR";
        if ((viewInvoice?.isEdit || viewInvoice?.isTaxEdit) && editableInvoice?.billTo?.country) {
            const selectedCountry = _CI?.find(c => c._id === editableInvoice.billTo.country);
            if (selectedCountry && selectedCountry.code) {
                // Generic lookup: find currency where language suffix matches country code
                const foundEntry = Object.entries(CURRENCY_LOCALE).find(([_, info]) =>
                    info.language?.endsWith(`-${selectedCountry.code}`) ||
                    info.secondaryLanguage?.endsWith(`-${selectedCountry.code}`)
                );

                if (foundEntry) {
                    currencyCode = foundEntry[0];
                } else {
                    // Fallback for common cases if suffix matching fails (e.g. some EUR zone)
                    if (selectedCountry.name === 'India') currencyCode = 'INR';
                    else if (selectedCountry.code === 'US') currencyCode = 'USD';
                    else if (selectedCountry.code === 'AE') currencyCode = 'AED';
                }
            }
        }
        return currencyCode;
    }, [invoiceData?.billTo?.currencyToShow, viewInvoice?.isEdit, viewInvoice?.isTaxEdit, editableInvoice?.billTo?.country, _CI]);

    // Calculate dynamic amount in words
    const calculatedAmountInWords = useMemo(() => {
        const total = (viewInvoice?.isEdit || viewInvoice?.isTaxEdit) ? calculatedTotals.grandTotal : (invoiceData?.netPayable || 0);
        const currencyCode = currentCurrencyCode;
        const currencySymbol = CURRENCY_LOCALE[currencyCode] || { name: "Indian Rupee" };

        const num = Number(total) || 0;
        const whole = Math.floor(num);
        const fraction = Math.round((num - whole) * 100);

        let wholeWords = numberToWord(whole) || (whole === 0 ? "Zero" : "");
        let words = `${currencySymbol.name} ${wholeWords}`;

        if (fraction > 0) {
            const fractionName = currencyCode === "INR" ? "Paise" : "Cents";
            words += ` And ${numberToWord(fraction)} ${fractionName}`;
        }
        return (words ? words.replace(/\s+/g, ' ').trim() + " Only" : "");
    }, [calculatedTotals.grandTotal, invoiceData?.netPayable, viewInvoice?.isEdit, viewInvoice?.isTaxEdit, currentCurrencyCode]);

    const th = {
        border: "1px solid rgb(202 202 202)",
        padding: "6px",
        background: "rgb(245, 245, 245)",
        textAlign: "center",
        fontWeight: 600,
        verticalAlign: "middle",
        fontSize:14
    };

    const newTh = {
        border: "1px solid rgb(202 202 202)",
        padding: "6px",
        background: "rgb(245, 245, 245)",
        textAlign: "right",
        fontWeight: 600,
        verticalAlign: "bottom",
        fontSize:14
    };

    const tdCenter = {
        padding: "6px",
        textAlign: "center",
        verticalAlign: "center",
        fontSize:12,
        border: "1px solid rgb(202 202 202)",
    };

    const tdLeft = {
        padding: "6px",
        textAlign: "left",
        verticalAlign: "top",
        fontSize:12,
        border: "1px solid rgb(202 202 202)",
    };

    const tdRight = {
        padding: "6px",
        textAlign: "right",
        verticalAlign: "top",
        fontSize: 12,
        border: "1px solid rgb(202 202 202)",
    };


    return (
        <React.Fragment>
            <SideModal
                open={viewInvoice?.open}
                name={"Invoice"}
                maxWidth={1080}
                className={'u_sidebar-modal-'}
                onClose={() => setViewInvoice(null)}
                confirmationOnClose
                header={<h4 className="u_flex-1">Invoice </h4>}
                employeeIcon={!viewInvoice?.isEdit && !viewInvoice?.isTaxEdit && (
                    <div className="u_filters u_mr-10" onClick={handleDownload}>
                        <UPopup
                            params={{ className: 'u_tooltip', nested: true }}
                            desc={<span>Download</span>}
                        >
                            <span className={`u_icon-rollover u_filters-icon u_cp ${loader ? 'u_event-none' : ''}`}>
                                {!loader ? (
                                    <Icon.Download fill={COLOR.u_icon_bg} size={18} />
                                ) : (
                                    <Icon.Preloader size={30} />
                                )}
                            </span>
                        </UPopup>
                    </div>
                )}

                footer={viewInvoice?.isEdit || viewInvoice?.isTaxEdit ? <>
                    <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                        <div className="u_col-2">
                            <UButton variant="white" type="cancel" onClick={() => { setViewInvoice(null) }}>Cancel</UButton>
                        </div>
                        <div className="u_col-2">
                            <UButton disabled={loader} variant="blue" type="save" loading={loader} onClick={handleEdit}>Save</UButton>
                        </div>
                    </div>
                </> : <></>}
            >
                <div className={"u_p-15 u_br-light"}>
                    <div className={"u_b-light"}>
                        <div className={"u_p-10 u_bb-light"}>
                            <div className="u_relative">
                                <div className="u_flex">
                                    <img src={`${constant?.S3_URL}${companyInfo?.logo?.url}`} alt="" style={{ height: "100px", width: "100px" }} className="u_img-inner" />
                                </div>
                                <h3 className="u_semi-large-font u_color-title u_text-bold u_pb-8" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)" }}>
                                    {invoiceType}
                                </h3>
                            </div>
                            <h3 className={"u_semi-large-font u_color-title u_text-bold u_py-8"}>{_GIS?.name}</h3>
                            <div className={"u_flex u_content-between"}>
                                <div>
                                    <p className={"u_small-font u_pb-5"}>{_GIS?.address1 ?? "Trinity Business Park, 4th floor- 405, Green City Rd,"}</p>
                                    <p className={"u_small-font u_pb-5"}>{_GIS?.address2 ?? "Adajan Gam, Adajan"}</p>
                                    <p className={"u_small-font u_pb-5"}>{_GIS?.city} {_GIS?.stateName} {_GIS?.zip}</p>
                                    <p className={"u_small-font u_pb-5"}>{_GIS?.countryName}</p>
                                    <p className={"u_small-font u_pb-5"}>{`GSTIN ${_GIS?.gst}`}</p>
                                </div>
                                <div className={"u_pr-10"}>
                                    <div className="u_flex u_pb-5">
                                        <span style={{ width: 160 }} className="u_small-font u_color-font">{viewInvoice?.taxInvoice ? "T.I.#" : "P.I.#"}</span>
                                        <span className="u_small-font u_mr-10">:</span>
                                        <span className="u_small-font u_color_title">{viewInvoice?.taxInvoice ? invoiceData?.invoiceNumber?.formatted : invoiceData?.proformaInvoiceNumber?.formatted}</span>
                                    </div>
                                    {viewInvoice?.taxInvoice && <div className="u_flex u_pb-5">
                                        <span style={{width: 160}} className="u_small-font u_color-font"> P.I.#</span>
                                        <span className="u_small-font u_mr-10">:</span>
                                        <span
                                            className="u_small-font u_color_title">{invoiceData?.proformaInvoiceNumber}</span>
                                    </div>}

                                    <div className="u_flex u_pb-5">
                                        <span style={{ width: 160 }} className="u_small-font u_color-font">{viewInvoice?.taxInvoice ? "Tax Invoice Date" : "Proforma Invoice Date"}</span>
                                        <span className="u_small-font u_mr-10">:</span>
                                        <span className="u_small-font">{invoiceData?.createdAt ? moment(invoiceData?.createdAt).format("DD/MM/YYYY") : '-'}</span>
                                    </div>

                                    <div className="u_flex u_pb-5">
                                        <span style={{ width: 160 }} className="u_small-font u_color-font">Due Date</span>
                                        <span className="u_small-font u_mr-10">:</span>
                                        <span className="u_small-font">{invoiceData?.dueDate ? moment(invoiceData?.dueDate).format("DD/MM/YYYY") : '-'}</span>
                                    </div>

                                    <div className="u_flex u_pb-5">
                                        <span style={{ width: 160 }} className="u_small-font u_color-font">Place Of Supply</span>
                                        <span className="u_small-font u_mr-10">:</span>
                                        <span className="u_small-font">{companyInfo?.placeOfSupply}</span>
                                    </div>

                                    <div className="u_flex u_pb-5">
                                        <span style={{ width: 160 }} className="u_small-font u_color-font">PAN</span>
                                        <span className="u_small-font u_mr-10">:</span>
                                        <span className="u_small-font">{companyInfo?.pan}</span>
                                    </div>
                                </div>

                            </div>
                        </div>
                        <div className={"u_p-10"}>
                            <p className={"u_semi-large-font u_color-title u_pb-10"}>Bill To</p>

                            {viewInvoice?.isEdit || viewInvoice?.isTaxEdit ? (
                                <div>
                                    <div className="u_row">
                                        <div className="u_col-6 u_mb-20">
                                            <UInput label="Billing Name" >
                                                <input
                                                    type="text"
                                                    className="u_login-input u_input-small"
                                                    placeholder=" "
                                                    value={editableInvoice?.billTo?.billingName || ""}
                                                    onChange={(e) =>
                                                        setEditableInvoice(p => ({
                                                            ...p,
                                                            billTo: { ...p.billTo, billingName: e.target.value }
                                                        }))
                                                    }
                                                />
                                            </UInput>
                                        </div>

                                        <div className="u_col-6 u_mb-20">
                                            <UInput label="Address" >
                                                <input
                                                    type="text"
                                                    className="u_login-input u_input-small"
                                                    placeholder=" "
                                                    value={editableInvoice?.billTo?.address1 || ""}
                                                    onChange={(e) =>
                                                        setEditableInvoice(p => ({
                                                            ...p,
                                                            billTo: { ...p.billTo, address1: e.target.value }
                                                        }))
                                                    }
                                                />
                                            </UInput>
                                        </div>
                                        <div className="u_col-6 u_mb-20">
                                            <UInput label="City" >
                                                <input
                                                    type="text"
                                                    className="u_login-input u_input-small"
                                                    placeholder=" "
                                                    value={editableInvoice?.billTo?.city || ""}
                                                    onChange={(e) =>
                                                        setEditableInvoice(p => ({
                                                            ...p,
                                                            billTo: { ...p.billTo, city: e.target.value }
                                                        }))
                                                    }
                                                />
                                            </UInput>
                                        </div>

                                        <div className="u_col-6 u_mb-20">
                                            <UInput label="Zip Code">
                                                <input
                                                    type="text"
                                                    className="u_login-input u_input-small"
                                                    placeholder=" "
                                                    value={editableInvoice?.billTo?.zip || ""}
                                                    onChange={(e) =>
                                                        setEditableInvoice(p => ({
                                                            ...p,
                                                            billTo: { ...p.billTo, zip: e.target.value }
                                                        }))
                                                    }
                                                />
                                            </UInput>
                                        </div>

                                        <div className="u_col-6 u_mb-20">
                                            <UInput label="Country" select selectValue={editableInvoice?.billTo?.country}>
                                                <Select
                                                    className="u_input-select-inner u_input-small"
                                                    classNamePrefix="u_select"
                                                    options={_CI.map(c => ({ label: c.name, value: c._id }))}
                                                    value={_CI.map(c => ({ label: c.name, value: c._id })).find(o => o.value === editableInvoice?.billTo?.country) || null}
                                                    onChange={(e) => {
                                                        setEditableInvoice(p => ({
                                                            ...p,
                                                            billTo: { ...p.billTo, country: e?.value, state: "" }
                                                        }));
                                                        fetchStates(e?.value);
                                                    }}
                                                    maxMenuHeight={120}
                                                    placeholder=" "
                                                />
                                            </UInput>
                                        </div>

                                        <div className="u_col-6 u_mb-20">
                                            <UInput
                                                label="State"
                                                select
                                                selectValue={editableInvoice?.billTo?.state}
                                                asterisk
                                                hasError={validator.current.message("state", editableInvoice?.billTo?.state, "required")}
                                            >
                                                <Select
                                                    className="u_input-select-inner u_input-small"
                                                    classNamePrefix="u_select"
                                                    options={statesList.map(s => ({ label: s.name, value: s._id }))}
                                                    value={statesList.map(s => ({ label: s.name, value: s._id })).find(o => o.value === editableInvoice?.billTo?.state) || null}
                                                    onChange={(e) => {
                                                        setEditableInvoice(p => ({
                                                            ...p,
                                                            billTo: { ...p.billTo, state: e?.value }
                                                        }));
                                                    }}
                                                    onFocus={() => {
                                                        if (editableInvoice?.billTo?.country && statesList.length === 0) {
                                                            fetchStates(editableInvoice.billTo.country);
                                                        }
                                                    }}
                                                    noOptionsMessage={() => 'Please Select Country First'}
                                                    maxMenuHeight={120}
                                                    placeholder=" "
                                                />
                                            </UInput>
                                        </div>

                                        <div className="u_col-6 u_mb-20">
                                            <UInput label="GSTIN">
                                                <input
                                                    type="text"
                                                    className="u_login-input u_input-small"
                                                    placeholder=" "
                                                    value={editableInvoice?.billTo?.gstin || ""}
                                                    onChange={(e) =>
                                                        setEditableInvoice(p => ({
                                                            ...p,
                                                            billTo: { ...p.billTo, gstin: e.target.value }
                                                        }))
                                                    }
                                                />
                                            </UInput>
                                        </div>
                                    </div>

                                </div>
                            ) : (
                                <>
                                    {editableInvoice?.billTo?.billingName && (
                                        <p className={"u_semi-large-font u_color-title u_pb-5 u_text-bold"}>
                                            {editableInvoice?.billTo?.billingName}
                                        </p>
                                    )}
                                    {editableInvoice?.billTo?.address1 && (
                                        <p className={"u_small-font u_pb-5"}>{editableInvoice?.billTo?.address1}</p>
                                    )}
                                    {editableInvoice?.billTo?.city && (
                                        <p className={"u_small-font u_pb-5"}>{editableInvoice?.billTo?.city}</p>
                                    )}
                                    <p className={"u_small-font u_pb-5"}>
                                        {invoiceData?.billTo?.zip} {invoiceData?.billTo?.stateName}
                                    </p>
                                    <p className={"u_small-font u_pb-5"}>{_CI?.find(item => item?._id === invoiceData?.billTo?.country)?.name}</p>
                                    {invoiceData?.billTo?.gstin && (
                                        <p className={"u_small-font u_pb-5"}>{`GSTIN ${invoiceData?.billTo?.gstin}`}</p>
                                    )}
                                </>
                            )}
                        </div>
                        <div className="u_p-10 u_bt-light u_bb-light u_flex">
                            <p className={`u_semi-large-font u_color-title ${viewInvoice?.isEdit ? 'u_mt-10' : ''}`}>
                                Subject:
                            </p>

                            <div className="u_pl-4 u_flex-1">
                                {viewInvoice?.isEdit ? (
                                    <div className="u_mb-10">
                                        <UInput>
                                            <input
                                                type="text"
                                                className="u_login-input u_input-small"
                                                placeholder="Enter Subject"
                                                value={editableInvoice?.subjectDateRange || ""}
                                                onChange={(e) =>
                                                    setEditableInvoice(p => ({ ...p, subjectDateRange: e.target.value }))
                                                }
                                            />
                                        </UInput>
                                    </div>
                                ) : (
                                    <p className="u_semi-large-font u_color-title u_pb-5">
                                        {invoiceData?.subjectDateRange}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className={"u_p-10"}>
                            {/* NEW INVOICE TABLE */}
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }} className={"u_w-full u_font"}>
                                <thead>
                                    {/* MAIN HEADER */}
                                    <tr>
                                        <th rowSpan={2} style={th}>#</th>
                                        <th rowSpan={2} style={{ ...th, textAlign: "left" }}>
                                            Item Description
                                        </th>
                                        <th rowSpan={2} style={viewInvoice?.isEdit ? { ...newTh, width: '100px' } : newTh}>Employees</th>
                                        <th rowSpan={2} style={viewInvoice?.isEdit ? { ...newTh, width: '100px' } : newTh}>Rate</th>

                                        {/* Conditional Tax Headers */}
                                        {taxType === 'cgst_sgst' && (
                                            <>
                                                <th colSpan={2} style={th}>CGST</th>
                                                <th colSpan={2} style={th}>SGST</th>
                                            </>
                                        )}
                                        {taxType === 'igst' && (
                                            <th colSpan={2} style={viewInvoice?.isEdit ? { ...th, width: '170px' } : th}>IGST</th>
                                        )}

                                        <th rowSpan={2} style={newTh}>Amount</th>
                                    </tr>

                                    {/* SUB HEADER */}
                                    <tr>
                                        {taxType === 'cgst_sgst' && (
                                            <>
                                                <th style={newTh}>%</th>
                                                <th style={newTh}>Amt</th>
                                                <th style={newTh}>%</th>
                                                <th style={newTh}>Amt</th>
                                            </>
                                        )}
                                        {taxType === 'igst' && (
                                            <>
                                                <th style={newTh}>%</th>
                                                <th style={newTh}>Amt</th>
                                            </>
                                        )}
                                    </tr>
                                </thead>

                                <tbody>
                                    {invoiceItems.map((item, index) => (
                                        <tr key={item.id}>
                                            <td style={tdCenter}>{index + 1}</td>

                                            {/* Product Description */}
                                            <td style={tdLeft}>
                                                {viewInvoice?.isEdit ? (
                                                    <UInput hasError={validator.current.message(`item_description_${index}`, item.productName || item.description, "required")}>
                                                        <Select
                                                            className="u_input-select-inner u_input-small"
                                                            classNamePrefix="u_select"
                                                            options={allProductOptions}
                                                            value={
                                                                allProductOptions.find(p => (p.value?.toLowerCase() === item.productName?.toLowerCase() || p.value?.toLowerCase() === item.productName?.toLowerCase().replace(/\s+/g, "")) && p.type === 'product') ||
                                                                allProductOptions.find(p => p.value === item._id && p.type === 'master') ||
                                                                allProductOptions.find(p => p.label?.toLowerCase() === item?.description?.toLowerCase()) ||
                                                                (item?.description ? { label: item?.description, value: item.productName } : null)
                                                            }
                                                            onChange={(e) => {
                                                                const isMaster = e.type === 'master';
                                                                const updateData = (prevItems, idx) => {
                                                                    const items = [...prevItems];
                                                                    const row = items[idx];

                                                                    row.description = e?.label;
                                                                    row.isMasterItem = isMaster;

                                                                    if (isMaster) {
                                                                        row.productName = e.label;
                                                                        row._id = e.value;
                                                                        if (!row.id) row._id = e.value;
                                                                        // Ensure end date is empty for Master Items
                                                                        if (row.period) {
                                                                            row.period.end = null;
                                                                            // Make sure start date is preserved if it exists
                                                                        }
                                                                    } else {
                                                                        row.productName = e.value;
                                                                    }
                                                                    return items;
                                                                };

                                                                if (item.__source === 'local') {
                                                                    setExtraItems(prev => updateData(prev, index - invoiceData.items.length));
                                                                } else {
                                                                    setEditableInvoice(prev => ({ ...prev, items: updateData(prev.items, index) }));
                                                                }
                                                            }}
                                                            placeholder="Select Item"
                                                        />
                                                    </UInput>
                                                ) : (
                                                    item?.description.split("\n").map((l, i) => (
                                                        <div key={i}>{l}</div>
                                                    ))
                                                )}
                                            </td>

                                            {/* Employees */}
                                            <td style={viewInvoice?.isEdit ? { ...tdRight, width: '100px' } : tdRight}>
                                                {viewInvoice?.isEdit ? (
                                                    <UInput hasError={validator.current.message(`employees_${index}`, item.employees, "required")}>
                                                        <input
                                                            type="number"
                                                            className="u_login-input u_input-small"
                                                            placeholder="0"
                                                            value={item.employees || ""}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                if (item.__source === 'local') {
                                                                    const items = [...extraItems];
                                                                    items[index - invoiceData.items.length].employees = val;
                                                                    items[index - invoiceData.items.length].__modified = true;
                                                                    setExtraItems(items);
                                                                } else {
                                                                    const items = [...editableInvoice.items];
                                                                    items[index].employees = val;
                                                                    items[index].__modified = true;
                                                                    setEditableInvoice(p => ({ ...p, items }));
                                                                }
                                                            }}
                                                        />
                                                    </UInput>
                                                ) : (
                                                    (item?.employees || 0)
                                                )}
                                            </td>

                                            {/* Rate */}
                                            <td style={viewInvoice?.isEdit ? { ...tdRight, width: '100px' } : tdRight}>
                                                {viewInvoice?.isEdit ? (
                                                    <UInput hasError={validator.current.message(`rate_${index}`, item.rate, "required")}>
                                                        <input
                                                            type="number"
                                                            className="u_login-input u_input-small"
                                                            placeholder="0.00"
                                                            value={item?.rate || ""}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                if (item.__source === 'local') {
                                                                    const items = [...extraItems];
                                                                    items[index - invoiceData.items.length].rate = val;
                                                                    items[index - invoiceData.items.length].__modified = true;
                                                                    setExtraItems(items);
                                                                } else {
                                                                    const items = [...editableInvoice.items];
                                                                    items[index].rate = val;
                                                                    items[index].__modified = true;
                                                                    setEditableInvoice(p => ({ ...p, items }));
                                                                }
                                                            }}
                                                        />
                                                    </UInput>
                                                ) : (
                                                    Number(item?.rate || 0).toFixed(2)
                                                )}
                                            </td>

                                            {/* Conditional Tax Columns */}
                                            {taxType === 'cgst_sgst' && (
                                                <>
                                                    <td style={tdRight}>{item?.cgstPercent}%</td>
                                                    <td style={tdRight}>{numberWithComaToFixed(item?.cgstAmount?.toFixed(2))}</td>
                                                    <td style={tdRight}>{item?.sgstPercent}%</td>
                                                    <td style={tdRight}>{numberWithComaToFixed(item?.sgstAmount?.toFixed(2))}</td>
                                                </>
                                            )}
                                            {taxType === 'igst' && (
                                                <>
                                                    <td style={tdRight}>{item?.igstPercent}%</td>
                                                    <td style={tdRight}>{numberWithComaToFixed(item.igstAmount?.toFixed(2))}</td>
                                                </>
                                            )}

                                            <td style={{ ...tdRight, fontWeight: 600 }}>
                                                {numberWithComaToFixed(item.amount?.toFixed(2))}
                                            </td>

                                            {/* Remove Action */}
                                            {viewInvoice?.isEdit && (
                                                <td style={{ width: 22, textAlign: 'center', verticalAlign: 'middle' }}>
                                                    <div className="u_flex u_content-center u_ml-5">
                                                        <span
                                                            className="u_cp u_flex u_content-center u_align-center"
                                                            onClick={() => handleRemoveRow(item, index)}
                                                            style={{ width: 25, height: 25, background: '#FFEAEA', borderRadius: 4 }}>
                                                            <Icon.Delete size={14} fill={COLOR.u_red} />
                                                        </span>
                                                    </div>
                                                </td>
                                            )}

                                        </tr>
                                    ))}


                                    <tr>
                                        <td colSpan={(viewInvoice?.isEdit && taxType === 'cgst_sgst') ? getColumnCounts.leftEdit : getColumnCounts.left} style={{ padding: "8px", border: "none", verticalAlign: "top" }}>
                                            <span>
                                                {taxType === 'none' && !viewInvoice?.rounding && (
                                                    <p className={"u_semi-large-font u_color-title"}>Total In Words</p>
                                                )}
                                            </span>

                                            {/* Add Button in bottom left footer area */}
                                            {viewInvoice?.isEdit && (
                                                <>
                                                    <UPopup params={{ className: "u_tooltip" }} desc={<span>Add New Item</span>}>
                                                        <span className="u_add-btn u_flex u_cp" onClick={handleAddRow}>
                                                            <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white} />
                                                        </span>
                                                    </UPopup>
                                                </>
                                            )}

                                        </td>
                                        <td colSpan={viewInvoice?.isEdit && taxType === 'cgst_sgst' ? 4 : 2} style={{
                                            padding: "8px",
                                            textAlign: "center",
                                            border: "1px solid rgb(202 202 202)",
                                            fontWeight: 600
                                        }}>
                                            Sub Total
                                        </td>
                                        <td colSpan={1} style={{
                                            padding: "8px",
                                            textAlign: "center",
                                            border: "1px solid rgb(202 202 202)"
                                        }}>
                                            {(viewInvoice?.isEdit || viewInvoice?.isTaxEdit) ? calculatedSubTotal.toFixed(2) : (invoiceData?.subTotal?.toFixed(2) || '0.00')}
                                        </td>
                                    </tr>

                                    {/* CGST - Only for CGST+SGST type */}
                                    {taxType === 'cgst_sgst' && (
                                        <tr>
                                            <td colSpan={(viewInvoice?.isEdit && taxType === 'cgst_sgst') ? getColumnCounts.leftEdit : getColumnCounts.left} style={{
                                                padding: "8px",
                                                border: "none"
                                            }}>
                                            </td>
                                            <td colSpan={viewInvoice?.isEdit && taxType === 'cgst_sgst' ? 4 : 2} style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                border: "1px solid rgb(202 202 202)",
                                                fontWeight: 600
                                            }}>
                                                CGST @{invoiceItems[0]?.cgstPercent || 9}%
                                            </td>
                                            <td colSpan={1} style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                border: "1px solid rgb(202 202 202)"
                                            }}>
                                                {(viewInvoice?.isEdit || viewInvoice?.isTaxEdit) ? calculatedTotals.totalCgst.toFixed(2) : (invoiceData?.totalCgst?.toFixed(2) || '0.00')}
                                            </td>
                                        </tr>
                                    )}

                                    {/* SGST - Only for CGST+SGST type */}
                                    {taxType === 'cgst_sgst' && (
                                        <tr>
                                            <td colSpan={(viewInvoice?.isEdit && taxType === 'cgst_sgst') ? getColumnCounts.leftEdit : getColumnCounts.left} style={{
                                                padding: "8px",
                                                border: "none",
                                            }}>
                                                {!viewInvoice?.rounding && (
                                                    <p className={"u_semi-large-font u_color-title"}>Total In Words</p>
                                                )}
                                            </td>
                                            <td colSpan={viewInvoice?.isEdit && taxType === 'cgst_sgst' ? 4 : 2} style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                border: "1px solid rgb(202 202 202)",
                                                fontWeight: 600
                                            }}>
                                                SGST @{invoiceItems[0]?.sgstPercent || 9}%
                                            </td>
                                            <td colSpan={1} style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                border: "1px solid rgb(202 202 202)"
                                            }}>
                                                {(viewInvoice?.isEdit || viewInvoice?.isTaxEdit) ? calculatedTotals.totalSgst.toFixed(2) : (invoiceData?.totalSgst?.toFixed(2) || '0.00')}
                                            </td>
                                        </tr>
                                    )}

                                    {/* IGST - Only for IGST type */}
                                    {taxType === 'igst' && (
                                        <tr style={{ width: viewInvoice?.isEdit ? '170px' : '' }}>
                                            <td colSpan={(viewInvoice?.isEdit && taxType === 'cgst_sgst') ? getColumnCounts.leftEdit : getColumnCounts.left} style={{
                                                padding: "8px",
                                                border: "none",
                                            }}>
                                                {!viewInvoice?.rounding && (
                                                    <p className={"u_semi-large-font u_color-title"}>Total In Words</p>
                                                )}
                                            </td>
                                            <td colSpan={2} style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                border: "1px solid rgb(202 202 202)",
                                                fontWeight: 600
                                            }}>
                                                IGST @{invoiceItems[0]?.igstPercent || 18}%
                                            </td>
                                            <td colSpan={1} style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                border: "1px solid rgb(202 202 202)"
                                            }}>
                                                {(viewInvoice?.isEdit || viewInvoice?.isTaxEdit) ? calculatedTotals.totalIgst.toFixed(2) : (invoiceData?.totalIgst?.toFixed(2) || '0.00')}
                                            </td>
                                        </tr>
                                    )}

                                    {viewInvoice?.rounding && (
                                        <tr>
                                            <td colSpan={(viewInvoice?.isEdit && taxType === 'cgst_sgst') ? getColumnCounts.leftEdit : getColumnCounts.left} style={{
                                                padding: "8px",
                                                border: "none"
                                            }}>
                                                <p className={"u_semi-large-font u_color-title"}>Total In Words</p>
                                            </td>
                                            <td colSpan={viewInvoice?.isEdit && taxType === 'cgst_sgst' ? 4 : 2} style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                border: "1px solid rgb(202 202 202)",
                                                fontWeight: 600
                                            }}>
                                                Rounding
                                            </td>
                                            <td colSpan={1} style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                border: "1px solid rgb(202 202 202)"
                                            }}>
                                                {invoiceData?.roundOff || '0.00'}
                                            </td>
                                        </tr>
                                    )}

                                    {/* TOTAL ROW */}
                                    <tr>
                                        <td colSpan={(viewInvoice?.isEdit && taxType === 'cgst_sgst') ? getColumnCounts.leftEdit : getColumnCounts.left} style={{
                                            padding: "8px",
                                            border: "none"
                                        }} className={""}>
                                            <p className={"u_semi-large-font u_text-bold u_color-title"}>{(viewInvoice?.isEdit || viewInvoice?.isTaxEdit) ? calculatedAmountInWords : (invoiceData?.amountInWords || "")}</p>
                                        </td>
                                        <td colSpan={viewInvoice?.isEdit && taxType === 'cgst_sgst' ? 4 : 2} style={{
                                            padding: "8px",
                                            textAlign: "center",
                                            fontWeight: 700,
                                            background: "#f5f5f5",
                                            border: "1px solid rgb(202 202 202)"
                                        }}>
                                            Grand Total
                                        </td>
                                        <td colSpan={1} style={{
                                            padding: "8px",
                                            textAlign: "center",
                                            fontWeight: 700,
                                            border: "1px solid rgb(202 202 202)",
                                            background: "#f5f5f5"
                                        }}>
                                            {(viewInvoice?.isEdit || viewInvoice?.isTaxEdit) ? numberWithComaToFixed(calculatedTotals.grandTotal.toFixed(2), currentCurrencyCode) : numberWithComaToFixed(invoiceData?.netPayable, currentCurrencyCode)}
                                        </td>
                                    </tr>
                                    {((viewInvoice?.taxInvoice || viewInvoice?.isTaxEdit) && invoiceData?.status === 3) && ( <tr>
                                        <td colSpan={(viewInvoice?.taxInvoice && taxType === 'cgst_sgst') ? getColumnCounts.left : getColumnCounts.left}
                                            style={{
                                                padding: "8px",
                                                border: "none"
                                            }}>
                                            <p className={"u_semi-large-font u_color-title"}></p>
                                        </td>
                                        <td colSpan={viewInvoice?.taxInvoice && taxType === 'cgst_sgst' ? 2 : 2}
                                            style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                fontWeight: 700,
                                                // background: "#f5f5f5",
                                                border: "1px solid rgb(202 202 202)"
                                            }}>
                                            Amount Paid
                                        </td>
                                        <td colSpan={1} style={{
                                            padding: "8px",
                                            textAlign: "center",
                                            fontWeight: 700,
                                            border: "1px solid rgb(202 202 202)",
                                            // background: "#f5f5f5"
                                        }}>
                                            {numberWithComaToFixed(invoiceData?.totalPaid, currentCurrencyCode)}
                                        </td>
                                    </tr>)}
                                    {((viewInvoice?.taxInvoice || viewInvoice?.isTaxEdit) && invoiceData?.status === 3) &&(<tr>
                                        <td colSpan={(viewInvoice?.taxInvoice && taxType === 'cgst_sgst') ? getColumnCounts.left : getColumnCounts.left}
                                            style={{
                                                padding: "8px",
                                                border: "none"
                                            }}>
                                            <p className={"u_semi-large-font u_color-title"}></p>
                                        </td>
                                        <td colSpan={viewInvoice?.taxInvoice && taxType === 'cgst_sgst' ? 2 : 2}
                                            style={{
                                                padding: "8px",
                                                textAlign: "center",
                                                fontWeight: 700,
                                                // background: "#f5f5f5",
                                                border: "1px solid rgb(202 202 202)"
                                            }}>
                                            Amount Due
                                        </td>
                                        <td colSpan={1} style={{
                                            padding: "8px",
                                            textAlign: "center",
                                            fontWeight: 700,
                                            border: "1px solid rgb(202 202 202)",
                                            // background: "#f5f5f5"
                                        }}>
                                            {numberWithComaToFixed(invoiceData?.remainingAmount, currentCurrencyCode)}
                                        </td>
                                    </tr>)}
                                </tbody>
                            </table>
                        </div>
                        <div className={"u_p-10 u_flex u_content-between u_bb-light"}>
                            <div>

                            </div>
                            <div className={""}>
                                <div className={"u_flex u_content-end"}>
                                    <img src={`${constant?.S3_URL}${companyInfo?.signature?.url}`} alt="" style={{ height: "100px", width: "215px" }} className="u_img-inner" />
                                </div>
                                <p className={"u_text-center u_color-title u_pt-5"}>Authorized Signature</p>
                            </div>
                        </div>
                        <div className={"u_p-10 u_flex u_content-between u_bb-light"}>
                            <div>
                                <div className="u_flex u_pb-5">
                                    <span className="u_font-large ">Here is Bank Account detail.</span>
                                </div>
                                <div className="u_flex u_pb-5">
                                    <span style={{ width: 140 }} className="u_small-font u_color-font">Account Name</span>
                                    <span className="u_small-font u_mr-5">:</span>
                                    <span className="u_small-font u_color_title">{companyInfo?.bankDetails?.accountName}</span>
                                </div>
                                <div className="u_flex u_pb-5">
                                    <span style={{ width: 140 }} className="u_small-font u_color-font">Account Number</span>
                                    <span className="u_small-font u_mr-5">:</span>
                                    <span className="u_small-font">{companyInfo?.bankDetails?.accountNumber}</span>
                                </div>
                                <div className="u_flex u_pb-5">
                                    <span style={{ width: 140 }} className="u_small-font u_color-font">Bank Name</span>
                                    <span className="u_small-font u_mr-5">:</span>
                                    <span className="u_small-font">{companyInfo?.bankDetails?.companyBankName}</span>
                                </div>

                                <div className="u_flex u_pb-5">
                                    <span style={{ width: 140 }} className="u_small-font u_color-font">Address</span>
                                    <span className="u_small-font u_mr-5">:</span>
                                    <span className="u_small-font">{companyInfo?.bankDetails?.address}</span>
                                </div>

                                <div className="u_flex u_pb-5">
                                    <span style={{ width: 140 }} className="u_small-font u_color-font">IFSC</span>
                                    <span className="u_small-font u_mr-5">:</span>
                                    <span className="u_small-font">{companyInfo?.bankDetails?.ifsc}</span>
                                </div>
                                <div className="u_flex u_pb-5">
                                    <span style={{ width: 140 }} className="u_small-font u_color-font">Code</span>
                                    <span className="u_small-font u_mr-5">:</span>
                                    <span className="u_small-font">{companyInfo?.bankDetails?.swiftCode}</span>
                                </div>
                                <div className="u_flex u_pb-5">
                                    <span style={{ width: 140 }} className="u_small-font u_color-font">UPI ID</span>
                                    <span className="u_small-font u_mr-5">:</span>
                                    <span className="u_small-font">{companyInfo?.bankDetails?.upiId}</span>
                                </div>
                            </div>
                            <div className={""}>
                                <div className={"u_flex"}>
                                    <img src={`${constant?.S3_URL}${companyInfo?.qrCode?.url}`} alt="" style={{ height: "200px", width: "210px" }} className="u_img-inner" />
                                </div>
                            </div>
                        </div>
                        <div className={"u_p-10"}>
                            <div className="u_flex u_pb-5">
                                <span className="u_font-large">Terms And Conditions</span>
                            </div>
                            <div className="u_invoice-terms"
                                dangerouslySetInnerHTML={{
                                    __html: companyInfo?.termsAndConditions || ""
                                }}
                            />
                        </div>
                        <div style={{ backgroundColor: '#E8EAF2' }}>
                            <p className="u_small-font u_px-20 u_py-12 u_text-center ">
                                <p className={"u_small-font u_color-title"}>THANK YOU FOR YOUR BUSINESS</p>
                                <a href="http://superworks.com/" target="_blank" style={{ fontWeight: 500 }} className={"u_color-blue"}>{companyInfo?.url}</a>
                            </p>
                        </div>
                    </div>
                </div>
            </SideModal>
        </React.Fragment >
    );
};

export default InvoiceTemplate;