package com.cscc.ideahub.controller;

import com.cscc.ideahub.dto.ProfileDto;
import com.cscc.ideahub.dto.UpdateProfileRequest;
import com.cscc.ideahub.security.CurrentUser;
import com.cscc.ideahub.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/profile")
@Tag(name = "Profile")
public class ProfileController {

    private final UserService userService;
    private final CurrentUser currentUser;

    public ProfileController(UserService userService, CurrentUser currentUser) {
        this.userService = userService;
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
}
