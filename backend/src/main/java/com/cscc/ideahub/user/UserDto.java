package com.cscc.ideahub.user;

public record UserDto(
        Long id,
        String username,
        String email,
        String fullName,
        Role role,
        String avatarUrl
) {

    public static UserDto from(User user) {
        return new UserDto(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.getAvatarUrl()
        );
    }
}
