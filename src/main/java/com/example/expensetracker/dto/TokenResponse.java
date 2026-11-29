package com.example.expensetracker.dto;

public record TokenResponse(String accessToken, String tokenType, long expiresInSeconds) { }
