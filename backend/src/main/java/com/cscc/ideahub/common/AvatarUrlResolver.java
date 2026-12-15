package com.cscc.ideahub.common;

import com.cscc.ideahub.user.entity.User;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class AvatarUrlResolver {

    private final String contextPath;

    public AvatarUrlResolver(@Value("${server.servlet.context-path:}") String contextPath) {
        this.contextPath = contextPath;
    }

    public String resolve(User user) {
        return resolve(user.getId(), user.getAvatarUpdatedAt());
    }

    public String resolve(Long userId, Instant avatarUpdatedAt) {
        if (avatarUpdatedAt == null) {
            return null;
        }
        return contextPath + "/users/" + userId + "/avatar?v=" + avatarUpdatedAt.toEpochMilli();
    }
}
