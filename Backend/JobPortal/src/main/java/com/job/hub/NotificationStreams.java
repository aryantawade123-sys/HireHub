package com.job.hub;

import com.job.dto.response.NotificationDTO;
import com.job.entity.User;
import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
public class NotificationStreams {
    private final ConcurrentHashMap<Long, Set<SseEmitter>> sessions = new ConcurrentHashMap<>();

    @GetMapping(value="/api/notifications/stream", produces=MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter open(@RequestAttribute("user") User user) throws IOException {
        Long id = user.getId();
        var stream = new SseEmitter(55_000L);
        Runnable remove = () -> sessions.computeIfPresent(id, (key, group) -> {
            group.remove(stream);
            return group.isEmpty() ? null : group;
        });
        stream.onCompletion(remove);
        stream.onTimeout(() -> { remove.run(); stream.complete(); });
        stream.onError(error -> remove.run());
        stream.send(SseEmitter.event().name("ready").data("connected"));
        sessions.compute(id, (key, group) -> {
            if (group == null) group = ConcurrentHashMap.newKeySet();
            group.add(stream);
            return group;
        });
        return stream;
    }

    public void publish(Long recipient, NotificationDTO notification) {
        for (var stream : sessions.getOrDefault(recipient, Set.of())) {
            try {
                stream.send(SseEmitter.event().name("notification")
                        .id(notification.getId().toString()).data(notification));
            } catch (IOException | IllegalStateException disconnected) {
                stream.complete();
            }
        }
    }
}
