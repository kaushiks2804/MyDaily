package com.mydaily.service;

import com.mydaily.dto.checklist.*;
import com.mydaily.dto.game.TrophyAwardResult;
import com.mydaily.entity.Checklist;
import com.mydaily.entity.ChecklistCell;
import com.mydaily.entity.ChecklistColumn;
import com.mydaily.entity.ChecklistDayAward;
import com.mydaily.entity.ChecklistRow;
import com.mydaily.entity.User;
import com.mydaily.entity.enums.ChecklistCellState;
import com.mydaily.entity.enums.ChecklistColumnMode;
import com.mydaily.exception.BadRequestException;
import com.mydaily.exception.ConflictException;
import com.mydaily.exception.ResourceNotFoundException;
import com.mydaily.repository.ChecklistCellRepository;
import com.mydaily.repository.ChecklistColumnRepository;
import com.mydaily.repository.ChecklistDayAwardRepository;
import com.mydaily.repository.ChecklistRepository;
import com.mydaily.repository.ChecklistRowRepository;
import com.mydaily.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ChecklistService {

    private static final int MAX_ROWS = 100;
    private static final int MAX_COLUMNS = 366;
    private static final DateTimeFormatter SHORT_DATE_FMT = DateTimeFormatter.ofPattern("dd MMM", Locale.ENGLISH);

    private final ChecklistRepository checklistRepository;
    private final ChecklistRowRepository rowRepository;
    private final ChecklistColumnRepository columnRepository;
    private final ChecklistCellRepository cellRepository;
    private final ChecklistDayAwardRepository dayAwardRepository;
    private final UserRepository userRepository;
    private final GamificationService gamificationService;

    public ChecklistService(
            ChecklistRepository checklistRepository,
            ChecklistRowRepository rowRepository,
            ChecklistColumnRepository columnRepository,
            ChecklistCellRepository cellRepository,
            ChecklistDayAwardRepository dayAwardRepository,
            UserRepository userRepository,
            GamificationService gamificationService
    ) {
        this.checklistRepository = checklistRepository;
        this.rowRepository = rowRepository;
        this.columnRepository = columnRepository;
        this.cellRepository = cellRepository;
        this.dayAwardRepository = dayAwardRepository;
        this.userRepository = userRepository;
        this.gamificationService = gamificationService;
    }

    @Transactional(readOnly = true)
    public List<ChecklistSummaryDto> listChecklists(UUID userId, Boolean archived) {
        List<Checklist> checklists = archived == null
                ? checklistRepository.findByUserIdOrderByArchivedAscUpdatedAtDesc(userId)
                : checklistRepository.findByUserIdAndArchivedOrderByUpdatedAtDesc(userId, archived);

        return checklists.stream()
                .map(this::toSummaryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ChecklistDetailDto getChecklist(UUID userId, UUID checklistId) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        return toDetailDto(checklist);
    }

    @Transactional
    public ChecklistDetailDto createChecklist(UUID userId, CreateChecklistRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new BadRequestException("End date must be on or after the start date.");
        }
        if (request.rows() == null || request.rows().isEmpty()) {
            throw new BadRequestException("Please provide at least one row name.");
        }
        if (request.rows().size() > MAX_ROWS) {
            throw new BadRequestException("Maximum " + MAX_ROWS + " rows allowed per checklist.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Checklist checklist = new Checklist();
        checklist.setUser(user);
        checklist.setTitle(request.title().trim());
        checklist.setDescription(trimToNull(request.description()));
        checklist.setCategory(trimToNull(request.category()));
        checklist.setStartDate(request.startDate());
        checklist.setEndDate(request.endDate());
        checklist.setColumnMode(request.columnMode());
        checklist.setArchived(false);
        checklist = checklistRepository.save(checklist);

        // Save rows
        List<ChecklistRow> rows = new ArrayList<>();
        for (int i = 0; i < request.rows().size(); i++) {
            ChecklistRow row = new ChecklistRow();
            row.setChecklist(checklist);
            row.setLabel(request.rows().get(i).trim());
            row.setSortOrder(i);
            rows.add(row);
        }
        rowRepository.saveAll(rows);

        // Generate columns
        List<ChecklistColumn> columns = buildInitialColumns(checklist, request);
        if (columns.isEmpty()) {
            throw new BadRequestException("Please provide at least one column.");
        }
        if (columns.size() > MAX_COLUMNS) {
            throw new BadRequestException("Maximum " + MAX_COLUMNS + " columns allowed per checklist.");
        }
        columnRepository.saveAll(columns);

        return toDetailDto(checklist);
    }

    @Transactional
    public ChecklistSummaryDto updateMetadata(UUID userId, UUID checklistId, UpdateChecklistMetaRequest request) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        checklist.setTitle(request.title().trim());
        checklist.setDescription(trimToNull(request.description()));
        checklist.setCategory(trimToNull(request.category()));
        return toSummaryDto(checklistRepository.save(checklist));
    }

    @Transactional
    public ChecklistDetailDto updateDateRange(UUID userId, UUID checklistId, UpdateDateRangeRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new BadRequestException("End date must be on or after the start date.");
        }

        Checklist checklist = findOwnedChecklist(userId, checklistId);
        checklist.setStartDate(request.startDate());
        checklist.setEndDate(request.endDate());

        if (request.regenerateDateColumns() && checklist.getColumnMode() == ChecklistColumnMode.DATES) {
            long daysBetween = ChronoUnit.DAYS.between(request.startDate(), request.endDate()) + 1;
            if (daysBetween > MAX_COLUMNS) {
                throw new BadRequestException("Date range cannot exceed " + MAX_COLUMNS + " days.");
            }

            List<ChecklistColumn> existingCols = columnRepository.findByChecklistIdOrderBySortOrderAscCreatedAtAsc(checklistId);
            Map<LocalDate, ChecklistColumn> byDate = new HashMap<>();
            List<ChecklistColumn> toRemove = new ArrayList<>();

            for (ChecklistColumn col : existingCols) {
                if (col.getColumnDate() != null
                        && !col.getColumnDate().isBefore(request.startDate())
                        && !col.getColumnDate().isAfter(request.endDate())) {
                    byDate.put(col.getColumnDate(), col);
                } else {
                    toRemove.add(col);
                }
            }

            if (!toRemove.isEmpty() && !request.confirmDataLoss()) {
                List<UUID> removeIds = toRemove.stream().map(ChecklistColumn::getId).toList();
                long lostTicks = cellRepository.countCheckedByColumnIds(removeIds);
                if (lostTicks > 0) {
                    throw new ConflictException(
                            "Changing this date range will remove " + toRemove.size()
                                    + " column(s) containing " + lostTicks
                                    + " checked record(s). Please confirm to proceed."
                    );
                }
            }

            if (!toRemove.isEmpty()) {
                columnRepository.deleteAll(toRemove);
            }

            // Add missing dates and reorder preserved dates seamlessly (keeps all existing ticked cells!)
            boolean singleMonth = request.startDate().getYear() == request.endDate().getYear()
                    && request.startDate().getMonthValue() == request.endDate().getMonthValue();

            List<ChecklistColumn> toSave = new ArrayList<>();
            int sort = 0;
            for (LocalDate d = request.startDate(); !d.isAfter(request.endDate()); d = d.plusDays(1)) {
                ChecklistColumn col = byDate.get(d);
                if (col == null) {
                    col = new ChecklistColumn();
                    col.setChecklist(checklist);
                    col.setColumnDate(d);
                    col.setLabel(formatDateLabel(d, singleMonth));
                }
                col.setSortOrder(sort++);
                toSave.add(col);
            }
            columnRepository.saveAll(toSave);
        }

        checklistRepository.save(checklist);
        return toDetailDto(checklist);
    }

    @Transactional
    public ChecklistDetailDto addRow(UUID userId, UUID checklistId, ChecklistRowRequest request) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        long count = rowRepository.countByChecklistId(checklistId);
        if (count >= MAX_ROWS) {
            throw new BadRequestException("Maximum " + MAX_ROWS + " rows reached.");
        }
        ChecklistRow row = new ChecklistRow();
        row.setChecklist(checklist);
        row.setLabel(request.label().trim());
        row.setSortOrder(request.sortOrder() != null ? request.sortOrder() : (int) count);
        rowRepository.save(row);
        touchChecklist(checklist);
        return toDetailDto(checklist);
    }

    @Transactional
    public ChecklistDetailDto updateRow(UUID userId, UUID checklistId, UUID rowId, ChecklistRowRequest request) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        ChecklistRow row = rowRepository.findByIdAndChecklistId(rowId, checklistId)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist row not found."));
        row.setLabel(request.label().trim());
        if (request.sortOrder() != null) {
            row.setSortOrder(request.sortOrder());
        }
        rowRepository.save(row);
        touchChecklist(checklist);
        return toDetailDto(checklist);
    }

    @Transactional
    public ChecklistDetailDto deleteRow(UUID userId, UUID checklistId, UUID rowId, boolean confirmDataLoss) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        ChecklistRow row = rowRepository.findByIdAndChecklistId(rowId, checklistId)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist row not found."));
        long ticked = cellRepository.countCheckedByRowId(rowId);
        if (ticked > 0 && !confirmDataLoss) {
            throw new ConflictException(
                    "Removing row '" + row.getLabel() + "' will permanently delete "
                            + ticked + " checked record(s). Please confirm to proceed."
            );
        }
        rowRepository.delete(row);
        touchChecklist(checklist);
        return toDetailDto(checklist);
    }

    @Transactional
    public ChecklistDetailDto addColumn(UUID userId, UUID checklistId, ChecklistColumnRequest request) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        long count = columnRepository.countByChecklistId(checklistId);
        if (count >= MAX_COLUMNS) {
            throw new BadRequestException("Maximum " + MAX_COLUMNS + " columns reached.");
        }
        ChecklistColumn col = new ChecklistColumn();
        col.setChecklist(checklist);
        col.setLabel(request.label().trim());
        col.setColumnDate(request.columnDate());
        col.setSortOrder(request.sortOrder() != null ? request.sortOrder() : (int) count);
        columnRepository.save(col);
        touchChecklist(checklist);
        return toDetailDto(checklist);
    }

    @Transactional
    public ChecklistDetailDto updateColumn(UUID userId, UUID checklistId, UUID columnId, ChecklistColumnRequest request) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        ChecklistColumn col = columnRepository.findByIdAndChecklistId(columnId, checklistId)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist column not found."));
        col.setLabel(request.label().trim());
        if (request.columnDate() != null) {
            col.setColumnDate(request.columnDate());
        }
        if (request.sortOrder() != null) {
            col.setSortOrder(request.sortOrder());
        }
        columnRepository.save(col);
        touchChecklist(checklist);
        return toDetailDto(checklist);
    }

    @Transactional
    public ChecklistDetailDto deleteColumn(UUID userId, UUID checklistId, UUID columnId, boolean confirmDataLoss) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        ChecklistColumn col = columnRepository.findByIdAndChecklistId(columnId, checklistId)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist column not found."));
        long ticked = cellRepository.countCheckedByColumnId(columnId);
        if (ticked > 0 && !confirmDataLoss) {
            throw new ConflictException(
                    "Removing column '" + col.getLabel() + "' will permanently delete "
                            + ticked + " checked record(s). Please confirm to proceed."
            );
        }
        columnRepository.delete(col);
        touchChecklist(checklist);
        return toDetailDto(checklist);
    }

    @Transactional
    public ToggleCellResponse toggleCell(UUID userId, UUID checklistId, ToggleCellRequest request) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        ChecklistRow row = rowRepository.findByIdAndChecklistId(request.rowId(), checklistId)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist row not found."));
        ChecklistColumn col = columnRepository.findByIdAndChecklistId(request.columnId(), checklistId)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist column not found."));

        ChecklistCell cell = cellRepository.findByChecklistIdAndRowIdAndColumnId(checklistId, row.getId(), col.getId())
                .orElseGet(() -> {
                    ChecklistCell created = new ChecklistCell();
                    created.setChecklist(checklist);
                    created.setRow(row);
                    created.setColumn(col);
                    return created;
                });

        ChecklistCellState targetState = request.resolveTargetState();
        cell.setState(targetState);
        cell.setCheckedAt(targetState == ChecklistCellState.DONE ? Instant.now() : null);
        cell = cellRepository.save(cell);
        touchChecklist(checklist);

        long rowCount = rowRepository.countByChecklistId(checklistId);
        long colCount = columnRepository.countByChecklistId(checklistId);
        long totalBoxes = rowCount * colCount;
        long checkedBoxes = cellRepository.countCheckedByChecklistId(checklistId);
        long failedBoxes = cellRepository.countFailedByChecklistId(checklistId);
        long rowChecked = cellRepository.countCheckedByRowId(row.getId());
        long rowFailed = cellRepository.countFailedByRowId(row.getId());
        long colChecked = cellRepository.countDoneByColumnId(col.getId());
        long colFailed = cellRepository.countFailedByColumnId(col.getId());

        TrophyAwardResult trophyAward = gamificationService.reconcileChecklistDayScore(
                userId, checklist, col, rowCount, colChecked, colFailed
        );
        int colDayScore = gamificationService.calculateChecklistDayTargetScore(rowCount, colChecked, colFailed);

        return new ToggleCellResponse(
                checklistId,
                new ChecklistCellDto(
                        row.getId(),
                        col.getId(),
                        cell.isChecked(),
                        cell.getState(),
                        cell.getCheckedAt(),
                        cell.getUpdatedAt()
                ),
                totalBoxes,
                checkedBoxes,
                failedBoxes,
                percentage(checkedBoxes, totalBoxes),
                rowChecked,
                rowFailed,
                percentage(rowChecked, colCount),
                colChecked,
                colFailed,
                percentage(colChecked, rowCount),
                colDayScore,
                trophyAward
        );
    }

    @Transactional
    public ChecklistSummaryDto setArchived(UUID userId, UUID checklistId, boolean archived) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        checklist.setArchived(archived);
        checklist.setArchivedAt(archived ? Instant.now() : null);
        return toSummaryDto(checklistRepository.save(checklist));
    }

    @Transactional
    public void deleteChecklist(UUID userId, UUID checklistId) {
        Checklist checklist = findOwnedChecklist(userId, checklistId);
        checklistRepository.delete(checklist);
    }

    @Transactional(readOnly = true)
    public String exportCsv(UUID userId, UUID checklistId) {
        ChecklistDetailDto detail = getChecklist(userId, checklistId);
        Map<String, ChecklistCellState> cellMap = new HashMap<>();
        for (ChecklistCellDto cell : detail.cells()) {
            if (cell.state() != ChecklistCellState.EMPTY) {
                cellMap.put(cell.rowId() + ":" + cell.columnId(), cell.state());
            }
        }

        StringBuilder sb = new StringBuilder();
        // UTF-8 BOM for Excel friendliness
        sb.append('\uFEFF');
        // Header info
        sb.append(csvEscape("Checklist")).append(',').append(csvEscape(detail.title())).append('\n');
        sb.append(csvEscape("Date Range")).append(',')
                .append(csvEscape(detail.startDate() + " to " + detail.endDate())).append('\n');
        sb.append(csvEscape("Progress")).append(',')
                .append(csvEscape(detail.checkedBoxes() + " / " + detail.totalBoxes()
                        + " (" + String.format(Locale.ENGLISH, "%.1f", detail.completionPercentage()) + "%)"))
                .append("\n\n");

        // Column headers
        sb.append(csvEscape("Habit / Item"));
        for (ChecklistColumnDto col : detail.columns()) {
            String header = col.columnDate() != null ? col.columnDate().toString() : col.label();
            sb.append(',').append(csvEscape(header));
        }
        sb.append(',').append(csvEscape("Completed")).append(',').append(csvEscape("Rate %")).append('\n');

        // Data rows
        for (ChecklistRowDto row : detail.rows()) {
            sb.append(csvEscape(row.label()));
            for (ChecklistColumnDto col : detail.columns()) {
                ChecklistCellState st = cellMap.getOrDefault(row.id() + ":" + col.id(), ChecklistCellState.EMPTY);
                sb.append(',').append(st == ChecklistCellState.DONE ? "DONE" : st == ChecklistCellState.FAILED ? "MISSED" : "");
            }
            sb.append(',').append(row.checkedCount()).append('/')
                    .append(row.totalCount()).append(',')
                    .append(String.format(Locale.ENGLISH, "%.1f", row.completionPercentage()))
                    .append('\n');
        }

        return sb.toString();
    }

    private List<ChecklistColumn> buildInitialColumns(Checklist checklist, CreateChecklistRequest request) {
        List<ChecklistColumn> columns = new ArrayList<>();
        boolean hasCustomLabels = request.columns() != null && !request.columns().isEmpty();

        if (request.columnMode() == ChecklistColumnMode.DATES) {
            long days = ChronoUnit.DAYS.between(request.startDate(), request.endDate()) + 1;
            if (days > MAX_COLUMNS) {
                throw new BadRequestException("Date range cannot exceed " + MAX_COLUMNS + " days.");
            }
            boolean singleMonth = request.startDate().getYear() == request.endDate().getYear()
                    && request.startDate().getMonthValue() == request.endDate().getMonthValue();
            int i = 0;
            for (LocalDate d = request.startDate(); !d.isAfter(request.endDate()); d = d.plusDays(1)) {
                ChecklistColumn col = new ChecklistColumn();
                col.setChecklist(checklist);
                col.setColumnDate(d);
                String label = (hasCustomLabels && i < request.columns().size())
                        ? request.columns().get(i).trim()
                        : formatDateLabel(d, singleMonth);
                col.setLabel(label);
                col.setSortOrder(i++);
                columns.add(col);
            }
        } else {
            if (!hasCustomLabels) {
                throw new BadRequestException("Please provide column names for this checklist mode.");
            }
            for (int i = 0; i < request.columns().size(); i++) {
                ChecklistColumn col = new ChecklistColumn();
                col.setChecklist(checklist);
                col.setLabel(request.columns().get(i).trim());
                col.setSortOrder(i);
                columns.add(col);
            }
        }
        return columns;
    }

    private Checklist findOwnedChecklist(UUID userId, UUID checklistId) {
        return checklistRepository.findByIdAndUserId(checklistId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist not found."));
    }

    private void touchChecklist(Checklist checklist) {
        checklist.setUpdatedAt(Instant.now());
        checklistRepository.save(checklist);
    }

    private ChecklistSummaryDto toSummaryDto(Checklist c) {
        long rowCount = rowRepository.countByChecklistId(c.getId());
        long colCount = columnRepository.countByChecklistId(c.getId());
        long totalBoxes = rowCount * colCount;
        long checkedBoxes = cellRepository.countCheckedByChecklistId(c.getId());
        return new ChecklistSummaryDto(
                c.getId(),
                c.getTitle(),
                c.getDescription(),
                c.getCategory(),
                c.getStartDate(),
                c.getEndDate(),
                c.getColumnMode(),
                c.isArchived(),
                c.getArchivedAt(),
                rowCount,
                colCount,
                totalBoxes,
                checkedBoxes,
                percentage(checkedBoxes, totalBoxes),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    private ChecklistDetailDto toDetailDto(Checklist c) {
        List<ChecklistRow> rows = rowRepository.findByChecklistIdOrderBySortOrderAscCreatedAtAsc(c.getId());
        List<ChecklistColumn> cols = columnRepository.findByChecklistIdOrderBySortOrderAscCreatedAtAsc(c.getId());
        List<ChecklistCell> cells = cellRepository.findByChecklistId(c.getId());
        List<ChecklistDayAward> awards = dayAwardRepository.findByChecklistId(c.getId());

        Map<UUID, Long> checkedByRow = new HashMap<>();
        Map<UUID, Long> failedByRow = new HashMap<>();
        Map<UUID, Long> checkedByCol = new HashMap<>();
        Map<UUID, Long> failedByCol = new HashMap<>();
        long checkedTotal = 0;
        long failedTotal = 0;

        List<ChecklistCellDto> cellDtos = new ArrayList<>();
        for (ChecklistCell cell : cells) {
            ChecklistCellState state = cell.getState() != null
                    ? cell.getState()
                    : (cell.isChecked() ? ChecklistCellState.DONE : ChecklistCellState.EMPTY);
            if (state == ChecklistCellState.DONE) {
                checkedTotal++;
                checkedByRow.merge(cell.getRow().getId(), 1L, Long::sum);
                checkedByCol.merge(cell.getColumn().getId(), 1L, Long::sum);
                cellDtos.add(new ChecklistCellDto(
                        cell.getRow().getId(),
                        cell.getColumn().getId(),
                        true,
                        ChecklistCellState.DONE,
                        cell.getCheckedAt(),
                        cell.getUpdatedAt()
                ));
            } else if (state == ChecklistCellState.FAILED) {
                failedTotal++;
                failedByRow.merge(cell.getRow().getId(), 1L, Long::sum);
                failedByCol.merge(cell.getColumn().getId(), 1L, Long::sum);
                cellDtos.add(new ChecklistCellDto(
                        cell.getRow().getId(),
                        cell.getColumn().getId(),
                        false,
                        ChecklistCellState.FAILED,
                        cell.getCheckedAt(),
                        cell.getUpdatedAt()
                ));
            }
        }

        int totalChecklistTrophies = awards.stream().mapToInt(ChecklistDayAward::getTrophiesAwarded).sum();

        long colCount = cols.size();
        long rowCount = rows.size();
        long totalBoxes = rowCount * colCount;

        List<ChecklistRowDto> rowDtos = rows.stream().map(r -> {
            long rc = checkedByRow.getOrDefault(r.getId(), 0L);
            long rf = failedByRow.getOrDefault(r.getId(), 0L);
            return new ChecklistRowDto(r.getId(), r.getLabel(), r.getSortOrder(), rc, rf, colCount, percentage(rc, colCount), r.getUpdatedAt());
        }).toList();

        List<ChecklistColumnDto> colDtos = cols.stream().map(col -> {
            long cc = checkedByCol.getOrDefault(col.getId(), 0L);
            long cf = failedByCol.getOrDefault(col.getId(), 0L);
            int score = gamificationService.calculateChecklistDayTargetScore(rowCount, cc, cf);
            return new ChecklistColumnDto(col.getId(), col.getLabel(), col.getColumnDate(), col.getSortOrder(), cc, cf, rowCount, percentage(cc, rowCount), score, col.getUpdatedAt());
        }).toList();

        return new ChecklistDetailDto(
                c.getId(),
                c.getTitle(),
                c.getDescription(),
                c.getCategory(),
                c.getStartDate(),
                c.getEndDate(),
                c.getColumnMode(),
                c.isArchived(),
                c.getArchivedAt(),
                totalBoxes,
                checkedTotal,
                failedTotal,
                percentage(checkedTotal, totalBoxes),
                totalChecklistTrophies,
                rowDtos,
                colDtos,
                cellDtos,
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    private String formatDateLabel(LocalDate date, boolean singleMonth) {
        return singleMonth ? String.format("%02d", date.getDayOfMonth()) : date.format(SHORT_DATE_FMT);
    }

    private double percentage(long done, long total) {
        if (total <= 0) {
            return 0.0;
        }
        return Math.round((done * 1000.0) / total) / 10.0;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String csvEscape(String value) {
        if (value == null) {
            return "";
        }
        if (value.contains(",") || value.contains("\"") || value.contains("\n") || value.contains("\r")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }
}
