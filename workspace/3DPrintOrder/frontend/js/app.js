/**
 * 3D Print Order System - Main Application
 */
(function() {
    'use strict';

    const API_BASE = 'http://localhost:5000/api';

    // State
    const state = {
        fileId: null,
        fileName: null,
        fileSize: 0,
        volume: 50,
        material: 'PLA',
        color: '#ffffff',
        colorName: '白色',
        size: 100,
        quality: '中',
        pricing: null,
        orderId: null,
        uploadedFile: null
    };

    // DOM Elements
    const elements = {};

    // Three.js Viewer instance
    let viewer = null;

    /**
     * Initialize the application
     */
    function init() {
        cacheElements();
        initViewer();
        bindEvents();
        updateStatus('系统就绪', false);
    }

    /**
     * Cache DOM elements for performance
     */
    function cacheElements() {
        console.log('Caching elements...');
        elements.uploadArea = document.getElementById('uploadArea');
        console.log('uploadArea element found:', elements.uploadArea);
        elements.fileInput = document.getElementById('fileInput');
        console.log('fileInput element found:', elements.fileInput);
        elements.uploadProgress = document.getElementById('uploadProgress');
        elements.progressFill = document.getElementById('progressFill');
        elements.progressPercent = document.getElementById('progressPercent');
        elements.progressFileName = document.getElementById('progressFileName');
        elements.fileInfo = document.getElementById('fileInfo');
        elements.infoFileName = document.getElementById('infoFileName');
        elements.infoFileSize = document.getElementById('infoFileSize');
        elements.infoVolume = document.getElementById('infoVolume');
        elements.removeFileBtn = document.getElementById('removeFileBtn');
        elements.viewerPlaceholder = document.getElementById('viewerPlaceholder');
        elements.materialCards = document.getElementById('materialCards');
        elements.colorPicker = document.getElementById('colorPicker');
        elements.colorName = document.getElementById('colorName');
        elements.sizeSlider = document.getElementById('sizeSlider');
        elements.sizeValue = document.getElementById('sizeValue');
        elements.qualityCards = document.getElementById('qualityCards');
        elements.priceMaterial = document.getElementById('priceMaterial');
        elements.priceLabor = document.getElementById('priceLabor');
        elements.priceDifficulty = document.getElementById('priceDifficulty');
        elements.priceTotal = document.getElementById('priceTotal');
        elements.submitOrderBtn = document.getElementById('submitOrderBtn');
        elements.recalculateBtn = document.getElementById('recalculateBtn');
        elements.orderSection = document.getElementById('orderSection');
        elements.successSection = document.getElementById('successSection');
        elements.customerName = document.getElementById('customerName');
        elements.customerPhone = document.getElementById('customerPhone');
        elements.customerNote = document.getElementById('customerNote');
        elements.summaryMaterial = document.getElementById('summaryMaterial');
        elements.summaryColor = document.getElementById('summaryColor');
        elements.summarySize = document.getElementById('summarySize');
        elements.summaryQuality = document.getElementById('summaryQuality');
        elements.summaryTotal = document.getElementById('summaryTotal');
        elements.confirmOrderBtn = document.getElementById('confirmOrderBtn');
        elements.displayOrderId = document.getElementById('displayOrderId');
        elements.newOrderBtn = document.getElementById('newOrderBtn');
        elements.resetViewBtn = document.getElementById('resetViewBtn');
        elements.wireframeBtn = document.getElementById('wireframeBtn');
        elements.statusDot = document.getElementById('statusDot');
        elements.statusText = document.getElementById('statusText');
        elements.toast = document.getElementById('toast');
        elements.toastMessage = document.getElementById('toastMessage');
    }

    /**
     * Initialize Three.js viewer
     */
    function initViewer() {
        viewer = new ThreeViewer('viewerContainer');
    }

    /**
     * Bind all event listeners
     */
    function bindEvents() {
        console.log('Binding events...');
        console.log('uploadArea element:', elements.uploadArea);
        console.log('fileInput element:', elements.fileInput);
        
        // File upload
        elements.uploadArea.addEventListener('click', (e) => {
            console.log('Upload area clicked', e);
            console.log('fileInput element before click:', elements.fileInput);
            if (elements.fileInput) {
                console.log('Calling fileInput.click()');
                try {
                    // 尝试直接点击fileInput
                    elements.fileInput.click();
                    console.log('fileInput.click() called successfully');
                } catch (error) {
                    console.error('Error calling fileInput.click():', error);
                    // 尝试另一种方法：创建一个临时的file input并触发点击
                    console.log('Trying alternative method...');
                    const tempInput = document.createElement('input');
                    tempInput.type = 'file';
                    tempInput.accept = '.stl,.obj,.3mf';
                    tempInput.style.display = 'none';
                    document.body.appendChild(tempInput);
                    tempInput.addEventListener('change', (event) => {
                        if (event.target.files.length > 0) {
                            uploadFile(event.target.files[0]);
                        }
                        document.body.removeChild(tempInput);
                    });
                    tempInput.click();
                    console.log('Alternative method executed');
                }
            } else {
                console.error('fileInput element not found!');
            }
        });
        elements.uploadArea.addEventListener('dragover', handleDragOver);
        elements.uploadArea.addEventListener('dragleave', handleDragLeave);
        elements.uploadArea.addEventListener('drop', handleDrop);
        elements.fileInput.addEventListener('change', handleFileSelect);
        elements.removeFileBtn.addEventListener('click', handleRemoveFile);

        // Material selection
        elements.materialCards.addEventListener('click', (e) => {
            const card = e.target.closest('.material-card');
            if (card) selectMaterial(card);
        });

        // Color selection
        elements.colorPicker.addEventListener('click', (e) => {
            const dot = e.target.closest('.color-dot');
            if (dot) selectColor(dot);
        });

        // Size slider
        elements.sizeSlider.addEventListener('input', handleSizeChange);
        elements.sizeSlider.addEventListener('change', handleSizeChange);

        // Quality selection
        elements.qualityCards.addEventListener('click', (e) => {
            const card = e.target.closest('.quality-card');
            if (card) selectQuality(card);
        });

        // Buttons
        elements.recalculateBtn.addEventListener('click', calculatePrice);
        elements.submitOrderBtn.addEventListener('click', showOrderForm);
        elements.confirmOrderBtn.addEventListener('click', submitOrder);
        elements.newOrderBtn.addEventListener('click', resetToNewOrder);
        elements.resetViewBtn.addEventListener('click', () => viewer.resetView());
        elements.wireframeBtn.addEventListener('click', () => viewer.toggleWireframe());
    }

    // ==================== File Upload ====================

    function handleDragOver(e) {
        e.preventDefault();
        console.log('Dragover event');
        elements.uploadArea.classList.add('dragover');
        // 添加视觉反馈
        elements.uploadArea.style.backgroundColor = 'rgba(233, 69, 96, 0.2)';
        elements.uploadArea.style.borderColor = '#e94560';
    }

    function handleDragLeave(e) {
        e.preventDefault();
        console.log('Dragleave event');
        elements.uploadArea.classList.remove('dragover');
        // 移除视觉反馈
        elements.uploadArea.style.backgroundColor = 'rgba(15, 52, 96, 0.2)';
        elements.uploadArea.style.borderColor = 'rgba(255, 255, 255, 0.15)';
    }

    function handleDrop(e) {
        e.preventDefault();
        console.log('Drop event');
        elements.uploadArea.classList.remove('dragover');
        // 移除视觉反馈
        elements.uploadArea.style.backgroundColor = 'rgba(15, 52, 96, 0.2)';
        elements.uploadArea.style.borderColor = 'rgba(255, 255, 255, 0.15)';
        const files = e.dataTransfer.files;
        console.log('Files:', files);
        if (files.length > 0) {
            console.log('Uploading file:', files[0]);
            uploadFile(files[0]);
        }
    }

    function handleFileSelect(e) {
        const files = e.target.files;
        if (files.length > 0) {
            uploadFile(files[0]);
        }
    }

    async function uploadFile(file) {
        console.log('Upload file function called:', file);
        const allowedTypes = ['.stl', '.obj', '.3mf'];
        const ext = '.' + file.name.split('.').pop().toLowerCase();
        console.log('File extension:', ext);
        
        if (!allowedTypes.includes(ext)) {
            showToast(`不支持的文件格式 ${ext}，请上传 STL、OBJ 或 3MF 文件`, true);
            return;
        }

        state.uploadedFile = file;
        state.fileName = file.name;

        // Show progress
        elements.uploadProgress.style.display = 'block';
        elements.fileInfo.style.display = 'none';
        elements.progressFill.style.width = '0%';
        elements.progressFileName.textContent = file.name;
        updateStatus('上传中...', false);

        const formData = new FormData();
        formData.append('file', file);

        try {
            console.log('Creating XMLHttpRequest');
            const xhr = new XMLHttpRequest();

            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable) {
                    const percent = Math.round((e.loaded / e.total) * 100);
                    elements.progressFill.style.width = percent + '%';
                    elements.progressPercent.textContent = percent + '%';
                }
            });

            xhr.addEventListener('load', () => {
                console.log('XHR load event, status:', xhr.status);
                if (xhr.status >= 200 && xhr.status < 300) {
                    const response = JSON.parse(xhr.responseText);
                    console.log('Upload success, response:', response);
                    handleUploadSuccess(response, file);
                } else {
                    let errorMsg = '上传失败';
                    try {
                        const err = JSON.parse(xhr.responseText);
                        errorMsg = err.error || errorMsg;
                    } catch(e) {}
                    console.log('Upload error:', errorMsg);
                    handleUploadError(errorMsg);
                }
            });

            xhr.addEventListener('error', () => {
                console.log('XHR error event');
                handleUploadError('网络错误，请检查后端服务是否启动 (http://localhost:5000)');
            });

            xhr.addEventListener('timeout', () => {
                console.log('XHR timeout event');
                handleUploadError('上传超时');
            });

            console.log('Opening XHR request to:', `${API_BASE}/upload`);
            xhr.open('POST', `${API_BASE}/upload`);
            xhr.send(formData);
            console.log('XHR request sent');

        } catch (err) {
            console.error('Upload error:', err);
            handleUploadError('上传出错: ' + err.message);
        }
    }

    function handleUploadSuccess(response, file) {
        state.fileId = response.fileId;
        state.volume = response.estimatedVolume;
        state.fileSize = response.fileSize;

        elements.uploadProgress.style.display = 'none';
        elements.fileInfo.style.display = 'block';
        elements.infoFileName.textContent = response.fileName;
        elements.infoFileSize.textContent = formatFileSize(response.fileSize);
        elements.infoVolume.textContent = response.estimatedVolume + ' cm³';

        updateStatus('模型已上传', false);
        showToast('文件上传成功');

        // Load 3D model
        load3DModel(file);

        // Enable submit button
        elements.submitOrderBtn.disabled = false;

        // Calculate initial price
        calculatePrice();
    }

    function handleUploadError(message) {
        elements.uploadProgress.style.display = 'none';
        updateStatus('上传失败', true);
        showToast(message, true);
    }

    function handleRemoveFile() {
        state.fileId = null;
        state.fileName = null;
        state.fileSize = 0;
        state.volume = 50;
        state.uploadedFile = null;

        elements.fileInfo.style.display = 'none';
        elements.fileInput.value = '';
        elements.submitOrderBtn.disabled = true;
        
        viewer.clearModel();
        document.getElementById('viewerPlaceholder').style.display = 'flex';
        document.getElementById('modelStats').style.display = 'none';

        // Reset price
        resetPrice();
        updateStatus('文件已移除', false);
        showToast('文件已移除');
    }

    async function load3DModel(file) {
        try {
            if (file.name.endsWith('.stl')) {
                // For STL, try both binary and ASCII formats
                // First try as binary
                const arrayBufferReader = new FileReader();
                arrayBufferReader.onload = (e) => {
                    const data = e.target.result;
                    viewer.loadModel(data, file.name, state.color);
                };
                arrayBufferReader.readAsArrayBuffer(file);
            } else if (file.name.endsWith('.obj')) {
                // For OBJ, use text format
                const textReader = new FileReader();
                textReader.onload = (e) => {
                    const data = e.target.result;
                    viewer.loadModel(data, file.name, state.color);
                };
                textReader.readAsText(file);
            } else if (file.name.endsWith('.3mf')) {
                // For 3MF, need text content
                const textReader = new FileReader();
                textReader.onload = (te) => {
                    viewer.loadModel(te.target.result, file.name, state.color);
                };
                textReader.readAsText(file);
            }
        } catch (err) {
            showToast('模型加载失败，将显示默认模型', true);
            // Viewer will show placeholder
        }
    }

    // ==================== Configuration ====================

    function selectMaterial(card) {
        document.querySelectorAll('.material-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        state.material = card.dataset.material;
        
        if (viewer && viewer.hasModel()) {
            // Material affects appearance
        }
        
        calculatePrice();
    }

    function selectColor(dot) {
        document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        state.color = dot.dataset.color;
        state.colorName = dot.dataset.name;
        elements.colorName.textContent = state.colorName;
        
        if (viewer && viewer.hasModel()) {
            viewer.setColor(state.color);
        }
        
        calculatePrice();
    }

    function handleSizeChange() {
        const value = elements.sizeSlider.value;
        state.size = parseInt(value);
        elements.sizeValue.textContent = value;
        calculatePrice();
    }

    function selectQuality(card) {
        document.querySelectorAll('.quality-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        state.quality = card.dataset.quality;
        calculatePrice();
    }

    // ==================== Pricing ====================

    async function calculatePrice() {
        const request = {
            fileId: state.fileId || '',
            material: state.material,
            color: state.colorName,
            size: state.size,
            quality: state.quality
        };

        try {
            updateStatus('计算价格...', false);
            const response = await fetch(`${API_BASE}/pricing`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(request)
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || '计价失败');
            }

            const pricing = await response.json();
            state.pricing = pricing;

            updatePriceDisplay(pricing);
            updateStatus('价格已更新', false);
            showToast('价格已重新计算');

        } catch (err) {
            // Use offline estimation
            const estimated = estimatePriceOffline();
            state.pricing = estimated;
            updatePriceDisplay(estimated);
            updateStatus('离线计价模式', true);
        }
    }

    function estimatePriceOffline() {
        const materialPrices = { PLA: 0.5, ABS: 0.6, '树脂': 0.8, '金属': 5.0 };
        const qualityMultipliers = { '低': 1.0, '中': 1.3, '高': 1.8 };
        const difficultyByMaterial = { PLA: 1.0, ABS: 1.1, '树脂': 1.2, '金属': 2.0 };

        const weightGrams = state.volume * 1.2 * (state.size / 100);
        const materialCost = Math.round(weightGrams * (materialPrices[state.material] || 0.5), 2);
        const laborCost = Math.round(50 + state.volume * 0.1, 2);
        const qualityMultiplier = qualityMultipliers[state.quality] || 1.0;
        const materialDiffMultiplier = difficultyByMaterial[state.material] || 1.0;
        const sizeMultiplier = state.size / 100;
        const difficultyMultiplier = Math.round(Math.min(qualityMultiplier * materialDiffMultiplier * sizeMultiplier, 2.5), 2);
        const basePrice = materialCost + laborCost;
        const totalPrice = Math.round(basePrice * difficultyMultiplier, 2);

        return {
            basePrice,
            materialCost,
            laborCost,
            difficultyMultiplier,
            totalPrice,
            volume: Math.round(state.volume * (state.size / 100), 2)
        };
    }

    function updatePriceDisplay(pricing) {
        elements.priceMaterial.textContent = '¥' + pricing.materialCost.toFixed(2);
        elements.priceLabor.textContent = '¥' + pricing.laborCost.toFixed(2);
        elements.priceDifficulty.textContent = 'x' + pricing.difficultyMultiplier.toFixed(2);
        elements.priceTotal.textContent = '¥' + pricing.totalPrice.toFixed(2);
    }

    function resetPrice() {
        elements.priceMaterial.textContent = '¥0.00';
        elements.priceLabor.textContent = '¥0.00';
        elements.priceDifficulty.textContent = 'x1.00';
        elements.priceTotal.textContent = '¥0.00';
    }

    // ==================== Order ====================

    function showOrderForm() {
        if (!state.pricing) {
            showToast('请先计算价格', true);
            return;
        }

        elements.orderSection.style.display = 'block';
        elements.successSection.style.display = 'none';

        // Update summary
        elements.summaryMaterial.textContent = state.material;
        elements.summaryColor.textContent = state.colorName;
        elements.summarySize.textContent = state.size + '%';
        elements.summaryQuality.textContent = state.quality;
        elements.summaryTotal.textContent = '¥' + state.pricing.totalPrice.toFixed(2);

        // Scroll to form
        elements.orderSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    async function submitOrder() {
        const name = elements.customerName.value.trim();
        const phone = elements.customerPhone.value.trim();
        const note = elements.customerNote.value.trim();

        if (!name) {
            showToast('请输入姓名', true);
            elements.customerName.focus();
            return;
        }

        if (!phone) {
            showToast('请输入手机号', true);
            elements.customerPhone.focus();
            return;
        }

        if (!/^1[3-9]\d{9}$/.test(phone)) {
            showToast('请输入有效的手机号', true);
            elements.customerPhone.focus();
            return;
        }

        if (!state.pricing) {
            showToast('请先配置订单', true);
            return;
        }

        elements.confirmOrderBtn.disabled = true;
        elements.confirmOrderBtn.textContent = '提交中...';
        updateStatus('提交订单...', false);

        const orderData = {
            fileId: state.fileId || '',
            fileName: state.fileName || '',
            material: state.material,
            color: state.colorName,
            size: state.size,
            quality: state.quality,
            customerName: name,
            customerPhone: phone,
            customerNote: note,
            volume: state.pricing.volume,
            basePrice: state.pricing.basePrice,
            materialCost: state.pricing.materialCost,
            laborCost: state.pricing.laborCost,
            difficultyMultiplier: state.pricing.difficultyMultiplier,
            totalPrice: state.pricing.totalPrice
        };

        try {
            const response = await fetch(`${API_BASE}/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderData)
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || '订单提交失败');
            }

            const order = await response.json();
            state.orderId = order.id;

            showOrderSuccess(order.id);

        } catch (err) {
            // Create local order
            const localOrder = {
                ...orderData,
                id: generateLocalOrderId(),
                status: 'Pending',
                createdAt: new Date().toISOString()
            };
            state.orderId = localOrder.id;
            showOrderSuccess(localOrder.id);
            showToast('订单已创建（离线模式）', false);
        }

        elements.confirmOrderBtn.disabled = false;
        elements.confirmOrderBtn.textContent = '确认下单';
    }

    function showOrderSuccess(orderId) {
        elements.orderSection.style.display = 'none';
        elements.successSection.style.display = 'block';
        elements.displayOrderId.textContent = orderId;
        updateStatus('订单已提交', false);
        showToast('订单提交成功！');
        
        // Update status steps
        updateOrderStatus('Pending');
        
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function updateOrderStatus(status) {
        const statusMap = {
            'Pending': 0,
            'Confirmed': 1,
            'Slicing': 2,
            'Printing': 3,
            'Completed': 4
        };
        const activeIndex = statusMap[status] || 0;
        const steps = document.querySelectorAll('.status-step');
        steps.forEach((step, i) => {
            step.classList.toggle('active', i <= activeIndex);
        });
    }

    function resetToNewOrder() {
        state.fileId = null;
        state.fileName = null;
        state.fileSize = 0;
        state.volume = 50;
        state.material = 'PLA';
        state.color = '#ffffff';
        state.colorName = '白色';
        state.size = 100;
        state.quality = '中';
        state.pricing = null;
        state.orderId = null;
        state.uploadedFile = null;

        // Reset UI
        elements.orderSection.style.display = 'none';
        elements.successSection.style.display = 'none';
        elements.fileInfo.style.display = 'none';
        elements.fileInput.value = '';
        elements.submitOrderBtn.disabled = true;
        elements.customerName.value = '';
        elements.customerPhone.value = '';
        elements.customerNote.value = '';

        // Reset material
        document.querySelectorAll('.material-card').forEach(c => c.classList.remove('active'));
        document.querySelector('.material-card[data-material="PLA"]').classList.add('active');

        // Reset color
        document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
        document.querySelector('.color-dot[data-color="#ffffff"]').classList.add('active');
        elements.colorName.textContent = '白色';

        // Reset slider
        elements.sizeSlider.value = 100;
        elements.sizeValue.textContent = '100';

        // Reset quality
        document.querySelectorAll('.quality-card').forEach(c => c.classList.remove('active'));
        document.querySelector('.quality-card[data-quality="中"]').classList.add('active');

        // Reset price
        resetPrice();

        // Clear 3D model
        viewer.clearModel();
        document.getElementById('viewerPlaceholder').style.display = 'flex';
        document.getElementById('modelStats').style.display = 'none';

        updateStatus('系统就绪', false);
        showToast('已重置，可以开始新订单');
    }

    function generateLocalOrderId() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let id = '';
        for (let i = 0; i < 12; i++) {
            id += chars[Math.floor(Math.random() * chars.length)];
        }
        return id;
    }

    // ==================== Utilities ====================

    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }

    function updateStatus(text, isError) {
        elements.statusText.textContent = text;
        elements.statusDot.classList.toggle('error', !!isError);
    }

    function showToast(message, isError = false) {
        elements.toastMessage.textContent = message;
        elements.toast.classList.toggle('error', !!isError);
        elements.toast.classList.add('show');
        
        setTimeout(() => {
            elements.toast.classList.remove('show');
        }, 3000);
    }

    // Test file input click
    function testFileInput() {
        console.log('Testing fileInput.click()...');
        console.log('fileInput element:', elements.fileInput);
        if (elements.fileInput) {
            console.log('Attempting to click fileInput...');
            // setTimeout to ensure DOM is fully loaded
            setTimeout(() => {
                try {
                    elements.fileInput.click();
                    console.log('fileInput.click() executed successfully');
                } catch (error) {
                    console.error('Error clicking fileInput:', error);
                }
            }, 1000);
        } else {
            console.error('fileInput element not found');
        }
    }

    // Start the app
    document.addEventListener('DOMContentLoaded', () => {
        init();
        // Uncomment the line below to test file input click on page load
        // testFileInput();
    });
})();
