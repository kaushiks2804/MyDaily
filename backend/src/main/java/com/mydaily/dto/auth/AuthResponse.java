package com.mydaily.dto.auth;

public record AuthResponse(
        String accessToken,
        long expiresInMs,
        UserDto user
) {}
