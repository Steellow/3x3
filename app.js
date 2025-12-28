// State management
const imageData = new Array(9).fill(null);
let currentCellIndex = null;
let currentImage = null;
let draggedCellIndex = null;
let cropState = {
    offsetX: 0,
    offsetY: 0,
    scale: 1,
    initialScale: 1,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0
};

// DOM elements
const gridCells = document.querySelectorAll('.grid-cell');
const modal = document.getElementById('cropModal');
const canvas = document.getElementById('cropCanvas');
const ctx = canvas.getContext('2d');
const cancelBtn = document.getElementById('cancelCrop');
const applyBtn = document.getElementById('applyCrop');
const zoomInBtn = document.getElementById('zoomIn');
const zoomOutBtn = document.getElementById('zoomOut');
const zoomSlider = document.getElementById('zoomSlider');
const fillBtn = document.getElementById('fillBtn');
const downloadBtn = document.getElementById('downloadBtn');

// File input (hidden)
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = 'image/*';
fileInput.style.display = 'none';
document.body.appendChild(fileInput);

// Initialize
function init() {
    gridCells.forEach((cell, index) => {
        cell.addEventListener('click', () => handleCellClick(index));
        cell.addEventListener('dragstart', (e) => handleDragStart(e, index));
        cell.addEventListener('dragover', handleDragOver);
        cell.addEventListener('dragleave', handleDragLeave);
        cell.addEventListener('drop', (e) => handleDrop(e, index));
        cell.addEventListener('dragend', handleDragEnd);
    });

    fileInput.addEventListener('change', handleFileSelect);
    cancelBtn.addEventListener('click', closeModal);
    applyBtn.addEventListener('click', applyCrop);
    zoomInBtn.addEventListener('click', () => zoom(1.2));
    zoomOutBtn.addEventListener('click', () => zoom(0.8));
    zoomSlider.addEventListener('input', handleSliderZoom);
    fillBtn.addEventListener('click', resetToFill);
    downloadBtn.addEventListener('click', downloadGrid);

    canvas.addEventListener('mousedown', startDrag);
    canvas.addEventListener('mousemove', drag);
    canvas.addEventListener('mouseup', endDrag);
    canvas.addEventListener('mouseleave', endDrag);

    // Touch support
    canvas.addEventListener('touchstart', handleTouchStart);
    canvas.addEventListener('touchmove', handleTouchMove);
    canvas.addEventListener('touchend', endDrag);
}

// Handle cell click
function handleCellClick(index) {
    currentCellIndex = index;
    fileInput.click();
}

// Handle file selection
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            currentImage = img;
            openCropModal();
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);

    fileInput.value = '';
}

// Open crop modal
function openCropModal() {
    modal.classList.add('active');
    resetCropState();
    drawCropPreview();
}

// Close modal
function closeModal() {
    modal.classList.remove('active');
    currentImage = null;
}

// Reset crop state
function resetCropState() {
    const canvasSize = 1200;
    canvas.width = canvasSize;
    canvas.height = canvasSize;

    const imgAspect = currentImage.width / currentImage.height;

    if (imgAspect > 1) {
        cropState.scale = canvasSize / currentImage.height;
    } else {
        cropState.scale = canvasSize / currentImage.width;
    }

    cropState.initialScale = cropState.scale;
    cropState.offsetX = 0;
    cropState.offsetY = 0;
    cropState.isDragging = false;
    updateSlider();
}

// Draw crop preview
function drawCropPreview() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const scaledWidth = currentImage.width * cropState.scale;
    const scaledHeight = currentImage.height * cropState.scale;

    ctx.drawImage(
        currentImage,
        cropState.offsetX + (canvas.width - scaledWidth) / 2,
        cropState.offsetY + (canvas.height - scaledHeight) / 2,
        scaledWidth,
        scaledHeight
    );

    // Draw 3x3 grid guide with shadow for visibility
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2;

    // Vertical lines
    for (let i = 1; i < 3; i++) {
        const x = (canvas.width / 3) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    // Horizontal lines
    for (let i = 1; i < 3; i++) {
        const y = (canvas.height / 3) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Reset shadow
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
}

// Constrain offset to keep image within bounds
function constrainOffset() {
    const scaledWidth = currentImage.width * cropState.scale;
    const scaledHeight = currentImage.height * cropState.scale;

    const maxOffsetX = Math.max(0, (scaledWidth - canvas.width) / 2);
    const maxOffsetY = Math.max(0, (scaledHeight - canvas.height) / 2);

    cropState.offsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, cropState.offsetX));
    cropState.offsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, cropState.offsetY));
}

// Drag handlers
function startDrag(e) {
    cropState.isDragging = true;
    cropState.dragStartX = e.clientX - cropState.offsetX;
    cropState.dragStartY = e.clientY - cropState.offsetY;
    canvas.style.cursor = 'grabbing';
}

function drag(e) {
    if (!cropState.isDragging) return;

    cropState.offsetX = e.clientX - cropState.dragStartX;
    cropState.offsetY = e.clientY - cropState.dragStartY;
    constrainOffset();
    drawCropPreview();
}

