package com.tripsync.tripsync_backend.trip.entity;

import com.tripsync.tripsync_backend.common.entity.BaseEntity;
import com.tripsync.tripsync_backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@Entity
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Table(name = "trips")
public class Trip extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id ;

    @Column(nullable = false,length = 150)
    private String title ;

    @Column(nullable = false,length = 150)
    private String destination ;

    @Column(nullable = false)
    private String description ;

    @Column(name="start_date",nullable = false)
    private LocalDate startDate ;

    @Column(name="end_date",nullable = false)
    private LocalDate endDate ;

    @Column(precision = 12,scale = 2)
    private BigDecimal budget ;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false,length = 20)
    private TripStatus status = TripStatus.PLANNED ;

    @ManyToOne(fetch = FetchType.LAZY,optional = false)
    @JoinColumn(name = "owner_id",nullable = false)
    private User owner ;
}
