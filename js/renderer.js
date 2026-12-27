window.PhotoCanva = window.PhotoCanva || {};

PhotoCanva.renderer = (() => {
    const { cleanString } = PhotoCanva.utils;

    function computeCropAndOutput(srcW, srcH, ratioKey) {
        const srcRatio = srcW / srcH;
        let targetRatio = srcRatio;

        if (ratioKey === '4:5') targetRatio = 4 / 5;
        else if (ratioKey === '1:1') targetRatio = 1;
        else if (ratioKey === '5:4') targetRatio = 5 / 4;

        let sx = 0;
        let sy = 0;
        let sw = srcW;
        let sh = srcH;

        if (srcRatio > targetRatio) {
            sw = srcH * targetRatio;
            sx = (srcW - sw) / 2;
        } else if (srcRatio < targetRatio) {
            sh = srcW / targetRatio;
            sy = (srcH - sh) / 2;
        }

        const maxEdge = 1800;
        const minTargetEdge = 1200;
        let outW = sw;
        let outH = sh;
        const longest = Math.max(outW, outH);

        if (longest > maxEdge) {
            const scale = maxEdge / longest;
            outW = Math.round(outW * scale);
            outH = Math.round(outH * scale);
        } else if (longest < minTargetEdge) {
            const scale = minTargetEdge / longest;
            outW = Math.round(outW * scale);
            outH = Math.round(outH * scale);
        } else {
            outW = Math.round(outW);
            outH = Math.round(outH);
        }

        return { sx, sy, sw, sh, outW, outH };
    }

    function drawCenteredRuns(ctx, runs, centerX, baselineY, maxWidth, baseScale = 1) {
        if (!runs.length) return;

        const measure = (scale) => {
            let total = 0;
            runs.forEach((run) => {
                ctx.font = `${run.style || ''} ${run.weight} ${Math.round(run.size * scale)}px ${run.family}`.trim();
                total += ctx.measureText(run.text).width;
            });
            return total;
        };

        let scale = baseScale;
        let totalWidth = measure(scale);
        if (totalWidth > maxWidth && totalWidth > 0) {
            scale = baseScale * (maxWidth / totalWidth);
            totalWidth = measure(scale);
        }

        let x = centerX - totalWidth / 2;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        runs.forEach((run) => {
            ctx.font = `${run.style || ''} ${run.weight} ${Math.round(run.size * scale)}px ${run.family}`.trim();
            ctx.fillStyle = run.color;
            ctx.fillText(run.text, x, baselineY);
            x += ctx.measureText(run.text).width;
        });
    }

    function drawSpecsLine(ctx, items, centerX, baselineY, maxWidth, fontSize, color, mutedColor, monoFamily) {
        if (!items.length) return;

        const fontFor = (size) => `400 ${Math.round(size)}px ${monoFamily}`;
        const measureWithScale = (scale) => {
            const size = fontSize * scale;
            const sepPad = size * 0.34;
            const dotW = size * 0.26;
            ctx.font = fontFor(size);
            let total = 0;
            items.forEach((item, i) => {
                total += ctx.measureText(item).width;
                if (i < items.length - 1) total += sepPad * 2 + dotW;
            });
            return { total, size, sepPad, dotW };
        };

        let metrics = measureWithScale(1);
        if (metrics.total > maxWidth && metrics.total > 0) {
            metrics = measureWithScale(maxWidth / metrics.total);
        }

        const { total, size, sepPad, dotW } = metrics;
        let x = centerX - total / 2;
        ctx.font = fontFor(size);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        items.forEach((item, i) => {
            ctx.fillStyle = color;
            ctx.fillText(item, x, baselineY);
            x += ctx.measureText(item).width;

            if (i < items.length - 1) {
                x += sepPad;
                ctx.fillStyle = mutedColor;
                const dotRadius = Math.max(1.2, size * 0.068);
                ctx.beginPath();
                ctx.arc(x + dotW / 2, baselineY - size * 0.3, dotRadius, 0, Math.PI * 2);
                ctx.fill();
                x += dotW + sepPad;
            }
        });
    }

    function renderPolaroidCard(state) {
        const { sx, sy, sw, sh, outW, outH } = computeCropAndOutput(
            state.sourceWidth,
            state.sourceHeight,
            state.ratio
        );

        const isDark = state.theme === 'dark';
        const palette = isDark
            ? {
                  frame: '#111111',
                  innerBorder: 'rgba(244, 244, 240, 0.22)',
                  primaryText: '#F4F4F0',
                  brandText: '#C9C9C0',
                  secondaryText: '#B4B4AC',
                  mutedText: '#8E8E86',
              }
            : {
                  frame: '#FFFFFF',
                  innerBorder: 'rgba(17, 17, 17, 0.16)',
                  primaryText: '#111111',
                  brandText: '#4B4B46',
                  secondaryText: '#55554F',
                  mutedText: '#767670',
              };

        const modelText = cleanString(state.meta.model);
        const makeText = cleanString(state.meta.make);
        const specsList = [
            cleanString(state.meta.focal),
            cleanString(state.meta.aperture),
            cleanString(state.meta.shutter),
            cleanString(state.meta.iso),
        ].filter(Boolean);
        const dateText = state.showDate ? cleanString(state.meta.date) : '';

        const hasCameraLine = Boolean(modelText || makeText);
        const hasSpecsLine = specsList.length > 0;
        const hasDateLine = Boolean(dateText);
        const hasAnyText = hasCameraLine || hasSpecsLine || hasDateLine;

        // Referência equilibrada para manter bordas proporcionais em fotos panorâmicas ou verticais
        const refSize = Math.max(outW * 0.85, Math.min(outW, outH));
        const sidePad = Math.round(refSize * 0.058);
        const topPad = sidePad;
        const bottomFactor = hasAnyText
            ? hasDateLine && (hasCameraLine || hasSpecsLine)
                ? 4.0
                : 3.45
            : 2.35;
        const bottomPad = Math.round(sidePad * bottomFactor);

        const cardW = outW + sidePad * 2;
        const cardH = outH + topPad + bottomPad;

        const cardCanvas = document.createElement('canvas');
        cardCanvas.width = cardW;
        cardCanvas.height = cardH;
        const cardCtx = cardCanvas.getContext('2d');

        // Fundo da moldura
        cardCtx.fillStyle = palette.frame;
        cardCtx.fillRect(0, 0, cardW, cardH);

        // Foto principal
        cardCtx.imageSmoothingEnabled = true;
        cardCtx.imageSmoothingQuality = 'high';
        cardCtx.drawImage(state.sourceImage, sx, sy, sw, sh, sidePad, topPad, outW, outH);

        // Vinheta sutil opcional restrita à área da foto
        if (state.vignette) {
            cardCtx.save();
            cardCtx.beginPath();
            cardCtx.rect(sidePad, topPad, outW, outH);
            cardCtx.clip();

            const cx = sidePad + outW / 2;
            const cy = topPad + outH / 2;
            const innerR = Math.min(outW, outH) * 0.34;
            const outerR = Math.hypot(outW, outH) * 0.56;
            const grad = cardCtx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
            grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0.28)');

            cardCtx.fillStyle = grad;
            cardCtx.fillRect(sidePad, topPad, outW, outH);
            cardCtx.restore();
        }

        // Borda interna rígida de 1px proporcional
        cardCtx.strokeStyle = palette.innerBorder;
        cardCtx.lineWidth = Math.max(1, Math.round(refSize * 0.0014));
        cardCtx.strokeRect(sidePad + 0.5, topPad + 0.5, outW - 1, outH - 1);

        if (!hasAnyText) {
            return { cardCanvas, cardW, cardH };
        }

        // Área tipográfica centralizada verticalmente na borda inferior
        const footerCenterX = cardW / 2;
        const footerTop = topPad + outH;
        const maxTextWidth = outW * 0.94;

        const baseScale = refSize / 1200;
        const cameraSize = Math.round(42 * baseScale);
        const specsSize = Math.round(30 * baseScale);
        const dateSize = Math.round(23 * baseScale);

        const displayFamily = '"Space Grotesk", Arial, sans-serif';
        const monoFamily = '"JetBrains Mono", ui-monospace, monospace';

        const blocks = [];
        if (hasCameraLine) {
            const runs = [
                {
                    text: 'Shot on ',
                    family: displayFamily,
                    weight: 400,
                    size: cameraSize,
                    color: palette.mutedText,
                },
            ];
            if (modelText) {
                runs.push({
                    text: modelText,
                    family: displayFamily,
                    weight: 700,
                    size: cameraSize,
                    color: palette.primaryText,
                });
            }
            if (makeText) {
                runs.push({
                    text: modelText ? ` ${makeText.toUpperCase()}` : makeText.toUpperCase(),
                    family: monoFamily,
                    weight: 500,
                    size: Math.round(cameraSize * 0.72),
                    color: palette.brandText,
                });
            }
            blocks.push({ type: 'runs', runs, height: cameraSize * 1.16 });
        }

        if (hasSpecsLine) {
            blocks.push({ type: 'specs', items: specsList, height: specsSize * 1.24 });
        }

        if (hasDateLine) {
            blocks.push({
                type: 'runs',
                runs: [
                    {
                        text: dateText,
                        family: monoFamily,
                        weight: 400,
                        size: dateSize,
                        color: palette.mutedText,
                    },
                ],
                height: dateSize * 1.24,
            });
        }

        const gap = Math.round(14 * baseScale);
        const totalBlockHeight =
            blocks.reduce((acc, b) => acc + b.height, 0) + gap * Math.max(0, blocks.length - 1);

        // Leve ajuste para cima (48%) para equilíbrio editorial de Polaroids
        let cursorY = footerTop + (bottomPad - totalBlockHeight) * 0.48;

        blocks.forEach((block, index) => {
            const baselineY = cursorY + block.height * 0.8;
            if (block.type === 'specs') {
                drawSpecsLine(
                    cardCtx,
                    block.items,
                    footerCenterX,
                    baselineY,
                    maxTextWidth,
                    specsSize,
                    palette.secondaryText,
                    palette.mutedText,
                    monoFamily
                );
            } else {
                drawCenteredRuns(cardCtx, block.runs, footerCenterX, baselineY, maxTextWidth, 1);
            }
            cursorY += block.height + (index < blocks.length - 1 ? gap : 0);
        });

        return { cardCanvas, cardW, cardH };
    }

    function renderPolaroid(canvas, ctx, state) {
        if (!state.sourceImage) return null;

        const { cardCanvas, cardW, cardH } = renderPolaroidCard(state);

        if (!state.storyBg) {
            canvas.width = cardW;
            canvas.height = cardH;
            ctx.drawImage(cardCanvas, 0, 0);
            return { canvasW: cardW, canvasH: cardH };
        }

        // Fundo preto 9:16 pronto para Stories
        const storyW = 1080;
        const storyH = 1920;
        const marginX = 64;
        const marginY = 170;
        const maxW = storyW - marginX * 2;
        const maxH = storyH - marginY * 2;

        const scale = Math.min(maxW / cardW, maxH / cardH);
        const drawW = Math.round(cardW * scale);
        const drawH = Math.round(cardH * scale);
        const drawX = Math.round((storyW - drawW) / 2);
        const drawY = Math.round((storyH - drawH) / 2);

        canvas.width = storyW;
        canvas.height = storyH;

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, storyW, storyH);

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(cardCanvas, drawX, drawY, drawW, drawH);

        // Linha sutil para destacar a moldura preta sobre o fundo #000000
        if (state.theme === 'dark') {
            ctx.strokeStyle = 'rgba(244, 244, 240, 0.24)';
            ctx.lineWidth = 1;
            ctx.strokeRect(drawX + 0.5, drawY + 0.5, drawW - 1, drawH - 1);
        }

        return { canvasW: storyW, canvasH: storyH };
    }

    return {
        renderPolaroid,
    };
})();
