package com.mydaily.security;

import com.mydaily.config.AppProperties;
import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtTokenProvider {

    private static final Logger log = LoggerFactory.getLogger(JwtTokenProvider.class);

    private final AppProperties appProperties;
    private SecretKey secretKey;

    public JwtTokenProvider(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    @PostConstruct
    public void init() {
        String raw = appProperties.getJwt().getSecret();
        if (raw == null || raw.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET environment variable must be configured."
            );
        }

        String cleaned = raw.trim();
        if ((cleaned.startsWith("\"") && cleaned.endsWith("\""))
                || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
            cleaned = cleaned.substring(1, cleaned.length() - 1).trim();
        }

        byte[] keyBytes;
        try {
            byte[] decoded = Decoders.BASE64.decode(cleaned);
            if (decoded.length >= 32) {
                keyBytes = decoded;
            } else {
                keyBytes = sha256(cleaned);
                log.warn("JWT_SECRET decoded to fewer than 32 bytes; deriving a 256-bit key via SHA-256.");
            }
        } catch (IllegalArgumentException ex) {
            // Supports Render-generated alphanumeric/hex secrets or URL-safe strings seamlessly
            if (cleaned.length() < 16) {
                throw new IllegalStateException("JWT_SECRET must be at least 16 characters long.", ex);
            }
            keyBytes = sha256(cleaned);
            log.info("Derived 256-bit HS256 signing key from configured non-Base64 JWT_SECRET.");
        }

        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
    }

    private byte[] sha256(String value) {
        try {
            return MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }

    public String generateAccessToken(UserPrincipal principal) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + appProperties.getJwt().getAccessExpirationMs());

        return Jwts.builder()
                .setSubject(principal.getId().toString())
                .claim("email", principal.getEmail())
                .claim("name", principal.getFullName())
                .setIssuedAt(now)
                .setExpiration(expiry)
                .signWith(secretKey, SignatureAlgorithm.HS256)
                .compact();
    }

    public UUID getUserIdFromToken(String token) {
        Claims claims = Jwts.parserBuilder()
                .setSigningKey(secretKey)
                .build()
                .parseClaimsJws(token)
                .getBody();
        return UUID.fromString(claims.getSubject());
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parserBuilder()
                    .setSigningKey(secretKey)
                    .build()
                    .parseClaimsJws(token);
            return true;
        } catch (ExpiredJwtException ex) {
            log.debug("Expired JWT token");
        } catch (JwtException | IllegalArgumentException ex) {
            log.debug("Invalid JWT token: {}", ex.getMessage());
        }
        return false;
    }

    public long getAccessExpirationMs() {
        return appProperties.getJwt().getAccessExpirationMs();
    }
}
