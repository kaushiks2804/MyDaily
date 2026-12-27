package com.mydaily.dto.checklist;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record UpdateDateRangeRequest(
        @NotNull(message = "Start date is required.")
        LocalDate startDate,

        @NotNull(message = "End date is required.")
        LocalDate endDate,

        boolean regenerateDateColumns,
        boolean confirmDataLoss
) {}
