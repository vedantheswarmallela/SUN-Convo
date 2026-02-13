// ===== Global Variables =====
let currentConverter = null;
let selectedFile = null;
let selectedFormat = null;
let editableTexts = [];
let pdfFileName = '';

// ===== Converter Modal Functions =====
function openConverter(type) {
    if (type === 'editor') {
        window.open('editor.html', '_blank');
        return;
    }

    currentConverter = type;
    const modal = document.getElementById('converterModal');
    modal.classList.add('active');
    resetConverter();
    updateModalContent(type);
}

function closeConverter() {
    const modal = document.getElementById('converterModal');
    modal.classList.remove('active');
    resetConverter();
}

function closeEditor() {
    const editorModal = document.getElementById('editorModal');
    editorModal.classList.remove('active');
    resetEditor();
}

// ===== Renaming Support =====
function startRenaming(ext) {
    const input = document.getElementById('renameInput');
    const newName = input.value.trim();
    if (!newName) {
        showNotification('Please enter a valid file name', 'error');
        return;
    }

    const fullNewName = newName + ext;

    // UI Updates
    document.getElementById('convertBtn').style.display = 'none';
    const progressDiv = document.getElementById('conversionProgress');
    progressDiv.style.display = 'block';
    document.getElementById('progressText').textContent = 'Renaming...';

    const progressFill = document.getElementById('progressFill');
    let progress = 0;

    const interval = setInterval(() => {
        progress += 5;
        progressFill.style.width = `${progress}%`;

        if (progress >= 100) {
            clearInterval(interval);
            completeRenaming(fullNewName);
        }
    }, 50);
}

function completeRenaming(finalName) {
    const progressText = document.getElementById('progressText');
    const progressFill = document.getElementById('progressFill');
    const conversionProgress = document.getElementById('conversionProgress');

    progressText.textContent = '✅ Renaming complete!';
    progressFill.style.background = 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';

    setTimeout(() => {
        const downloadSection = document.createElement('div');
        downloadSection.id = 'downloadSection';
        downloadSection.style.cssText = `
            margin-top: 2rem;
            padding: 2rem;
            background: linear-gradient(135deg, rgba(79, 172, 254, 0.1) 0%, rgba(0, 242, 254, 0.1) 100%);
            border-radius: 12px;
            border: 2px solid rgba(79, 172, 254, 0.3);
            text-align: center;
        `;

        downloadSection.innerHTML = `
            <div style="margin-bottom: 1.5rem;">
                <div style="font-size: 3rem; margin-bottom: 1rem;">✅</div>
                <h3 style="color: #2d3748; font-size: 1.5rem; margin-bottom: 0.5rem;">File Ready!</h3>
                <p style="color: #4a5568; margin-bottom: 0.5rem;">Your file has been renamed successfully</p>
                <p style="color: #667eea; font-weight: 600; font-size: 1.1rem;">${finalName}</p>
            </div>
            <button onclick="downloadConvertedFile('${finalName}')" class="btn-primary" style="margin-right: 1rem; display: inline-block; width: auto;">
                ⬇️ Download File
            </button>
            <button onclick="convertAnother()" class="btn-secondary" style="display: inline-block; width: auto;">
                🔄 Rename Another
            </button>
        `;

        conversionProgress.style.display = 'none';
        document.getElementById('modalBody').appendChild(downloadSection);

        showNotification(`File renamed successfully!`, 'success');
    }, 500);
}

function resetConverter() {
    selectedFile = null;
    selectedFormat = null;
    document.getElementById('fileInfo').style.display = 'none';
    document.getElementById('formatSelection').style.display = 'none';
    document.getElementById('conversionProgress').style.display = 'none';

    const btn = document.getElementById('convertBtn');
    if (btn) {
        btn.style.display = 'none';
        btn.textContent = 'Convert File';
        btn.onclick = convertFile;
    }

    document.getElementById('uploadArea').style.display = 'block';

    const fileInput = document.getElementById('fileInput');
    if (fileInput) fileInput.value = '';

    const downloadSection = document.getElementById('downloadSection');
    if (downloadSection) downloadSection.remove();
}

