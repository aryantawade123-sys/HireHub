package com.job.config;

import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import java.util.List;

@Configuration
@Profile("prod")
public class ProductionStorage {
    @Bean
    static BeanFactoryPostProcessor validateStorage(Environment env) {
        return factory -> {
            if (env.acceptsProfiles(Profiles.of("local", "s3"))) {
                throw new IllegalStateException("Production requires Cloudinary. Remove local and s3 profiles.");
            }
            var missing = List.of("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET")
                    .stream().filter(key -> env.getProperty(key, "").isBlank()).toList();
            if (!missing.isEmpty()) {
                throw new IllegalStateException("Missing required production Cloudinary settings: " + String.join(", ", missing));
            }
        };
    }
}
