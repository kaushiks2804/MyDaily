package com.mydaily.controller;

import com.mydaily.dto.checklist.*;
import com.mydaily.security.SecurityUtils;
import com.mydaily.service.ChecklistService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/checklists")
public class ChecklistController {

    private final ChecklistService checklistService;

    public ChecklistController(ChecklistService checklistService) {
        this.checklistService = checklistService;
    }

    @GetMapping
    public ResponseEntity<List<ChecklistSummaryDto>> list(@RequestParam(required = false) Boolean archived) {
        return ResponseEntity.ok(checklistService.listChecklists(SecurityUtils.currentUserId(), archived));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ChecklistDetailDto> get(@PathVariable UUID id) {
        return ResponseEntity.ok(checklistService.getChecklist(SecurityUtils.currentUserId(), id));
    }

    @PostMapping
    public ResponseEntity<ChecklistDetailDto> create(@Valid @RequestBody CreateChecklistRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(checklistService.createChecklist(SecurityUtils.currentUserId(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ChecklistSummaryDto> updateMetadata(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateChecklistMetaRequest request
    ) {
        return ResponseEntity.ok(checklistService.updateMetadata(SecurityUtils.currentUserId(), id, request));
    }

    @PutMapping("/{id}/date-range")
    public ResponseEntity<ChecklistDetailDto> updateDateRange(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateDateRangeRequest request
    ) {
        return ResponseEntity.ok(checklistService.updateDateRange(SecurityUtils.currentUserId(), id, request));
    }

    @PostMapping("/{id}/rows")
    public ResponseEntity<ChecklistDetailDto> addRow(
            @PathVariable UUID id,
            @Valid @RequestBody ChecklistRowRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(checklistService.addRow(SecurityUtils.currentUserId(), id, request));
    }

    @PutMapping("/{id}/rows/{rowId}")
    public ResponseEntity<ChecklistDetailDto> updateRow(
            @PathVariable UUID id,
            @PathVariable UUID rowId,
            @Valid @RequestBody ChecklistRowRequest request
    ) {
        return ResponseEntity.ok(checklistService.updateRow(SecurityUtils.currentUserId(), id, rowId, request));
    }

    @DeleteMapping("/{id}/rows/{rowId}")
    public ResponseEntity<ChecklistDetailDto> deleteRow(
            @PathVariable UUID id,
            @PathVariable UUID rowId,
            @RequestParam(defaultValue = "false") boolean confirmDataLoss
    ) {
        return ResponseEntity.ok(checklistService.deleteRow(SecurityUtils.currentUserId(), id, rowId, confirmDataLoss));
    }

    @PostMapping("/{id}/columns")
    public ResponseEntity<ChecklistDetailDto> addColumn(
            @PathVariable UUID id,
            @Valid @RequestBody ChecklistColumnRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(checklistService.addColumn(SecurityUtils.currentUserId(), id, request));
    }

    @PutMapping("/{id}/columns/{columnId}")
    public ResponseEntity<ChecklistDetailDto> updateColumn(
            @PathVariable UUID id,
            @PathVariable UUID columnId,
            @Valid @RequestBody ChecklistColumnRequest request
    ) {
        return ResponseEntity.ok(checklistService.updateColumn(SecurityUtils.currentUserId(), id, columnId, request));
    }

    @DeleteMapping("/{id}/columns/{columnId}")
    public ResponseEntity<ChecklistDetailDto> deleteColumn(
            @PathVariable UUID id,
            @PathVariable UUID columnId,
            @RequestParam(defaultValue = "false") boolean confirmDataLoss
    ) {
        return ResponseEntity.ok(checklistService.deleteColumn(SecurityUtils.currentUserId(), id, columnId, confirmDataLoss));
    }

    @PutMapping("/{id}/cells")
    public ResponseEntity<ToggleCellResponse> toggleCell(
            @PathVariable UUID id,
            @Valid @RequestBody ToggleCellRequest request
    ) {
        return ResponseEntity.ok(checklistService.toggleCell(SecurityUtils.currentUserId(), id, request));
    }

    @PatchMapping("/{id}/archive")
    public ResponseEntity<ChecklistSummaryDto> setArchived(
            @PathVariable UUID id,
            @RequestBody Map<String, Boolean> body
    ) {
        boolean archived = Boolean.TRUE.equals(body.getOrDefault("archived", true));
        return ResponseEntity.ok(checklistService.setArchived(SecurityUtils.currentUserId(), id, archived));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        checklistService.deleteChecklist(SecurityUtils.currentUserId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/export/csv")
    public ResponseEntity<byte[]> exportCsv(@PathVariable UUID id) {
        ChecklistDetailDto detail = checklistService.getChecklist(SecurityUtils.currentUserId(), id);
        String csv = checklistService.exportCsv(SecurityUtils.currentUserId(), id);
        String safeName = detail.title().replaceAll("[^a-zA-Z0-9\\-_]+", "_").toLowerCase();
        if (safeName.isBlank()) {
            safeName = "checklist";
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + safeName + ".csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
