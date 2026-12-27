package com.mydaily.controller;

import com.mydaily.dto.auth.UpdatePreferenceRequest;
import com.mydaily.dto.auth.UserPreferenceDto;
import com.mydaily.security.SecurityUtils;
import com.mydaily.service.PreferenceService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/preferences")
public class PreferenceController {

    private final PreferenceService preferenceService;

    public PreferenceController(PreferenceService preferenceService) {
        this.preferenceService = preferenceService;
    }

    @GetMapping
    public ResponseEntity<UserPreferenceDto> getPreferences() {
        return ResponseEntity.ok(preferenceService.getPreferences(SecurityUtils.currentUserId()));
    }

    @PutMapping
    public ResponseEntity<UserPreferenceDto> updatePreferences(@Valid @RequestBody UpdatePreferenceRequest request) {
        return ResponseEntity.ok(preferenceService.updatePreferences(SecurityUtils.currentUserId(), request));
    }

    @PatchMapping("/theme")
    public ResponseEntity<UserPreferenceDto> updateTheme(@Valid @RequestBody UpdatePreferenceRequest request) {
        return ResponseEntity.ok(preferenceService.updatePreferences(SecurityUtils.currentUserId(), request));
    }
}
