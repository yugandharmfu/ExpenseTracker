package com.example.expensetracker.dao;

import com.example.expensetracker.entity.Expense;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ExpenseRepository extends JpaRepository<Expense, Long>, JpaSpecificationExecutor<Expense> {
    interface SearchPredicates {
        static org.springframework.data.jpa.domain.Specification<Expense> matching(
                String name, String doneBy, String place, String paymentMethod, LocalDate from, LocalDate to,
                BigDecimal minAmount, BigDecimal maxAmount) {
            return (root, query, cb) -> {
                var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
                if (name != null && !name.isBlank()) predicates.add(cb.like(cb.lower(root.get("expenseName")), "%" + name.toLowerCase() + "%"));
                if (doneBy != null && !doneBy.isBlank()) predicates.add(cb.like(cb.lower(root.get("expenseDoneBy")), "%" + doneBy.toLowerCase() + "%"));
                if (place != null && !place.isBlank()) predicates.add(cb.like(cb.lower(root.get("place")), "%" + place.toLowerCase() + "%"));
                if (paymentMethod != null && !paymentMethod.isBlank()) predicates.add(cb.equal(cb.lower(root.get("paymentMethod")), paymentMethod.toLowerCase()));
                if (from != null) predicates.add(cb.greaterThanOrEqualTo(root.get("date"), from));
                if (to != null) predicates.add(cb.lessThanOrEqualTo(root.get("date"), to));
                if (minAmount != null) predicates.add(cb.greaterThanOrEqualTo(root.get("amount"), minAmount));
                if (maxAmount != null) predicates.add(cb.lessThanOrEqualTo(root.get("amount"), maxAmount));
                return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
            };
        }
    }
}
