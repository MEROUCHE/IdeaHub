package com.cscc.ideahub.user.controller;

import com.cscc.ideahub.security.CurrentUser;
import com.cscc.ideahub.user.dto.ProfileDto;
import com.cscc.ideahub.user.dto.UpdateProfileRequest;
import com.cscc.ideahub.user.service.AvatarService;
import com.cscc.ideahub.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/profile")
@Tag(name = "Profile")
public class ProfileController {

    private final UserService userService;
    private final AvatarService avatarService;
    private final CurrentUser currentUser;

    public ProfileController(UserService userService, AvatarService avatarService, CurrentUser currentUser) {
        this.userService = userService;
        this.avatarService = avatarService;
        this.currentUser = currentUser;
    }

    @GetMapping
    @Operation(summary = "Get the current profile")
    @ApiResponse(responseCode = "401", description = "Not authenticated")
    public ProfileDto getProfile() {
        return userService.getProfile(currentUser.require().getId());
    }

    @PutMapping
    @Operation(summary = "Update the current profile")
    @ApiResponses({
            @ApiResponse(responseCode = "400", description = "Invalid input"),
            @ApiResponse(responseCode = "409", description = "Username already taken")
    })
    public ProfileDto updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(currentUser.require().getId(), request);
    }

    @PostMapping(value = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload or replace the profile photo")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Photo stored"),
            @ApiResponse(responseCode = "400", description = "Missing, empty, unsupported or badly sized image"),
            @ApiResponse(responseCode = "401", description = "Not authenticated"),
            @ApiResponse(responseCode = "413", description = "File exceeds 2 MB")
    })
    public ProfileDto uploadAvatar(@RequestPart(name = "file", required = false) MultipartFile file) {
        return avatarService.upload(currentUser.require().getId(), file);
    }

    @DeleteMapping("/avatar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete the profile photo")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Photo deleted"),
            @ApiResponse(responseCode = "401", description = "Not authenticated")
    })
    public void deleteAvatar() {
        avatarService.delete(currentUser.require().getId());
    }
}
