document.addEventListener('DOMContentLoaded', () => {
    const {
        emptyMeta,
        isHeifFile,
        isLikelyImage,
        formatFileSize,
        buildDownloadFilename,
    } = PhotoCanva.utils;
    const { extractMetadataFromFile, decodeImage } = PhotoCanva.exif;
    const { renderPolaroid } = PhotoCanva.renderer;

    const elements = {
        brandHome: document.getElementById('brandHome'),
        headerActionBtn: document.getElementById('headerActionBtn'),
        headerActionLabel: document.getElementById('headerActionLabel'),
        landingView: document.getElementById('landingView'),
        loadingView: document.getElementById('loadingView'),
        loadingText: document.getElementById('loadingText'),
        editorView: document.getElementById('editorView'),
        dropzone: document.getElementById('dropzone'),
        ctaUploadBtn: document.getElementById('ctaUploadBtn'),
        featureUploadBtn: document.getElementById('featureUploadBtn'),
        editorDropzone: document.getElementById('editorDropzone'),
        photoInput: document.getElementById('photoInput'),
        photoCanvas: document.getElementById('photoCanvas'),
        exifStatusTag: document.getElementById('exifStatusTag'),
        outputDim: document.getElementById('outputDim'),
        exifWarning: document.getElementById('exifWarning'),
        warningUploadBtn: document.getElementById('warningUploadBtn'),
        warningEditBtn: document.getElementById('warningEditBtn'),
        ratioButtons: document.querySelectorAll('[data-ratio]'),
        themeButtons: document.querySelectorAll('[data-theme]'),
        toggleVignette: document.getElementById('toggleVignette'),
        toggleDate: document.getElementById('toggleDate'),
        toggleStoryBgBtn: document.getElementById('toggleStoryBgBtn'),
        editMetaToggle: document.getElementById('editMetaToggle'),
        accordionIcon: document.getElementById('accordionIcon'),
        metaFormPanel: document.getElementById('metaFormPanel'),
        inputModel: document.getElementById('inputModel'),
        inputMake: document.getElementById('inputMake'),
        inputFocal: document.getElementById('inputFocal'),
        inputAperture: document.getElementById('inputAperture'),
        inputShutter: document.getElementById('inputShutter'),
        inputIso: document.getElementById('inputIso'),
        inputDate: document.getElementById('inputDate'),
        resetMetaBtn: document.getElementById('resetMetaBtn'),
        downloadBtn: document.getElementById('downloadBtn'),
        shareBtn: document.getElementById('shareBtn'),
        changePhotoBtn: document.getElementById('changePhotoBtn'),
        fileSummary: document.getElementById('fileSummary'),
        toast: document.getElementById('toast'),
    };

    const ctx = elements.photoCanvas.getContext('2d');

    const state = {
        sourceImage: null,
        sourceWidth: 0,
        sourceHeight: 0,
        originalFileName: '',
        originalFileSize: 0,
        originalMeta: emptyMeta(),
        meta: emptyMeta(),
        hasExif: false,
        ratio: 'original',
        theme: 'light',
        vignette: true,
        showDate: false,
        storyBg: true,
    };

    let toastTimer = null;
    let fontsPromise = null;

    function showView(name) {
        elements.landingView.hidden = name !== 'landing';
        elements.loadingView.hidden = name !== 'loading';
        elements.editorView.hidden = name !== 'editor';

        if (name === 'editor') {
            elements.headerActionLabel.textContent = 'Nova foto';
        } else {
            elements.headerActionLabel.textContent = 'Enviar foto';
        }
    }

    function showToast(message) {
        elements.toast.textContent = message;
        elements.toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            elements.toast.hidden = true;
        }, 4200);
    }

    function triggerFilePicker() {
        elements.photoInput.value = '';
        elements.photoInput.click();
    }

    function resetToLanding() {
        if (state.sourceImage && typeof state.sourceImage.close === 'function') {
            state.sourceImage.close();
        }
        state.sourceImage = null;
        state.originalMeta = emptyMeta();
        state.meta = emptyMeta();
        state.hasExif = false;
        elements.exifWarning.hidden = true;
        showView('landing');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function ensureFontsLoaded() {
        if (!fontsPromise) {
            const loads = [
                document.fonts.load('400 28px "Space Grotesk"'),
                document.fonts.load('500 28px "Space Grotesk"'),
                document.fonts.load('600 28px "Space Grotesk"'),
                document.fonts.load('700 28px "Space Grotesk"'),
                document.fonts.load('400 22px "JetBrains Mono"'),
                document.fonts.load('500 22px "JetBrains Mono"'),
                document.fonts.load('600 22px "JetBrains Mono"'),
            ];
            fontsPromise = Promise.allSettled(loads).then(() => document.fonts.ready);
        }
        return fontsPromise;
    }

    function syncFormInputs() {
        elements.inputModel.value = state.meta.model;
        elements.inputMake.value = state.meta.make;
        elements.inputFocal.value = state.meta.focal;
        elements.inputAperture.value = state.meta.aperture;
        elements.inputShutter.value = state.meta.shutter;
        elements.inputIso.value = state.meta.iso;
        elements.inputDate.value = state.meta.date;
    }

    function setAccordionOpen(open) {
        elements.editMetaToggle.setAttribute('aria-expanded', String(open));
        elements.metaFormPanel.hidden = !open;
        if (elements.accordionIcon) {
            elements.accordionIcon.textContent = open ? '−' : '+';
        }
    }

    function updateFileSummary() {
        const parts = [];
        if (state.originalFileName) parts.push(state.originalFileName);
        if (state.sourceWidth && state.sourceHeight) {
            parts.push(`${state.sourceWidth}×${state.sourceHeight}PX`);
        }
        const sizeText = formatFileSize(state.originalFileSize);
        if (sizeText) parts.push(sizeText);
        elements.fileSummary.textContent = parts.join(' · ');
    }

    function updateExifStatusBadge() {
        const hasManual = Boolean(
            state.meta.model || state.meta.make || state.meta.focal ||
            state.meta.aperture || state.meta.shutter || state.meta.iso
        );
        if (state.hasExif) {
            elements.exifStatusTag.textContent = 'EXIF OK';
            elements.exifStatusTag.classList.add('is-detected');
        } else if (hasManual) {
            elements.exifStatusTag.textContent = 'MANUAL';
            elements.exifStatusTag.classList.remove('is-detected');
        } else {
            elements.exifStatusTag.textContent = 'SEM EXIF';
            elements.exifStatusTag.classList.remove('is-detected');
        }
    }

    function updateStoryBgButton() {
        if (!elements.toggleStoryBgBtn) return;
        const bgColorLabel = state.theme === 'dark' ? 'branco' : 'preto';
        elements.toggleStoryBgBtn.textContent = state.storyBg
            ? `Remover fundo ${bgColorLabel} (Story)`
            : `Adicionar fundo ${bgColorLabel} (Story)`;
        elements.toggleStoryBgBtn.setAttribute('aria-pressed', String(state.storyBg));
    }

    function redraw() {
        const dims = renderPolaroid(elements.photoCanvas, ctx, state);
        if (dims && elements.outputDim) {
            const modeLabel = state.storyBg ? 'STORY 9:16 · ' : '';
            elements.outputDim.textContent = `${modeLabel}SAÍDA ${dims.canvasW}×${dims.canvasH}PX`;
        }
        updateExifStatusBadge();
        updateStoryBgButton();
    }

    async function handleFile(file) {
        if (!file) return;
        if (!isLikelyImage(file)) {
            showToast('Selecione um arquivo de imagem válido (JPG, HEIC, PNG ou WebP).');
            return;
        }

        elements.loadingText.textContent = 'LENDO METADADOS DA CÂMERA...';
        showView('loading');
        window.scrollTo({ top: 0 });

        try {
            // Extrai EXIF SEMPRE do arquivo original antes de qualquer conversão HEIC
            const [exifResult, decoded] = await Promise.all([
                extractMetadataFromFile(file),
                decodeImage(file, (statusText) => {
                    elements.loadingText.textContent = statusText;
                }),
                ensureFontsLoaded(),
            ]);

            if (state.sourceImage && typeof state.sourceImage.close === 'function') {
                state.sourceImage.close();
            }

            state.sourceImage = decoded.image;
            state.sourceWidth = decoded.width;
            state.sourceHeight = decoded.height;
            state.originalFileName = file.name || 'foto';
            state.originalFileSize = file.size || 0;
            state.originalMeta = { ...exifResult.meta };
            state.meta = { ...exifResult.meta };
            state.hasExif = exifResult.hasAny;

            syncFormInputs();
            elements.exifWarning.hidden = exifResult.hasAny;
            setAccordionOpen(false);
            updateFileSummary();

            redraw();
            showView('editor');
        } catch (err) {
            console.error('Erro ao processar foto:', err);
            showView(state.sourceImage ? 'editor' : 'landing');
            showToast(
                isHeifFile(file)
                    ? 'Não foi possível abrir este arquivo HEIC. Tente converter para JPG.'
                    : 'Não foi possível abrir esta imagem. Tente outro arquivo.'
            );
        }
    }

    function getCanvasBlob() {
        return new Promise((resolve, reject) => {
            elements.photoCanvas.toBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error('Não foi possível gerar o arquivo PNG.'));
            }, 'image/png', 1.0);
        });
    }

    async function downloadImage() {
        if (!state.sourceImage) return;
        try {
            const blob = await getCanvasBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = buildDownloadFilename(state.originalFileName);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
            console.error('Erro ao baixar imagem:', err);
            showToast('Não foi possível exportar a imagem.');
        }
    }

    async function shareImage() {
        if (!state.sourceImage || !navigator.share) return;
        try {
            const blob = await getCanvasBlob();
            const file = new File([blob], buildDownloadFilename(state.originalFileName), { type: 'image/png' });
            if (navigator.canShare && !navigator.canShare({ files: [file] })) {
                showToast('Compartilhamento direto indisponível neste dispositivo.');
                return;
            }
            await navigator.share({
                files: [file],
                title: 'PhotoCanva',
            });
        } catch (err) {
            if (err && err.name !== 'AbortError') {
                console.error('Erro ao compartilhar:', err);
                showToast('Não foi possível compartilhar a imagem.');
            }
        }
    }

    // Exibe botão de compartilhar somente quando suportado (ex: celulares modernos)
    try {
        if (navigator.share && navigator.canShare) {
            const testFile = new File([new Uint8Array([0])], 'test.png', { type: 'image/png' });
            if (navigator.canShare({ files: [testFile] })) {
                elements.shareBtn.hidden = false;
            }
        }
    } catch {
        // Ignora discretamente
    }

    // Navegação / Upload
    elements.brandHome.addEventListener('click', (e) => {
        e.preventDefault();
        resetToLanding();
    });
    elements.headerActionBtn.addEventListener('click', triggerFilePicker);
    elements.changePhotoBtn.addEventListener('click', triggerFilePicker);
    elements.warningUploadBtn.addEventListener('click', triggerFilePicker);
    if (elements.ctaUploadBtn) elements.ctaUploadBtn.addEventListener('click', triggerFilePicker);
    if (elements.featureUploadBtn) elements.featureUploadBtn.addEventListener('click', triggerFilePicker);

    elements.warningEditBtn.addEventListener('click', () => {
        setAccordionOpen(true);
        elements.inputModel.focus();
    });

    elements.dropzone.addEventListener('click', triggerFilePicker);
    elements.dropzone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerFilePicker();
        }
    });

    elements.photoInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) handleFile(file);
    });

    // Drag & Drop nas duas telas
    function bindDropzone(target) {
        let dragCounter = 0;

        target.addEventListener('dragenter', (e) => {
            e.preventDefault();
            dragCounter += 1;
            target.classList.add('is-dragover');
        });

        target.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        target.addEventListener('dragleave', () => {
            dragCounter = Math.max(0, dragCounter - 1);
            if (dragCounter === 0) target.classList.remove('is-dragover');
        });

        target.addEventListener('drop', (e) => {
            e.preventDefault();
            dragCounter = 0;
            target.classList.remove('is-dragover');
            const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            if (file) handleFile(file);
        });
    }

    bindDropzone(elements.dropzone);
    bindDropzone(elements.editorDropzone);

    // Impede que soltar fora da dropzone abra o arquivo na aba
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => e.preventDefault());

    // Controles de proporção
    elements.ratioButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            state.ratio = btn.dataset.ratio;
            elements.ratioButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
            redraw();
        });
    });

    // Controles de cor da moldura
    elements.themeButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            state.theme = btn.dataset.theme;
            elements.themeButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
            redraw();
        });
    });

    // Toggles
    elements.toggleVignette.addEventListener('change', (e) => {
        state.vignette = e.target.checked;
        redraw();
    });

    elements.toggleDate.addEventListener('change', (e) => {
        state.showDate = e.target.checked;
        if (state.showDate && !state.meta.date) {
            setAccordionOpen(true);
            elements.inputDate.focus();
        }
        redraw();
    });

    if (elements.toggleStoryBgBtn) {
        elements.toggleStoryBgBtn.addEventListener('click', () => {
            state.storyBg = !state.storyBg;
            redraw();
        });
    }

    // Acordeão de edição de metadados
    elements.editMetaToggle.addEventListener('click', () => {
        const expanded = elements.editMetaToggle.getAttribute('aria-expanded') === 'true';
        setAccordionOpen(!expanded);
    });

    const fieldBindings = [
        [elements.inputModel, 'model'],
        [elements.inputMake, 'make'],
        [elements.inputFocal, 'focal'],
        [elements.inputAperture, 'aperture'],
        [elements.inputShutter, 'shutter'],
        [elements.inputIso, 'iso'],
        [elements.inputDate, 'date'],
    ];

    fieldBindings.forEach(([input, key]) => {
        input.addEventListener('input', () => {
            state.meta[key] = input.value;
            redraw();
        });
    });

    elements.resetMetaBtn.addEventListener('click', () => {
        state.meta = { ...state.originalMeta };
        syncFormInputs();
        redraw();
    });

    // Exportação
    elements.downloadBtn.addEventListener('click', downloadImage);
    elements.shareBtn.addEventListener('click', shareImage);

    // Pré-carrega fontes em segundo plano
    ensureFontsLoaded();
});
