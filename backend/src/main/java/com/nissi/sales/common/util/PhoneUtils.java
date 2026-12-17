package com.nissi.sales.common.util;

public final class PhoneUtils {

    private PhoneUtils() {}

    /**
     * Normalizes Indian mobile numbers to canonical 10-digit format (e.g. "9876543210").
     */
    public static String normalizeIndianMobile(String raw) {
        if (raw == null) {
            return "";
        }
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            return digits.substring(2);
        }
        if (digits.length() == 11 && digits.startsWith("0")) {
            return digits.substring(1);
        }
        return digits;
    }

    /**
     * Formats a mobile number with India country code for WhatsApp links (e.g. "919876543210").
     */
    public static String toWhatsAppCountryNumber(String raw) {
        String normalized = normalizeIndianMobile(raw);
        if (normalized.length() == 10) {
            return "91" + normalized;
        }
        return normalized;
    }
}
