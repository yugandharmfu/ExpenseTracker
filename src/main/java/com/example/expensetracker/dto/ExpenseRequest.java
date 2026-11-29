package com.example.expensetracker.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ExpenseRequest(
        @NotBlank @Size(max = 120) String expenseName,
        @NotNull LocalDate date,
        @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
        @NotBlank @Size(max = 120) String expenseDoneBy,
        @Size(max = 120) String updatedBy,
        @NotBlank @Size(max = 200) String place,
        @NotBlank @Size(max = 40) String paymentMethod) { }
