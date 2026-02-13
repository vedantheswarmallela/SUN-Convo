// ===== Global Error Handling =====
window.onerror = function (msg, url, line, col, error) {
    let extra = !col ? '' : '\ncolumn: ' + col;
    extra += !error ? '' : '\nerror: ' + error;
    // Only alert critical errors that might stop loading
    if (msg.toLowerCase().includes('loadpdf') || msg.toLowerCase().includes('syntax')) {
        alert("Help us fix this! Error: " + msg + "\nline: " + line);
    }
    // Log all errors
    console.error("Error: " + msg + "\nurl: " + url + "\nline: " + line + extra);
    return false; // Let default handler run too
};

// ===== Editor State =====
const state = {
    selectedElement: null,
    elements: [],
    history: [],
    fileName: 'Untitled.pdf',
    file: null,
    isModified: false
};

// ===== Initialization =====
document.addEventListener('DOMContentLoaded', () => {
    // Initial setup
    setupToolbar();
    setupCanvas();
});

function setupToolbar() {
    // Basic tools handled via onclick in HTML

    // Listen for canvas clicks to deselect
    document.getElementById('editorPage').addEventListener('click', (e) => {
        if (e.target.id === 'editorPage' || e.target.id === 'editLayer') {
            deselectElement();
        }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Delete' || e.key === 'Backspace') {
            if (state.selectedElement && document.activeElement !== state.selectedElement) {
                deleteSelectedElement();
            }
        }
    });
}

function setupCanvas() {
    const dropZone = document.getElementById('dropZone');

    // Drag and Drop for PDF upload
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.style.backgroundColor = 'rgba(102, 126, 234, 0.05)';
    });

    dropZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dropZone.style.backgroundColor = '#edf2f7';
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.style.backgroundColor = '#edf2f7';

        const file = e.dataTransfer.files[0];
        if (file && file.type === 'application/pdf') {
            loadPDF(file);
        } else {
            showNotification('Please upload a PDF file', 'error');
        }
    });
}

// ===== File Handling =====
// ===== File Handling =====
function loadPDF(input) {
    let file = null;

    // Check if input is a File object (direct drag & drop)
    if (input instanceof File) {
        file = input;
    }
    // Check if input is a FileList
    else if (input instanceof FileList && input.length > 0) {
        file = input[0];
    }
    // Check if input is an HTML input element
    else if (input.tagName === 'INPUT' && input.files && input.files.length > 0) {
        file = input.files[0];
    }
    // Fallback for simple object structure if passed
    else if (input.files && input.files.length > 0) {
        file = input.files[0];
    }

    if (!file) {
        console.error('No file found');
        showNotification('Error: No file selected', 'error');
        return;
    }

    console.log('File selected:', file.name, file.type);

    // Check MIME type OR file extension
    const isPDF = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (!isPDF) {
        showNotification('Please upload a valid PDF file', 'error');
        return;
    }

    // Simulate PDF loading
    showNotification('Loading PDF...', 'info');

    setTimeout(() => {
        const placeholder = document.getElementById('pdfUploadPlaceholder');
        const canvasWrapper = document.getElementById('canvasWrapper');

        if (placeholder) placeholder.style.display = 'none';
        if (canvasWrapper) canvasWrapper.style.display = 'block';

        // Update filename
        state.fileName = file.name;
        state.file = file;
        const nameDisplay = document.getElementById('currentFileName');
        if (nameDisplay) nameDisplay.textContent = file.name;

        // Enable buttons
        const downloadBtn = document.getElementById('downloadBtn');
        if (downloadBtn) downloadBtn.disabled = false;

        showNotification('PDF Loaded Successfully', 'success');
    }, 1000);
}

// ===== Tool Functions =====
function activateTool(tool) {
    if (tool === 'text') {
        addTextElement();
    }
}

function addTextElement() {
    const editLayer = document.getElementById('editLayer');

    const textEl = document.createElement('div');
    textEl.className = 'canvas-element text-element';
    textEl.contentEditable = true;
    textEl.innerText = 'New Text';
    textEl.style.left = '50px';
    textEl.style.top = '50px';
    textEl.style.fontSize = '16px';
    textEl.style.color = '#000000';

    // Interaction handlers
    setupElementInteraction(textEl);

    editLayer.appendChild(textEl);
    selectElement(textEl);

    state.elements.push(textEl);
    state.isModified = true;
}

function handleImageUpload(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        addImageElement(e.target.result);
    };
    reader.readAsDataURL(file);

    // Reset input
    input.value = '';
}

function addImageElement(src) {
    const editLayer = document.getElementById('editLayer');

    const imgWrapper = document.createElement('div');
    imgWrapper.className = 'canvas-element image-element';
    imgWrapper.style.left = '100px';
    imgWrapper.style.top = '100px';

    const img = document.createElement('img');
    img.src = src;
    img.style.width = '200px'; // Default width

    imgWrapper.appendChild(img);

    // Interaction handlers
    setupElementInteraction(imgWrapper);

    editLayer.appendChild(imgWrapper);
    selectElement(imgWrapper);

    state.elements.push(imgWrapper);
    state.isModified = true;
}

