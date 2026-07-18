/* ==========================================================================
   QR.GEN PRO - CORE JAVASCRIPT LOGIC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

    /* ===== APP STATE ===== */
    let qrType = 'url';
    let logoData = null;
    let historyList = JSON.parse(localStorage.getItem('qr_gen_pro_history') || '[]');

    /* ===== DOM REFERENCES ===== */
    const body                  = document.body;
    const typeTabs              = document.querySelectorAll('.type-tab');
    const dynamicInputs         = document.getElementById('dynamic-inputs');
    const btnGenerate           = document.getElementById('btn-generate-qr');
    const qrOutputContainer    = document.getElementById('qr-output-container');
    
    // Accordion styling refs
    const accordionToggle       = document.getElementById('accordion-toggle');
    const accordionBody         = document.getElementById('accordion-body');
    
    // Customization selectors
    const colorDotPrimary       = document.getElementById('color-dot-primary');
    const colorDotSecondary     = document.getElementById('color-dot-secondary');
    const colorBg               = document.getElementById('color-bg');
    const gradientRotation      = document.getElementById('gradient-rotation');
    const selectDotStyle        = document.getElementById('select-dot-style');
    const selectCornerSquare    = document.getElementById('select-corner-square');
    const selectCornerDot       = document.getElementById('select-corner-dot');
    const selectErrorCorrection = document.getElementById('select-error-correction');
    
    // Logo Refs
    const logoFileInput         = document.getElementById('logo-file-input');
    const logoRemoveBtn         = document.getElementById('logo-remove-btn');
    const logoSizeControls      = document.getElementById('logo-size-controls');
    const logoSizeSlider        = document.getElementById('logo-size-slider');
    const logoSizeValue         = document.getElementById('logo-size-value');
    
    // Actions
    const exportBtns            = document.querySelectorAll('.export-btn[data-format]');
    const btnCopy               = document.getElementById('btn-copy-qr');
    const btnShare              = document.getElementById('btn-share-qr');
    const themeToggle           = document.getElementById('theme-toggle');
    
    // History Refs
    const historyContainer      = document.getElementById('history-container');
    const btnClearHistory       = document.getElementById('btn-clear-history');
    const toastContainer        = document.getElementById('toast-container');

    /* ===== INITIAL SETUP ===== */
    // Set theme from localStorage
    const cachedTheme = localStorage.getItem('qr_gen_theme') || 'dark';
    if (cachedTheme === 'light') {
        body.classList.add('light-mode');
        const path = themeToggle.querySelector('.sun-icon-path');
        if (path) {
            path.setAttribute('d', "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"); // Moon path for light mode
        }
    }

    /* ===== HAPTIC VIBRATION FEEDBACK ===== */
    const triggerHaptic = (type = 'light') => {
        if (!navigator.vibrate) return;
        const vibrationPatterns = {
            light: [15],
            medium: [30],
            heavy: [60],
            success: [10, 40, 10],
            error: [60, 120, 60]
        };
        navigator.vibrate(vibrationPatterns[type] || [15]);
    };

    /* ===== TOAST NOTIFICATION SYSTEM ===== */
    const showToast = (message, type = 'info') => {
        const emojis = { success: '✅', error: '❌', info: 'ℹ️' };
        const toastEl = document.createElement('div');
        toastEl.className = `toast ${type}`;
        toastEl.innerHTML = `<span>${emojis[type] || emojis.info}</span><span>${message}</span>`;
        toastContainer.appendChild(toastEl);
        
        triggerHaptic(type === 'error' ? 'error' : 'success');

        // Fade out transition
        setTimeout(() => {
            toastEl.classList.add('hiding');
            toastEl.addEventListener('animationend', () => toastEl.remove(), { once: true });
        }, 3200);
    };

    /* ===== INITIALIZE QR CODE INSTANCE ===== */
    if (typeof QRCodeStyling === 'undefined') {
        qrOutputContainer.innerHTML = `
            <div style="color: #ef4444; font-weight: 700; text-align: center; padding: 1rem;">
                ⚠️ Failed to load QR Code Library.<br>Please check your internet connection.
            </div>`;
        return;
    }

    const qrStylingEngine = new QRCodeStyling({
        width: 280,
        height: 280,
        type: 'canvas',
        data: 'https://example.com',
        dotsOptions: {
            color: '#000000',
            type: 'square'
        },
        backgroundOptions: { color: '#ffffff' },
        imageOptions: { crossOrigin: 'anonymous', margin: 10, imageSize: 0.4 },
        cornersSquareOptions: { type: 'square', color: '#000000' },
        cornersDotOptions: { type: 'square', color: '#000000' }
    });

    // Append to viewport
    qrOutputContainer.innerHTML = '';
    qrStylingEngine.append(qrOutputContainer);

    /* ===== INPUT RENDERING TEMPLATES ===== */
    const templates = {
        url: `
            <div class="input-group">
                <span class="input-label">URL / Link Address</span>
                <input type="url" id="qr-url" placeholder="https://example.com" class="glass-input" required>
            </div>`,
        text: `
            <div class="input-group">
                <span class="input-label">Plain Text Message</span>
                <textarea id="qr-text" placeholder="Type your text content here..." class="glass-textarea" required></textarea>
            </div>`,
        wifi: `
            <div class="input-group">
                <span class="input-label">WiFi SSID (Network Name)</span>
                <input type="text" id="wifi-ssid" placeholder="My Home Network" class="glass-input" required>
                <div class="field-row" style="margin-top: 0.5rem;">
                    <div class="field-col">
                        <span class="input-label">Password</span>
                        <input type="password" id="wifi-pass" placeholder="Network password" class="glass-input">
                    </div>
                    <div class="field-col">
                        <span class="input-label">Network Type</span>
                        <select id="wifi-enc" class="glass-select">
                            <option value="WPA">WPA/WPA2</option>
                            <option value="WEP">WEP</option>
                            <option value="nopass">Unsecured (None)</option>
                        </select>
                    </div>
                </div>
            </div>`,
        email: `
            <div class="input-group">
                <span class="input-label">Recipient Email</span>
                <input type="email" id="email-to" placeholder="hello@company.com" class="glass-input" required>
                <span class="input-label" style="margin-top: 0.5rem;">Subject Line</span>
                <input type="text" id="email-subject" placeholder="Inquiry about services" class="glass-input">
                <span class="input-label" style="margin-top: 0.5rem;">Email Body</span>
                <textarea id="email-body" placeholder="Describe your request..." class="glass-textarea"></textarea>
            </div>`,
        phone: `
            <div class="input-group">
                <span class="input-label">Phone Number</span>
                <input type="tel" id="phone-number" placeholder="+1 234 567 8900" class="glass-input" required>
            </div>`,
        sms: `
            <div class="input-group">
                <span class="input-label">Phone Number</span>
                <input type="tel" id="sms-number" placeholder="+1 234 567 8900" class="glass-input" required>
                <span class="input-label" style="margin-top: 0.5rem;">SMS Text Prefill</span>
                <textarea id="sms-message" placeholder="Send a fast message..." class="glass-textarea" style="height: 90px;"></textarea>
            </div>`,
        whatsapp: `
            <div class="input-group">
                <span class="input-label">WhatsApp Number (with Country Code, no +/spaces)</span>
                <input type="tel" id="wa-number" placeholder="1234567890" class="glass-input" required>
                <span class="input-label" style="margin-top: 0.5rem;">Custom Pre-filled Text</span>
                <textarea id="wa-message" placeholder="Hi! I want to start a project..." class="glass-textarea" style="height: 90px;"></textarea>
            </div>`,
        vcard: `
            <div class="input-group">
                <div class="field-row">
                    <div class="field-col">
                        <span class="input-label">First Name</span>
                        <input type="text" id="vc-fname" placeholder="Shenn" class="glass-input" required>
                    </div>
                    <div class="field-col">
                        <span class="input-label">Last Name</span>
                        <input type="text" id="vc-lname" placeholder="Celest" class="glass-input" required>
                    </div>
                </div>
                <span class="input-label" style="margin-top: 0.5rem;">Primary Phone</span>
                <input type="tel" id="vc-phone" placeholder="+855 12 345 678" class="glass-input">
                <span class="input-label" style="margin-top: 0.5rem;">Email Address</span>
                <input type="email" id="vc-email" placeholder="contact@shenn.dev" class="glass-input">
                <div class="field-row" style="margin-top: 0.5rem;">
                    <div class="field-col">
                        <span class="input-label">Company</span>
                        <input type="text" id="vc-company" placeholder="ShennDev Solutions" class="glass-input">
                    </div>
                    <div class="field-col">
                        <span class="input-label">Job Title</span>
                        <input type="text" id="vc-title" placeholder="Lead Architect" class="glass-input">
                    </div>
                </div>
                <span class="input-label" style="margin-top: 0.5rem;">Website / URL</span>
                <input type="url" id="vc-url" placeholder="https://shenn.dev" class="glass-input">
            </div>`,
        geo: `
            <div class="input-group">
                <div class="field-row">
                    <div class="field-col">
                        <span class="input-label">Latitude</span>
                        <input type="number" step="any" id="geo-lat" placeholder="11.5564" class="glass-input" required>
                    </div>
                    <div class="field-col">
                        <span class="input-label">Longitude</span>
                        <input type="number" step="any" id="geo-lng" placeholder="104.9282" class="glass-input" required>
                    </div>
                </div>
                <button type="button" id="btn-gps-lookup" class="geo-btn">
                    📍 Get Current GPS Location
                </button>
            </div>`,
        event: `
            <div class="input-group">
                <span class="input-label">Event Name / Summary</span>
                <input type="text" id="ev-title" placeholder="Annual Tech Meetup" class="glass-input" required>
                <div class="field-row" style="margin-top: 0.5rem;">
                    <div class="field-col">
                        <span class="input-label">Start Time</span>
                        <input type="datetime-local" id="ev-start" class="glass-input" required>
                    </div>
                    <div class="field-col">
                        <span class="input-label">End Time</span>
                        <input type="datetime-local" id="ev-end" class="glass-input" required>
                    </div>
                </div>
                <span class="input-label" style="margin-top: 0.5rem;">Event Location</span>
                <input type="text" id="ev-location" placeholder="Conference Room A" class="glass-input">
                <span class="input-label" style="margin-top: 0.5rem;">Description</span>
                <textarea id="ev-desc" placeholder="Agenda and notes..." class="glass-textarea" style="height: 80px;"></textarea>
            </div>`
    };

    const renderDynamicInputs = () => {
        dynamicInputs.innerHTML = templates[qrType] || templates.url;

        // Geolocation browser API handler wiring
        if (qrType === 'geo') {
            const gpsBtn = document.getElementById('btn-gps-lookup');
            if (gpsBtn) {
                gpsBtn.addEventListener('click', () => {
                    triggerHaptic('medium');
                    if (!navigator.geolocation) {
                        showToast("Geolocation is not supported by your browser", "error");
                        return;
                    }
                    
                    gpsBtn.innerText = "⏳ Fetching coordinates...";
                    navigator.geolocation.getCurrentPosition(
                        (position) => {
                            const lat = position.coords.latitude.toFixed(6);
                            const lng = position.coords.longitude.toFixed(6);
                            
                            const latInput = document.getElementById('geo-lat');
                            const lngInput = document.getElementById('geo-lng');
                            if (latInput) latInput.value = lat;
                            if (lngInput) lngInput.value = lng;
                            
                            gpsBtn.innerHTML = "📍 Get Current GPS Location";
                            showToast("Coordinates fetched successfully!", "success");
                        },
                        (error) => {
                            gpsBtn.innerHTML = "📍 Get Current GPS Location";
                            showToast(`Failed to fetch: ${error.message}`, "error");
                        },
                        { enableHighAccuracy: true, timeout: 10000 }
                    );
                });
            }
        }
    };

    // Render initial inputs
    renderDynamicInputs();

    // Tab switcher listeners
    typeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            typeTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            qrType = tab.dataset.type;
            
            triggerHaptic('light');
            renderDynamicInputs();
        });
    });

    /* ===== CUSTOMIZATION ACCORDION TOGGLE ===== */
    accordionToggle.addEventListener('click', () => {
        accordionToggle.classList.toggle('open');
        accordionBody.classList.toggle('open');
        
        triggerHaptic('light');
        
        if (accordionBody.classList.contains('open')) {
            accordionBody.style.maxHeight = accordionBody.scrollHeight + "px";
        } else {
            accordionBody.style.maxHeight = "0";
        }
    });

    /* ===== LOGO FILE HANDLERS ===== */
    logoFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            logoData = event.target.result;
            logoRemoveBtn.classList.remove('hidden');
            logoSizeControls.classList.remove('hidden');
            
            // Re-adjust accordion height dynamically since height changed
            if (accordionBody.classList.contains('open')) {
                accordionBody.style.maxHeight = accordionBody.scrollHeight + "px";
            }
            
            showToast("Custom logo loaded! 🎨", "success");
        };
        reader.readAsDataURL(file);
    });

    logoRemoveBtn.addEventListener('click', () => {
        logoData = null;
        logoFileInput.value = '';
        logoRemoveBtn.classList.add('hidden');
        logoSizeControls.classList.add('hidden');
        
        // Re-adjust height
        if (accordionBody.classList.contains('open')) {
            accordionBody.style.maxHeight = accordionBody.scrollHeight + "px";
        }
        
        showToast("Logo removed", "info");
    });

    logoSizeSlider.addEventListener('input', (e) => {
        logoSizeValue.innerText = `${e.target.value}px`;
    });

    /* ===== COLOR VALUE HEX LABELS INDICATION ===== */
    const bindColorLabels = (picker, labelSelector) => {
        picker.addEventListener('input', (e) => {
            picker.nextElementSibling.innerText = e.target.value.toUpperCase();
        });
    };
    bindColorLabels(colorDotPrimary);
    bindColorLabels(colorDotSecondary);
    bindColorLabels(colorBg);

    /* ===== HELPER: COMPILATION FORMATS ===== */
    const compileQRData = () => {
        let compiledStr = '';
        
        if (qrType === 'url') {
            compiledStr = document.getElementById('qr-url')?.value.trim() || '';
        } 
        else if (qrType === 'text') {
            compiledStr = document.getElementById('qr-text')?.value.trim() || '';
        } 
        else if (qrType === 'wifi') {
            const ssid = document.getElementById('wifi-ssid')?.value.trim() || '';
            const pass = document.getElementById('wifi-pass')?.value || '';
            const enc = document.getElementById('wifi-enc')?.value || 'WPA';
            compiledStr = `WIFI:S:${ssid};T:${enc};P:${pass};;`;
        } 
        else if (qrType === 'email') {
            const to = document.getElementById('email-to')?.value.trim() || '';
            const sub = document.getElementById('email-subject')?.value.trim() || '';
            const bodyTxt = document.getElementById('email-body')?.value.trim() || '';
            compiledStr = `mailto:${to}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(bodyTxt)}`;
        } 
        else if (qrType === 'phone') {
            const tel = document.getElementById('phone-number')?.value.trim() || '';
            compiledStr = `tel:${tel}`;
        } 
        else if (qrType === 'sms') {
            const tel = document.getElementById('sms-number')?.value.trim() || '';
            const msg = document.getElementById('sms-message')?.value.trim() || '';
            compiledStr = `SMTO:${tel}:${msg}`;
        } 
        else if (qrType === 'whatsapp') {
            const num = document.getElementById('wa-number')?.value.trim() || '';
            const msg = document.getElementById('wa-message')?.value.trim() || '';
            const sanitizedNum = num.replace(/[^0-9]/g, '');
            compiledStr = `https://wa.me/${sanitizedNum}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;
        } 
        else if (qrType === 'vcard') {
            const fname = document.getElementById('vc-fname')?.value.trim() || '';
            const lname = document.getElementById('vc-lname')?.value.trim() || '';
            const tel = document.getElementById('vc-phone')?.value.trim() || '';
            const email = document.getElementById('vc-email')?.value.trim() || '';
            const company = document.getElementById('vc-company')?.value.trim() || '';
            const title = document.getElementById('vc-title')?.value.trim() || '';
            const url = document.getElementById('vc-url')?.value.trim() || '';
            
            compiledStr = `BEGIN:VCARD\nVERSION:3.0\nN:${lname};${fname};;;\nFN:${fname} ${lname}\nORG:${company}\nTITLE:${title}\nTEL;TYPE=CELL:${tel}\nEMAIL;TYPE=PREF,INTERNET:${email}\nURL:${url}\nEND:VCARD`;
        } 
        else if (qrType === 'geo') {
            const lat = document.getElementById('geo-lat')?.value.trim() || '0';
            const lng = document.getElementById('geo-lng')?.value.trim() || '0';
            compiledStr = `geo:${lat},${lng}`;
        } 
        else if (qrType === 'event') {
            const title = document.getElementById('ev-title')?.value.trim() || '';
            const start = document.getElementById('ev-start')?.value || '';
            const end = document.getElementById('ev-end')?.value || '';
            const location = document.getElementById('ev-location')?.value.trim() || '';
            const desc = document.getElementById('ev-desc')?.value.trim() || '';
            
            const formatDate = (dt) => dt.replace(/[-:]/g, '') + '00';
            
            compiledStr = `BEGIN:VEVENT\nSUMMARY:${title}\nDTSTART:${formatDate(start)}\nDTEND:${formatDate(end)}\nLOCATION:${location}\nDESCRIPTION:${desc}\nEND:VEVENT`;
        }
        
        return compiledStr;
    };

    /* ===== QR CODE GENERATION TRIGGER ===== */
    const generateQR = () => {
        const rawData = compileQRData();
        
        if (!rawData) {
            showToast("Please fill in the required fields first!", "error");
            return;
        }

        btnGenerate.classList.add('btn-spinning');
        btnGenerate.innerText = "⏳ Rendering QR...";

        const dotC1 = colorDotPrimary.value;
        const dotC2 = colorDotSecondary.value;
        const bgC = colorBg.value;
        const rotationVal = parseInt(gradientRotation.value);
        
        const logoMargin = parseInt(logoSizeSlider.value);

        setTimeout(() => {
            const dotsOpts = {
                color: dotC1,
                type: selectDotStyle.value
            };

            if (dotC1 !== dotC2) {
                dotsOpts.gradient = {
                    type: 'linear',
                    rotation: rotationVal * (Math.PI / 180),
                    colorStops: [{ offset: 0, color: dotC1 }, { offset: 1, color: dotC2 }]
                };
            } else {
                dotsOpts.gradient = null;
            }

            qrStylingEngine.update({
                data: rawData,
                image: logoData,
                dotsOptions: dotsOpts,
                backgroundOptions: { color: bgC },
                imageOptions: { margin: logoMargin, imageSize: 0.4 },
                cornersSquareOptions: { type: selectCornerSquare.value, color: dotC1 },
                cornersDotOptions: { type: selectCornerDot.value, color: dotC2 },
                qrOptions: { errorCorrectionLevel: selectErrorCorrection.value }
            });

            btnGenerate.classList.remove('btn-spinning');
            btnGenerate.innerHTML = `<span>⚡ Generate Premium QR</span>`;
            
            showToast("QR Code generated! ✨", "success");
            saveToHistory(rawData, qrType);
        }, 600);
    };

    btnGenerate.addEventListener('click', generateQR);

    /* ===== PERSISTENT LOCAL STORAGE HISTORY LOGS ===== */
    const renderHistory = () => {
        if (historyList.length === 0) {
            historyContainer.innerHTML = `
                <div class="empty-history">
                    <svg class="empty-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <p>No history available.</p>
                    <span>Generated items are saved locally in your browser.</span>
                </div>`;
            return;
        }

        const svgIcons = {
            url: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
            text: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
            wifi: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20" stroke-width="3"/></svg>`,
            email: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
            phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.62 3.41 2 2 0 0 1 3.6 1.23h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.8a16 16 0 0 0 6 6l.92-.92a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
            sms: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
            whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
            vcard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
            geo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
            event: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`
        };

        historyContainer.innerHTML = historyList.map((item, idx) => {
            // Trim preview string
            let displayPreview = item.data;
            if (item.data.startsWith('BEGIN:VCARD')) {
                const fnMatch = item.data.match(/FN:(.*)/);
                displayPreview = fnMatch ? `vCard: ${fnMatch[1]}` : 'vCard Contact';
            } else if (item.data.startsWith('BEGIN:VEVENT')) {
                const titleMatch = item.data.match(/SUMMARY:(.*)/);
                displayPreview = titleMatch ? `Event: ${titleMatch[1]}` : 'Calendar Event';
            } else if (item.data.startsWith('WIFI:')) {
                const ssidMatch = item.data.match(/S:([^;]+)/);
                displayPreview = ssidMatch ? `WiFi SSID: ${ssidMatch[1]}` : 'WiFi Network';
            }

            return `
                <div class="history-item" data-index="${idx}">
                    <div class="hist-left">
                        <div class="hist-ico">${svgIcons[item.type] || ''}</div>
                        <div class="hist-details">
                            <span class="hist-type">${item.type}</span>
                            <span class="hist-preview">${displayPreview}</span>
                        </div>
                    </div>
                    <button type="button" class="hist-delete-btn" data-index="${idx}" aria-label="Delete history item">
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>`;
        }).join('');

        // Attach listeners to items
        document.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', (e) => {
                // If delete button was clicked, don't trigger reload
                if (e.target.classList.contains('hist-delete-btn')) return;
                
                const idx = parseInt(item.dataset.index);
                reloadFromHistory(historyList[idx]);
            });
        });

        // Attach delete listeners
        document.querySelectorAll('.hist-delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.dataset.index);
                deleteHistoryItem(idx);
            });
        });
    };

    const saveToHistory = (data, type) => {
        // Prevent duplication
        historyList = historyList.filter(item => item.data !== data);
        
        historyList.unshift({ data, type, timestamp: Date.now() });
        
        // Cap at 15 items
        if (historyList.length > 15) historyList.pop();
        
        localStorage.setItem('qr_gen_pro_history', JSON.stringify(historyList));
        renderHistory();
    };

    const deleteHistoryItem = (idx) => {
        triggerHaptic('light');
        historyList.splice(idx, 1);
        localStorage.setItem('qr_gen_pro_history', JSON.stringify(historyList));
        renderHistory();
        showToast("History item deleted", "info");
    };

    const reloadFromHistory = (item) => {
        triggerHaptic('medium');
        qrType = item.type;
        
        // Activate correct tab UI
        typeTabs.forEach(tab => {
            if (tab.dataset.type === qrType) {
                tab.classList.add('active');
            } else {
                tab.classList.remove('active');
            }
        });

        // Re-render template inputs
        renderDynamicInputs();
        
        // Repopulate depending on structure
        setTimeout(() => {
            if (qrType === 'url') {
                const el = document.getElementById('qr-url');
                if (el) el.value = item.data;
            } 
            else if (qrType === 'text') {
                const el = document.getElementById('qr-text');
                if (el) el.value = item.data;
            } 
            else if (qrType === 'wifi') {
                const ssidMatch = item.data.match(/S:([^;]+)/);
                const passMatch = item.data.match(/P:([^;]+)/);
                const encMatch = item.data.match(/T:([^;]+)/);
                if (ssidMatch) document.getElementById('wifi-ssid').value = ssidMatch[1];
                if (passMatch) document.getElementById('wifi-pass').value = passMatch[1];
                if (encMatch) document.getElementById('wifi-enc').value = encMatch[1];
            } 
            else if (qrType === 'email') {
                const toMatch = item.data.match(/mailto:([^?]+)/);
                const subMatch = item.data.match(/subject=([^&]+)/);
                const bodyMatch = item.data.match(/body=(.+)/);
                if (toMatch) document.getElementById('email-to').value = toMatch[1];
                if (subMatch) document.getElementById('email-subject').value = decodeURIComponent(subMatch[1]);
                if (bodyMatch) document.getElementById('email-body').value = decodeURIComponent(bodyMatch[1]);
            } 
            else if (qrType === 'phone') {
                const phoneMatch = item.data.match(/tel:(.+)/);
                if (phoneMatch) document.getElementById('phone-number').value = phoneMatch[1];
            } 
            else if (qrType === 'sms') {
                const split = item.data.split(':');
                if (split[1]) document.getElementById('sms-number').value = split[1];
                if (split[2]) document.getElementById('sms-message').value = split[2];
            } 
            else if (qrType === 'whatsapp') {
                const match = item.data.match(/wa.me\/([^?]+)/);
                const textMatch = item.data.match(/\?text=(.+)/);
                if (match) document.getElementById('wa-number').value = match[1];
                if (textMatch) document.getElementById('wa-message').value = decodeURIComponent(textMatch[1]);
            } 
            else if (qrType === 'vcard') {
                const lines = item.data.split('\n');
                lines.forEach(line => {
                    if (line.startsWith('N:')) {
                        const parts = line.substring(2).split(';');
                        document.getElementById('vc-lname').value = parts[0] || '';
                        document.getElementById('vc-fname').value = parts[1] || '';
                    } else if (line.startsWith('TEL;')) {
                        const parts = line.split(':');
                        document.getElementById('vc-phone').value = parts[1] || '';
                    } else if (line.startsWith('EMAIL;')) {
                        const parts = line.split(':');
                        document.getElementById('vc-email').value = parts[1] || '';
                    } else if (line.startsWith('ORG:')) {
                        document.getElementById('vc-company').value = line.substring(4);
                    } else if (line.startsWith('TITLE:')) {
                        document.getElementById('vc-title').value = line.substring(6);
                    } else if (line.startsWith('URL:')) {
                        document.getElementById('vc-url').value = line.substring(4);
                    }
                });
            } 
            else if (qrType === 'geo') {
                const coordsMatch = item.data.match(/geo:([^,]+),(.+)/);
                if (coordsMatch) {
                    document.getElementById('geo-lat').value = coordsMatch[1];
                    document.getElementById('geo-lng').value = coordsMatch[2];
                }
            } 
            else if (qrType === 'event') {
                const lines = item.data.split('\n');
                lines.forEach(line => {
                    if (line.startsWith('SUMMARY:')) {
                        document.getElementById('ev-title').value = line.substring(8);
                    } else if (line.startsWith('LOCATION:')) {
                        document.getElementById('ev-location').value = line.substring(9);
                    } else if (line.startsWith('DESCRIPTION:')) {
                        document.getElementById('ev-desc').value = line.substring(12);
                    } else if (line.startsWith('DTSTART:')) {
                        const val = line.substring(8);
                        const formatted = `${val.substring(0, 4)}-${val.substring(4, 6)}-${val.substring(6, 8)}T${val.substring(9, 11)}:${val.substring(11, 13)}`;
                        document.getElementById('ev-start').value = formatted;
                    } else if (line.startsWith('DTEND:')) {
                        const val = line.substring(6);
                        const formatted = `${val.substring(0, 4)}-${val.substring(4, 6)}-${val.substring(6, 8)}T${val.substring(9, 11)}:${val.substring(11, 13)}`;
                        document.getElementById('ev-end').value = formatted;
                    }
                });
            }

            // Finally, auto generate to match
            generateQR();
        }, 100);
    };

    btnClearHistory.addEventListener('click', () => {
        triggerHaptic('medium');
        historyList = [];
        localStorage.removeItem('qr_gen_pro_history');
        renderHistory();
        showToast("History cleared successfully", "info");
    });

    // Render history initially
    renderHistory();

    /* ===== SAVE AND DOWNLOAD EXPORTS ===== */
    exportBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            triggerHaptic('light');
            const format = btn.dataset.format;
            qrStylingEngine.download({
                name: `qr-gen-pro-${Date.now()}`,
                extension: format
            }).then(() => {
                showToast(`Downloaded as ${format.toUpperCase()}! 📥`, "success");
            }).catch(err => {
                showToast("Failed to download file.", "error");
            });
        });
    });

    /* ===== COPY TO CLIPBOARD API ===== */
    btnCopy.addEventListener('click', () => {
        triggerHaptic('light');
        const canvas = qrOutputContainer.querySelector('canvas');
        if (!canvas) {
            showToast("Please generate a QR code first!", "error");
            return;
        }

        try {
            canvas.toBlob((blob) => {
                if (!blob) {
                    showToast("Failed to copy image blob", "error");
                    return;
                }
                const item = new ClipboardItem({ "image/png": blob });
                navigator.clipboard.write([item]).then(() => {
                    showToast("QR Image copied to clipboard! 📋", "success");
                }).catch(err => {
                    showToast("Clipboard copy failed.", "error");
                });
            }, 'image/png');
        } catch (e) {
            showToast("Failed to copy image.", "error");
        }
    });

    /* ===== WEB SHARE API ===== */
    btnShare.addEventListener('click', () => {
        triggerHaptic('light');
        const rawData = compileQRData();
        
        if (!rawData) {
            showToast("Please input some QR content first!", "error");
            return;
        }

        if (navigator.share) {
            navigator.share({
                title: 'QR Code Shared Content',
                text: `Scan or load this QR Code data:\n${rawData}`,
                url: window.location.href
            }).then(() => {
                showToast("Shared successfully! ↗", "success");
            }).catch((err) => {
                if (err.name !== 'AbortError') showToast("Sharing failed.", "error");
            });
        } else {
            // Fallback: Copy link
            navigator.clipboard.writeText(rawData).then(() => {
                showToast("Raw text copied to clipboard! 🔗", "success");
            }).catch(() => {
                showToast("Failed to copy shared link.", "error");
            });
        }
    });

    /* ===== THEME SWITCHING (DARK/LIGHT) ===== */
    themeToggle.addEventListener('click', () => {
        triggerHaptic('light');
        body.classList.toggle('light-mode');
        
        const isLight = body.classList.contains('light-mode');
        localStorage.setItem('qr_gen_theme', isLight ? 'light' : 'dark');
        
        // Update SVG icon path smoothly
        const path = themeToggle.querySelector('.sun-icon-path');
        if (path) {
            path.setAttribute('d', isLight 
                ? "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" // Moon path
                : "M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z" // Sun path
            );
        }
        showToast(`Switched to ${isLight ? 'Light' : 'Dark'} Mode!`, "success");
        
        // Refresh QR styling background default if it hasn't been overridden manually
        if (colorBg.value === '#ffffff' && !isLight) {
            // keep it white
        }
    });

    /* ===== LOGIN MODAL & SYNC LOGIC ===== */
    const loginModal = document.getElementById('login-modal');
    const loginTrigger = document.getElementById('history-login-trigger');
    const navLoginBtn = document.getElementById('nav-login-btn');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const mockLoginForm = document.getElementById('mock-login-form');
    const authSwitch = document.getElementById('auth-switch');
    const syncBanner = document.getElementById('login-sync-banner');

    let authMode = 'login'; // 'login' or 'signup'
    let loggedInEmail = null;

    // Open Modal
    const openLoginModal = (e) => {
        if (e) e.preventDefault();
        triggerHaptic('medium');
        
        const authView = document.getElementById('modal-auth-view');
        const accountView = document.getElementById('modal-account-view');
        
        if (loggedInEmail) {
            if (authView) authView.classList.add('hidden');
            if (accountView) {
                accountView.classList.remove('hidden');
                
                const avatarChar = document.getElementById('profile-avatar-char');
                const profileEmailEl = document.getElementById('profile-email');
                const backupCountEl = document.getElementById('stat-count-backup');
                
                const username = loggedInEmail.split('@')[0];
                if (avatarChar) avatarChar.innerText = username.charAt(0).toUpperCase();
                if (profileEmailEl) profileEmailEl.innerText = loggedInEmail;
                if (backupCountEl) backupCountEl.innerText = historyList.length;
            }
        } else {
            if (accountView) accountView.classList.add('hidden');
            if (authView) authView.classList.remove('hidden');
        }
        
        loginModal.classList.add('open');
    };

    if (loginTrigger && loginModal) {
        loginTrigger.addEventListener('click', openLoginModal);
    }
    if (navLoginBtn && loginModal) {
        navLoginBtn.addEventListener('click', openLoginModal);
    }

    // Dynamic delegation for dynamic banner triggers
    document.addEventListener('click', (e) => {
        if (e.target && e.target.id === 'history-login-trigger') {
            openLoginModal(e);
        }
    });

    // Close Modal
    const closeModal = () => {
        if (loginModal) {
            loginModal.classList.remove('open');
        }
    };
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
    if (loginModal) {
        loginModal.addEventListener('click', (e) => {
            if (e.target === loginModal) closeModal();
        });
    }

    // Switch between Sign In and Sign Up modes
    if (authSwitch) {
        authSwitch.addEventListener('click', (e) => {
            e.preventDefault();
            triggerHaptic('light');
            
            const modalTitle = loginModal.querySelector('.modal-title');
            const modalDesc = loginModal.querySelector('.modal-desc');
            const submitBtnText = document.getElementById('btn-modal-submit').querySelector('span');
            const authPrompt = document.getElementById('auth-footer-prompt');
            
            if (authMode === 'login') {
                authMode = 'signup';
                modalTitle.innerText = "Create Account";
                modalDesc.innerText = "Register a new profile to sync your generated QR codes across all web devices securely.";
                submitBtnText.innerText = "Create Account & Sync";
                authSwitch.innerText = "Sign in";
                if (authPrompt) authPrompt.innerText = "Already have an account?";
            } else {
                authMode = 'login';
                modalTitle.innerText = "Sync History";
                modalDesc.innerText = "Sign in to save your generated QR codes securely to the cloud and access them anywhere.";
                submitBtnText.innerText = "Sign In & Sync";
                authSwitch.innerText = "Sign up";
                if (authPrompt) authPrompt.innerText = "Don't have an account?";
            }
        });
    }

    // Handle Mock Login Submission
    if (mockLoginForm) {
        mockLoginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            triggerHaptic('heavy');
            
            const submitBtn = document.getElementById('btn-modal-submit');
            const emailInput = document.getElementById('login-email');
            const passwordInput = document.getElementById('login-pass');
            
            const userEmail = emailInput.value.trim();
            
            // Set Loading state on submit button
            submitBtn.classList.add('btn-spinning');
            submitBtn.querySelector('span').innerText = authMode === 'login' ? "⏳ Signing In..." : "⏳ Creating Account...";
            
            setTimeout(() => {
                submitBtn.classList.remove('btn-spinning');
                submitBtn.querySelector('span').innerText = authMode === 'login' ? "Sign In & Sync" : "Create Account & Sync";
                
                // Save credentials
                loggedInEmail = userEmail;
                
                // Clear inputs
                emailInput.value = '';
                passwordInput.value = '';
                
                // Close modal
                closeModal();
                
                // Update History Sync Banner to show logged-in state!
                if (syncBanner) {
                    syncBanner.style.background = "rgba(16, 185, 129, 0.05)";
                    syncBanner.style.borderColor = "rgba(16, 185, 129, 0.25)";
                    syncBanner.innerHTML = `<span>🟢 Synced as <strong>${userEmail}</strong> &mdash; Cloud Backup Active</span>`;
                }
                
                if (navLoginBtn) {
                    const userNameStr = userEmail.split('@')[0];
                    navLoginBtn.querySelector('span').innerText = userNameStr.charAt(0).toUpperCase() + userNameStr.slice(1);
                    navLoginBtn.style.borderColor = "rgba(16, 185, 129, 0.35)";
                }
                
                showToast(authMode === 'login' ? "Logged in & History synced! ☁️" : "Account registered & History synced! ☁️", "success");
            }, 1500);
        });
    }

    // Handle Logout Action
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            triggerHaptic('heavy');
            loggedInEmail = null;
            
            // Revert sync banner
            if (syncBanner) {
                syncBanner.style.background = "";
                syncBanner.style.borderColor = "";
                syncBanner.innerHTML = `<span>💡 History saved locally. <a href="#" id="history-login-trigger" class="banner-link">Login</a> to sync across devices!</span>`;
            }
            
            // Revert navbar login button text
            if (navLoginBtn) {
                navLoginBtn.innerHTML = `
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 6px;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    <span>Login</span>`;
                navLoginBtn.style.borderColor = "";
            }
            
            closeModal();
            showToast("Logged out successfully! Sync deactivated.", "info");
        });
    }
});
