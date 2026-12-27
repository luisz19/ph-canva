window.PhotoCanva = window.PhotoCanva || {};

PhotoCanva.exif = (() => {
    const {
        emptyMeta,
        isHeifFile,
        formatNumeric,
        formatFocalLength,
        formatAperture,
        formatExposureTime,
        formatIso,
        formatDate,
        buildDisplayCamera,
    } = PhotoCanva.utils;

    async function extractMetadataFromFile(file) {
        if (!window.exifr) {
            return { meta: emptyMeta(), hasAny: false };
        }

        try {
            const data = await window.exifr.parse(file, {
                tiff: true,
                exif: true,
                gps: false,
                xmp: false,
                icc: false,
                iptc: false,
            });

            if (!data || typeof data !== 'object') {
                return { meta: emptyMeta(), hasAny: false };
            }

            const camera = buildDisplayCamera(data.Make, data.Model);
            const focal = formatFocalLength(
                data.FocalLength,
                data.FocalLengthIn35mmFormat || data.FocalLenIn35mmFilm
            );
            const rawAperture = formatNumeric(data.FNumber)
                || (formatNumeric(data.ApertureValue) ? Math.pow(2, formatNumeric(data.ApertureValue) / 2) : null);
            const aperture = formatAperture(rawAperture);
            const shutter = formatExposureTime(data.ExposureTime);
            const iso = formatIso(data.ISO || data.ISOSpeedRatings || data.PhotographicSensitivity);
            const date = formatDate(data.DateTimeOriginal || data.CreateDate || data.ModifyDate);

            const meta = {
                model: camera.model,
                make: camera.make,
                focal,
                aperture,
                shutter,
                iso,
                date,
            };

            const hasAny = Boolean(
                meta.model || meta.make || meta.focal || meta.aperture || meta.shutter || meta.iso
            );

            return { meta, hasAny };
        } catch (err) {
            console.warn('Falha ao extrair metadados EXIF:', err);
            return { meta: emptyMeta(), hasAny: false };
        }
    }

    function decodeBlobAsImage(blob) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
                URL.revokeObjectURL(url);
                resolve({
                    image: img,
                    width: img.naturalWidth || img.width,
                    height: img.naturalHeight || img.height,
                });
            };
            img.onerror = (err) => {
                URL.revokeObjectURL(url);
                reject(err);
            };
            img.src = url;
        });
    }

    async function decodeImage(file, onStatusChange) {
        // Primeiro tenta decodificação nativa (suporta HEIC no Safari e evita perda desnecessária)
        try {
            if (typeof window.createImageBitmap === 'function') {
                const bitmap = await window.createImageBitmap(file, {
                    imageOrientation: 'from-image',
                });
                return { image: bitmap, width: bitmap.width, height: bitmap.height };
            }
            return await decodeBlobAsImage(file);
        } catch (nativeErr) {
            if (!isHeifFile(file)) {
                // Última tentativa via <img> caso createImageBitmap tenha falhado
                try {
                    return await decodeBlobAsImage(file);
                } catch {
                    throw nativeErr;
                }
            }
        }

        // Fallback para HEIC/HEIF em navegadores sem suporte nativo (Chrome, Firefox, Edge)
        if (typeof window.heic2any !== 'function') {
            throw new Error('Conversor HEIC indisponível. Verifique sua conexão ou envie em JPG.');
        }

        if (typeof onStatusChange === 'function') {
            onStatusChange('CONVERTENDO FOTO HEIC...');
        }

        const converted = await window.heic2any({
            blob: file,
            toType: 'image/jpeg',
            quality: 0.95,
        });
        const outputBlob = Array.isArray(converted) ? converted[0] : converted;
        return decodeBlobAsImage(outputBlob);
    }

    return {
        extractMetadataFromFile,
        decodeImage,
    };
})();
