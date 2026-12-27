package com.mydaily.entity;

import com.mydaily.entity.enums.ChecklistCellState;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "checklist_cells",
        uniqueConstraints = @UniqueConstraint(name = "uq_checklist_cells_row_col", columnNames = {"row_id", "column_id"}))
public class ChecklistCell {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "checklist_id", nullable = false)
    private Checklist checklist;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "row_id", nullable = false)
    private ChecklistRow row;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "column_id", nullable = false)
    private ChecklistColumn column;

    @Column(nullable = false)
    private boolean checked = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ChecklistCellState state = ChecklistCellState.EMPTY;

    @Column(name = "checked_at")
    private Instant checkedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    public void prePersist() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public Checklist getChecklist() { return checklist; }
    public void setChecklist(Checklist checklist) { this.checklist = checklist; }

    public ChecklistRow getRow() { return row; }
    public void setRow(ChecklistRow row) { this.row = row; }

    public ChecklistColumn getColumn() { return column; }
    public void setColumn(ChecklistColumn column) { this.column = column; }

    public boolean isChecked() { return checked; }
    public void setChecked(boolean checked) { this.checked = checked; }

    public ChecklistCellState getState() { return state; }
    public void setState(ChecklistCellState state) {
        this.state = state;
        this.checked = (state == ChecklistCellState.DONE);
    }

    public Instant getCheckedAt() { return checkedAt; }
    public void setCheckedAt(Instant checkedAt) { this.checkedAt = checkedAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
