package com.example.expensetracker.controller;

import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);
    @ExceptionHandler(EntityNotFoundException.class)
    ResponseEntity<?> notFound(EntityNotFoundException ex, HttpServletRequest request) {
        log.warn("Resource not found path={}: {}", request.getRequestURI(), ex.getMessage());
        return response(HttpStatus.NOT_FOUND, ex.getMessage(), request);
    }
    @ExceptionHandler({IllegalArgumentException.class, MethodArgumentNotValidException.class})
    ResponseEntity<?> badRequest(Exception ex, HttpServletRequest request) {
        String message = ex instanceof MethodArgumentNotValidException validation
                ? validation.getBindingResult().getFieldErrors().stream().map(e -> e.getField() + ": " + e.getDefaultMessage()).findFirst().orElse("Invalid request")
                : ex.getMessage();
        log.warn("Invalid request path={} message={}", request.getRequestURI(), message);
        return response(HttpStatus.BAD_REQUEST, message, request);
    }
    @ExceptionHandler(BadCredentialsException.class)
    ResponseEntity<?> unauthorized(BadCredentialsException ex, HttpServletRequest request) {
        log.warn("Authentication failed path={}", request.getRequestURI());
        return response(HttpStatus.UNAUTHORIZED, "Invalid username or password", request);
    }
    @ExceptionHandler(Exception.class)
    ResponseEntity<?> internalError(Exception ex, HttpServletRequest request) {
        log.error("Unhandled API error path={}", request.getRequestURI(), ex);
        return response(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred", request);
    }
    private ResponseEntity<?> response(HttpStatus status, String message, HttpServletRequest request) {
        return ResponseEntity.status(status).body(Map.of("timestamp", Instant.now(), "status", status.value(), "error", message, "path", request.getRequestURI()));
    }
}
