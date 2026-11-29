package com.example.expensetracker.service;

import com.example.expensetracker.dao.ExpenseRepository;
import com.example.expensetracker.dto.ExpenseRequest;
import com.example.expensetracker.dto.ExpenseResponse;
import com.example.expensetracker.dto.ExpensePageResponse;
import com.example.expensetracker.dto.ExpenseSummaryResponse;
import com.example.expensetracker.entity.Expense;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ExpenseService {
    private static final Logger log = LoggerFactory.getLogger(ExpenseService.class);
    private static final int PAGE_SIZE = 5;
    private final ExpenseRepository repository;
    public ExpenseService(ExpenseRepository repository) { this.repository = repository; }

    public ExpenseResponse create(ExpenseRequest request) {
        log.info("Creating expense name={} doneBy={}", request.expenseName(), request.expenseDoneBy());
        Expense expense = new Expense();
        apply(expense, request);
        ExpenseResponse result = toResponse(repository.save(expense));
        log.info("Created expense id={}", result.id());
        return result;
    }

    public ExpenseResponse update(Long id, ExpenseRequest request) {
        log.info("Updating expense id={}", id);
        Expense expense = findEntity(id);
        apply(expense, request);
        ExpenseResponse result = toResponse(repository.save(expense));
        log.info("Updated expense id={}", id);
        return result;
    }

    @Transactional(readOnly = true)
    public ExpenseResponse getById(Long id) {
        log.info("Fetching expense id={}", id);
        return toResponse(findEntity(id));
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> search(String name, String doneBy, String place, LocalDate from,
                                        LocalDate to, BigDecimal minAmount, BigDecimal maxAmount) {
        return search(name, doneBy, place, null, from, to, minAmount, maxAmount, "date", "desc");
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> search(String name, String doneBy, String place, LocalDate from,
                                        LocalDate to, BigDecimal minAmount, BigDecimal maxAmount,
                                        String sortBy, String direction) {
        return search(name, doneBy, place, null, from, to, minAmount, maxAmount, sortBy, direction);
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> search(String name, String doneBy, String place, String paymentMethod,
                                        LocalDate from, LocalDate to, BigDecimal minAmount, BigDecimal maxAmount,
                                        String sortBy, String direction) {
        log.info("Searching expenses name={} doneBy={} place={} from={} to={} sortBy={} direction={}",
                name, doneBy, place, from, to, sortBy, direction);
        validateFilters(from, to, minAmount, maxAmount);
        String property = sortProperty(sortBy);
        Sort.Direction sortDirection = sortDirection(direction);
        List<ExpenseResponse> results = repository.findAll(
                ExpenseRepository.SearchPredicates.matching(name, doneBy, place, paymentMethod, from, to, minAmount, maxAmount),
                Sort.by(sortDirection, property).and(Sort.by(Sort.Direction.DESC, "id")))
                .stream().map(this::toResponse).toList();
        log.info("Expense search returned count={}", results.size());
        return results;
    }

    @Transactional(readOnly = true)
    public ExpensePageResponse searchPage(String name, String doneBy, String place, LocalDate from,
                                          LocalDate to, BigDecimal minAmount, BigDecimal maxAmount,
                                          String sortBy, String direction, int page) {
        return searchPage(name, doneBy, place, null, from, to, minAmount, maxAmount, sortBy, direction, page);
    }

    @Transactional(readOnly = true)
    public ExpensePageResponse searchPage(String name, String doneBy, String place, String paymentMethod,
                                          LocalDate from, LocalDate to, BigDecimal minAmount, BigDecimal maxAmount,
                                          String sortBy, String direction, int page) {
        log.info("Searching expense page={} pageSize={} sortBy={} direction={}", page, PAGE_SIZE, sortBy, direction);
        if (page < 0) throw new IllegalArgumentException("page must be zero or greater");
        validateFilters(from, to, minAmount, maxAmount);
        String property = sortProperty(sortBy);
        Sort.Direction sortDirection = sortDirection(direction);
        Page<ExpenseResponse> results = repository.findAll(
                ExpenseRepository.SearchPredicates.matching(name, doneBy, place, paymentMethod, from, to, minAmount, maxAmount),
                PageRequest.of(page, PAGE_SIZE, Sort.by(sortDirection, property).and(Sort.by(Sort.Direction.DESC, "id"))))
                .map(this::toResponse);
        log.info("Expense page returned page={} count={} total={}", page, results.getNumberOfElements(), results.getTotalElements());
        return new ExpensePageResponse(results.getContent(), results.getNumber(), results.getSize(),
                results.getTotalElements(), results.getTotalPages(), results.isFirst(), results.isLast());
    }

    @Transactional(readOnly = true)
    public ExpenseSummaryResponse getSummary() {
        log.info("Calculating expense summary");
        List<Expense> expenses = repository.findAll();
        LocalDate today = LocalDate.now();
        List<Expense> monthExpenses = expenses.stream().filter(expense -> expense.getDate() != null
                && expense.getDate().getYear() == today.getYear()
                && expense.getDate().getMonth() == today.getMonth()).toList();
        BigDecimal totalAmount = expenses.stream().map(Expense::getAmount).filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal monthAmount = monthExpenses.stream().map(Expense::getAmount).filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Set<String> places = expenses.stream().map(Expense::getPlace).filter(place -> place != null && !place.isBlank())
                .collect(Collectors.toSet());
        log.info("Expense summary calculated totalExpenses={} thisMonthCount={}", expenses.size(), monthExpenses.size());
        return new ExpenseSummaryResponse(expenses.size(), totalAmount, monthExpenses.size(), monthAmount, places.size());
    }

    public void delete(Long id) {
        log.info("Deleting expense id={}", id);
        Expense expense = findEntity(id);
        repository.delete(expense);
        log.info("Deleted expense id={}", id);
    }

    private Expense findEntity(Long id) {
        return repository.findById(id).orElseThrow(() -> {
            log.warn("Expense not found id={}", id);
            return new EntityNotFoundException("Expense " + id + " was not found");
        });
    }

    private void validateFilters(LocalDate from, LocalDate to, BigDecimal minAmount, BigDecimal maxAmount) {
        if (from != null && to != null && from.isAfter(to)) throw new IllegalArgumentException("from date must be on or before to date");
        if (minAmount != null && maxAmount != null && minAmount.compareTo(maxAmount) > 0)
            throw new IllegalArgumentException("minAmount must be less than or equal to maxAmount");
    }

    private String sortProperty(String sortBy) {
        return switch (sortBy == null ? "date" : sortBy.trim().toLowerCase(java.util.Locale.ROOT)) {
            case "date" -> "date";
            case "amount" -> "amount";
            case "paidby" -> "expenseDoneBy";
            default -> throw new IllegalArgumentException("sortBy must be one of: date, amount, paidBy");
        };
    }

    private Sort.Direction sortDirection(String direction) {
        return switch (direction == null ? "desc" : direction.trim().toLowerCase(java.util.Locale.ROOT)) {
            case "asc" -> Sort.Direction.ASC;
            case "desc" -> Sort.Direction.DESC;
            default -> throw new IllegalArgumentException("direction must be either asc or desc");
        };
    }
    private void apply(Expense expense, ExpenseRequest request) {
        expense.setExpenseName(request.expenseName().trim());
        expense.setDate(request.date());
        expense.setAmount(request.amount());
        expense.setExpenseDoneBy(request.expenseDoneBy().trim());
        expense.setUpdatedBy(request.updatedBy() == null ? null : request.updatedBy().trim());
        expense.setPlace(request.place().trim());
        expense.setPaymentMethod(request.paymentMethod().trim());
    }
    private ExpenseResponse toResponse(Expense e) {
        return new ExpenseResponse(e.getId(), e.getExpenseName(), e.getDate(), e.getAmount(), e.getExpenseDoneBy(),
                e.getUpdatedBy(), e.getPlace(), e.getPaymentMethod(), e.getCreatedAt(), e.getUpdatedAt());
    }
}
