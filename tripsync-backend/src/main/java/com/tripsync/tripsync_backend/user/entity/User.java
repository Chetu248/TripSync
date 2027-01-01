package com.tripsync.tripsync_backend.user.entity;

import com.tripsync.tripsync_backend.common.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "users" , uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_users_email" , columnNames = "email")})
public class User extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id ;

    @Column(nullable = false , length = 100)
    private String fullName ;

    @Column(nullable = false , length = 150 , unique = true)
    private String email ;

    @Column(name = "password_hash" , length = 255)
    private String passwordHash ;

    @Enumerated(EnumType.STRING)
    @Column(name = "auth_provider", nullable = false, length = 20)
    private AuthProvider authProvider = AuthProvider.LOCAL ;

    @Column(name = "provider_id", length = 128, unique = true)
    private String providerId ;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl ;

    @Column(name = "upi_id", length = 100)
    private String upiId ;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false,length = 20)
    private Role role = Role.USER ;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false,length = 20)
    private AccountStatus status = AccountStatus.ACTIVE ;
}