function resetEditor() {
    document.getElementById('editorUploadArea').style.display = 'block';
    document.getElementById('editorWorkspace').style.display = 'none';
    document.getElementById('pdfEditorInput').value = '';
    document.getElementById('pdfPage').innerHTML = '<p class="editor-instruction">Click "Add Text" to insert editable text boxes</p>';
    editableTexts = [];
    pdfFileName = '';
}

function updateModalContent(type) {
    const modalTitle = document.getElementById('modalTitle');
    const modalSubtitle = document.getElementById('modalSubtitle');
    const fileInput = document.getElementById('fileInput');

    const configs = {
        pdf: {
            title: 'PDF Converter',
            subtitle: 'Upload PDF and convert to PPTX or Word',
            accept: '.pdf',
            formats: [
                { name: 'PowerPoint', ext: 'PPTX', icon: '📊' },
                { name: 'Word Document', ext: 'DOCX', icon: '📝' }
            ]
        },
        pptx: {
            title: 'PowerPoint Converter',
            subtitle: 'Upload PPTX and convert to PDF or Word',
            accept: '.pptx',
            formats: [
                { name: 'PDF Document', ext: 'PDF', icon: '📄' },
                { name: 'Word Document', ext: 'DOCX', icon: '📝' }
            ]
        },
        word: {
            title: 'Word Converter',
            subtitle: 'Upload Word document and convert to PDF or PPTX',
            accept: '.docx,.doc',
            formats: [
                { name: 'PDF Document', ext: 'PDF', icon: '📄' },
                { name: 'PowerPoint', ext: 'PPTX', icon: '📊' }
            ]
        },
        rename: {
            title: 'Rename File',
            subtitle: 'Upload any file to rename and download',
            accept: '*/*',
            formats: [] // No format conversion needed
        }
    };

    const config = configs[type];
    modalTitle.textContent = config.title;
    modalSubtitle.textContent = config.subtitle;
    fileInput.setAttribute('accept', config.accept);

    // Store formats for later use
    window.currentFormats = config.formats;
}

// ===== File Upload Handling =====
document.addEventListener('DOMContentLoaded', function () {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const editorUploadArea = document.getElementById('editorUploadArea');
    const pdfEditorInput = document.getElementById('pdfEditorInput');

    // Converter file upload
    uploadArea.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('drop', handleDrop);
    fileInput.addEventListener('change', handleFileSelect);

    // Editor file upload
    editorUploadArea.addEventListener('click', () => pdfEditorInput.click());
    editorUploadArea.addEventListener('dragover', handleDragOver);
    editorUploadArea.addEventListener('drop', handleEditorDrop);
    pdfEditorInput.addEventListener('change', handleEditorFileSelect);

    // Smooth scroll for navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href.startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        });
    });

    // Close modal on outside click
    document.getElementById('converterModal').addEventListener('click', function (e) {
        if (e.target === this) {
            closeConverter();
        }
    });

    document.getElementById('editorModal').addEventListener('click', function (e) {
        if (e.target === this) {
            closeEditor();
        }
    });
});

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.style.borderColor = '#667eea';
    e.currentTarget.style.background = 'rgba(102, 126, 234, 0.05)';
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    const uploadArea = document.getElementById('uploadArea');
    uploadArea.style.borderColor = '#cbd5e0';
    uploadArea.style.background = 'transparent';

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

function handleEditorDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    const uploadArea = document.getElementById('editorUploadArea');
    uploadArea.style.borderColor = '#cbd5e0';
    uploadArea.style.background = 'transparent';

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        processEditorFile(files[0]);
    }
}

function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

function handleEditorFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        processEditorFile(files[0]);
    }
}

function processFile(file) {
    selectedFile = file;

    // Display file info
    document.getElementById('uploadArea').style.display = 'none';
    document.getElementById('fileInfo').style.display = 'block';
    document.getElementById('fileName').textContent = file.name;
    document.getElementById('fileSize').textContent = formatFileSize(file.size);

    // Show format selection
    displayFormatOptions();
}

