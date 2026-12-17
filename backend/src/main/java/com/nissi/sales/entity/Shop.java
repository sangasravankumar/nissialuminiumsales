package com.nissi.sales.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "shops")
public class Shop extends BaseTimestampEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "shop_code", nullable = false, unique = true, length = 30)
    private String shopCode;

    @Column(name = "shop_name", nullable = false, length = 160)
    private String shopName;

    @Column(nullable = false, length = 160)
    private String tagline = "Sales & Services";

    @Column(name = "owner_name", nullable = false, length = 120)
    private String ownerName;

    @Column(nullable = false, length = 20)
    private String mobile;

    @Column(length = 150)
    private String email;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String address;

    @Column(name = "logo_url", length = 500)
    private String logoUrl;

    @Column(name = "quotation_prefix", nullable = false, length = 20)
    private String quotationPrefix = "NAW-QUO";

    @Column(name = "next_quotation_seq", nullable = false)
    private Long nextQuotationSeq = 1L;

    @Column(name = "invoice_prefix", nullable = false, length = 20)
    private String invoicePrefix = "NAW-INV";

    @Column(name = "next_invoice_seq", nullable = false)
    private Long nextInvoiceSeq = 1L;

    @Column(name = "receipt_prefix", nullable = false, length = 20)
    private String receiptPrefix = "NAW-RCP";

    @Column(name = "next_receipt_seq", nullable = false)
    private Long nextReceiptSeq = 1L;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "auto_send_whatsapp", nullable = false)
    private boolean autoSendWhatsapp = false;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by", nullable = false)
    private SuperAdmin createdBy;

    public Long getId() { return id; }
    public String getShopCode() { return shopCode; }
    public void setShopCode(String shopCode) { this.shopCode = shopCode; }
    public String getShopName() { return shopName; }
    public void setShopName(String shopName) { this.shopName = shopName; }
    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }
    public String getOwnerName() { return ownerName; }
    public void setOwnerName(String ownerName) { this.ownerName = ownerName; }
    public String getMobile() { return mobile; }
    public void setMobile(String mobile) { this.mobile = mobile; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }
    public String getQuotationPrefix() { return quotationPrefix; }
    public void setQuotationPrefix(String quotationPrefix) { this.quotationPrefix = quotationPrefix; }
    public Long getNextQuotationSeq() { return nextQuotationSeq; }
    public void setNextQuotationSeq(Long nextQuotationSeq) { this.nextQuotationSeq = nextQuotationSeq; }
    public String getInvoicePrefix() { return invoicePrefix; }
    public void setInvoicePrefix(String invoicePrefix) { this.invoicePrefix = invoicePrefix; }
    public Long getNextInvoiceSeq() { return nextInvoiceSeq; }
    public void setNextInvoiceSeq(Long nextInvoiceSeq) { this.nextInvoiceSeq = nextInvoiceSeq; }
    public String getReceiptPrefix() { return receiptPrefix; }
    public void setReceiptPrefix(String receiptPrefix) { this.receiptPrefix = receiptPrefix; }
    public Long getNextReceiptSeq() { return nextReceiptSeq; }
    public void setNextReceiptSeq(Long nextReceiptSeq) { this.nextReceiptSeq = nextReceiptSeq; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public boolean isAutoSendWhatsapp() { return autoSendWhatsapp; }
    public void setAutoSendWhatsapp(boolean autoSendWhatsapp) { this.autoSendWhatsapp = autoSendWhatsapp; }
    public SuperAdmin getCreatedBy() { return createdBy; }
    public void setCreatedBy(SuperAdmin createdBy) { this.createdBy = createdBy; }
}
