package com.job.hub;

import com.job.entity.User;
import java.security.Principal;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.server.*;
import org.springframework.messaging.*;
import org.springframework.messaging.simp.config.*;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.messaging.support.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.server.support.DefaultHandshakeHandler;

@Configuration
@EnableWebSocketMessageBroker
public class ChatSocket implements WebSocketMessageBrokerConfigurer {

  @Value(
    "${cors.allowed-origins:http://localhost:5173,https://jobportal.dev,https://www.jobportal.dev,https://full-stack-job-portal-three.vercel.app,https://full-stack-job-portal-git-main-ahmeds-projects-cc4d86f7.vercel.app}"
  )
  String[] origins;

  public void registerStompEndpoints(StompEndpointRegistry registry) {
    registry.addEndpoint("/ws-chat").setAllowedOrigins(origins).setHandshakeHandler(
      new DefaultHandshakeHandler() {
        protected Principal determineUser(
          ServerHttpRequest req,
          WebSocketHandler handler,
          Map<String, Object> attrs
        ) {
          var auth = (Authentication) req.getPrincipal();
          String id = ((User) auth.getPrincipal()).getId().toString();
          return () -> id;
        }
      }
    );
  }

  public void configureMessageBroker(MessageBrokerRegistry registry) {
    registry.enableSimpleBroker("/queue");
  }

  public void configureClientInboundChannel(ChannelRegistration registration) {
    registration.interceptors(
      new ChannelInterceptor() {
        public Message<?> preSend(Message<?> msg, MessageChannel channel) {
          var a = MessageHeaderAccessor.getAccessor(msg, StompHeaderAccessor.class);
          if (a == null) return null;
          if (a.getCommand() == StompCommand.SEND || a.getCommand() == StompCommand.MESSAGE) return null;
          if (
            a.getCommand() == StompCommand.SUBSCRIBE &&
            (!"/user/queue/events".equals(a.getDestination()) || a.getUser() == null)
          ) return null;
          return msg;
        }
      }
    );
  }
}
