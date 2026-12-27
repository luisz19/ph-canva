window.PhotoCanva = window.PhotoCanva || {};

PhotoCanva.utils = (() => {
    function emptyMeta() {
        return {
            model: '',
            make: '',
            focal: '',
            aperture: '',
            shutter: '',
            iso: '',
            date: '',
        };
    }

    function isHeifFile(file) {
        const type = (file.type || '').toLowerCase();
        const name = (file.name || '').toLowerCase();
        return (
            type === 'image/heic' ||
            type === 'image/heif' ||
            type === 'image/heic-sequence' ||
            type === 'image/heif-sequence' ||
            name.endsWith('.heic') ||
            name.endsWith('.heif')
        );
    }

    function isLikelyImage(file) {
        if ((file.type || '').startsWith('image/')) return true;
        const name = (file.name || '').toLowerCase();
        return /\.(jpe?g|png|webp|heic|heif|tiff?|gif|avif|bmp)$/i.test(name);
    }

    function cleanString(value) {
        if (value == null) return '';
        return String(value).replace(/\0/g, '').replace(/\s+/g, ' ').trim();
    }

    function cleanBrand(make) {
        let cleaned = cleanString(make);
        if (!cleaned) return '';
        cleaned = cleaned
            .replace(/\b(CORPORATION|CORP\.?|INC\.?|INCORPORATED|CO\.,?\s*LTD\.?|LTD\.?|LIMITED|GMBH|ELECTRONICS|IMAGING|OPTICAL)\b/gi, '')
            .replace(/[,]+$/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        return cleaned;
    }

    function formatNumeric(value) {
        if (Array.isArray(value)) value = value[0];
        if (typeof value === 'string') value = parseFloat(value);
        if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
        return value;
    }

    function formatFocalLength(focal, focal35mm) {
        const raw = formatNumeric(focal);
        const eq35 = formatNumeric(focal35mm);

        // Em celulares, a distância focal física costuma ser muito pequena (< 12mm);
        // exibir o equivalente em 35mm (ex: 24mm) fica mais fiel ao que fotógrafos esperam.
        let value = raw;
        if (eq35 && (!raw || raw < 12)) {
            value = eq35;
        }
        if (!value) return '';

        const rounded = value >= 10
            ? Math.round(value)
            : Number(value.toFixed(1));
        return `${rounded}mm`;
    }

    function formatAperture(fNumber) {
        const value = formatNumeric(fNumber);
        if (!value) return '';
        const formatted = value.toFixed(1).replace(/\.0$/, '');
        return `f/${formatted}`;
    }

    function formatExposureTime(exposure) {
        const value = formatNumeric(exposure);
        if (!value) return '';
        if (value < 0.999) {
            const denom = Math.round(1 / value);
            if (!Number.isFinite(denom) || denom <= 0) return '';
            if (denom === 1) return '1s';
            return `1/${denom}s`;
        }
        const formatted = value >= 10
            ? Math.round(value)
            : value.toFixed(1).replace(/\.0$/, '');
        return `${formatted}s`;
    }

    function formatIso(isoVal) {
        const value = formatNumeric(isoVal);
        if (!value) return '';
        return `ISO${Math.round(value)}`;
    }

    function formatDate(rawDate) {
        if (!rawDate) return '';
        let dateObj = null;

        if (rawDate instanceof Date && !Number.isNaN(rawDate.getTime())) {
            dateObj = rawDate;
        } else if (typeof rawDate === 'string') {
            const match = rawDate.match(/^(\d{4})[:\-](\d{2})[:\-](\d{2})/);
            if (match) {
                return `${match[3]}.${match[2]}.${match[1]}`;
            }
            const parsed = new Date(rawDate);
            if (!Number.isNaN(parsed.getTime())) {
                dateObj = parsed;
            }
        }

        if (!dateObj) return '';
        const day = String(dateObj.getDate()).padStart(2, '0');
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const year = dateObj.getFullYear();
        return `${day}.${month}.${year}`;
    }

    function formatFileSize(bytes) {
        if (!bytes) return '';
        if (bytes < 1024 * 1024) {
            return `${Math.round(bytes / 1024)} KB`;
        }
        return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
    }

    function buildDisplayCamera(make, model) {
        const cleanMake = cleanBrand(make);
        const cleanModel = cleanString(model);

        if (cleanModel && cleanMake) {
            const modelLower = cleanModel.toLowerCase();
            const makeLower = cleanMake.toLowerCase();
            const makeToken = makeLower.split(' ')[0];

            // Evita duplicar "NIKON NIKON D5300" ou "FUJIFILM X-T4 FUJIFILM"
            if (modelLower.includes(makeLower) || (makeToken.length >= 3 && modelLower.startsWith(makeToken))) {
                return { model: cleanModel, make: '' };
            }
            return { model: cleanModel, make: cleanMake };
        }

        if (cleanModel) return { model: cleanModel, make: '' };
        if (cleanMake) return { model: cleanMake, make: '' };
        return { model: '', make: '' };
    }

    function buildDownloadFilename(originalFileName) {
        const base = (originalFileName || 'foto')
            .replace(/\.[^.]+$/, '')
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 40);
        return `photocanva-${base || 'foto'}.png`;
    }

    return {
        emptyMeta,
        isHeifFile,
        isLikelyImage,
        cleanString,
        cleanBrand,
        formatNumeric,
        formatFocalLength,
        formatAperture,
        formatExposureTime,
        formatIso,
        formatDate,
        formatFileSize,
        buildDisplayCamera,
        buildDownloadFilename,
    };
})();
