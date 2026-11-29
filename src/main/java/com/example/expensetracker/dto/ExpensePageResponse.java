package com.example.expensetracker.dto;

import java.util.List;

public record ExpensePageResponse(List<ExpenseResponse> content, int page, int size,
                                  long totalElements, int totalPages,
                                  boolean first, boolean last) { }
