package com.cscc.ideahub.user.service;

import com.cscc.ideahub.common.BadRequestException;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import net.coobird.thumbnailator.Thumbnails;
import net.coobird.thumbnailator.geometry.Positions;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AvatarImageProcessor {

    public static final long MAX_FILE_SIZE = 2L * 1024 * 1024;
    private static final int MAX_DIMENSION = 4096;
    private static final int MIN_DIMENSION = 64;
    private static final int OUTPUT_SIZE = 256;
    private static final float JPEG_QUALITY = 0.85f;
    private static final String INVALID_IMAGE_MESSAGE = "File is not a valid image";

    public byte[] process(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File is required and must not be empty");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new MaxUploadSizeExceededException(MAX_FILE_SIZE);
        }
        byte[] content;
        try {
            content = file.getBytes();
        } catch (IOException ex) {
            throw new BadRequestException("Could not read the uploaded file");
        }
        validateImage(content);
        try {
            BufferedImage oriented = Thumbnails.of(new ByteArrayInputStream(content))
                    .useExifOrientation(true)
                    .scale(1.0)
                    .asBufferedImage();
            BufferedImage flattened = flattenOnWhite(oriented);
            int side = Math.min(flattened.getWidth(), flattened.getHeight());
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            Thumbnails.of(flattened)
                    .sourceRegion(Positions.CENTER, side, side)
                    .size(OUTPUT_SIZE, OUTPUT_SIZE)
                    .outputFormat("jpg")
                    .outputQuality(JPEG_QUALITY)
                    .toOutputStream(output);
            return output.toByteArray();
        } catch (IOException ex) {
            throw new BadRequestException("Could not process the uploaded image");
        }
    }

    private void validateImage(byte[] content) {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(content))) {
            if (input == null) {
                throw new BadRequestException(INVALID_IMAGE_MESSAGE);
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw new BadRequestException(INVALID_IMAGE_MESSAGE);
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                String format = reader.getFormatName();
                if (!"jpeg".equalsIgnoreCase(format) && !"png".equalsIgnoreCase(format)) {
                    throw new BadRequestException("Unsupported image type. Only JPEG and PNG are allowed");
                }
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
                    throw new BadRequestException(
                            "Image dimensions must not exceed " + MAX_DIMENSION + "x" + MAX_DIMENSION);
                }
                if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
                    throw new BadRequestException(
                            "Image dimensions must be at least " + MIN_DIMENSION + "x" + MIN_DIMENSION);
                }
            } finally {
                reader.dispose();
            }
        } catch (IOException ex) {
            throw new BadRequestException(INVALID_IMAGE_MESSAGE);
        }
    }

    private static BufferedImage flattenOnWhite(BufferedImage source) {
        BufferedImage flattened = new BufferedImage(
                source.getWidth(),
                source.getHeight(),
                BufferedImage.TYPE_INT_RGB
        );
        Graphics2D graphics = flattened.createGraphics();
        try {
            graphics.setColor(Color.WHITE);
            graphics.fillRect(0, 0, flattened.getWidth(), flattened.getHeight());
            graphics.drawImage(source, 0, 0, null);
        } finally {
            graphics.dispose();
        }
        return flattened;
    }
}
