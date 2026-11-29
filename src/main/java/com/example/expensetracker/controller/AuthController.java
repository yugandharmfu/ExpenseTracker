package com.example.expensetracker.controller;

import com.example.expensetracker.dto.TokenRequest;
import com.example.expensetracker.dto.TokenResponse;
import com.example.expensetracker.service.AuthService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private final AuthService authService;
    public AuthController(AuthService authService) { this.authService = authService; }
    @PostMapping("/token")
    public TokenResponse token(@Valid @RequestBody TokenRequest request) {
        log.info("Handling token request username={}", request.username());
        return authService.issueToken(request);
    }
}
