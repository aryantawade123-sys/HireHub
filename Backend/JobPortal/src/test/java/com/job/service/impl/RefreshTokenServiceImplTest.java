package com.job.service.impl;

import com.job.entity.JobSeeker;
import com.job.entity.RefreshToken;
import com.job.entity.User;
import com.job.enums.Role;
import com.job.exception.UnauthorizedException;
import com.job.repository.RefreshTokenRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceImplTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @InjectMocks
    private RefreshTokenServiceImpl refreshTokenService;

    private User user;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(refreshTokenService, "refreshExpirationMs", 604800000L);
        user = new JobSeeker();
        user.setId(1L);
        user.setUsername("seeker1");
        user.setRole(Role.JOB_SEEKER);
    }

    @Test
    void rotateRefreshTokenRevokesOldAndIssuesNewToken() {
        RefreshToken existing = new RefreshToken();
        existing.setToken("old-token");
        existing.setUser(user);
        existing.setExpiresAt(Instant.now().plusSeconds(3600));
        existing.setRevoked(false);

        when(refreshTokenRepository.findByToken("old-token")).thenReturn(Optional.of(existing));
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        RefreshToken rotated = refreshTokenService.rotateRefreshToken("old-token");

        assertTrue(existing.isRevoked());
        assertNotNull(rotated.getToken());
        assertNotEquals("old-token", rotated.getToken());
        assertEquals(user, rotated.getUser());
    }

    @Test
    void rotateRefreshTokenRejectsRevokedOrExpiredToken() {
        RefreshToken revoked = new RefreshToken();
        revoked.setToken("revoked-token");
        revoked.setUser(user);
        revoked.setExpiresAt(Instant.now().plusSeconds(3600));
        revoked.setRevoked(true);

        when(refreshTokenRepository.findByToken("revoked-token")).thenReturn(Optional.of(revoked));

        assertThrows(UnauthorizedException.class, () -> refreshTokenService.rotateRefreshToken("revoked-token"));
    }
}
