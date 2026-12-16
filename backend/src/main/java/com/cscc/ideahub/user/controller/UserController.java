package com.cscc.ideahub.user.controller;

import com.cscc.ideahub.user.dto.PublicProfileDto;
import com.cscc.ideahub.user.service.AvatarService;
import com.cscc.ideahub.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.concurrent.TimeUnit;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/users")
@Tag(name = "Users")
public class UserController {

    private static final int AVATAR_CACHE_DAYS = 365;

    private final UserService userService;
    private final AvatarService avatarService;

    public UserController(UserService userService, AvatarService avatarService) {
        this.userService = userService;
        this.avatarService = avatarService;
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a public member profile")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profile found"),
            @ApiResponse(responseCode = "404", description = "User not found")
    })
    public PublicProfileDto getProfile(@PathVariable Long id) {
        return userService.getPublicProfile(id);
    }

    @GetMapping("/{id}/avatar")
    @Operation(summary = "Get a member's profile photo")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "JPEG profile photo"),
            @ApiResponse(responseCode = "404", description = "User or photo not found")
    })
    public ResponseEntity<byte[]> getAvatar(@PathVariable Long id) {
        AvatarService.AvatarImage avatar = avatarService.load(id);
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(AVATAR_CACHE_DAYS, TimeUnit.DAYS).cachePublic().immutable())
                .eTag(avatar.etag())
                .body(avatar.content());
    }
}
