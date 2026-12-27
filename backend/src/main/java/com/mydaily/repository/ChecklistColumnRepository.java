package com.mydaily.repository;

import com.mydaily.entity.ChecklistColumn;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChecklistColumnRepository extends JpaRepository<ChecklistColumn, UUID> {
    List<ChecklistColumn> findByChecklistIdOrderBySortOrderAscCreatedAtAsc(UUID checklistId);
    Optional<ChecklistColumn> findByIdAndChecklistId(UUID id, UUID checklistId);
    List<ChecklistColumn> findByChecklistIdAndColumnDate(UUID checklistId, LocalDate date);
    long countByChecklistId(UUID checklistId);
}
