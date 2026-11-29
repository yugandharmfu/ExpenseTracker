package com.example.expensetracker.security;

import com.example.expensetracker.config.SecurityProperties;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private final SecurityProperties properties;
    private final SecretKey key;

    public JwtService(SecurityProperties properties) {
        this.properties = properties;
        byte[] secret = java.util.Base64.getDecoder().decode(properties.jwtSecret());
        if (secret.length < 32) throw new IllegalArgumentException("JWT secret must contain at least 256 bits");
        this.key = Keys.hmacShaKeyFor(secret);
    }

    public String createToken(String username) {
        Instant now = Instant.now();
        return Jwts.builder().subject(username).issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(properties.jwtExpiration())))
                .signWith(key).compact();
    }

    public String getUsername(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().getSubject();
    }
}
