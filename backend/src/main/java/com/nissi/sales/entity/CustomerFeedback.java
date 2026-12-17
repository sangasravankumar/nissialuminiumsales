package com.nissi.sales.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "customer_feedbacks")
public class CustomerFeedback extends BaseTimestampEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "shop_id", nullable = false)
    private Shop shop;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "invoice_id", nullable = false, unique = true)
    private Invoice invoice;

    @Column(name = "overall_rating", nullable = false)
    private Integer overallRating;

    @Column(name = "service_quality", nullable = false)
    private Integer serviceQuality;

    @Column(name = "work_quality", nullable = false)
    private Integer workQuality;

    @Column(nullable = false)
    private Integer timeliness;

    @Column(columnDefinition = "TEXT")
    private String comments;

    @Column(name = "resubmission_allowed", nullable = false)
    private boolean resubmissionAllowed = false;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt = Instant.now();

    public Long getId() { return id; }
    public Shop getShop() { return shop; }
    public void setShop(Shop shop) { this.shop = shop; }
    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }
    public Invoice getInvoice() { return invoice; }
    public void setInvoice(Invoice invoice) { this.invoice = invoice; }
    public Integer getOverallRating() { return overallRating; }
    public void setOverallRating(Integer overallRating) { this.overallRating = overallRating; }
    public Integer getServiceQuality() { return serviceQuality; }
    public void setServiceQuality(Integer serviceQuality) { this.serviceQuality = serviceQuality; }
    public Integer getWorkQuality() { return workQuality; }
    public void setWorkQuality(Integer workQuality) { this.workQuality = workQuality; }
    public Integer getTimeliness() { return timeliness; }
    public void setTimeliness(Integer timeliness) { this.timeliness = timeliness; }
    public String getComments() { return comments; }
    public void setComments(String comments) { this.comments = comments; }
    public boolean isResubmissionAllowed() { return resubmissionAllowed; }
    public void setResubmissionAllowed(boolean resubmissionAllowed) { this.resubmissionAllowed = resubmissionAllowed; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
}
