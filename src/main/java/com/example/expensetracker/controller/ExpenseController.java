package com.example.expensetracker.controller;

import com.example.expensetracker.dto.ExpenseRequest;
import com.example.expensetracker.dto.ExpenseResponse;
import com.example.expensetracker.dto.ExpensePageResponse;
import com.example.expensetracker.dto.ExpenseSummaryResponse;
import com.example.expensetracker.service.ExpenseService;
import com.example.expensetracker.service.ExpenseExportService;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {
    private static final Logger log = LoggerFactory.getLogger(ExpenseController.class);
    private final ExpenseService service;
    private final ExpenseExportService exportService;
    public ExpenseController(ExpenseService service, ExpenseExportService exportService) {
        this.service = service;
        this.exportService = exportService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ExpenseResponse create(@Valid @RequestBody ExpenseRequest request) {
        log.info("HTTP create expense name={}", request.expenseName());
        return service.create(request);
    }
    @PutMapping("/{id}")
    public ExpenseResponse update(@PathVariable Long id, @Valid @RequestBody ExpenseRequest request) {
        log.info("HTTP update expense id={}", id);
        return service.update(id, request);
    }
    @GetMapping("/{id}")
    public ExpenseResponse get(@PathVariable Long id) {
        log.info("HTTP get expense id={}", id);
        return service.getById(id);
    }
    @GetMapping
    public ExpensePageResponse search(@RequestParam(required = false) String name,
            @RequestParam(required = false) String doneBy, @RequestParam(required = false) String place,
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) BigDecimal minAmount, @RequestParam(required = false) BigDecimal maxAmount,
            @RequestParam(defaultValue = "date") String sortBy,
            @RequestParam(defaultValue = "desc") String direction,
            @RequestParam(defaultValue = "0") int page) {
        log.info("HTTP search expenses name={} doneBy={} place={} sortBy={} direction={} page={}", name, doneBy, place, sortBy, direction, page);
        return service.searchPage(name, doneBy, place, paymentMethod, from, to, minAmount, maxAmount, sortBy, direction, page);
    }

    @GetMapping("/summary")
    public ExpenseSummaryResponse summary() {
        log.info("HTTP get expense summary");
        return service.getSummary();
    }

    @GetMapping(value = "/export/excel", produces = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    public ResponseEntity<byte[]> exportExcel() {
        log.info("HTTP export all expenses as Excel");
        byte[] file = exportService.createExcel(service.search(null, null, null, null, null, null, null));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"expenses.xlsx\"")
                .body(file);
    }

    @GetMapping(value = "/export/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> exportPdf() {
        log.info("HTTP export all expenses as PDF");
        byte[] file = exportService.createPdf(service.search(null, null, null, null, null, null, null));
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"expenses.pdf\"")
                .body(file);
    }
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        log.info("HTTP delete expense id={}", id);
        service.delete(id);
    }
}
