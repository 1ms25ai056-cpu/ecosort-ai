package com.ecosort;

import java.awt.image.BufferedImage;
import java.util.*;
import javax.imageio.ImageIO;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** All REST endpoints used by the web page. */
@RestController
@RequestMapping("/api")
public class ApiController {
    private final GuideRepository guides;
    private final CentreRepository centres;
    private final ItemClassifier classifier;

    public ApiController(GuideRepository g, CentreRepository c, ItemClassifier cl) {
        this.guides = g; this.centres = c; this.classifier = cl;
    }

    /** Lists every item (fills the "Recycling Guide" drop-down). */
    @GetMapping("/guides")
    public List<Guide> allGuides() { return guides.findAll(); }

    /** Text/voice search: score each guide by how many of its keywords appear in the query. */
    @GetMapping("/guide")
    public ResponseEntity<Guide> search(@RequestParam String q) {
        String query = q.toLowerCase();
        Guide best = null; int bestScore = 0;
        for (Guide g : guides.findAll()) {
            int score = 0;
            for (String k : g.keywords.split(",")) {
                if (query.contains(k.trim())) score += k.trim().length(); // longer match = more specific
            }
            if (score > bestScore) { best = g; bestScore = score; }
        }
        return best == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(best);
    }

    /** Image upload: validates and reads the image with Java ImageIO, then asks the classifier. */
    @PostMapping("/classify")
    public ResponseEntity<Map<String, Object>> classify(@RequestParam("image") MultipartFile file) throws Exception {
        BufferedImage img = ImageIO.read(file.getInputStream());
        if (img == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "That file is not a readable JPG, PNG, GIF or BMP image."));
        }
        String id = classifier.classify(file.getOriginalFilename(), img);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("width", img.getWidth());
        out.put("height", img.getHeight());
        out.put("mode", "DEMO_FILENAME");          // no trained model, so no confidence score is returned
        out.put("guide", id == null ? null : guides.findById(id).orElse(null));
        return ResponseEntity.ok(out);
    }

    /** Centre search by PIN code or city/address text. */
    @GetMapping("/centres")
    public List<Centre> centres(@RequestParam String q) {
        String s = q.trim().toLowerCase();
        return centres.findAll().stream()
                .filter(c -> s.equals(c.pincode) || (c.city + " " + c.address).toLowerCase().contains(s))
                .toList();
    }
}
