package com.job.service.interfaces;

import com.job.entity.RefreshToken;
import com.job.entity.User;

public interface IRefreshTokenService {
    RefreshToken createRefreshToken(User user);
    RefreshToken rotateRefreshToken(String token);
}
