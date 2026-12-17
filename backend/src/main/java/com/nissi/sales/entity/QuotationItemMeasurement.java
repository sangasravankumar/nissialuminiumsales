package com.nissi.sales.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(name = "quotation_item_measurements")
public class QuotationItemMeasurement extends BaseTimestampEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quotation_item_id", nullable = false)
    private QuotationItem quotationItem;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 1;

    @Column(length = 100)
    private String label;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal width;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal height;

    @Column(nullable = false)
    private Integer pieces = 1;

    @Column(name = "area_or_qty", nullable = false, precision = 10, scale = 2)
    private BigDecimal areaOrQty;

    public Long getId() { return id; }
    public QuotationItem getQuotationItem() { return quotationItem; }
    public void setQuotationItem(QuotationItem quotationItem) { this.quotationItem = quotationItem; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public BigDecimal getWidth() { return width; }
    public void setWidth(BigDecimal width) { this.width = width; }
    public BigDecimal getHeight() { return height; }
    public void setHeight(BigDecimal height) { this.height = height; }
    public Integer getPieces() { return pieces; }
    public void setPieces(Integer pieces) { this.pieces = pieces; }
    public BigDecimal getAreaOrQty() { return areaOrQty; }
    public void setAreaOrQty(BigDecimal areaOrQty) { this.areaOrQty = areaOrQty; }
}
