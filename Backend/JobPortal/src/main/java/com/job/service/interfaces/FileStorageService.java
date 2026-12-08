package com.job.service.interfaces;

import org.springframework.web.multipart.MultipartFile;

/**
 * Abstraction for storing and retrieving user-uploaded profile images and resumes.
 */
public interface FileStorageService {
    String uploadImage(MultipartFile file);
    String uploadResume(MultipartFile file);
    String getDownloadUrl(String fileKeyOrUrl);
}
