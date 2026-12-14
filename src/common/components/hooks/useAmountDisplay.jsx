import React from "react";
import UPopup from "ubs-framework/v2/UPopup";
import { numberWithComaToFixed } from "ubs-framework/v2/common/function";

const useAmountDisplay = () => {

    const formatCompact = (amount, currency = "INR", locale = "en-IN") => {
        const abs = Math.abs(amount);
        const sign = amount < 0 ? "-" : "";

        // Get proper currency symbol from locale
        const formattedZero = numberWithComaToFixed(0, currency, false, locale);
        const symbol = formattedZero.replace(/[0.,\s]/g, "");

        let value = "";

        if (abs < 1000)
            value = abs.toLocaleString(locale);

        else if (abs < 100000)
            value = (Math.floor((abs / 1000) * 100) / 100).toFixed(2) + "K";

        else if (abs < 10000000)
            value = (Math.floor((abs / 100000) * 100) / 100).toFixed(2) + "L";

        else
            value = (Math.floor((abs / 10000000) * 100) / 100).toFixed(2) + "Cr";

        return `${sign}${symbol}${value}`;
    };

    const renderAmount = (amount, {format = "full", currency = null, locale = "en-IN", removeZero = false, tooltip = true} = {}) => {

        if (amount === null || amount === undefined || amount === "") {
            return "-";
        }

        const numericAmount = Number(amount);
        if (isNaN(numericAmount)) return "-";

        // FULL FORMAT (Currency supported)
        const full = numberWithComaToFixed(numericAmount, currency, removeZero, locale);

        if (format === "compact") {
            const compact = formatCompact(numericAmount);

            if (tooltip && compact !== full) {
                return (
                    <UPopup
                        params={{ className: "u_tooltip" }}
                        desc={<span>{full}</span>}
                    >
                        <span className="u_cp">{compact}</span>
                    </UPopup>
                );
            }

            return <span>{compact}</span>;
        }

        return <span>{full}</span>;
    };

    return { renderAmount };
};

export default useAmountDisplay;