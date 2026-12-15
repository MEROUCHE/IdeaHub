package com.cscc.ideahub.config;

import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.entity.User;
import com.cscc.ideahub.user.repository.UserRepository;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AdminSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;

    public AdminSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder, AppProperties appProperties) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.appProperties = appProperties;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRole(Role.ADMIN)) {
            return;
        }

        AppProperties.Admin admin = appProperties.admin();
        if (isBlank(admin.username()) || isBlank(admin.email()) || isBlank(admin.password())) {
            throw new IllegalStateException(
                    "Missing ADMIN_USERNAME, ADMIN_EMAIL, or ADMIN_PASSWORD for initial admin seeding");
        }

        String username = admin.username().trim();
        String email = admin.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByUsernameIgnoreCase(username) || userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalStateException("Cannot seed initial admin because username or email already exists");
        }

        User seeded = new User(username, email, passwordEncoder.encode(admin.password()), null, Role.ADMIN);
        userRepository.save(seeded);
        log.info("Seeded initial admin account '{}'", username);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
