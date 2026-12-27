package com.mydaily.repository;

import com.mydaily.entity.ChecklistRow;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChecklistRowRepository extends JpaRepository<ChecklistRow, UUID> {
    List<ChecklistRow> findByChecklistIdOrderBySortOrderAscCreatedAtAsc(UUID checklistId);
    Optional<ChecklistRow> findByIdAndChecklistId(UUID id, UUID checklistId);
    long countByChecklistId(UUID checklistId);
}
