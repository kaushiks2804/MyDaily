package com.mydaily.dto.checklist;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateChecklistMetaRequest(
        @NotBlank(message = "Checklist title is required.")
        @Size(max = 160, message = "Title must be at most 160 characters.")
        String title,

        @Size(max = 3000, message = "Description is too long.")
        String description,

        @Size(max = 60, message = "Category must be at most 60 characters.")
        String category
) {}
