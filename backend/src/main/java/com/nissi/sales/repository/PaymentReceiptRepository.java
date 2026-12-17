package com.nissi.sales.repository;

import com.nissi.sales.entity.PaymentReceipt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentReceiptRepository extends JpaRepository<PaymentReceipt, Long> {
    Optional<PaymentReceipt> findByPaymentIdAndShopId(Long paymentId, Long shopId);
}
