package com.nissi.sales.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class WhatsAppConfig {

    @Bean
    public RestClient whatsAppRestClient(
            RestClient.Builder builder,
            @Value("${app.whatsapp.api-base-url:https://graph.facebook.com/v21.0}") String baseUrl) {
        return builder.baseUrl(baseUrl.replaceAll("/+$", "")).build();
    }
}
