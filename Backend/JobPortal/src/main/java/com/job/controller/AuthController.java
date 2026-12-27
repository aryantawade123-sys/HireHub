package com.job.controller;

import com.job.exception.ResourceNotFoundException;
import com.job.dto.request.EmployerRegisterRequestDTO;
import com.job.dto.request.JobSeekerRegisterRequestDTO;
import com.job.dto.request.LoginRequestDTO;
import com.job.dto.request.RefreshTokenRequestDTO;
import com.job.dto.response.AuthResponseDTO;
import com.job.entity.RefreshToken;
import com.job.entity.User;
import com.job.security.JwtUtil;
import com.job.service.interfaces.IRefreshTokenService;
import com.job.service.interfaces.IUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final IUserService userService;
    private final IRefreshTokenService refreshTokenService;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;

    @PostMapping("/signup/jobseeker")
    public ResponseEntity<String> signUpJobSeeker(@RequestBody @Valid JobSeekerRegisterRequestDTO dto) {
        log.info("Job seeker signup attempt for username: {}", dto.getUsername());
        userService.registerJobSeekerWithoutFiles(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body("Job seeker signed up successfully!");
    }

    @PostMapping("/signup/employer")
    public ResponseEntity<String> signUpEmployer(@RequestBody @Valid EmployerRegisterRequestDTO dto) {
        log.info("Employer signup attempt for username: {}", dto.getUsername());
        userService.registerEmployer(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body("Employer signed up successfully!");
    }

    @PostMapping({"/signin", "/login"})
    public ResponseEntity<AuthResponseDTO> login(@RequestBody @Valid LoginRequestDTO dto) {
        log.info("Sign-in attempt for username: {}", dto.getUsername());
        User user;
        try {
            String identity = switch (dto.getUsername()) {
                case "seeker@hirehub.demo" -> "demo_seeker";
                case "employer1@hirehub.demo" -> "demo_employer_1";
                default -> dto.getUsername();
            };
            user = userService.getUserByUsername(identity);
            if (!identity.equals(dto.getUsername()) && !user.isDemoAccount()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            }
        } catch (ResourceNotFoundException e) {
            log.warn("Failed sign-in attempt for username: {}", dto.getUsername());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        if (!passwordEncoder.matches(dto.getPassword(), user.getPassword())) {
            log.warn("Failed sign-in attempt for username: {}", dto.getUsername());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        String token = jwtUtil.generateToken(user.getUsername());
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user);
        log.info("Sign-in successful for username: {}", dto.getUsername());

        AuthResponseDTO response = userService.buildAuthResponse(user, token);
        response.setRefreshToken(refreshToken.getToken());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponseDTO> refresh(@RequestBody @Valid RefreshTokenRequestDTO dto) {
        RefreshToken rotated = refreshTokenService.rotateRefreshToken(dto.getRefreshToken());
        User user = rotated.getUser();
        String newAccessToken = jwtUtil.generateToken(user.getUsername());

        AuthResponseDTO response = userService.buildAuthResponse(user, newAccessToken);
        response.setRefreshToken(rotated.getToken());
        return ResponseEntity.ok(response);
    }
}
