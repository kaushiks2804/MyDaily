package com.mydaily.repository;

import com.mydaily.entity.ChecklistCell;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChecklistCellRepository extends JpaRepository<ChecklistCell, UUID> {
    List<ChecklistCell> findByChecklistId(UUID checklistId);

    Optional<ChecklistCell> findByChecklistIdAndRowIdAndColumnId(UUID checklistId, UUID rowId, UUID columnId);

    @Query("SELECT COUNT(c) FROM ChecklistCell c WHERE c.checklist.id = :checklistId AND c.checked = true")
    long countCheckedByChecklistId(@Param("checklistId") UUID checklistId);

    @Query("SELECT COUNT(c) FROM ChecklistCell c WHERE c.row.id = :rowId AND c.checked = true")
    long countCheckedByRowId(@Param("rowId") UUID rowId);

    @Query("SELECT COUNT(c) FROM ChecklistCell c WHERE c.column.id = :columnId AND c.checked = true")
    long countCheckedByColumnId(@Param("columnId") UUID columnId);

    @Query("SELECT COUNT(c) FROM ChecklistCell c WHERE c.column.id IN :columnIds AND c.checked = true")
    long countCheckedByColumnIds(@Param("columnIds") List<UUID> columnIds);

    List<ChecklistCell> findByChecklistIdAndColumnIdInAndCheckedTrue(UUID checklistId, List<UUID> columnIds);

    @Query("SELECT COUNT(c) FROM ChecklistCell c WHERE c.column.id = :columnId AND c.state = 'DONE'")
    long countDoneByColumnId(@Param("columnId") UUID columnId);

    @Query("SELECT COUNT(c) FROM ChecklistCell c WHERE c.column.id = :columnId AND c.state = 'FAILED'")
    long countFailedByColumnId(@Param("columnId") UUID columnId);

    @Query("SELECT COUNT(c) FROM ChecklistCell c WHERE c.checklist.id = :checklistId AND c.state = 'FAILED'")
    long countFailedByChecklistId(@Param("checklistId") UUID checklistId);

    @Query("SELECT COUNT(c) FROM ChecklistCell c WHERE c.row.id = :rowId AND c.state = 'FAILED'")
    long countFailedByRowId(@Param("rowId") UUID rowId);

    void deleteByRowId(UUID rowId);
    void deleteByColumnId(UUID columnId);
}