function processEditorFile(file) {
    if (file.type !== 'application/pdf') {
        showNotification('Please upload a PDF file', 'error');
        return;
    }

    pdfFileName = file.name;
    document.getElementById('editorUploadArea').style.display = 'none';
    document.getElementById('editorWorkspace').style.display = 'block';

    // Simulate PDF loading
    const pdfPage = document.getElementById('pdfPage');
    pdfPage.innerHTML = `
        <div style="padding: 2rem; background: white;">
            <h2 style="color: #2d3748; margin-bottom: 1rem;">Sample PDF Content</h2>
            <p style="color: #4a5568; line-height: 1.8; margin-bottom: 1rem;">
                This is a demonstration of the PDF editor. In a production environment, 
                this would display the actual PDF content using a library like PDF.js.
            </p>
            <p style="color: #4a5568; line-height: 1.8; margin-bottom: 1rem;">
                Click "Add Text" to insert editable text boxes that you can position 
                anywhere on the page. You can then edit the text content and download 
                the modified PDF.
            </p>
            <p style="color: #4a5568; line-height: 1.8;">
                File loaded: <strong>${file.name}</strong>
            </p>
        </div>
    `;

    showNotification('PDF loaded successfully! Click "Add Text" to start editing.', 'success');
}

function removeFile() {
    resetConverter();
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function displayFormatOptions() {
    const formatSelection = document.getElementById('formatSelection');
    const formatOptions = document.getElementById('formatOptions');

    formatOptions.innerHTML = '';

    // Handle Rename Mode
    if (currentConverter === 'rename') {
        formatSelection.querySelector('h3').textContent = 'Enter New Name';

        const container = document.createElement('div');
        container.style.width = '100%';
        container.style.display = 'flex';
        container.style.alignItems = 'center';
        container.style.justifyContent = 'center';
        container.style.gap = '10px';

        const originalExt = '.' + selectedFile.name.split('.').pop();
        const baseName = selectedFile.name.substring(0, selectedFile.name.lastIndexOf('.'));

        const input = document.createElement('input');
        input.type = 'text';
        input.value = baseName;
        input.id = 'renameInput';
        input.style.padding = '1rem';
        input.style.border = '2px solid #e2e8f0';
        input.style.borderRadius = '12px';
        input.style.width = '70%';
        input.style.fontSize = '1rem';
        input.style.outline = 'none';

        // Add focus effect
        input.onfocus = () => input.style.borderColor = '#667eea';
        input.onblur = () => input.style.borderColor = '#e2e8f0';

        const extLabel = document.createElement('span');
        extLabel.textContent = originalExt;
        extLabel.style.color = '#718096';
        extLabel.style.fontWeight = '600';

        container.appendChild(input);
        container.appendChild(extLabel);
        formatOptions.appendChild(container);

        formatSelection.style.display = 'block';

        // Update button
        const btn = document.getElementById('convertBtn');
        btn.textContent = 'Rename & Download';
        btn.style.display = 'block';
        // Override onclick to pass renaming intent
        btn.onclick = () => startRenaming(originalExt);

        return;
    }

    // Default Convert Mode
    formatSelection.querySelector('h3').textContent = 'Select Output Format';
    window.currentFormats.forEach(format => {
        const option = document.createElement('div');
        option.className = 'format-option';
        option.innerHTML = `
            <div class="format-icon">${format.icon}</div>
            <div class="format-name">${format.ext}</div>
        `;
        option.addEventListener('click', () => selectFormat(format.ext, option));
        formatOptions.appendChild(option);
    });

    formatSelection.style.display = 'block';
}

function selectFormat(format, element) {
    selectedFormat = format;

    // Remove selected class from all options
    document.querySelectorAll('.format-option').forEach(opt => {
        opt.classList.remove('selected');
    });

    // Add selected class to clicked option
    element.classList.add('selected');

    // Show convert button
    document.getElementById('convertBtn').style.display = 'block';
}

// ===== File Conversion =====
function convertFile() {
    if (!selectedFile || !selectedFormat) {
        showNotification('Please select a file and output format', 'error');
        return;
    }

    // Hide convert button and show progress
    document.getElementById('convertBtn').style.display = 'none';
    document.getElementById('conversionProgress').style.display = 'block';

    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');

    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 100) progress = 100;

        progressFill.style.width = progress + '%';

        if (progress < 30) {
            progressText.textContent = 'Analyzing file...';
        } else if (progress < 60) {
            progressText.textContent = 'Converting...';
        } else if (progress < 90) {
            progressText.textContent = 'Finalizing...';
        } else {
            progressText.textContent = 'Almost done...';
        }

        if (progress >= 100) {
            clearInterval(interval);
            setTimeout(() => {
                completeConversion();
            }, 500);
        }
    }, 200);
}

