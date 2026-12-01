package com.ecosort;

import java.awt.image.BufferedImage;
import org.springframework.stereotype.Component;

/**
 * DEMO ONLY - this is NOT image recognition and is not AI.
 * It looks for item keywords in the uploaded file name (e.g. "old_laptop.jpg" -> laptop).
 * The pixels are never analysed. Users can always pick the item manually in the UI.
 */
@Component
public class DemoFilenameClassifier implements ItemClassifier {
    private final GuideRepository guides;

    public DemoFilenameClassifier(GuideRepository guides) { this.guides = guides; }

    @Override
    public String classify(String fileName, BufferedImage image) {
        if (fileName == null) return null;
        String name = fileName.toLowerCase();
        return guides.findAll().stream()
                .filter(g -> g.keywords != null && java.util.Arrays.stream(g.keywords.split(","))
                        .anyMatch(k -> name.contains(k.trim())))
                .map(g -> g.id).findFirst().orElse(null);
    }
}