function endDrag() {
    cropState.isDragging = false;
    canvas.style.cursor = 'move';
}

// Touch handlers
function handleTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    cropState.isDragging = true;
    cropState.dragStartX = touch.clientX - cropState.offsetX;
    cropState.dragStartY = touch.clientY - cropState.offsetY;
}

function handleTouchMove(e) {
    if (!cropState.isDragging) return;
    e.preventDefault();

    const touch = e.touches[0];
    cropState.offsetX = touch.clientX - cropState.dragStartX;
    cropState.offsetY = touch.clientY - cropState.dragStartY;
    constrainOffset();
    drawCropPreview();
}

// Update slider to match current scale
function updateSlider() {
    const percentage = (cropState.scale / cropState.initialScale) * 100;
    zoomSlider.value = Math.round(percentage);
}

// Zoom function for buttons
function zoom(factor) {
    const newScale = cropState.scale * factor;
    const minScale = cropState.initialScale;
    const maxScale = cropState.initialScale * 4;

    if (newScale >= minScale && newScale <= maxScale) {
        cropState.scale = newScale;
        constrainOffset();
        updateSlider();
        drawCropPreview();
    }
}

// Handle slider zoom
function handleSliderZoom(e) {
    const percentage = parseInt(e.target.value);
    cropState.scale = cropState.initialScale * (percentage / 100);
    constrainOffset();
    drawCropPreview();
}

// Reset to fill (initial zoom)
function resetToFill() {
    cropState.scale = cropState.initialScale;
    cropState.offsetX = 0;
    cropState.offsetY = 0;
    updateSlider();
    drawCropPreview();
}

// Apply crop
function applyCrop() {
    const cropCanvas = document.createElement('canvas');
    const cropCtx = cropCanvas.getContext('2d');
    const size = 1200;

    cropCanvas.width = size;
    cropCanvas.height = size;

    const scaledWidth = currentImage.width * cropState.scale;
    const scaledHeight = currentImage.height * cropState.scale;

    cropCtx.drawImage(
        currentImage,
        cropState.offsetX + (canvas.width - scaledWidth) / 2,
        cropState.offsetY + (canvas.height - scaledHeight) / 2,
        scaledWidth,
        scaledHeight
    );

    const croppedImageUrl = cropCanvas.toDataURL('image/png');
    imageData[currentCellIndex] = croppedImageUrl;
    updateGridCell(currentCellIndex);
    closeModal();
}

// Update grid cell
function updateGridCell(index) {
    const cell = gridCells[index];
    const imageUrl = imageData[index];

    if (imageUrl) {
        cell.innerHTML = `<img src="${imageUrl}" alt="Image ${index + 1}">`;
        cell.classList.add('has-image');
        cell.setAttribute('draggable', 'true');
    } else {
        cell.innerHTML = '';
        cell.classList.remove('has-image');
        cell.setAttribute('draggable', 'false');
    }
}

// Drag and drop handlers
function handleDragStart(e, index) {
    if (!imageData[index]) return;
    draggedCellIndex = index;
    e.currentTarget.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const cell = e.currentTarget;
    if (cell.classList.contains('has-image') || !cell.classList.contains('dragging')) {
        cell.classList.add('drag-over');
    }
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
}

function handleDrop(e, targetIndex) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');

    if (draggedCellIndex === null || draggedCellIndex === targetIndex) return;

    // Swap images
    const temp = imageData[targetIndex];
    imageData[targetIndex] = imageData[draggedCellIndex];
    imageData[draggedCellIndex] = temp;

    // Update both cells
    updateGridCell(draggedCellIndex);
    updateGridCell(targetIndex);
}

function handleDragEnd(e) {
    e.currentTarget.classList.remove('dragging');
    gridCells.forEach(cell => cell.classList.remove('drag-over'));
    draggedCellIndex = null;
}

// Download the 3x3 grid
function downloadGrid() {
    const hasImages = imageData.some(img => img !== null);
    if (!hasImages) {
        alert('Please add at least one image before downloading');
        return;
    }

    const gridSize = 3;
    const cellSize = 1200;
    const totalSize = gridSize * cellSize;

    const downloadCanvas = document.createElement('canvas');
    downloadCanvas.width = totalSize;
    downloadCanvas.height = totalSize;
    const downloadCtx = downloadCanvas.getContext('2d');

    downloadCtx.fillStyle = '#f0f0f0';
    downloadCtx.fillRect(0, 0, totalSize, totalSize);

    let loadedCount = 0;
    const totalImages = imageData.filter(img => img !== null).length;

    imageData.forEach((imageUrl, index) => {
        if (!imageUrl) return;

        const img = new Image();
        img.onload = () => {
            const row = Math.floor(index / gridSize);
            const col = index % gridSize;
            const x = col * cellSize;
            const y = row * cellSize;

            downloadCtx.drawImage(img, x, y, cellSize, cellSize);

            loadedCount++;
            if (loadedCount === totalImages) {
                const link = document.createElement('a');
                link.download = '3x3-grid.png';
                link.href = downloadCanvas.toDataURL('image/png');
                link.click();
            }
        };
        img.src = imageUrl;
    });
}

// Initialize the app
init();