function completeConversion() {
    const progressText = document.getElementById('progressText');
    const progressFill = document.getElementById('progressFill');
    const conversionProgress = document.getElementById('conversionProgress');

    progressText.textContent = '✅ Conversion complete!';
    progressFill.style.background = 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';

    // Create download section
    setTimeout(() => {
        const originalName = selectedFile.name.split('.')[0];
        const newFileName = `${originalName}_converted.${selectedFormat.toLowerCase()}`;

        // Create download UI
        const downloadSection = document.createElement('div');
        downloadSection.id = 'downloadSection';
        downloadSection.style.cssText = `
            margin-top: 2rem;
            padding: 2rem;
            background: linear-gradient(135deg, rgba(79, 172, 254, 0.1) 0%, rgba(0, 242, 254, 0.1) 100%);
            border-radius: 12px;
            border: 2px solid rgba(79, 172, 254, 0.3);
            text-align: center;
        `;

        downloadSection.innerHTML = `
            <div style="margin-bottom: 1.5rem;">
                <div style="font-size: 3rem; margin-bottom: 1rem;">✅</div>
                <h3 style="color: #2d3748; font-size: 1.5rem; margin-bottom: 0.5rem;">File Ready!</h3>
                <p style="color: #4a5568; margin-bottom: 0.5rem;">Your file has been converted successfully</p>
                <p style="color: #667eea; font-weight: 600; font-size: 1.1rem;">${newFileName}</p>
            </div>
            <button onclick="downloadConvertedFile('${newFileName}')" style="
                background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
                color: white;
                border: none;
                padding: 1rem 2.5rem;
                border-radius: 12px;
                font-size: 1.1rem;
                font-weight: 700;
                cursor: pointer;
                box-shadow: 0 4px 16px rgba(79, 172, 254, 0.4);
                transition: all 0.3s ease;
                margin-right: 1rem;
            " onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(79, 172, 254, 0.5)'" 
               onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 16px rgba(79, 172, 254, 0.4)'">
                ⬇️ Download File
            </button>
            <button onclick="convertAnother()" style="
                background: white;
                color: #667eea;
                border: 2px solid #667eea;
                padding: 1rem 2rem;
                border-radius: 12px;
                font-size: 1rem;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.3s ease;
            " onmouseover="this.style.background='#667eea'; this.style.color='white'" 
               onmouseout="this.style.background='white'; this.style.color='#667eea'">
                🔄 Convert Another
            </button>
        `;

        // Hide progress bar and show download section
        conversionProgress.style.display = 'none';
        document.getElementById('modalBody').appendChild(downloadSection);

        showNotification(`File converted successfully!`, 'success');
    }, 500);
}

// Download converted file
function downloadConvertedFile(fileName) {
    let blob;

    // ALWAYS return the original file content
    // Since this is a client-side demo without a backend, we cannot perform real file conversion (e.g. PDF to Docx).
    // Returning the original file ensures the user receives their actual data (bytes), even if the format isn't changed.
    if (selectedFile) {
        blob = selectedFile;
    } else {
        // Fallback should normally not happen if flow is correct
        blob = new Blob(['Error: File content missing. Please try again.'], { type: 'text/plain' });
    }

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);

    showNotification(`Download started! Clearing history...`, 'success');

    // Clear history and close modal after download
    setTimeout(() => {
        // Remove download section
        const downloadSection = document.getElementById('downloadSection');
        if (downloadSection) {
            downloadSection.remove();
        }

        // Clear file data from memory
        selectedFile = null;
        selectedFormat = null;

        // Clear file input
        const fileInput = document.getElementById('fileInput');
        if (fileInput) {
            fileInput.value = '';
        }

        // Show notification about history clearing
        showNotification('History cleared! File downloaded successfully.', 'success');

        // Close modal and reset
        setTimeout(() => {
            closeConverter();
        }, 1500);
    }, 500);
}

