package com.job.service.impl;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertTrue;

class LocalFileStorageServiceTest {

    @TempDir
    Path tempDir;

    @Test
    void uploadResumeStoresFileLocallyAndResolvesDownloadUrl() {
        LocalFileStorageService storageService = new LocalFileStorageService(tempDir.toString());
        MockMultipartFile file = new MockMultipartFile(
                "file", "resume.pdf", "application/pdf", "%PDF-1.4 sample".getBytes());

        String key = storageService.uploadResume(file);
        String downloadUrl = storageService.getDownloadUrl(key);

        assertTrue(key.startsWith("resumes/"));
        assertTrue(Files.exists(tempDir.resolve(key)));
        assertTrue(downloadUrl.startsWith("file:/"));
    }
}
