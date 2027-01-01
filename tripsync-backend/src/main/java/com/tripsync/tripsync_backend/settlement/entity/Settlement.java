package com.tripsync.tripsync_backend.settlement.entity;

import com.tripsync.tripsync_backend.trip.entity.Trip;
import com.tripsync.tripsync_backend.user.entity.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "settlements", indexes = {
        @Index(name = "idx_settlements_trip_status", columnList = "trip_id, status"),
        @Index(name = "idx_settlements_trip_payer", columnList = "trip_id, payer_id"),
        @Index(name = "idx_settlements_trip_payee", columnList = "trip_id, payee_id")
})
public class Settlement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id ;

    @Version
    private Long version;

    @ManyToOne(fetch = FetchType.LAZY,optional = false)
    @JoinColumn(name = "trip_id",nullable = false)
    private Trip trip ;

    @ManyToOne(fetch = FetchType.LAZY,optional = false)
    @JoinColumn(name = "payer_id",nullable = false)
    private User payer ;

    @ManyToOne(fetch = FetchType.LAZY,optional = false)
    @JoinColumn(name = "payee_id",nullable = false)
    private User payee ;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "initiated_by_id")
    private User initiatedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "confirmed_by_id")
    private User confirmedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "disputed_by_id")
    private User disputedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cancelled_by_id")
    private User cancelledBy;

    @Column(nullable = false,precision = 12,scale = 2)
    private BigDecimal amount ;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private SettlementStatus status = SettlementStatus.AWAITING_CONFIRMATION;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 30)
    private PaymentMethod paymentMethod = PaymentMethod.UPI;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "settled_at")
    private LocalDateTime settleAt ;

    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    @Column(name = "disputed_at")
    private LocalDateTime disputedAt;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(length = 500)
    private String note ;

    @Column(name = "dispute_reason", length = 500)
    private String disputeReason;

    @Column(name = "idempotency_key", length = 120, unique = true)
    private String idempotencyKey;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (settleAt == null) {
            settleAt = createdAt;
        }
        if (status == null) {
            status = SettlementStatus.AWAITING_CONFIRMATION;
        }
        if (paymentMethod == null) {
            paymentMethod = PaymentMethod.UPI;
        }
    }
}
