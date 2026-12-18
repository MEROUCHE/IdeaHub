package com.cscc.ideahub.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import com.cscc.ideahub.config.AppProperties;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class ClientIpResolverTest {

    @Test
    void usesFirstForwardedForEntryWhenTrustProxyIsEnabled() {
        MockHttpServletRequest request = requestWithForwardedFor("203.0.113.7, 10.0.0.1");
        ClientIpResolver resolver = resolver(true);

        assertThat(resolver.resolve(request)).isEqualTo("203.0.113.7");
    }

    @Test
    void ignoresForwardedForWhenTrustProxyIsDisabled() {
        MockHttpServletRequest request = requestWithForwardedFor("203.0.113.7, 10.0.0.1");
        ClientIpResolver resolver = resolver(false);

        assertThat(resolver.resolve(request)).isEqualTo("192.0.2.50");
    }

    @Test
    void fallsBackToRemoteAddressWhenForwardedForIsMissingOrBlank() {
        MockHttpServletRequest noHeader = requestWithForwardedFor(null);
        MockHttpServletRequest blank = requestWithForwardedFor("   ");
        ClientIpResolver resolver = resolver(true);

        assertThat(resolver.resolve(noHeader)).isEqualTo("192.0.2.50");
        assertThat(resolver.resolve(blank)).isEqualTo("192.0.2.50");
    }

    private static MockHttpServletRequest requestWithForwardedFor(String header) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("192.0.2.50");
        if (header != null) {
            request.addHeader("X-Forwarded-For", header);
        }
        return request;
    }

    private static ClientIpResolver resolver(boolean trustProxy) {
        AppProperties properties = new AppProperties(
                new AppProperties.Jwt("0123456789abcdef0123456789abcdef", 1440),
                new AppProperties.Cookie(false),
                new AppProperties.Admin("", "", ""),
                trustProxy
        );
        return new ClientIpResolver(properties);
    }
}