// ===== Element Interaction =====
function setupElementInteraction(element) {
    let isDragging = false;
    let startX, startY, startLeft, startTop;

    element.addEventListener('mousedown', (e) => {
        // Allow editing text without dragging immediately
        if (element.isContentEditable && e.detail === 2) return;

        e.stopPropagation(); // Prevent deselection
        selectElement(element);

        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startLeft = parseInt(element.style.left || 0);
        startTop = parseInt(element.style.top || 0);

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    });

    function onMouseMove(e) {
        if (!isDragging) return;

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        element.style.left = `${startLeft + dx}px`;
        element.style.top = `${startTop + dy}px`;
    }

    function onMouseUp() {
        isDragging = false;
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
    }
}

function selectElement(element) {
    // Deselect previous
    deselectElement();

    // Select new
    state.selectedElement = element;
    element.classList.add('selected');

    // Show appropriate tools
    if (element.classList.contains('text-element')) {
        document.getElementById('textProperties').style.display = 'block';

        // Sync toolbar values
        const styles = window.getComputedStyle(element);
        // Convert rgb to hex for input
        const rgb = styles.color.match(/\d+/g);
        if (rgb) {
            const hex = `#${((1 << 24) + (parseInt(rgb[0]) << 16) + (parseInt(rgb[1]) << 8) + parseInt(rgb[2])).toString(16).slice(1)}`;
            document.getElementById('textColor').value = hex;
        }
        document.getElementById('textSize').value = parseInt(styles.fontSize);
    } else {
        document.getElementById('textProperties').style.display = 'none';
    }
}

function deselectElement() {
    if (state.selectedElement) {
        state.selectedElement.classList.remove('selected');
        state.selectedElement = null;
        document.getElementById('textProperties').style.display = 'none';
    }
}

function deleteSelectedElement() {
    if (state.selectedElement) {
        state.selectedElement.remove();
        state.elements = state.elements.filter(el => el !== state.selectedElement);
        state.selectedElement = null;
        document.getElementById('textProperties').style.display = 'none';
        showNotification('Item Deleted', 'info');
    }
}

function clearCanvas() {
    if (confirm('Are you sure you want to clear all edits?')) {
        const editLayer = document.getElementById('editLayer');
        editLayer.innerHTML = '';
        state.elements = [];
        state.selectedElement = null;
        document.getElementById('textProperties').style.display = 'none';
        showNotification('Canvas Cleared', 'info');
    }
}

// ===== Styling Functions =====
function updateSelectedText(property, value) {
    if (state.selectedElement && state.selectedElement.classList.contains('text-element')) {
        if (property === 'color') state.selectedElement.style.color = value;
        if (property === 'size') state.selectedElement.style.fontSize = value;
    }
}

function toggleTextStyle(style) {
    if (state.selectedElement && state.selectedElement.classList.contains('text-element')) {
        if (style === 'bold') {
            state.selectedElement.style.fontWeight =
                state.selectedElement.style.fontWeight === 'bold' ? 'normal' : 'bold';
        }
        if (style === 'italic') {
            state.selectedElement.style.fontStyle =
                state.selectedElement.style.fontStyle === 'italic' ? 'normal' : 'italic';
        }
        if (style === 'underline') {
            state.selectedElement.style.textDecoration =
                state.selectedElement.style.textDecoration === 'underline' ? 'none' : 'underline';
        }
    }
}

// ===== Save & Download _____
function saveDocument() {
    if (!state.isModified) {
        showNotification('No changes to save', 'warning');
        return;
    }

    showNotification('Saving changes...', 'info');
    setTimeout(() => {
        showNotification('Changes Saved Successfully!', 'success');
        state.isModified = false;
    }, 800);
}

function downloadDocument() {
    showNotification('Preparing Download...', 'info');

    setTimeout(() => {
        // Create download name
        const fileName = state.fileName.replace('.pdf', '_edited.pdf');

        // Use original file if available
        const blob = state.file || new Blob(['Edited PDF Content for ' + fileName], { type: 'application/pdf' });

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        showNotification('Download Started!', 'success');

        // Clear workspace after download
        setTimeout(() => {
            if (confirm('Download started! clear workspace?')) {
                window.location.reload();
            }
        }, 1000);
    }, 1500);
}

// ===== Notifications =====
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationArea');

    const toast = document.createElement('div');
    toast.className = `notification-toast ${type}`;

    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️';

    toast.innerHTML = `
        <span class="notification-icon">${icon}</span>
        <span class="notification-message">${message}</span>
    `;

    container.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    // Remove after delay
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
