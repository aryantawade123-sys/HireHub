package com.job.service.impl;

import com.job.exception.BadRequestException;
import com.job.service.interfaces.FileStorageService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

/**
 * Local-disk {@link FileStorageService} fallback active under the {@code local} Spring profile.
 */
@Slf4j
@Service
@Profile("local")
public class LocalFileStorageService implements FileStorageService {

    private final Path baseDir;

    public LocalFileStorageService(@Value("${app.storage.local-dir:uploads}") String localDir) {
        this.baseDir = Paths.get(localDir).toAbsolutePath().normalize();
    }

    @Override
    public String uploadImage(MultipartFile file) {
        return store("profile-pictures", file);
    }

    @Override
    public String uploadResume(MultipartFile file) {
        return store("resumes", file);
    }

    @Override
    public String getDownloadUrl(String fileKeyOrUrl) {
        if (fileKeyOrUrl == null || fileKeyOrUrl.isBlank()) {
            throw new BadRequestException("File key cannot be blank");
        }
        Path path=baseDir.resolve(fileKeyOrUrl).normalize();
        if(!path.startsWith(baseDir)||!Files.isRegularFile(path))throw new BadRequestException("File unavailable");
        return path.toUri().toString();
    }

    private String store(String folder, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File cannot be empty");
        }
        String original = file.getOriginalFilename() == null ? "file" : Path.of(file.getOriginalFilename()).getFileName().toString();
        String key = folder + "/" + UUID.randomUUID() + "-" + original;
        Path target = baseDir.resolve(key).normalize();
        if (!target.startsWith(baseDir)) {
            throw new BadRequestException("Invalid file path");
        }
        try {
            Files.createDirectories(target.getParent());
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
            log.info("Stored file locally at {}", target);
            return key;
        } catch (IOException e) {
            log.error("Local file storage failed: {}", e.getMessage());
            throw new BadRequestException("File storage failed", e);
        }
    }
}
