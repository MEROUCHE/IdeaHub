package com.cscc.ideahub.idea.controller;

import com.cscc.ideahub.common.BadRequestException;
import com.cscc.ideahub.idea.entity.IdeaStatus;

public enum AdminIdeaStatusFilter {
    PENDING(IdeaStatus.PENDING),
    APPROVED(IdeaStatus.APPROVED),
    REJECTED(IdeaStatus.REJECTED),
    ARCHIVED(IdeaStatus.ARCHIVED),
    ALL(null);

    private final IdeaStatus status;

    AdminIdeaStatusFilter(IdeaStatus status) {
        this.status = status;
    }

    public IdeaStatus toStatus() {
        return status;
    }

    public static AdminIdeaStatusFilter parse(String value) {
        for (AdminIdeaStatusFilter filter : values()) {
            if (filter.name().equalsIgnoreCase(value)) {
                return filter;
            }
        }
        throw new BadRequestException("status must be one of PENDING, APPROVED, REJECTED, ARCHIVED, ALL");
    }
}
