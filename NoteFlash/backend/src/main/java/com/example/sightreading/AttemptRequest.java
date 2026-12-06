package com.example.sightreading;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record AttemptRequest(
        @NotBlank String sessionId,
        @NotBlank String mode,
        @NotBlank String clef,
        @NotBlank String targetNote,
        @NotBlank String pressedNote,
        @NotNull Boolean correct,
        @PositiveOrZero Integer responseMs) {}
