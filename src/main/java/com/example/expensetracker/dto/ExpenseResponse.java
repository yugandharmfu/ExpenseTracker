package com.example.expensetracker.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record ExpenseResponse(Long id, String expenseName, LocalDate date, BigDecimal amount,
                              String expenseDoneBy, String updatedBy, String place, String paymentMethod,
                              Instant createdAt, Instant updatedAt) { }
