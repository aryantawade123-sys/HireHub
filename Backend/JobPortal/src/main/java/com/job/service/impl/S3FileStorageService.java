package com.job.service.impl;

import com.job.exception.BadRequestException;
import com.job.service.interfaces.FileStorageService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.io.IOException;
import java.time.Duration;
import java.util.UUID;

/**
 * AWS S3 {@link FileStorageService} implementation using AWS SDK v2 and pre-signed download URLs.
 */
@Slf4j
@Service
@Profile("s3")
public class S3FileStorageService implements FileStorageService {

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final String bucketName;
    private final long presignDurationMinutes;

    @Autowired
    public S3FileStorageService(
            @Value("${aws.s3.bucket}") String bucketName,
            @Value("${aws.s3.region:us-east-1}") String region,
            @Value("${aws.s3.presign-minutes:15}") long presignDurationMinutes) {
        this(
                S3Client.builder().region(Region.of(region)).build(),
                S3Presigner.builder().region(Region.of(region)).build(),
                bucketName,
                presignDurationMinutes
        );
    }

    S3FileStorageService(
            S3Client s3Client,
            S3Presigner s3Presigner,
            String bucketName,
            long presignDurationMinutes) {
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
        this.bucketName = bucketName;
        this.presignDurationMinutes = presignDurationMinutes;
    }

    @Override
    public String uploadImage(MultipartFile file) {
        String key = upload("profile-pictures", file);
        return getDownloadUrl(key);
    }

    @Override
    public String uploadResume(MultipartFile file) {
        String key = upload("resumes", file);
        return getDownloadUrl(key);
    }

    @Override
    public String getDownloadUrl(String fileKeyOrUrl) {
        if (fileKeyOrUrl == null || fileKeyOrUrl.isBlank()) {
            throw new BadRequestException("S3 object key cannot be blank");
        }
        if (fileKeyOrUrl.startsWith("https://") || fileKeyOrUrl.startsWith("http://")) {
            java.net.URI uri = java.net.URI.create(fileKeyOrUrl);
            String host = uri.getHost();
            if (host == null || !host.startsWith(bucketName + ".s3") || !host.endsWith(".amazonaws.com")
                    || !uri.getPath().startsWith("/resumes/")) return fileKeyOrUrl;
            fileKeyOrUrl = uri.getPath().substring(1);
        }
        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucketName)
                .key(fileKeyOrUrl)
                .build();
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(presignDurationMinutes))
                .getObjectRequest(getObjectRequest)
                .build();
        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }

    private String upload(String folder, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File cannot be empty");
        }
        String original = file.getOriginalFilename() == null ? "file" : file.getOriginalFilename().replaceAll("[^a-zA-Z0-9._-]", "_");
        String key = folder + "/" + UUID.randomUUID() + "-" + original;
        try {
            PutObjectRequest putRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    .contentType(file.getContentType())
                    .build();
            s3Client.putObject(putRequest, RequestBody.fromBytes(file.getBytes()));
            log.info("Uploaded file to S3 bucket '{}' with key '{}'", bucketName, key);
            return key;
        } catch (IOException e) {
            log.error("Failed to read file bytes for S3 upload: {}", e.getMessage());
            throw new BadRequestException("S3 upload failed", e);
        }
    }
}
