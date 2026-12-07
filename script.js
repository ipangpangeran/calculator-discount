document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_THEME = "calc_discount_theme";

    const billInput = document.getElementById("bill_amount");
    const discountInput = document.getElementById("discount_percentage");
    const extraDiscountInput = document.getElementById("extra_discount");
    const maxDiscountInput = document.getElementById("max_discount");

    const billError = document.getElementById("bill_error");
    const discountError = document.getElementById("discount_error");
    const extraError = document.getElementById("extra_error");

    const finalAmountEl = document.getElementById("final_amount");
    const discountAmountEl = document.getElementById("discount_amount");
    const effectiveDiscountEl = document.getElementById("effective_discount");
    const savingsFillEl = document.getElementById("savings_fill");

    const presetChips = document.querySelectorAll(".preset-chip");
    const advancedToggle = document.getElementById("advanced_toggle");
    const advancedOptions = document.getElementById("advanced_options");

    const copyBtn = document.getElementById("copy_btn");
    const copyLabel = document.getElementById("copy_label");
    const resetBtn = document.getElementById("reset_btn");
    const themeToggle = document.getElementById("theme_toggle");

    let lastFinalAmount = 0;

    function formatNumber(num) {
        return Math.round(num).toLocaleString("id-ID");
    }

    function formatRupiah(num) {
        return "Rp " + formatNumber(num);
    }

    function parseDigits(value) {
        const cleaned = String(value).replace(/[^\d]/g, "");
        return cleaned ? parseInt(cleaned, 10) : 0;
    }

    function formatCurrencyInput(input) {
        const raw = input.value.replace(/[^\d]/g, "");
        if (!raw) {
            input.value = "";
            return;
        }
        input.value = parseInt(raw, 10).toLocaleString("id-ID");
    }

    function setFieldError(input, errorEl, message) {
        const group = input.closest(".input-group");
        errorEl.textContent = message;
        if (group) {
            group.classList.toggle("invalid", Boolean(message));
        }
    }

    function validatePercentage(input, errorEl) {
        if (input.value === "") {
            setFieldError(input, errorEl, "");
            return 0;
        }
        const val = parseFloat(input.value);
        if (Number.isNaN(val) || val < 0 || val > 100) {
            setFieldError(input, errorEl, "Masukkan nilai antara 0 hingga 100%");
            return null;
        }
        setFieldError(input, errorEl, "");
        return val;
    }

    function syncPresetChips() {
        const current = discountInput.value.trim();
        presetChips.forEach((chip) => {
            chip.classList.toggle("active", chip.dataset.discount === current);
        });
    }

    function calculate() {
        const bill = parseDigits(billInput.value);
        const d1 = validatePercentage(discountInput, discountError);
        const d2 = validatePercentage(extraDiscountInput, extraError);
        const maxCap = parseDigits(maxDiscountInput.value);

        setFieldError(billInput, billError, "");

        if (d1 === null || d2 === null) {
            return null;
        }

        const afterFirst = bill * (1 - d1 / 100);
        const afterSecond = afterFirst * (1 - d2 / 100);
        let totalDiscount = bill - afterSecond;

        if (maxCap > 0 && totalDiscount > maxCap) {
            totalDiscount = maxCap;
        }

        const finalAmount = Math.max(0, bill - totalDiscount);
        const effectivePct = bill > 0 ? (totalDiscount / bill) * 100 : 0;

        lastFinalAmount = Math.round(finalAmount);
        finalAmountEl.textContent = formatRupiah(lastFinalAmount);
        discountAmountEl.textContent = "- " + formatRupiah(totalDiscount);
        effectiveDiscountEl.textContent =
            effectivePct % 1 === 0
                ? `${effectivePct.toFixed(0)}%`
                : `${effectivePct.toFixed(1).replace(".", ",")}%`;
        savingsFillEl.style.width = `${Math.min(100, Math.max(0, effectivePct))}%`;

        syncPresetChips();

        return {
            bill,
            d1,
            d2,
            maxCap,
            totalDiscount: Math.round(totalDiscount),
            finalAmount: lastFinalAmount,
            effectivePct: effectiveDiscountEl.textContent,
        };
    }

    // Theme handling
    function applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem(STORAGE_THEME, theme);
    }

    const savedTheme = localStorage.getItem(STORAGE_THEME);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(savedTheme || (prefersDark ? "dark" : "light"));

    themeToggle.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        applyTheme(current === "dark" ? "light" : "dark");
    });

    // Input listeners
    billInput.addEventListener("input", () => {
        formatCurrencyInput(billInput);
        calculate();
    });

    maxDiscountInput.addEventListener("input", () => {
        formatCurrencyInput(maxDiscountInput);
        calculate();
    });

    discountInput.addEventListener("input", calculate);
    extraDiscountInput.addEventListener("input", calculate);

    presetChips.forEach((chip) => {
        chip.addEventListener("click", () => {
            discountInput.value = chip.dataset.discount;
            calculate();
        });
    });

    advancedToggle.addEventListener("click", () => {
        const expanded = advancedToggle.getAttribute("aria-expanded") === "true";
        advancedToggle.setAttribute("aria-expanded", String(!expanded));
        advancedOptions.hidden = expanded;
    });

    // Copy result
    let copyTimer = null;
    copyBtn.addEventListener("click", async () => {
        const text = formatRupiah(lastFinalAmount);
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            // Fallback for older/non-HTTPS contexts
            const temp = document.createElement("textarea");
            temp.value = text;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand("copy");
            document.body.removeChild(temp);
        }
        copyBtn.classList.add("copied");
        copyLabel.textContent = "Tersalin!";
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
            copyBtn.classList.remove("copied");
            copyLabel.textContent = "Salin";
        }, 1500);
    });

    resetBtn.addEventListener("click", () => {
        billInput.value = "";
        discountInput.value = "";
        extraDiscountInput.value = "";
        maxDiscountInput.value = "";
        setFieldError(billInput, billError, "");
        setFieldError(discountInput, discountError, "");
        setFieldError(extraDiscountInput, extraError, "");
        calculate();
        billInput.focus();
    });

    calculate();
});
