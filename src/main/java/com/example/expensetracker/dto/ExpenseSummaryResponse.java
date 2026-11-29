package com.example.expensetracker.dto;

import java.math.BigDecimal;

public record ExpenseSummaryResponse(long totalExpenses, BigDecimal totalAmount,
                                     long thisMonthCount, BigDecimal thisMonthAmount,
                                     long uniquePlaces) { }
