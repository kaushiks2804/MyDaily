package com.mydaily.security;

import com.mydaily.config.AppProperties;
import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.io.DecodingException;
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
            log.error("JWT_SECRET environment variable is missing or blank. Please set JWT_SECRET in Render Environment.");
            throw new IllegalStateException(
                    "JWT_SECRET environment variable must be configured."
            );
        }

        String cleaned = raw.trim();
        if ((cleaned.startsWith("\"") && cleaned.endsWith("\""))
                || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
            cleaned = cleaned.substring(1, cleaned.length() - 1).trim();
        }

        if (cleaned.length() < 8) {
            log.error("JWT_SECRET is too short (length={}). Please set a strong JWT_SECRET in Render Environment.", cleaned.length());
            throw new IllegalStateException("JWT_SECRET must be at least 8 characters long.");
        }

        byte[] keyBytes;
        try {
            byte[] decoded = Decoders.BASE64.decode(cleaned);
            if (decoded.length >= 32) {
                keyBytes = decoded;
            } else {
                keyBytes = sha256(cleaned);
                log.info("Derived 256-bit HS256 signing key via SHA-256 (decoded Base64 length={}).", decoded.length);
            }
        } catch (DecodingException | IllegalArgumentException ex) {
            // Supports Render-generated secrets, hex strings, URL-safe Base64, or passphrases seamlessly
            keyBytes = sha256(cleaned);
            log.info("Derived 256-bit HS256 signing key via SHA-256 from configured JWT_SECRET (length={}).", cleaned.length());
        }

        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
        log.info("JwtTokenProvider initialized successfully.");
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
