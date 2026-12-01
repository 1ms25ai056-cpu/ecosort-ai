package com.ecosort;

import java.awt.image.BufferedImage;

/**
 * The plug-in point for a real image model.
 * To add one later: create a new @Component implementing this interface (e.g. using DJL or ONNX Runtime
 * with a model trained on e-waste images), return the matching Guide id, and remove @Component from
 * DemoFilenameClassifier. Nothing else in the project needs to change.
 */
public interface ItemClassifier {
    /** @return the Guide id (e.g. "laptop"), or null if the item is not recognised. */
    String classify(String fileName, BufferedImage image);
}
