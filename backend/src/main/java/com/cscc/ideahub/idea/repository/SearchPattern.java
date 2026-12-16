package com.cscc.ideahub.idea.repository;

final class SearchPattern {

    static final String JPQL_ESCAPE = " ESCAPE '\\'";

    private SearchPattern() {
    }

    static String toContainsPattern(String search) {
        if (search == null) {
            return null;
        }
        String trimmed = search.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        String escaped = trimmed
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
