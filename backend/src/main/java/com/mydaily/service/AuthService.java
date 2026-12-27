package com.mydaily.service;

import com.mydaily.dto.auth.*;
import com.mydaily.entity.User;
import com.mydaily.entity.UserPreference;
import com.mydaily.entity.enums.TaskView;
import com.mydaily.entity.enums.ThemeMode;
import com.mydaily.entity.enums.WeekStartDay;
import com.mydaily.exception.ConflictException;
import com.mydaily.exception.ResourceNotFoundException;
import com.mydaily.exception.UnauthorizedException;
import com.mydaily.repository.UserPreferenceRepository;
import com.mydaily.repository.UserRepository;
import com.mydaily.security.JwtTokenProvider;
import com.mydaily.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final UserPreferenceRepository preferenceRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenService refreshTokenService;
    private final PreferenceService preferenceService;

    public AuthService(
            UserRepository userRepository,
            UserPreferenceRepository preferenceRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            RefreshTokenService refreshTokenService,
            PreferenceService preferenceService
    ) {
        this.userRepository = userRepository;
        this.preferenceRepository = preferenceRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.refreshTokenService = refreshTokenService;
        this.preferenceService = preferenceService;
    }

    @Transactional
    public AuthResult register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email address already exists.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setEnabled(true);
        user = userRepository.save(user);

        UserPreference preference = new UserPreference();
        preference.setUser(user);
        preference.setTheme(ThemeMode.LIGHT);
        preference.setWeekStartsOn(WeekStartDay.MONDAY);
        preference.setDefaultTaskView(TaskView.TODAY);
        preference = preferenceRepository.save(preference);

        return createSession(user, preference);
    }

    @Transactional
    public AuthResult login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        if (!user.isEnabled()) {
            throw new UnauthorizedException("This account is disabled.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password.");
        }

        UserPreference preference = preferenceService.getOrCreatePreference(user);
        return createSession(user, preference);
    }

    @Transactional
    public AuthResult refresh(String rawRefreshToken) {
        RefreshTokenService.IssuedRotation rotation = refreshTokenService.verifyAndRotate(rawRefreshToken);
        User user = rotation.user();
        UserPreference preference = preferenceService.getOrCreatePreference(user);
        UserPrincipal principal = UserPrincipal.fromUser(user);
        String accessToken = jwtTokenProvider.generateAccessToken(principal);
        AuthResponse body = new AuthResponse(
                accessToken,
                jwtTokenProvider.getAccessExpirationMs(),
                toUserDto(user, preference)
        );
        return new AuthResult(body, rotation.newRawToken());
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokenService.revokeToken(rawRefreshToken);
    }

    @Transactional
    public UserDto getCurrentUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        UserPreference preference = preferenceService.getOrCreatePreference(user);
        return toUserDto(user, preference);
    }

    private AuthResult createSession(User user, UserPreference preference) {
        UserPrincipal principal = UserPrincipal.fromUser(user);
        String accessToken = jwtTokenProvider.generateAccessToken(principal);
        String refreshToken = refreshTokenService.issueRefreshToken(user);
        AuthResponse body = new AuthResponse(
                accessToken,
                jwtTokenProvider.getAccessExpirationMs(),
                toUserDto(user, preference)
        );
        return new AuthResult(body, refreshToken);
    }

    private UserDto toUserDto(User user, UserPreference pref) {
        return new UserDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getCreatedAt(),
                preferenceService.toDto(pref)
        );
    }

    public record AuthResult(AuthResponse response, String rawRefreshToken) {}
}
