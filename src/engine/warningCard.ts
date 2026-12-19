/**
 * Zero-dependency HTML5 <canvas> 1080x1080 PNG generator for sharing a
 * sharp editorial LoanGuard Family Warning Card offline.
 */

export interface WarningCardPayload {
  verdictLabel: string;
  riskScore: number;
  topRedFlagTitle: string;
  topRedFlagBody: string;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0 || (words.length === 1 && !words[0])) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let clipped = rest;
        while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(clipped === rest ? rest : `${clipped}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

export async function renderWarningCardBlob(payload: WarningCardPayload): Promise<Blob> {
  // Best-effort wait for already-loaded editorial webfonts; never makes network calls
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 250)),
      ]);
    } catch {
      // Proceed immediately with fallback serif/mono fonts
    }
  }

  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // 1. Pure black #000000 background + subtle dot grid
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#0A2A46';
  for (let y = 112; y < size - 80; y += 32) {
    for (let x = 56; x < size - 48; x += 32) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // 2. Sharp outer frame (0px radius)
  ctx.strokeStyle = '#477D8F';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, size - 72, size - 72);

  // 3. Top #074169 banner
  ctx.fillStyle = '#074169';
  ctx.fillRect(36, 36, size - 72, 92);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('LOANGUARD  ·  SCAM ALERT  ·  DO NOT FORWARD MONEY', size / 2, 82);

  // 4. Inner editorial card frame
  ctx.fillStyle = '#0A2A46';
  ctx.fillRect(76, 168, size - 152, 770);
  ctx.strokeStyle = '#477D8F';
  ctx.lineWidth = 2;
  ctx.strokeRect(76, 168, size - 152, 770);

  // Top teal accent rule
  ctx.fillStyle = '#477D8F';
  ctx.fillRect(76, 168, size - 152, 4);

  // Kicker
  ctx.fillStyle = '#477D8F';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('FAMILY WARNING CARD', 120, 224);

  // 5. Verdict label
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 66px "Playfair Display", Georgia, serif';
  ctx.fillText(payload.verdictLabel.toUpperCase(), 120, 304);

  // 6. Risk score readout
  ctx.fillStyle = '#477D8F';
  ctx.font = '700 84px "Playfair Display", Georgia, serif';
  const scoreStr = `${Math.round(payload.riskScore)}`;
  ctx.fillText(scoreStr, 120, 412);
  const scoreWidth = ctx.measureText(scoreStr).width;

  ctx.fillStyle = '#886357';
  ctx.font = '500 32px "JetBrains Mono", monospace';
  ctx.fillText(' / 100  RISK SCORE', 120 + scoreWidth + 6, 420);

  // 7. Sharp #477D8F risk bar
  const barX = 120;
  const barY = 472;
  const barW = size - 240;
  const barH = 26;
  ctx.fillStyle = '#07162C';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.strokeStyle = '#477D8F';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, barY, barW, barH);

  const clampedPct = Math.max(0.03, Math.min(1, payload.riskScore / 100));
  ctx.fillStyle = '#477D8F';
  ctx.fillRect(barX + 2, barY + 2, Math.round((barW - 4) * clampedPct), barH - 4);

  // 8. Top red flag box
  const flagX = 120;
  const flagY = 540;
  const flagW = size - 240;
  const flagH = 200;
  ctx.fillStyle = '#07162C';
  ctx.fillRect(flagX, flagY, flagW, flagH);
  ctx.strokeStyle = '#886357';
  ctx.lineWidth = 2;
  ctx.strokeRect(flagX, flagY, flagW, flagH);

  ctx.fillStyle = '#886357';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('TOP RED FLAG', flagX + 28, flagY + 38);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Playfair Display", Georgia, serif';
  const titleLines = wrapCanvasText(ctx, payload.topRedFlagTitle, flagW - 56, 2);
  let textY = flagY + 84;
  for (const line of titleLines) {
    ctx.fillText(line, flagX + 28, textY);
    textY += 36;
  }

  ctx.fillStyle = '#9eb4be';
  ctx.font = '400 20px "JetBrains Mono", monospace';
  const bodyLines = wrapCanvasText(ctx, payload.topRedFlagBody, flagW - 56, 2);
  textY += 8;
  for (const line of bodyLines) {
    ctx.fillText(line, flagX + 28, textY);
    textY += 28;
  }

  // 9. Safety reminder bar
  const remY = 782;
  ctx.fillStyle = '#074169';
  ctx.fillRect(120, remY, flagW, 114);
  ctx.strokeStyle = '#477D8F';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(120, remY, flagW, 114);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText('DO NOT PAY · DO NOT CLICK · DO NOT SHARE OTP', size / 2, remY + 42);
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText('Call 1930 or visit cybercrime.gov.in', size / 2, remY + 80);

  // 10. Footer
  ctx.fillStyle = '#886357';
  ctx.font = '400 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Verified privately offline by LoanGuard', size / 2, 992);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate PNG blob'));
    }, 'image/png');
  });
}

export async function shareOrDownloadWarningCard(
  payload: WarningCardPayload
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const filename = 'loanguard-scam-warning.png';
  const blob = await renderWarningCardBlob(payload);
  const file = new File([blob], filename, { type: 'image/png' });

  // Use native mobile share sheet when file sharing is supported
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `LoanGuard Alert — ${payload.verdictLabel.toUpperCase()}`,
        text: `Risk Score: ${payload.riskScore}/100. DO NOT PAY · DO NOT CLICK · DO NOT SHARE OTP. Call 1930 or visit cybercrime.gov.in.`,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to PNG download if share fails for another reason
    }
  }

  // Desktop / fallback download
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return 'downloaded';
}
