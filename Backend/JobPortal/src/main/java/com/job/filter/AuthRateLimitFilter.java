package com.job.filter;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.job.exception.ErrorResponseWriter;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.Refill;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private final Cache<String, Bucket> bucketCache;
    private final int maxRequests;
    private final int windowMinutes;
    private final int aiMaxRequests;
    private final int aiWindowMinutes;
    private final int jobsMaxRequests;
    private final int jobsWindowMinutes;
    private final ErrorResponseWriter errorResponseWriter;

    public AuthRateLimitFilter(
            @Value("${auth.ratelimit.requests:5}") int maxRequests,
            @Value("${auth.ratelimit.window-minutes:1}") int windowMinutes,
            @Value("${ai.ratelimit.requests:5}") int aiMaxRequests,
            @Value("${ai.ratelimit.window-minutes:1}") int aiWindowMinutes,
            @Value("${jobs.ratelimit.requests:60}") int jobsMaxRequests,
            @Value("${jobs.ratelimit.window-minutes:1}") int jobsWindowMinutes,
            ErrorResponseWriter errorResponseWriter) {
        this.maxRequests = maxRequests;
        this.windowMinutes = windowMinutes;
        this.aiMaxRequests = aiMaxRequests;
        this.aiWindowMinutes = aiWindowMinutes;
        this.jobsMaxRequests = jobsMaxRequests;
        this.jobsWindowMinutes = jobsWindowMinutes;
        this.errorResponseWriter = errorResponseWriter;
        this.bucketCache = Caffeine.newBuilder()
                .expireAfterAccess(10, TimeUnit.MINUTES)
                .build();
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return !(path.equals("/auth/signin")
                || path.equals("/auth/login")
                || path.startsWith("/auth/signup")
                || path.equals("/auth/refresh")
                || (request.getMethod().equalsIgnoreCase("POST") && path.startsWith("/ai/"))
                || ("POST".equals(request.getMethod()) && (path.startsWith("/api/company/verify-email") || path.startsWith("/api/reviews") || path.startsWith("/api/discussions")))
                || isPublicJobSearch(request, path));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {
        String ip = extractClientIp(request);
        String path = request.getServletPath();
        RateLimitScope scope = resolveScope(path);
        String bucketKey = scope.prefix + (path.startsWith("/api/") ? path + ":" : "") + ip;
        Bucket bucket = bucketCache.get(bucketKey, k -> newBucket(scope));

        var probe = bucket.tryConsumeAndReturnRemaining(1);
        if (probe.isConsumed()) {
            filterChain.doFilter(request, response);
        } else {
            response.setHeader("Retry-After", Long.toString(1 + probe.getNanosToWaitForRefill()/1_000_000_000L));
            log.warn("Rate limit exceeded for IP: {} on path: {}", ip, path);
            errorResponseWriter.write(response, HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS",
                    scope.message,
                    request.getRequestURI());
        }
    }

    private boolean isPublicJobSearch(HttpServletRequest request, String path) {
        return request.getMethod().equalsIgnoreCase("GET")
                && path.startsWith("/jobs")
                && !path.equals("/jobs/my");
    }

    private RateLimitScope resolveScope(String path) {
        if (path.startsWith("/ai/")) {
            return RateLimitScope.AI;
        }
        if (path.startsWith("/jobs")) {
            return RateLimitScope.JOBS;
        }
        return RateLimitScope.AUTH;
    }

    private Bucket newBucket(RateLimitScope scope) {
        int requestLimit = switch (scope) {
            case AI -> aiMaxRequests;
            case JOBS -> jobsMaxRequests;
            case AUTH -> maxRequests;
        };
        int window = switch (scope) {
            case AI -> aiWindowMinutes;
            case JOBS -> jobsWindowMinutes;
            case AUTH -> windowMinutes;
        };
        Bandwidth limit = Bandwidth.classic(requestLimit,
                Refill.intervally(requestLimit, Duration.ofMinutes(window)));
        return Bucket.builder().addLimit(limit).build();
    }

    private enum RateLimitScope {
        AUTH("auth:", "Too many attempts. Please try again in a minute."),
        AI("ai:", "Too many AI requests. Please try again in a minute."),
        JOBS("jobs:", "Too many job search requests. Please try again in a minute.");

        private final String prefix;
        private final String message;

        RateLimitScope(String prefix, String message) {
            this.prefix = prefix;
            this.message = message;
        }
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
