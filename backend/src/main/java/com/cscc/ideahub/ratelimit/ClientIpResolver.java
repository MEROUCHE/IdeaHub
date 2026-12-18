package com.cscc.ideahub.ratelimit;

import com.cscc.ideahub.config.AppProperties;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import org.springframework.stereotype.Component;

/**
 * Resolves the client IP used by rate limiting.
 * X-Forwarded-For is trusted only when app.trust-proxy is enabled, which is safe
 * only when the backend is unreachable except through trusted proxies.
 */
@Component
public class ClientIpResolver {

    private static final String X_FORWARDED_FOR = "X-Forwarded-For";
    private static final String UNKNOWN = "unknown";

    private final boolean trustProxy;

    public ClientIpResolver(AppProperties appProperties) {
        this.trustProxy = appProperties.trustProxy();
    }

    public String resolve(HttpServletRequest request) {
        HttpServletRequest rawRequest = unwrap(request);
        if (trustProxy) {
            String forwarded = rawRequest.getHeader(X_FORWARDED_FOR);
            if (forwarded != null && !forwarded.isBlank()) {
                String first = forwarded.split(",", 2)[0].trim();
                if (!first.isEmpty()) {
                    return first;
                }
            }
        }
        String remoteAddress = rawRequest.getRemoteAddr();
        return remoteAddress == null || remoteAddress.isBlank() ? UNKNOWN : remoteAddress;
    }

    /**
     * Spring's ForwardedHeaderFilter wraps the request, hides X-Forwarded-* headers
     * and replaces getRemoteAddr() with the forwarded address. Read the unfiltered
     * container request so app.trust-proxy alone decides whether X-Forwarded-For is used.
     */
    private static HttpServletRequest unwrap(HttpServletRequest request) {
        HttpServletRequest current = request;
        while (current instanceof HttpServletRequestWrapper wrapper) {
            ServletRequest wrapped = wrapper.getRequest();
            if (!(wrapped instanceof HttpServletRequest next)) {
                break;
            }
            current = next;
        }
        return current;
    }
}
