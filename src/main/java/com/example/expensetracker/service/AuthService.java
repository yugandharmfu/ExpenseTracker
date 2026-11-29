package com.example.expensetracker.service;

import com.example.expensetracker.config.SecurityProperties;
import com.example.expensetracker.dto.TokenRequest;
import com.example.expensetracker.dto.TokenResponse;
import com.example.expensetracker.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private final SecurityProperties properties;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    public AuthService(SecurityProperties properties, JwtService jwtService, PasswordEncoder passwordEncoder) {
        this.properties = properties; this.jwtService = jwtService; this.passwordEncoder = passwordEncoder;
    }
    public TokenResponse issueToken(TokenRequest request) {
        log.info("Token requested for username={}", request.username());
        String storedPassword = properties.password();
        boolean matches = storedPassword.startsWith("{bcrypt}")
                ? passwordEncoder.matches(request.password(), storedPassword.substring(8))
                : java.security.MessageDigest.isEqual(request.password().getBytes(java.nio.charset.StandardCharsets.UTF_8),
                        storedPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        if (!properties.username().equals(request.username()) || !matches) {
            log.warn("Invalid token credentials for username={}", request.username());
            throw new BadCredentialsException("Invalid username or password");
        }
        log.info("Issued JWT for username={}", request.username());
        return new TokenResponse(jwtService.createToken(request.username()), "Bearer", properties.jwtExpiration().toSeconds());
    }
}
