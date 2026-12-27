package com.job.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.env.MockEnvironment;
import static org.junit.jupiter.api.Assertions.*;

class ProductionStorageTest {
    @ParameterizedTest
    @ValueSource(strings={"CLOUDINARY_CLOUD_NAME","CLOUDINARY_API_KEY","CLOUDINARY_API_SECRET"})
    void rejectsBlankCredentialWithoutExposingValues(String key) {
        var env = new MockEnvironment().withProperty("CLOUDINARY_CLOUD_NAME","private-value")
                .withProperty("CLOUDINARY_API_KEY","private-value").withProperty("CLOUDINARY_API_SECRET","private-value")
                .withProperty(key,"  ");
        var error = assertThrows(IllegalStateException.class, () -> ProductionStorage.validateStorage(env).postProcessBeanFactory(null));
        assertTrue(error.getMessage().contains(key));
        assertFalse(error.getMessage().contains("private-value"));
    }

    @Test void rejectsLocalAndS3() {
        for (String other : new String[]{"s3","local"}) {
            var env = new MockEnvironment();
            env.setActiveProfiles("prod",other);
            assertThrows(IllegalStateException.class, () -> ProductionStorage.validateStorage(env).postProcessBeanFactory(null));
        }
    }
}
