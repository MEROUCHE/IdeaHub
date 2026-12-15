package com.cscc.ideahub.idea.dto;

import com.cscc.ideahub.common.BadRequestException;
import java.util.Locale;

public enum IdeaSort {
    RECENT,
    POPULAR;

    public static IdeaSort fromParam(String value) {
        if (value == null) {
            return RECENT;
        }
        String normalized = value.trim().toLowerCase(Locale.ROOT);
        return switch (normalized) {
            case "recent" -> RECENT;
            case "popular" -> POPULAR;
            default -> throw new BadRequestException("Invalid sort parameter; allowed values: recent, popular");
        };
    }
}
