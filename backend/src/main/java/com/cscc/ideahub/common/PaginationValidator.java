package com.cscc.ideahub.common;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

public final class PaginationValidator {

    public static final String DEFAULT_PAGE_VALUE = "0";
    public static final String DEFAULT_SIZE_VALUE = "10";
    public static final int MAX_SIZE = 50;

    private PaginationValidator() {
    }

    public static Pageable toPageable(int page, int size) {
        if (page < 0) {
            throw new BadRequestException("page must be greater than or equal to 0");
        }
        if (size < 1 || size > MAX_SIZE) {
            throw new BadRequestException("size must be between 1 and " + MAX_SIZE);
        }
        return PageRequest.of(page, size);
    }
}
