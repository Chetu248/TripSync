package com.tripsync.tripsync_backend.user.service;

import com.tripsync.tripsync_backend.user.dto.ChangePasswordRequest;
import com.tripsync.tripsync_backend.user.dto.RegisterRequest;
import com.tripsync.tripsync_backend.user.dto.UpdateProfileRequest;
import com.tripsync.tripsync_backend.user.dto.UpdateUserRequest;
import com.tripsync.tripsync_backend.user.dto.UserResponse;
import com.tripsync.tripsync_backend.user.entity.AccountStatus;
import com.tripsync.tripsync_backend.user.entity.AuthProvider;
import com.tripsync.tripsync_backend.user.entity.Role;
import com.tripsync.tripsync_backend.user.entity.User;
import com.tripsync.tripsync_backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository ;
    private final PasswordEncoder passwordEncoder ;

    public UserResponse register(RegisterRequest request) {
        String email = request.email().trim() ;

        if (userRepository.findByEmail(email).isPresent()){
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Email is already registered");
        }

        User user = new User() ;
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setRole(Role.USER);
        user.setStatus(AccountStatus.ACTIVE);

        User savedUser = userRepository.save(user) ;

        return toUserResponse(savedUser) ;
    }

    @Transactional(readOnly = true)
    public UserResponse getProfileByEmail(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return toUserResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(String email, UpdateProfileRequest request) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.upiId() != null) {
            String trimmedUpi = request.upiId().trim();
            user.setUpiId(trimmedUpi.isEmpty() ? null : trimmedUpi.toLowerCase());
        }
        if (request.avatarUrl() != null) {
            String trimmedAvatar = request.avatarUrl().trim();
            if (!trimmedAvatar.isEmpty() && !trimmedAvatar.startsWith("https://") && !trimmedAvatar.startsWith("http://")) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Avatar URL must start with http:// or https://");
            }
            user.setAvatarUrl(trimmedAvatar.isEmpty() ? null : trimmedAvatar);
        }
        return toUserResponse(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers(){
        return userRepository.findAll()
                .stream()
                .map(this::toUserResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND , "user not found")) ;

        return toUserResponse(user) ;
    }

    @Transactional
    public void changePassword(String email , ChangePasswordRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(()->
                        new ResponseStatusException(HttpStatus.NOT_FOUND,"User not found"));
        if (user.getStatus()!=AccountStatus.ACTIVE){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Account is not active");
        }
        if (user.getPasswordHash() == null || user.getPasswordHash().isBlank()){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"This account uses Google Sign-In and does not have a local password");
        }
        if (!passwordEncoder.matches(request.currentPassword(),user.getPasswordHash())){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Current password is incorrect");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"New password must be different from current password");

        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional
    public void resetPassword(Long id,String newPassword){
        User user = userRepository.findById(id)
                .orElseThrow(()-> new ResponseStatusException(HttpStatus.NOT_FOUND,"User not found"));
        if (user.getRole()==Role.ADMIN){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Admin password cannot be reset through this endpoint");
        }
        if (passwordEncoder.matches(newPassword,user.getPasswordHash())){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"New password must be different from current password");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Transactional
    public UserResponse updateUser(Long id, UpdateUserRequest request){
        User user = userRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"User not found"));
        String email = request.email().trim();
        userRepository.findByEmail(email)
                .filter(existingUser->!existingUser.getId().equals(user.getId()))
                .ifPresent(existingUser->{
                    throw new ResponseStatusException(HttpStatus.CONFLICT,"Email is already registered");
                });
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        User savedUser = userRepository.save(user);
        return toUserResponse(savedUser);
    }

    @Transactional
    public UserResponse updateUserStatus(Long id, AccountStatus status){
        User user = userRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"User not found"));
        if (user.getRole()==Role.ADMIN){
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Admin account status cannot be changed here");
        }
        user.setStatus(status);
        User savedUser = userRepository.save(user);
        return toUserResponse(savedUser);
    }

    @Transactional
    public void deleteUser(Long id){
        User user = userRepository.findById(id)
                .orElseThrow(()->
                        new ResponseStatusException(HttpStatus.NOT_FOUND,"User not found"));
        if (user.getRole()==Role.ADMIN){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Admin accounts cannot be deleted through this endpoint");

        }
        userRepository.delete(user);
    }

    private UserResponse toUserResponse(User user){
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getStatus(),
                user.getAuthProvider() != null ? user.getAuthProvider() : AuthProvider.LOCAL,
                user.getAvatarUrl(),
                user.getUpiId(),
                user.getPasswordHash() != null && !user.getPasswordHash().isBlank());
    }
}
