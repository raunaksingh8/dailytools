import React, { useState, useEffect, useRef, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  Download,
  Copy,
  Check,
  Sparkles,
  Link as LinkIcon,
  Type,
  Mail,
  Phone,
  Wifi,
  MessageSquare,
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  Upload,
  Info,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';

import ToolLayout from '../../components/ToolLayout';
import { tools } from '../../data/tools';
import { downloadBlob, downloadFile } from '../../utils/downloadFile';
import { useToast } from '../../components/Toast';
import '../../styles/qr-generator.css';

// Helper to calculate relative luminance of a hex color
function getLuminance(hex) {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;

  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

// Helper to calculate contrast ratio between two hex colors
function getContrastRatio(hex1, hex2) {
  try {
    const l1 = getLuminance(hex1);
    const l2 = getLuminance(hex2);
    const brightest = Math.max(l1, l2);
    const darkest = Math.min(l1, l2);
    return (brightest + 0.05) / (darkest + 0.05);
  } catch {
    return 21;
  }
}

const ERROR_LEVELS = [
  { level: 'L', name: 'Low', pct: '~7%', desc: 'Least dense, high scan speed' },
  { level: 'M', name: 'Medium', pct: '~15%', desc: 'Default, good balance' },
  { level: 'Q', name: 'Quartile', pct: '~25%', desc: 'Better durability & damage recovery' },
  { level: 'H', name: 'High', pct: '~30%', desc: 'Highest recovery, recommended with logo' },
];

const COLOR_PRESETS = [
  { name: 'Classic', fg: '#000000', bg: '#ffffff' },
  { name: 'Brand Purple', fg: '#7c5cfc', bg: '#ffffff' },
  { name: 'Midnight', fg: '#0f172a', bg: '#ffffff' },
  { name: 'Forest', fg: '#065f46', bg: '#f0fdf4' },
  { name: 'Deep Ocean', fg: '#0369a1', bg: '#f0f9ff' },
  { name: 'Dark Slate', fg: '#ffffff', bg: '#151821' },
];

const SIZE_PRESETS = [200, 512, 1024, 2048];

const QrGenerator = () => {
  const tool = tools.find((t) => t.slug === 'qr-generator');
  const toast = useToast();

  // Content state
  const [activeTab, setActiveTab] = useState('url');
  const [qrContent, setQrContent] = useState('https://dailytool.space');

  // Specialized form inputs
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  const [phoneNumber, setPhoneNumber] = useState('');

  const [smsPhone, setSmsPhone] = useState('');
  const [smsMessage, setSmsMessage] = useState('');

  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiType, setWifiType] = useState('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  // Customization options
  const [size, setSize] = useState(200);
  const [errorLevel, setErrorLevel] = useState('M');
  const [fgColor, setFgColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [margin, setMargin] = useState(2);

  // Logo state
  const [logoFile, setLogoFile] = useState(null);
  const [logoUrl, setLogoUrl] = useState('');
  const [logoSizePct, setLogoSizePct] = useState(22); // 15% to 30%
  const [logoBadge, setLogoBadge] = useState(true);

  // UI / Status state
  const [copied, setCopied] = useState(false);
  const [genError, setGenError] = useState('');
  const [isRendering, setIsRendering] = useState(false);
  const [logoImgElement, setLogoImgElement] = useState(null);

  const canvasRef = useRef(null);

  // Pre-load logo image when logoUrl changes
  useEffect(() => {
    if (!logoUrl) {
      setLogoImgElement(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setLogoImgElement(img);
    };
    img.onerror = () => {
      setLogoImgElement(null);
    };
    img.src = logoUrl;
  }, [logoUrl]);

  // Handle specialized format sync
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'url' && !qrContent.startsWith('http') && !qrContent.startsWith('mailto') && !qrContent.startsWith('tel') && !qrContent.startsWith('WIFI')) {
      // Keep existing content
    } else if (tab === 'url' && (qrContent.startsWith('mailto') || qrContent.startsWith('tel') || qrContent.startsWith('WIFI') || qrContent.startsWith('smsto'))) {
      setQrContent('https://dailytool.space');
    }
  };

  const updateEmailContent = (to, sub, body) => {
    setEmailTo(to);
    setEmailSubject(sub);
    setEmailBody(body);
    const query = [];
    if (sub) query.push(`subject=${encodeURIComponent(sub)}`);
    if (body) query.push(`body=${encodeURIComponent(body)}`);
    const qStr = query.length > 0 ? `?${query.join('&')}` : '';
    setQrContent(`mailto:${to}${qStr}`);
  };

  const updatePhoneContent = (num) => {
    setPhoneNumber(num);
    setQrContent(`tel:${num}`);
  };

  const updateSmsContent = (num, msg) => {
    setSmsPhone(num);
    setSmsMessage(msg);
    setQrContent(`smsto:${num}:${msg}`);
  };

  const updateWifiContent = (ssid, pass, type, hidden) => {
    setWifiSsid(ssid);
    setWifiPassword(pass);
    setWifiType(type);
    setWifiHidden(hidden);
    setQrContent(`WIFI:T:${type};S:${ssid};P:${pass};${hidden ? 'H:true;' : ''};`);
  };

  // Render QR Code to HTML5 Canvas
  const renderQrCode = useCallback(async () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;

    if (!qrContent || !qrContent.trim()) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setGenError('');
      return;
    }

    setIsRendering(true);
    setGenError('');

    try {
      // 1. Draw QR code onto canvas
      await QRCode.toCanvas(canvas, qrContent.trim(), {
        width: size,
        margin: margin,
        errorCorrectionLevel: errorLevel,
        color: {
          dark: fgColor,
          light: bgColor,
        },
      });

      // 2. Overlay center logo if available
      if (logoImgElement) {
        const ctx = canvas.getContext('2d');
        const img = logoImgElement;

        const logoSize = Math.round(canvas.width * (logoSizePct / 100));
        const logoX = Math.round((canvas.width - logoSize) / 2);
        const logoY = Math.round((canvas.height - logoSize) / 2);

        if (logoBadge) {
          const padding = Math.max(4, Math.round(logoSize * 0.12));
          const badgeSize = logoSize + padding * 2;
          const badgeX = Math.round((canvas.width - badgeSize) / 2);
          const badgeY = Math.round((canvas.height - badgeSize) / 2);
          const radius = Math.round(badgeSize * 0.18);

          ctx.save();
          ctx.fillStyle = bgColor;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(badgeX, badgeY, badgeSize, badgeSize, radius);
          } else {
            ctx.rect(badgeX, badgeY, badgeSize, badgeSize);
          }
          ctx.fill();

          // Subtle protective outline
          ctx.strokeStyle = fgColor;
          ctx.lineWidth = Math.max(1, Math.round(canvas.width * 0.002));
          ctx.globalAlpha = 0.15;
          ctx.stroke();
          ctx.restore();
        }

        ctx.drawImage(img, logoX, logoY, logoSize, logoSize);
      }
    } catch (err) {
      console.error('QR code generation error:', err);
      setGenError(
        err.message?.includes('amount of data')
          ? 'Content is too long for this error correction level. Try switching to Medium (M) or Low (L).'
          : 'Could not generate QR code. Please check your input.'
      );
    } finally {
      setIsRendering(false);
    }
  }, [qrContent, size, errorLevel, fgColor, bgColor, margin, logoSizePct, logoBadge, logoImgElement]);

  // Re-render whenever parameters change
  useEffect(() => {
    renderQrCode();
  }, [renderQrCode]);

  // Handle Logo Upload
  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast('Please upload an image file (PNG, JPG, SVG, WebP)', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast('Logo file must be smaller than 5MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      setLogoFile(file);
      setLogoUrl(dataUrl);

      // Recommend High Error Correction if not already
      if (errorLevel !== 'H') {
        toast('High (H) error correction recommended for logo QR codes', 'info');
      }
    };
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoUrl('');
    setLogoImgElement(null);
  };

  // Generate SVG String
  const generateSvgString = async () => {
    if (!qrContent || !qrContent.trim()) return null;

    let svg = await QRCode.toString(qrContent.trim(), {
      type: 'svg',
      width: size,
      margin: margin,
      errorCorrectionLevel: errorLevel,
      color: {
        dark: fgColor,
        light: bgColor,
      },
    });

    // If logo present, embed badge and image inside SVG
    if (logoUrl) {
      const match = svg.match(/viewBox="0 0 (\d+(\.\d+)?) (\d+(\.\d+)?)"/);
      if (match) {
        const vbWidth = parseFloat(match[1]);
        const vbHeight = parseFloat(match[3]);

        const logoW = vbWidth * (logoSizePct / 100);
        const logoH = vbHeight * (logoSizePct / 100);
        const logoX = (vbWidth - logoW) / 2;
        const logoY = (vbHeight - logoH) / 2;

        let badgeSvg = '';
        if (logoBadge) {
          const pad = logoW * 0.12;
          const badgeW = logoW + pad * 2;
          const badgeH = logoH + pad * 2;
          const badgeX = (vbWidth - badgeW) / 2;
          const badgeY = (vbHeight - badgeH) / 2;
          const rx = badgeW * 0.18;
          badgeSvg = `<rect x="${badgeX.toFixed(2)}" y="${badgeY.toFixed(2)}" width="${badgeW.toFixed(2)}" height="${badgeH.toFixed(2)}" rx="${rx.toFixed(2)}" fill="${bgColor}"/>`;
        }

        const imgSvg = `<image href="${logoUrl}" x="${logoX.toFixed(2)}" y="${logoY.toFixed(2)}" width="${logoW.toFixed(2)}" height="${logoH.toFixed(2)}" preserveAspectRatio="xMidYMid meet"/>`;
        svg = svg.replace('</svg>', `${badgeSvg}${imgSvg}</svg>`);
      }
    }

    return svg;
  };

  // Download PNG
  const handleDownloadPng = () => {
    if (!canvasRef.current || !qrContent.trim() || genError) {
      toast('Please enter text or a URL before downloading', 'error');
      return;
    }

    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        toast('Failed to generate PNG image', 'error');
        return;
      }
      const ok = downloadBlob(blob, 'qrcode.png');
      if (ok) {
        toast('QR Code PNG downloaded!', 'success');
      } else {
        toast('Download skipped', 'error');
      }
    }, 'image/png');
  };

  // Download SVG
  const handleDownloadSvg = async () => {
    if (!qrContent.trim() || genError) {
      toast('Please enter text or a URL before downloading', 'error');
      return;
    }

    try {
      const svgString = await generateSvgString();
      if (!svgString) {
        toast('Failed to generate SVG code', 'error');
        return;
      }
      const ok = downloadFile(svgString, 'qrcode.svg', 'image/svg+xml');
      if (ok) {
        toast('QR Code SVG downloaded!', 'success');
      } else {
        toast('Download skipped', 'error');
      }
    } catch (err) {
      console.error(err);
      toast('Failed to export SVG', 'error');
    }
  };

  // Copy PNG image to clipboard
  const handleCopyImage = () => {
    if (!canvasRef.current || !qrContent.trim() || genError) {
      toast('Please enter text or a URL to copy', 'error');
      return;
    }

    try {
      canvasRef.current.toBlob(async (blob) => {
        if (!blob) return;
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          setCopied(true);
          toast('QR Code copied to clipboard!', 'success');
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Fallback: copy data URL
          const dataUrl = canvasRef.current.toDataURL('image/png');
          await navigator.clipboard.writeText(dataUrl);
          setCopied(true);
          toast('QR Code data URL copied to clipboard!', 'success');
          setTimeout(() => setCopied(false), 2000);
        }
      }, 'image/png');
    } catch (err) {
      console.error(err);
      toast('Could not copy image to clipboard', 'error');
    }
  };

  // Contrast warning calculation
  const contrastRatio = getContrastRatio(fgColor, bgColor);
  const isLowContrast = contrastRatio < 3.0;

  // Toolbar actions for ToolLayout
  const toolbarActions = (
    <>
      <button
        className="btn-secondary tool-action-btn"
        onClick={() => {
          setQrContent('');
          setEmailTo('');
          setEmailSubject('');
          setEmailBody('');
          setPhoneNumber('');
          setSmsPhone('');
          setSmsMessage('');
          setWifiSsid('');
          setWifiPassword('');
          removeLogo();
          toast('Cleared all fields', 'info');
        }}
        aria-label="Clear all fields"
      >
        <RotateCcw size={14} /> Clear
      </button>
      <button
        className="btn-secondary tool-action-btn"
        onClick={() => {
          setActiveTab('url');
          setQrContent('https://dailytool.space');
          toast('Loaded sample URL', 'info');
        }}
        aria-label="Load sample URL"
      >
        <Sparkles size={14} /> Sample URL
      </button>
    </>
  );

  return (
    <ToolLayout
      tool={tool}
      toolbarActions={toolbarActions}
      about="The QR Code Generator allows you to instantly create customizable, print-ready QR codes for website URLs, contact info, plain text, Wi-Fi networks, and more. Customize colors, adjust error correction, and place your brand logo in the center. All generation is done client-side in your browser for total privacy."
      relatedTools={['image-compressor', 'background-remover', 'jpg-to-png', 'webp-converter']}
    >
      <div className="qr-grid">
        {/* =========================================================
            LEFT COLUMN: Controls & Customization
           ========================================================= */}
        <div className="qr-panel">
          {/* 1. Content Type Tabs */}
          <div className="qr-section">
            <div className="qr-section-header">
              <span className="qr-section-title">
                <Type size={16} /> Content &amp; Type
              </span>
            </div>

            <div className="qr-type-tabs" role="tablist">
              <button
                type="button"
                className={`qr-tab-btn ${activeTab === 'url' ? 'active' : ''}`}
                onClick={() => handleTabChange('url')}
                role="tab"
                aria-selected={activeTab === 'url'}
              >
                <LinkIcon size={14} /> URL / Text
              </button>
              <button
                type="button"
                className={`qr-tab-btn ${activeTab === 'email' ? 'active' : ''}`}
                onClick={() => handleTabChange('email')}
                role="tab"
                aria-selected={activeTab === 'email'}
              >
                <Mail size={14} /> Email
              </button>
              <button
                type="button"
                className={`qr-tab-btn ${activeTab === 'phone' ? 'active' : ''}`}
                onClick={() => handleTabChange('phone')}
                role="tab"
                aria-selected={activeTab === 'phone'}
              >
                <Phone size={14} /> Phone
              </button>
              <button
                type="button"
                className={`qr-tab-btn ${activeTab === 'sms' ? 'active' : ''}`}
                onClick={() => handleTabChange('sms')}
                role="tab"
                aria-selected={activeTab === 'sms'}
              >
                <MessageSquare size={14} /> SMS
              </button>
              <button
                type="button"
                className={`qr-tab-btn ${activeTab === 'wifi' ? 'active' : ''}`}
                onClick={() => handleTabChange('wifi')}
                role="tab"
                aria-selected={activeTab === 'wifi'}
              >
                <Wifi size={14} /> Wi-Fi
              </button>
            </div>

            {/* Specialized Form Helpers */}
            {activeTab === 'email' && (
              <div className="qr-fields-grid">
                <div className="qr-field">
                  <label className="qr-field-label">Recipient Email</label>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    className="input-field"
                    value={emailTo}
                    onChange={(e) => updateEmailContent(e.target.value, emailSubject, emailBody)}
                  />
                </div>
                <div className="qr-field">
                  <label className="qr-field-label">Subject</label>
                  <input
                    type="text"
                    placeholder="Hello from QR code"
                    className="input-field"
                    value={emailSubject}
                    onChange={(e) => updateEmailContent(emailTo, e.target.value, emailBody)}
                  />
                </div>
                <div className="qr-field">
                  <label className="qr-field-label">Message Body</label>
                  <input
                    type="text"
                    placeholder="Pre-filled email message..."
                    className="input-field"
                    value={emailBody}
                    onChange={(e) => updateEmailContent(emailTo, emailSubject, e.target.value)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'phone' && (
              <div className="qr-fields-grid">
                <div className="qr-field">
                  <label className="qr-field-label">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+1 234 567 8900"
                    className="input-field"
                    value={phoneNumber}
                    onChange={(e) => updatePhoneContent(e.target.value)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'sms' && (
              <div className="qr-fields-grid">
                <div className="qr-field">
                  <label className="qr-field-label">Recipient Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+1 234 567 8900"
                    className="input-field"
                    value={smsPhone}
                    onChange={(e) => updateSmsContent(e.target.value, smsMessage)}
                  />
                </div>
                <div className="qr-field">
                  <label className="qr-field-label">Pre-filled SMS Message</label>
                  <input
                    type="text"
                    placeholder="Text message..."
                    className="input-field"
                    value={smsMessage}
                    onChange={(e) => updateSmsContent(smsPhone, e.target.value)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'wifi' && (
              <div className="qr-fields-grid two-cols">
                <div className="qr-field">
                  <label className="qr-field-label">Network Name (SSID)</label>
                  <input
                    type="text"
                    placeholder="MyHomeWifi"
                    className="input-field"
                    value={wifiSsid}
                    onChange={(e) => updateWifiContent(e.target.value, wifiPassword, wifiType, wifiHidden)}
                  />
                </div>
                <div className="qr-field">
                  <label className="qr-field-label">Password</label>
                  <input
                    type="text"
                    placeholder="Wi-Fi Password"
                    className="input-field"
                    value={wifiPassword}
                    onChange={(e) => updateWifiContent(wifiSsid, e.target.value, wifiType, wifiHidden)}
                  />
                </div>
                <div className="qr-field">
                  <label className="qr-field-label">Encryption</label>
                  <select
                    className="input-field"
                    value={wifiType}
                    onChange={(e) => updateWifiContent(wifiSsid, wifiPassword, e.target.value, wifiHidden)}
                  >
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">None (Open Network)</option>
                  </select>
                </div>
                <div className="qr-field" style={{ justifyContent: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', cursor: 'pointer', marginTop: '1rem' }}>
                    <input
                      type="checkbox"
                      checked={wifiHidden}
                      onChange={(e) => updateWifiContent(wifiSsid, wifiPassword, wifiType, e.target.checked)}
                      style={{ accentColor: 'var(--accent-primary)', width: 16, height: 16 }}
                    />
                    Hidden Network
                  </label>
                </div>
              </div>
            )}

            {/* Direct Raw Text Input */}
            <div className="qr-textarea-wrapper">
              <textarea
                className="qr-textarea"
                rows={3}
                placeholder={
                  activeTab === 'url'
                    ? 'https://example.com or enter any plain text...'
                    : 'Encoded content...'
                }
                value={qrContent}
                onChange={(e) => setQrContent(e.target.value)}
                aria-label="QR Code content"
              />

              <div className="qr-input-footer">
                <span>
                  {qrContent.length} character{qrContent.length === 1 ? '' : 's'}
                </span>
                <div className="qr-quick-actions">
                  {qrContent && (
                    <button
                      type="button"
                      className="qr-text-btn"
                      onClick={() => setQrContent('')}
                    >
                      Clear text
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Empty Input Alert */}
            {!qrContent.trim() && (
              <div className="qr-alert-notice">
                <Info size={16} className="qr-alert-icon" />
                <span>Please enter text, a website URL, or contact details to generate your QR code.</span>
              </div>
            )}

            {/* Generation Error Alert */}
            {genError && (
              <div className="qr-alert-notice error">
                <AlertCircle size={16} className="qr-alert-icon" />
                <span>{genError}</span>
              </div>
            )}
          </div>

          {/* 2. Error Correction Level */}
          <div className="qr-section">
            <div className="qr-section-header">
              <span className="qr-section-title">
                <ShieldCheck size={16} /> Error Correction Level
              </span>
              <span className="qr-section-badge">
                ECC: {errorLevel}
              </span>
            </div>

            <div className="qr-ecc-grid">
              {ERROR_LEVELS.map(({ level, name, pct, desc }) => (
                <button
                  key={level}
                  type="button"
                  className={`qr-ecc-card ${errorLevel === level ? 'active' : ''}`}
                  onClick={() => setErrorLevel(level)}
                  title={desc}
                  aria-pressed={errorLevel === level}
                >
                  <div className="qr-ecc-top">
                    <span className="qr-ecc-code">
                      {level} {level === 'M' && <span style={{ fontSize: '0.65rem', fontWeight: 500, color: 'var(--text-secondary)' }}>(Default)</span>}
                    </span>
                    <span className="qr-ecc-pct">{pct}</span>
                  </div>
                  <span className="qr-ecc-name">{name}</span>
                </button>
              ))}
            </div>

            {/* Informational Help Notice */}
            <div className="qr-alert-notice">
              <Info size={16} className="qr-alert-icon" />
              <span>
                Error correction allows the QR code to be scanned even if partially covered or damaged, but creates a denser pattern. It does not guarantee easier scanning in low light.
              </span>
            </div>

            {/* Logo recommendation banner when logo is uploaded and level != H */}
            {logoUrl && errorLevel !== 'H' && (
              <div className="qr-alert-notice recommend">
                <Sparkles size={16} className="qr-alert-icon" style={{ color: 'var(--accent-primary)' }} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span>
                    <strong>Recommended:</strong> When adding a center logo, High (H) error correction offers ~30% recovery, ensuring standard phone cameras can scan it effortlessly.
                  </span>
                  <button
                    type="button"
                    className="qr-alert-action-btn"
                    onClick={() => setErrorLevel('H')}
                  >
                    Switch to High (H)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Colors */}
          <div className="qr-section">
            <div className="qr-section-header">
              <span className="qr-section-title">Colors</span>
              <div className="qr-palettes-row">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    className="qr-palette-chip"
                    onClick={() => {
                      setFgColor(p.fg);
                      setBgColor(p.bg);
                    }}
                    title={`${p.name}: ${p.fg} on ${p.bg}`}
                  >
                    <span
                      className="qr-palette-dot"
                      style={{ backgroundColor: p.fg }}
                    />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="qr-colors-row">
              {/* Foreground Color */}
              <div className="qr-field">
                <label className="qr-field-label">Foreground (Dots)</label>
                <div className="qr-color-input-box">
                  <div
                    className="qr-color-swatch-wrapper"
                    style={{ backgroundColor: fgColor }}
                  >
                    <input
                      type="color"
                      className="qr-native-color-picker"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      aria-label="Choose QR foreground color"
                    />
                  </div>
                  <input
                    type="text"
                    className="qr-color-hex-input"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    maxLength={7}
                    aria-label="QR foreground hex code"
                  />
                </div>
              </div>

              {/* Swap Colors Button */}
              <button
                type="button"
                className="qr-swap-btn"
                onClick={() => {
                  const temp = fgColor;
                  setFgColor(bgColor);
                  setBgColor(temp);
                }}
                title="Swap foreground and background colors"
                aria-label="Swap colors"
              >
                <ArrowLeftRight size={15} />
              </button>

              {/* Background Color */}
              <div className="qr-field">
                <label className="qr-field-label">Background</label>
                <div className="qr-color-input-box">
                  <div
                    className="qr-color-swatch-wrapper"
                    style={{ backgroundColor: bgColor }}
                  >
                    <input
                      type="color"
                      className="qr-native-color-picker"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      aria-label="Choose QR background color"
                    />
                  </div>
                  <input
                    type="text"
                    className="qr-color-hex-input"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    maxLength={7}
                    aria-label="QR background hex code"
                  />
                </div>
              </div>
            </div>

            {/* Low Contrast Warning */}
            {isLowContrast && (
              <div className="qr-alert-notice warning">
                <AlertTriangle size={16} className="qr-alert-icon" style={{ color: '#d97706' }} />
                <span>
                  <strong>Low contrast warning:</strong> The selected colors may make scanning difficult for mobile camera apps. A dark foreground with a light background is strongly recommended.
                </span>
              </div>
            )}
          </div>

          {/* 4. Center Logo Upload */}
          <div className="qr-section">
            <div className="qr-section-header">
              <span className="qr-section-title">
                <Upload size={16} /> Center Logo (Optional)
              </span>
              {logoUrl && (
                <span className="qr-section-badge">Active</span>
              )}
            </div>

            {!logoUrl ? (
              <div className="qr-logo-upload-box">
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/svg+xml, image/webp"
                  className="qr-logo-upload-input"
                  onChange={handleLogoUpload}
                  aria-label="Upload logo for QR code center"
                />
                <div className="qr-logo-upload-content">
                  <Upload size={22} className="qr-logo-upload-icon" />
                  <span className="qr-logo-upload-text">
                    Click or drag &amp; drop a logo image
                  </span>
                  <span className="qr-logo-upload-hint">
                    PNG, SVG, JPG, WebP up to 5MB
                  </span>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div className="qr-active-logo-card">
                  <div className="qr-active-logo-info">
                    <img
                      src={logoUrl}
                      alt="Uploaded logo"
                      className="qr-active-logo-thumb"
                    />
                    <div className="qr-active-logo-meta">
                      <span className="qr-active-logo-name">
                        {logoFile?.name || 'Uploaded Logo'}
                      </span>
                      <span className="qr-active-logo-size">
                        {logoFile ? `${Math.round(logoFile.size / 1024)} KB` : 'Ready'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="qr-remove-logo-btn"
                    onClick={removeLogo}
                    aria-label="Remove logo"
                  >
                    Remove
                  </button>
                </div>

                {/* Logo Size Control (capped at 30% for scan reliability) */}
                <div className="qr-slider-group">
                  <div className="qr-slider-header">
                    <span className="qr-slider-label">Logo Scale</span>
                    <span className="qr-slider-value">{logoSizePct}% of QR</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={30}
                    step={1}
                    value={logoSizePct}
                    onChange={(e) => setLogoSizePct(parseInt(e.target.value, 10))}
                    className="qr-slider-input"
                    aria-label="Logo size scale percentage"
                  />
                </div>

                {/* Logo Badge Option */}
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={logoBadge}
                    onChange={(e) => setLogoBadge(e.target.checked)}
                    style={{ accentColor: 'var(--accent-primary)', width: 16, height: 16 }}
                  />
                  Add protective background badge behind logo
                </label>
              </div>
            )}
          </div>

          {/* 5. Size and Margin Customization */}
          <div className="qr-section">
            <div className="qr-section-header">
              <span className="qr-section-title">Resolution &amp; Size</span>
              <span className="qr-section-badge">{size} × {size} px</span>
            </div>

            <div className="qr-slider-group">
              <input
                type="range"
                min={200}
                max={2048}
                step={8}
                value={size}
                onChange={(e) => setSize(parseInt(e.target.value, 10))}
                className="qr-slider-input"
                aria-label="Export pixel resolution"
              />

              <div className="qr-size-presets">
                {SIZE_PRESETS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`qr-size-preset-btn ${size === s ? 'active' : ''}`}
                    onClick={() => setSize(s)}
                  >
                    {s}px {s === 200 ? '(Default)' : s === 2048 ? '(Print)' : ''}
                  </button>
                ))}
              </div>
            </div>

            <div className="qr-slider-group" style={{ marginTop: '0.5rem' }}>
              <div className="qr-slider-header">
                <span className="qr-slider-label">Quiet Zone Margin</span>
                <span className="qr-slider-value">{margin} modules</span>
              </div>
              <input
                type="range"
                min={0}
                max={6}
                step={1}
                value={margin}
                onChange={(e) => setMargin(parseInt(e.target.value, 10))}
                className="qr-slider-input"
                aria-label="Quiet zone margin"
              />
            </div>
          </div>

          {/* Re-generate button for direct user reassurance */}
          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', minHeight: '44px' }}
            onClick={() => {
              renderQrCode();
              toast('QR code updated!', 'success');
            }}
          >
            <Sparkles size={16} /> Generate QR Code
          </button>
        </div>

        {/* =========================================================
            RIGHT COLUMN: Sticky Live Preview & Downloads
           ========================================================= */}
        <div className="qr-preview-sticky">
          <div className="qr-preview-panel">
            <div className="qr-preview-header">
              <span className="qr-preview-title">Live Preview</span>
              <span className="qr-preview-badge">{size} × {size}</span>
            </div>

            {/* Canvas / Preview Stage */}
            <div className="qr-preview-stage">
              {qrContent.trim() && !genError ? (
                <canvas
                  ref={canvasRef}
                  className="qr-canvas"
                  style={{ opacity: isRendering ? 0.7 : 1 }}
                />
              ) : (
                <div className="qr-preview-empty">
                  <QrCode size={64} className="qr-preview-empty-icon" />
                  <span className="qr-preview-empty-text">
                    {genError || 'Enter text or a URL to preview your QR code'}
                  </span>
                </div>
              )}
            </div>

            {/* Meta tags */}
            <div className="qr-preview-meta-row">
              <span className="qr-preview-meta-tag">
                ECC: {errorLevel} (~{ERROR_LEVELS.find((l) => l.level === errorLevel)?.pct})
              </span>
              <span className="qr-preview-meta-tag">
                Resolution: {size}px
              </span>
              {logoUrl && (
                <span className="qr-preview-meta-tag" style={{ color: 'var(--accent-primary)' }}>
                  Logo Included
                </span>
              )}
            </div>

            {/* Action & Download Buttons */}
            <div className="qr-download-actions">
              <button
                type="button"
                className="btn-primary qr-download-btn-main"
                onClick={handleDownloadPng}
                disabled={!qrContent.trim() || !!genError}
              >
                <Download size={18} /> Download PNG
              </button>

              <div className="qr-download-secondary-row">
                <button
                  type="button"
                  className="btn-secondary qr-download-btn-sub"
                  onClick={handleDownloadSvg}
                  disabled={!qrContent.trim() || !!genError}
                  title="Download scalable vector SVG for print or design"
                >
                  <Download size={15} /> SVG (Vector)
                </button>

                <button
                  type="button"
                  className="btn-secondary qr-download-btn-sub"
                  onClick={handleCopyImage}
                  disabled={!qrContent.trim() || !!genError}
                  title="Copy QR image to clipboard"
                >
                  {copied ? <Check size={15} style={{ color: 'var(--success)' }} /> : <Copy size={15} />}
                  {copied ? 'Copied!' : 'Copy Image'}
                </button>
              </div>
            </div>

            <div className="qr-scan-hint">
              <Info size={14} /> Scannable using default iOS &amp; Android camera apps
            </div>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
};

export default QrGenerator;
