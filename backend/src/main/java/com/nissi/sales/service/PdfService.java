package com.nissi.sales.service;

import com.nissi.sales.common.exception.BusinessException;
import com.nissi.sales.entity.Invoice;
import com.nissi.sales.entity.Payment;
import com.nissi.sales.entity.PaymentReceipt;
import com.nissi.sales.entity.Quotation;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.Locale;

@Service
public class PdfService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd-MMM-yyyy");

    private final TemplateEngine templateEngine;
    private final Path storageRoot;
    private final String logoDataUri;

    public PdfService(TemplateEngine templateEngine,
                      @Value("${app.storage.root-dir:./storage}") String storageRootDir) {
        this.templateEngine = templateEngine;
        this.storageRoot = Paths.get(storageRootDir).toAbsolutePath().normalize();
        this.logoDataUri = loadLogoDataUri();
    }

    private String loadLogoDataUri() {
        try (InputStream is = PdfService.class.getResourceAsStream("/static/logo.png")) {
            if (is == null) return "";
            byte[] bytes = is.readAllBytes();
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(bytes);
        } catch (IOException ex) {
            return "";
        }
    }

    public byte[] renderQuotationPdfBytes(Quotation quotation) {
        Context context = new Context(Locale.of("en", "IN"));
        context.setVariable("q", quotation);
        context.setVariable("shop", quotation.getShop());
        context.setVariable("customer", quotation.getCustomer());
        context.setVariable("logoDataUri", logoDataUri);
        context.setVariable("formattedDate", quotation.getQuotationDate().format(DATE_FMT));
        context.setVariable("validUntil", quotation.getValidUntil() != null
                ? quotation.getValidUntil().format(DATE_FMT) : "-");
        context.setVariable("currencyFmt", new CurrencyFormatter());

        String html = templateEngine.process("pdf/quotation-cashbill", context);

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.useFastMode();
            builder.withHtmlContent(html, null);
            builder.toStream(baos);
            builder.run();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new BusinessException("Failed to generate quotation PDF: " + ex.getMessage());
        }
    }

    public String generateAndStoreQuotationPdf(Quotation quotation) {
        byte[] pdfBytes = renderQuotationPdfBytes(quotation);
        return storePdfBytes(quotation, pdfBytes);
    }

    public String storePdfBytes(Quotation quotation, byte[] pdfBytes) {
        try {
            Path dir = storageRoot.resolve("quotations").resolve("shop-" + quotation.getShop().getId());
            Files.createDirectories(dir);
            String fileName = quotation.getQuotationNumber().replaceAll("[^A-Za-z0-9_-]", "_") + ".pdf";
            Path filePath = dir.resolve(fileName);
            Files.write(filePath, pdfBytes);
            return storageRoot.relativize(filePath).toString().replace("\\", "/");
        } catch (IOException ex) {
            throw new BusinessException("Failed to save quotation PDF file: " + ex.getMessage());
        }
    }

    public byte[] renderInvoicePdfBytes(Invoice invoice) {
        Context context = new Context(Locale.of("en", "IN"));
        context.setVariable("inv", invoice);
        context.setVariable("shop", invoice.getShop());
        context.setVariable("customer", invoice.getCustomer());
        context.setVariable("logoDataUri", logoDataUri);
        context.setVariable("formattedDate", invoice.getInvoiceDate().format(DATE_FMT));
        context.setVariable("formattedDueDate", invoice.getDueDate() != null
                ? invoice.getDueDate().format(DATE_FMT) : "-");
        context.setVariable("currencyFmt", new CurrencyFormatter());

        String html = templateEngine.process("pdf/invoice-cashbill", context);

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.useFastMode();
            builder.withHtmlContent(html, null);
            builder.toStream(baos);
            builder.run();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new BusinessException("Failed to generate invoice PDF: " + ex.getMessage());
        }
    }

    public String generateAndStoreInvoicePdf(Invoice invoice) {
        byte[] pdfBytes = renderInvoicePdfBytes(invoice);
        return storeInvoicePdfBytes(invoice, pdfBytes);
    }

    public String storeInvoicePdfBytes(Invoice invoice, byte[] pdfBytes) {
        try {
            Path dir = storageRoot.resolve("invoices").resolve("shop-" + invoice.getShop().getId());
            Files.createDirectories(dir);
            String fileName = invoice.getInvoiceNumber().replaceAll("[^A-Za-z0-9_-]", "_") + ".pdf";
            Path filePath = dir.resolve(fileName);
            Files.write(filePath, pdfBytes);
            return storageRoot.relativize(filePath).toString().replace("\\", "/");
        } catch (IOException ex) {
            throw new BusinessException("Failed to save invoice PDF file: " + ex.getMessage());
        }
    }

    public byte[] renderPaymentReceiptPdfBytes(PaymentReceipt receipt) {
        Payment payment = receipt.getPayment();
        Context context = new Context(Locale.of("en", "IN"));
        context.setVariable("receipt", receipt);
        context.setVariable("p", payment);
        context.setVariable("inv", payment.getInvoice());
        context.setVariable("shop", payment.getShop());
        context.setVariable("customer", payment.getCustomer());
        context.setVariable("logoDataUri", logoDataUri);
        context.setVariable("formattedDate", payment.getPaymentDate().format(DATE_FMT));
        context.setVariable("currencyFmt", new CurrencyFormatter());

        String html = templateEngine.process("pdf/payment-receipt", context);

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.useFastMode();
            builder.withHtmlContent(html, null);
            builder.toStream(baos);
            builder.run();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new BusinessException("Failed to generate payment receipt PDF: " + ex.getMessage());
        }
    }

    public String generateAndStoreReceiptPdf(PaymentReceipt receipt) {
        byte[] pdfBytes = renderPaymentReceiptPdfBytes(receipt);
        return storeReceiptPdfBytes(receipt, pdfBytes);
    }

    public String storeReceiptPdfBytes(PaymentReceipt receipt, byte[] pdfBytes) {
        try {
            Path dir = storageRoot.resolve("receipts").resolve("shop-" + receipt.getShop().getId());
            Files.createDirectories(dir);
            String fileName = receipt.getReceiptNumber().replaceAll("[^A-Za-z0-9_-]", "_") + ".pdf";
            Path filePath = dir.resolve(fileName);
            Files.write(filePath, pdfBytes);
            return storageRoot.relativize(filePath).toString().replace("\\", "/");
        } catch (IOException ex) {
            throw new BusinessException("Failed to save payment receipt PDF file: " + ex.getMessage());
        }
    }

    public static class CurrencyFormatter {
        public String format(BigDecimal amount) {
            if (amount == null) {
                return "0.00";
            }
            NumberFormat nf = NumberFormat.getNumberInstance(Locale.of("en", "IN"));
            nf.setMinimumFractionDigits(2);
            nf.setMaximumFractionDigits(2);
            return nf.format(amount);
        }

        public String qty(BigDecimal qty) {
            if (qty == null) {
                return "0";
            }
            return qty.stripTrailingZeros().toPlainString();
        }
    }
}
