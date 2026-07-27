// ==UserScript==
// @name         Jira Cloud HTML Live Preview (Modal)
// @namespace    https://github.com/dsoencksen/user-scripts/
// @version      1.0
// @description  Rendert HTML-Anhänge in Jira in einem Modal-Overlay
// @match        https://*.atlassian.net/*
// @downloadURL  https://raw.githubusercontent.com/dsoencksen/user-scripts/refs/heads/main/jira_html_preview.user.js
// @updateURL    https://raw.githubusercontent.com/dsoencksen/user-scripts/refs/heads/main/jira_html_preview.user.js
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    function attachPreviewButtons() {
        // Suche nach Media-Cards von HTML-Dateien
        const htmlCards = document.querySelectorAll('[data-test-media-name$=".html"]:not([data-preview-btn-added])');

        htmlCards.forEach(card => {
            card.setAttribute('data-preview-btn-added', 'true');

            const row = card.closest('tr');
            if (!row) return;

            const fileName = card.getAttribute('data-test-media-name');

            // Extrahiere Attachment-ID aus Download-Button
            const downloadBtn = row.querySelector('[data-testid*="issue-attachments-table.ui.custom-download."]');
            if (!downloadBtn) return;

            const testId = downloadBtn.getAttribute('data-testid');
            const attachmentId = testId.split('.').pop();

            if (!attachmentId) return;

            // Button erstellen
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.innerHTML = '👁 Live Rendern';
            btn.style.cssText = `
                margin-left: 10px;
                padding: 3px 8px;
                font-size: 11px;
                font-weight: bold;
                color: #fff;
                background-color: #0052cc;
                border: none;
                border-radius: 3px;
                cursor: pointer;
                vertical-align: middle;
            `;

            const cell = card.closest('td');
            if (cell) cell.appendChild(btn);

            btn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();

                const originalText = btn.innerHTML;
                btn.innerHTML = '⏳ Lädt...';

                const attachmentUrl = `${window.location.origin}/secure/attachment/${attachmentId}/${encodeURIComponent(fileName)}`;

                fetch(attachmentUrl)
                    .then(res => {
                        if (!res.ok) throw new Error('HTTP Error ' + res.status);
                        return res.text();
                    })
                    .then(htmlContent => {
                        btn.innerHTML = originalText;
                        openModal(fileName, htmlContent);
                    })
                    .catch(err => {
                        console.error('HTML Preview Fehler:', err);
                        btn.innerHTML = '⚠️ Fehler';
                        btn.style.backgroundColor = '#de350b';
                        setTimeout(() => {
                            btn.innerHTML = originalText;
                            btn.style.backgroundColor = '#0052cc';
                        }, 3000);
                    });
            };
        });
    }

    // Funktion zum Erstellen des Modals
    function openModal(title, htmlContent) {
        // Dark Backdrop / Overlay
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: rgba(9, 30, 66, 0.6);
            backdrop-filter: blur(2px);
            z-index: 999999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            box-sizing: border-box;
        `;

        // Modal Pop-up Container
        const modal = document.createElement('div');
        modal.style.cssText = `
            background: #ffffff;
            width: 90vw;
            height: 90vh;
            max-width: 1600px;
            border-radius: 8px;
            display: flex;
            flex-direction: column;
            box-shadow: 0 12px 24px -6px rgba(9, 30, 66, 0.25), 0 0 0 1px rgba(9, 30, 66, 0.08);
            overflow: hidden;
        `;

        // Modal Header
        const header = document.createElement('div');
        header.style.cssText = `
            padding: 12px 20px;
            background: #f4f5f7;
            border-bottom: 1px solid #dfe1e6;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        `;

        const titleEl = document.createElement('span');
        titleEl.style.cssText = 'font-weight: 600; color: #172b4d; font-size: 14px;';
        titleEl.innerText = `👁 Live-Vorschau: ${title}`;

        const closeBtn = document.createElement('button');
        closeBtn.innerText = '✕';
        closeBtn.style.cssText = `
            background: none;
            border: none;
            font-size: 18px;
            font-weight: bold;
            color: #6b778c;
            cursor: pointer;
            padding: 0 8px;
            line-height: 1;
        `;
        closeBtn.onmouseover = () => closeBtn.style.color = '#de350b';
        closeBtn.onmouseout = () => closeBtn.style.color = '#6b778c';

        header.appendChild(titleEl);
        header.appendChild(closeBtn);

        // Iframe für das HTML Rendering
        const iframe = document.createElement('iframe');
        iframe.style.cssText = `
            width: 100%;
            height: 100%;
            border: none;
            background: #ffffff;
        `;
        iframe.srcdoc = htmlContent;

        modal.appendChild(header);
        modal.appendChild(iframe);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        // Modal schliessen Logik
        const closeModal = () => {
            document.removeEventListener('keydown', handleKeyDown);
            overlay.remove();
        };

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') closeModal();
        };

        closeBtn.onclick = closeModal;
        overlay.onclick = (e) => {
            if (e.target === overlay) closeModal(); // Schließen bei Klick außerhalb
        };

        document.addEventListener('keydown', handleKeyDown);
    }

    // Intervall für dynamisch geladene Ticket-Inhalte
    setInterval(attachPreviewButtons, 1500);
})();