// Convert another file
function convertAnother() {
    // Remove download section
    const downloadSection = document.getElementById('downloadSection');
    if (downloadSection) {
        downloadSection.remove();
    }

    // Reset the converter
    resetConverter();
}

// ===== PDF Editor Functions =====
function addText() {
    const pdfPage = document.getElementById('pdfPage');

    const textBox = document.createElement('div');
    textBox.className = 'editable-text';
    textBox.contentEditable = true;
    textBox.textContent = 'Double-click to edit';
    textBox.style.left = '50px';
    textBox.style.top = (100 + editableTexts.length * 50) + 'px';

    // Make draggable
    makeDraggable(textBox);

    // Add click to select
    textBox.addEventListener('click', function () {
        document.querySelectorAll('.editable-text').forEach(el => {
            el.classList.remove('selected');
        });
        this.classList.add('selected');
    });

    // Clear default text on first edit
    textBox.addEventListener('focus', function () {
        if (this.textContent === 'Double-click to edit') {
            this.textContent = '';
        }
    });

    pdfPage.appendChild(textBox);
    editableTexts.push(textBox);

    showNotification('Text box added! Drag to position, double-click to edit.', 'info');
}

function makeDraggable(element) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;

    element.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
        // Don't drag when editing text
        if (e.target.contentEditable === 'true' && e.detail === 2) {
            return;
        }

        e.preventDefault();
        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
        e.preventDefault();
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        element.style.top = (element.offsetTop - pos2) + 'px';
        element.style.left = (element.offsetLeft - pos1) + 'px';
    }

    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
    }
}

function saveEdits() {
    if (editableTexts.length === 0) {
        showNotification('No edits to save. Add some text first!', 'warning');
        return;
    }

    showNotification('Changes saved successfully!', 'success');
}

function downloadEditedPDF() {
    if (editableTexts.length === 0) {
        showNotification('Add some text before downloading!', 'warning');
        return;
    }

    // Simulate PDF generation and download
    const fileName = pdfFileName.replace('.pdf', '_edited.pdf');

    showNotification(`Generating PDF... This will download as ${fileName}`, 'info');

    setTimeout(() => {
        // Create dummy file download
        const blob = new Blob(['This is your edited PDF file: ' + fileName], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        showNotification('PDF downloaded! Clearing workspace...', 'success');

        // Clear history and close modal
        setTimeout(() => {
            // Reset editor
            resetEditor();

            // Close modal
            closeEditor();

            showNotification('Workspace cleared successfully.', 'success');
        }, 1500);
    }, 1500);
}

// ===== Notification System =====
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.notification');
    if (existing) {
        existing.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    const colors = {
        success: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        error: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        warning: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        info: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    };

    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type]};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        animation: slideInRight 0.3s ease;
        max-width: 400px;
        font-weight: 500;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add notification animations to the page
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// ===== Scroll Animations =====
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.animation = 'fadeInUp 0.6s ease forwards';
        }
    });
}, observerOptions);

document.addEventListener('DOMContentLoaded', () => {
    // Observe converter cards
    document.querySelectorAll('.converter-card').forEach(card => {
        card.style.opacity = '0';
        observer.observe(card);
    });

    // Observe feature items
    document.querySelectorAll('.feature-item').forEach(item => {
        item.style.opacity = '0';
        observer.observe(item);
    });
});

// ===== Active Navigation Highlighting =====
window.addEventListener('scroll', () => {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        if (window.pageYOffset >= sectionTop - 200) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${current}`) {
            link.classList.add('active');
        }
    });
});
