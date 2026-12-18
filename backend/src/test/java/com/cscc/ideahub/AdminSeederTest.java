package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.cscc.ideahub.config.AdminSeeder;
import com.cscc.ideahub.config.AppProperties;
import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

class AdminSeederTest {

    @Test
    void skipsSilentlyWhenAdminAlreadyExistsEvenIfEnvVarsMissing() {
        UserRepository userRepository = mock(UserRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        when(userRepository.existsByRole(Role.ADMIN)).thenReturn(true);

        AppProperties props = new AppProperties(
                new AppProperties.Jwt("0123456789abcdef0123456789abcdef", 1440),
                new AppProperties.Cookie(false),
                new AppProperties.Admin("", "", ""),
                false
        );

        AdminSeeder seeder = new AdminSeeder(userRepository, passwordEncoder, props);
        assertThatCode(() -> seeder.run(new DefaultApplicationArguments())).doesNotThrowAnyException();
        verify(userRepository, never()).save(any());
    }

    @Test
    void failsStartupWhenNoAdminExistsAndAdminVarsAreMissing() {
        UserRepository userRepository = mock(UserRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        when(userRepository.existsByRole(Role.ADMIN)).thenReturn(false);

        AppProperties props = new AppProperties(
                new AppProperties.Jwt("0123456789abcdef0123456789abcdef", 1440),
                new AppProperties.Cookie(false),
                new AppProperties.Admin("admin", "", "secret"),
                false
        );

        AdminSeeder seeder = new AdminSeeder(userRepository, passwordEncoder, props);
        assertThatThrownBy(() -> seeder.run(new DefaultApplicationArguments()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_");
    }
}
