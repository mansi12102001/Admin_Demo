import React from 'react';
import moment from "moment/moment";
import UButton from "ubs-framework/v2/UButton";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UTags from "ubs-framework/v2/UTags";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import { COLOR } from 'ubs-framework/v2/common/constant';
import { numberWithComaToFixed } from "ubs-framework/v2/common/function";

const BILLING_TYPE_LABEL = { 1: 'Manual', 2: 'Wallet Based', 3: 'Invoice Based' };
const BILLING_TYPE_INVOICE = 3;

const DURATION_LABEL = (months) => {
    const m = Number(months) || 1;
    if (m === 1) return 'Every month';
    if (m === 12) return 'Every year';
    return `Every ${m} months`;
};

const PlanPricingModal = ({ open, onClose, companyName, loading, error, denied, onRetry, data }) => {
    if (!open) return null;

    const plans = data?.plans || [];
    const currency = data?.currency || 'INR';
    const money = (v) => numberWithComaToFixed(v ?? 0, currency);
    const employeeUsage = data?.employeeUsage || {};
    const hasSeatCaps = Object.keys(employeeUsage).length > 0;

    return (
        <UModal open onClose={onClose} maxWidth={900} position="right" closeOnOutsideClick
            header={<h4>Plan &amp; Pricing{companyName ? ` — ${companyName}` : ''}</h4>}
            footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                <UButton cn="u_maxw-120" variant="white" type="Close" onClick={onClose} />
            </div>}>
            <div className="u_p-20">
                {loading && <TSkeleton />}

                {!loading && denied && (
                    <div className="u_p-10 u_bg-red-1 u_radius-4">
                        <p className="u_font-12 u_color-red">You don't have billing permission to view plan &amp; pricing.</p>
                    </div>
                )}

                {!loading && !denied && error && (
                    <div>
                        <div className="u_error_message">{error}</div>
                        {onRetry && <UButton variant="white" cn="u_maxw-100 u_mt-10" title="Retry" onClick={onRetry}>Retry</UButton>}
                    </div>
                )}

                {!loading && !denied && !error && data && (
                    <React.Fragment>
                        <div className="u_flex u_align-center u_flex-wrap u_gap-10 u_mb-20">
                            <UTags className="u_ib" color={COLOR.u_blue} title={`Billing Method : ${BILLING_TYPE_LABEL[data.billingType] || '-'}`} />
                            <UTags className="u_ib" color={COLOR.u_blue} title={`Currency : ${currency}`} />
                            {data.billingType === BILLING_TYPE_INVOICE && data.anchorDate && (
                                <UTags className="u_ib" color={data.everBilled === false ? COLOR.u_orange : COLOR.u_green}
                                    title={`Billed up to : ${moment(data.anchorDate).format("DD-MM-YYYY")}${data.everBilled === false ? ' (not billed yet)' : ''}`} />
                            )}
                        </div>

                        {!plans.length && (
                            <div className="u_p-10 u_bg-orange-1 u_radius-4">
                                <p className="u_font-12 u_color-font">
                                    No product plans configured — set one on the Org Plan tab first.
                                </p>
                            </div>
                        )}

                        {plans.length > 0 && (
                            <React.Fragment>
                                <p className="u_font-14 u_fw-700 u_color-title u_mb-5">Products</p>
                                <div className="u_table-resource u_table-resource-no-sticky u_table-bordered u_mb-20">
                                    <table>
                                        <thead className="u_table-resource-header">
                                            <tr>
                                                <th>Product</th>
                                                <th className="u_ws-nowrap">Minimum Employees</th>
                                                {hasSeatCaps && <th className="u_ws-nowrap">Seats (Used / Max)</th>}
                                                <th className="u_ws-nowrap">Price per Employee / Month ({currency})</th>
                                                <th className="u_ws-nowrap">Billing Cycle</th>
                                                <th className="u_ws-nowrap">Add-ons</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {plans.map((plan) => (
                                                <tr key={String(plan._id)}>
                                                    <td className="u_text-bold">{(plan.name || plan.appName || '-').toUpperCase()}</td>
                                                    <td>{plan.minEmployee ?? 0}</td>
                                                    {hasSeatCaps && (
                                                        <td className="u_ws-nowrap">
                                                            {employeeUsage[plan.appName]
                                                                ? <UTags className="u_ib"
                                                                    color={employeeUsage[plan.appName].used >= employeeUsage[plan.appName].max ? COLOR.u_red : COLOR.u_green}
                                                                    title={`${employeeUsage[plan.appName].used} / ${employeeUsage[plan.appName].max}`} />
                                                                : 'Unlimited'}
                                                        </td>
                                                    )}
                                                    <td>{money(plan.price)}</td>
                                                    <td className="u_ws-nowrap">{DURATION_LABEL(plan.payment_duration)}</td>
                                                    <td>{(plan.addons || []).length ? `${plan.addons.length} add-on${plan.addons.length === 1 ? '' : 's'}` : 'None'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </React.Fragment>
                        )}

                        {plans.some(plan => (plan.addons || []).length > 0) && (
                            <React.Fragment>
                                <p className="u_font-14 u_fw-700 u_color-title u_mb-5">Add-ons</p>
                                <div className="u_table-resource u_table-resource-no-sticky u_table-bordered u_mb-10">
                                    <table>
                                        <thead className="u_table-resource-header">
                                            <tr>
                                                <th>Product</th>
                                                <th>Add-on</th>
                                                <th className="u_ws-nowrap">Users Billed</th>
                                                <th className="u_ws-nowrap">Price per User / Month ({currency})</th>
                                                <th className="u_ws-nowrap">Monthly Cost ({currency})</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {plans.map((plan) => (plan.addons || []).map((addon, addonIndex) => {
                                                const users = addon.limit > 0 ? addon.limit : (plan.minEmployee ?? 0);
                                                return (
                                                    <tr key={`${String(plan._id)}-${addon.key}`}>
                                                        {addonIndex === 0 && (
                                                            <td rowSpan={plan.addons.length} className="u_text-bold">
                                                                {(plan.name || plan.appName || '-').toUpperCase()}
                                                            </td>
                                                        )}
                                                        <td>{addon.title}</td>
                                                        <td>{addon.limit > 0 ? addon.limit : `All billed employees (min ${plan.minEmployee ?? 0})`}</td>
                                                        <td>{money(addon.price)}</td>
                                                        <td>{money(addon.price * users)}{addon.limit > 0 ? '' : ' +'}</td>
                                                    </tr>
                                                );
                                            }))}
                                        </tbody>
                                    </table>
                                </div>
                            </React.Fragment>
                        )}

                        {plans.length > 0 && (
                            <React.Fragment>
                                {plans.some(plan => (plan.addons || []).some(addon => !(addon.limit > 0))) && (
                                    <p className="u_font-12 u_color-font u_mb-5">
                                        "+" — this add-on covers every billed employee, so its monthly cost is shown at the plan minimum and grows with the actual billed employees.
                                    </p>
                                )}
                                <p className="u_font-12 u_color-font">
                                    Pricing comes from the company's product plans — change it on the Org Plan tab.
                                </p>
                            </React.Fragment>
                        )}
                    </React.Fragment>
                )}
            </div>
        </UModal>
    );
};

export default PlanPricingModal;
