package com.mydaily.controller;

import com.mydaily.dto.game.GameProfileDto;
import com.mydaily.security.SecurityUtils;
import com.mydaily.service.GamificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/game")
public class GamificationController {

    private final GamificationService gamificationService;

    public GamificationController(GamificationService gamificationService) {
        this.gamificationService = gamificationService;
    }

    @GetMapping("/profile")
    public ResponseEntity<GameProfileDto> getProfile() {
        return ResponseEntity.ok(gamificationService.getGameProfileDto(SecurityUtils.currentUserId()));
    }
}
