// 后端管理系统脚本
let currentConfig = {
    groomName: '张三',
    brideName: '李四',
    weddingDate: '2026-12-25T14:00',
    weddingVenue: '北京·香格里拉大酒店',
    latitude: 39.904200,
    longitude: 116.407400,
    invitationText: '诚挚邀请您见证我们的幸福时刻',
    loveStory: '我们的爱情故事从这里开始...',
    media: []
};

let guestData = [];

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', function() {
    loadFromLocalStorage();
    loadConfiguration();
    loadGuestData();
    renderMediaGallery();
    updateStatistics();
    setupSaveButtonEvents();
    
    console.log('后端管理系统已初始化');
});

// 从localStorage加载配置
function loadFromLocalStorage() {
    const savedConfig = localStorage.getItem('weddingConfig');
    if (savedConfig) {
        currentConfig = { ...currentConfig, ...JSON.parse(savedConfig) };
    }
}

// 保存到localStorage
function saveToLocalStorage() {
    localStorage.setItem('weddingConfig', JSON.stringify(currentConfig));
    console.log('配置已保存到localStorage');
}

// 加载配置到界面
function loadConfiguration() {
    Object.keys(currentConfig).forEach(key => {
        const element = document.getElementById(key);
        if (element && typeof currentConfig[key] === 'string') {
            element.value = currentConfig[key];
        }
    });
}

// 触发文件上传
function triggerFileUpload() {
    document.getElementById('mediaUpload').click();
}

// 处理媒体文件上传
function handleMediaUpload(event) {
    const files = event.target.files;
    if (files.length === 0) return;
    
    // 检查文件数量限制
    const currentMediaCount = currentConfig.media ? currentConfig.media.length : 0;
    const totalFiles = currentMediaCount + files.length;
    
    if (totalFiles > 50) {
        alert(`最多只能上传50个文件，当前已有${currentMediaCount}个文件，请选择${50 - currentMediaCount}个或更少的文件。`);
        return;
    }
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // 检查文件大小（1GB限制）
        if (file.size > 1024 * 1024 * 1024) {
            alert(`文件 "${file.name}" 超过1GB大小限制，已跳过。`);
            continue;
        }
        
        // 更精确的文件类型检测
        const fileExtension = file.name.toLowerCase().split('.').pop();
        const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];
        const videoExtensions = ['mp4', 'mov', 'avi', 'webm', 'mkv', 'flv', '3gp'];
        
        if (file.type.startsWith('image/') || imageExtensions.includes(fileExtension)) {
            handleImageFile(file);
        } else if (file.type.startsWith('video/') || videoExtensions.includes(fileExtension)) {
            handleVideoFile(file);
        } else {
            alert(`不支持的文件类型: ${file.name}。支持的格式：图片(JPG, PNG, GIF等)，视频(MP4, MOV, AVI等)`);
        }
    }
    
    // 清空文件输入
    event.target.value = '';
}

// 处理图片文件
function handleImageFile(file) {
    console.log('开始处理图片文件:', file.name, '大小:', (file.size / 1024 / 1024).toFixed(2) + 'MB');
    
    // 检查文件大小限制（5MB）
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
        const sizeMB = (file.size / 1024 / 1024).toFixed(2);
        showNotification(`图片文件 "${file.name}" 过大 (${sizeMB}MB)，请选择小于5MB的文件`, 'error');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = async function(e) {
        console.log('图片文件读取完成');
        
        try {
            // 使用新的数据库API保存
            const mediaData = {
                data: e.target.result,
                name: file.name,
                type: 'image',
                size: file.size
            };
            
            const result = await window.weddingDB.addMedia(mediaData);
            if (result.success) {
                // 添加到本地显示
                addMediaToGallery(e.target.result, file.name, 'image', result.id);
                showNotification(`图片文件 ${file.name} 上传成功！`, 'success');
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('图片文件保存失败:', error);
            showNotification(`图片文件 ${file.name} 保存失败: ${error.message}`, 'error');
        }
    };
    
    reader.onerror = function() {
        console.error('图片文件读取失败');
        showNotification(`图片文件 ${file.name} 读取失败`, 'error');
    };
    
    reader.readAsDataURL(file);
}

// 处理视频文件
function handleVideoFile(file) {
    console.log('开始处理视频文件:', file.name, '大小:', (file.size / 1024 / 1024).toFixed(2) + 'MB');
    
    // 检查文件大小限制（5MB）
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
        const sizeMB = (file.size / 1024 / 1024).toFixed(2);
        showNotification(`视频文件 "${file.name}" 过大 (${sizeMB}MB)，请选择小于5MB的文件`, 'error');
        return;
    }
    
    // 显示上传进度
    showNotification(`正在处理视频文件: ${file.name}`, 'info');
    
    const reader = new FileReader();
    reader.onload = async function(e) {
        console.log('视频文件读取完成');
        
        try {
            // 使用新的数据库API保存
            const mediaData = {
                data: e.target.result,
                name: file.name,
                type: 'video',
                size: file.size
            };
            
            const result = await window.weddingDB.addMedia(mediaData);
            if (result.success) {
                // 添加到本地显示
                addMediaToGallery(e.target.result, file.name, 'video', result.id);
                showNotification(`视频文件 ${file.name} 上传成功！`, 'success');
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('视频文件保存失败:', error);
            showNotification(`视频文件 ${file.name} 保存失败: ${error.message}`, 'error');
        }
    };
    
    reader.onerror = function() {
        console.error('视频文件读取失败');
        showNotification(`视频文件 ${file.name} 读取失败`, 'error');
    };
    
    reader.readAsDataURL(file);
}

// 添加媒体到画廊
function addMediaToGallery(mediaData, fileName, mediaType, mediaId = null) {
    // 确保媒体数组存在
    if (!currentConfig.media) {
        currentConfig.media = [];
    }
    
    const mediaInfo = {
        data: mediaData,
        name: fileName,
        type: mediaType,
        id: mediaId || (Date.now() + Math.random())
    };
    
    currentConfig.media.push(mediaInfo);
    
    // 立即更新界面
    renderMediaGallery();
    updateMediaCount();
    
    // 保存到本地存储作为备份
    setTimeout(() => {
        saveToLocalStorage();
        syncToFrontend();
        console.log('媒体文件已添加到本地显示:', fileName, mediaType);
    }, 100);
    
    console.log('添加媒体文件:', fileName, mediaType);
}

// 移动媒体位置
function moveMedia(mediaId, direction) {
    if (!currentConfig.media) return;
    
    const currentIndex = currentConfig.media.findIndex(item => item.id == mediaId);
    if (currentIndex === -1) return;
    
    const newIndex = currentIndex + direction;
    
    if (newIndex >= 0 && newIndex < currentConfig.media.length) {
        // 交换数组中的位置
        [currentConfig.media[currentIndex], currentConfig.media[newIndex]] = 
        [currentConfig.media[newIndex], currentConfig.media[currentIndex]];
        
        renderMediaGallery();
        saveToLocalStorage();
        syncToFrontend();
        
        console.log('媒体位置已移动:', mediaId, direction);
    }
}

// 删除媒体
function deleteMedia(mediaId) {
    if (!currentConfig.media) return;
    
    if (confirm('确定要删除这个媒体文件吗？')) {
        currentConfig.media = currentConfig.media.filter(item => item.id != mediaId);
        
        renderMediaGallery();
        updateMediaCount();
        saveToLocalStorage();
        syncToFrontend();
        
        console.log('媒体已删除:', mediaId);
    }
}

// 渲染媒体画廊
function renderMediaGallery() {
    const imageGrid = document.getElementById('imageGrid');
    if (!imageGrid) return;
    
    imageGrid.innerHTML = '';
    
    if (!currentConfig.media || currentConfig.media.length === 0) {
        imageGrid.innerHTML = '<p class="no-media">暂无媒体文件，点击上方区域上传图片或视频</p>';
        return;
    }
    
    currentConfig.media.forEach((mediaInfo) => {
        const mediaItem = document.createElement('div');
        mediaItem.className = 'media-item';
        mediaItem.setAttribute('data-id', mediaInfo.id);
        
        let mediaElement = '';
        if (mediaInfo.type === 'image') {
            mediaElement = `<img src="${mediaInfo.data}" alt="${mediaInfo.name}" loading="lazy">`;
        } else if (mediaInfo.type === 'video') {
            mediaElement = `
                <video controls preload="metadata">
                    <source src="${mediaInfo.data}">
                    您的浏览器不支持视频播放
                </video>
                <div class="video-overlay">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="5,3 19,12 5,21" fill="white"/>
                    </svg>
                </div>
            `;
        }
        
        mediaItem.innerHTML = `
            ${mediaElement}
            <div class="media-info">
                <span class="media-name" title="${mediaInfo.name}">${mediaInfo.name}</span>
                <span class="media-type">${mediaInfo.type === 'image' ? '图片' : '视频'}</span>
            </div>
            <div class="media-actions">
                <button onclick="moveMedia('${mediaInfo.id}', -1)" title="上移" class="btn btn-secondary">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 15L12 9L6 15" stroke="currentColor" stroke-width="2"/>
                    </svg>
                </button>
                <button onclick="moveMedia('${mediaInfo.id}', 1)" title="下移" class="btn btn-secondary">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M6 9L12 15L18 9" stroke="currentColor" stroke-width="2"/>
                    </svg>
                </button>
                <button onclick="deleteMedia('${mediaInfo.id}')" title="删除" class="btn btn-danger">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <polyline points="3,6 5,6 21,6" stroke="currentColor" stroke-width="2"/>
                        <path d="M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6" stroke="currentColor" stroke-width="2"/>
                    </svg>
                </button>
            </div>
        `;
        
        imageGrid.appendChild(mediaItem);
    });
}

// 更新媒体数量显示
function updateMediaCount() {
    const imageCount = document.getElementById('imageCount');
    if (imageCount && currentConfig.media) {
        imageCount.textContent = currentConfig.media.length;
    }
}

// 保存配置
function saveConfiguration() {
    console.log('开始保存配置...');
    
    // 防止重复点击，但减少锁定时间
    if (window.savingConfig) {
        console.log('正在保存中，请稍候...');
        return;
    }
    window.savingConfig = true;
    
    try {
        // 显示保存中状态
        const saveBtn = document.querySelector('.save-btn');
        const originalBtnContent = saveBtn ? saveBtn.innerHTML : '';
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = '保存中...';
        }
        
        // 收集表单数据
        const formElements = [
            'groomName', 'brideName', 'weddingDate', 'weddingVenue',
            'latitude', 'longitude', 'loveStory'
        ];
        
        formElements.forEach(key => {
            const element = document.getElementById(key);
            if (element && element.value !== undefined) {
                currentConfig[key] = element.value;
                console.log(`更新配置 ${key}:`, element.value);
            }
        });
        
        // 立即执行保存操作，不使用requestAnimationFrame
        // 保存到localStorage
        saveToLocalStorage();
        
        // 同步到前端
        syncToFrontend();
        
        // 保存到共享数据库
        saveConfigToSharedDatabase();
        
        // 显示成功消息
        showNotification('配置保存成功！', 'success');
        
        console.log('配置已保存:', currentConfig);
        
        // 立即恢复按钮状态
        setTimeout(() => {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M19 21H5C4.44772 21 4 20.5523 4 20V4C4 3.44772 4.44772 3 5 3H16L20 7V20C20 20.5523 19.5523 21 19 21Z" stroke="currentColor" stroke-width="2"/>
                        <path d="M17 21V13H7V21" stroke="currentColor" stroke-width="2"/>
                        <path d="M7 3V8H15" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    保存配置
                `;
            }
            
            // 重置保存状态
            window.savingConfig = false;
            console.log('保存状态已重置');
        }, 500); // 减少延迟时间
        
    } catch (error) {
        console.error('保存配置失败:', error);
        showNotification('保存配置失败，请重试', 'error');
        
        // 立即恢复按钮状态
        const saveBtn = document.querySelector('.save-btn');
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19 21H5C4.44772 21 4 20.5523 4 20V4C4 3.44772 4.44772 3 5 3H16L20 7V20C20 20.5523 19.5523 21 19 21Z" stroke="currentColor" stroke-width="2"/>
                    <path d="M17 21V13H7V21" stroke="currentColor" stroke-width="2"/>
                    <path d="M7 3V8H15" stroke="currentColor" stroke-width="2"/>
                </svg>
                保存配置
            `;
        }
        
        window.savingConfig = false;
    }
}

// 直接处理保存按钮点击
function handleSaveClick() {
    console.log('直接处理保存按钮点击');
    
    // 防止重复点击
    if (window.saveButtonClicked) {
        console.log('保存按钮已被点击，防止重复');
        return;
    }
    window.saveButtonClicked = true;
    
    // 重置防重复标志
    setTimeout(() => {
        window.saveButtonClicked = false;
    }, 2000);
    
    saveConfiguration();
}

// 同步配置到前端
function syncToFrontend() {
    try {
        // 保存配置到localStorage供前端读取
        localStorage.setItem('weddingConfig', JSON.stringify(currentConfig));
        
        // 触发storage事件通知前端更新
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'weddingConfig',
            newValue: JSON.stringify(currentConfig)
        }));
        
        console.log('配置已同步到前端');
        return true;
    } catch (error) {
        console.error('同步到前端失败:', error);
        return false;
    }
}

// 预览请柬
function previewInvitation() {
    // 保存当前配置
    saveConfiguration();
    
    // 打开预览窗口
    const previewUrl = '../index.html';
    window.open(previewUrl, '_blank');
}

// 加载宾客数据
function loadGuestData() {
    const savedGuestData = localStorage.getItem('guestData');
    if (savedGuestData) {
        guestData = JSON.parse(savedGuestData);
        renderGuestTable();
    }
}

// 渲染宾客表格
function renderGuestTable() {
    const tbody = document.getElementById('guestTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (guestData.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td colspan="5" style="text-align: center; color: #999;">暂无宾客数据</td>
        `;
        tbody.appendChild(row);
        return;
    }
    
    guestData.forEach((guest, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${guest.name || '未填写'}</td>
            <td>${guest.phone || '未填写'}</td>
            <td>${guest.count || 1}位</td>
            <td style="max-width: 200px; word-wrap: break-word;">${guest.message || '无'}</td>
            <td>${guest.submitTime || '未知'}</td>
        `;
        tbody.appendChild(row);
    });
}

// 更新统计数据
function updateStatistics() {
    loadGuestData();
    
    const totalGuests = guestData.reduce((sum, guest) => sum + (parseInt(guest.count) || 1), 0);
    const totalMessages = guestData.filter(guest => guest.message && guest.message.trim()).length;
    const totalViews = parseInt(localStorage.getItem('pageViews') || '0');
    
    const totalGuestsElement = document.getElementById('totalGuests');
    const totalMessagesElement = document.getElementById('totalMessages');
    const totalViewsElement = document.getElementById('totalViews');
    
    if (totalGuestsElement) totalGuestsElement.textContent = totalGuests;
    if (totalMessagesElement) totalMessagesElement.textContent = totalMessages;
    if (totalViewsElement) totalViewsElement.textContent = totalViews;
}

// 导出宾客列表为Excel格式
function exportGuestList() {
    if (guestData.length === 0) {
        alert('暂无宾客数据');
        return;
    }
    
    const headers = ['姓名', '电话', '人数', '祝福留言', '提交时间'];
    
    let xlsContent = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Worksheet ss:Name="宾客列表">
  <Table>
   <Row>`;
    
    headers.forEach(header => {
        xlsContent += `<Cell><Data ss:Type="String">${header}</Data></Cell>`;
    });
    xlsContent += `</Row>`;
    
    guestData.forEach(guest => {
        xlsContent += `<Row>`;
        xlsContent += `<Cell><Data ss:Type="String">${guest.name || '未填写'}</Data></Cell>`;
        xlsContent += `<Cell><Data ss:Type="String">${guest.phone || '未填写'}</Data></Cell>`;
        xlsContent += `<Cell><Data ss:Type="Number">${guest.count || 1}</Data></Cell>`;
        xlsContent += `<Cell><Data ss:Type="String">${(guest.message || '无').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</Data></Cell>`;
        xlsContent += `<Cell><Data ss:Type="String">${guest.submitTime || '未知'}</Data></Cell>`;
        xlsContent += `</Row>`;
    });
    
    xlsContent += `</Table>
 </Worksheet>
</Workbook>`;
    
    const blob = new Blob([xlsContent], { 
        type: 'application/vnd.ms-excel;charset=utf-8;' 
    });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `宾客列表_${new Date().toISOString().split('T')[0]}.xls`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 清空宾客数据
function clearGuestList() {
    if (confirm('确定要清空所有宾客数据吗？此操作不可恢复！')) {
        guestData = [];
        localStorage.removeItem('guestData');
        renderGuestTable();
        updateStatistics();
        showNotification('宾客数据已清空');
    }
}

// 显示通知
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // 设置样式
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
    `;
    
    // 根据类型设置背景色
    switch (type) {
        case 'success':
            notification.style.backgroundColor = '#10b981';
            break;
        case 'error':
            notification.style.backgroundColor = '#ef4444';
            break;
        case 'warning':
            notification.style.backgroundColor = '#f59e0b';
            break;
        default:
            notification.style.backgroundColor = '#3b82f6';
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// 获取当前位置
function getCurrentLocation() {
    console.log('获取当前位置');
    
    if (!navigator.geolocation) {
        showNotification('您的浏览器不支持地理位置获取', 'error');
        return;
    }
    
    const button = event.target;
    button.disabled = true;
    button.textContent = '获取中...';
    
    navigator.geolocation.getCurrentPosition(
        function(position) {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            // 更新坐标输入框
            document.getElementById('latitude').value = lat.toFixed(6);
            document.getElementById('longitude').value = lng.toFixed(6);
            
            // 更新配置
            currentConfig.latitude = lat;
            currentConfig.longitude = lng;
            
            saveToLocalStorage();
            syncToFrontend();
            
            showNotification('位置获取成功！');
            
            button.disabled = false;
            button.textContent = '📍 获取当前位置';
        },
        function(error) {
            console.error('位置获取失败:', error);
            showNotification('位置获取失败，请检查浏览器权限设置', 'error');
            
            button.disabled = false;
            button.textContent = '📍 获取当前位置';
        }
    );
}

// 显示地址搜索框
function searchLocation() {
    console.log('显示地址搜索');
    const searchDiv = document.getElementById('locationSearch');
    if (searchDiv) {
        searchDiv.style.display = searchDiv.style.display === 'none' ? 'block' : 'none';
        
        if (searchDiv.style.display === 'block') {
            document.getElementById('searchAddress').focus();
        }
    }
}

// 执行地址搜索
function performSearch() {
    const address = document.getElementById('searchAddress').value.trim();
    if (!address) {
        showNotification('请输入要搜索的地址', 'warning');
        return;
    }
    
    console.log('搜索地址:', address);
    
    // 更新婚礼地点
    document.getElementById('weddingVenue').value = address;
    currentConfig.weddingVenue = address;
    
    // 使用示例坐标（实际项目中可以集成地理编码服务）
    const cityCoordinates = {
        '北京': { lat: 39.904200, lng: 116.407400 },
        '上海': { lat: 31.230390, lng: 121.473700 },
        '广州': { lat: 23.125180, lng: 113.280640 },
        '深圳': { lat: 22.547000, lng: 114.085950 },
        '杭州': { lat: 30.274080, lng: 120.155070 }
    };
    
    // 简单的地址匹配
    let coords = null;
    for (const [city, coordinate] of Object.entries(cityCoordinates)) {
        if (address.includes(city)) {
            coords = coordinate;
            break;
        }
    }
    
    if (coords) {
        document.getElementById('latitude').value = coords.lat.toFixed(6);
        document.getElementById('longitude').value = coords.lng.toFixed(6);
        currentConfig.latitude = coords.lat;
        currentConfig.longitude = coords.lng;
        
        showNotification(`地址"${address}"搜索成功！`);
    } else {
        // 使用默认坐标
        document.getElementById('latitude').value = '39.904200';
        document.getElementById('longitude').value = '116.407400';
        currentConfig.latitude = 39.904200;
        currentConfig.longitude = 116.407400;
        
        showNotification(`已设置地址"${address}"，请手动调整坐标`, 'warning');
    }
    
    saveToLocalStorage();
    syncToFrontend();
    
    // 隐藏搜索框
    document.getElementById('locationSearch').style.display = 'none';
    document.getElementById('searchAddress').value = '';
}

// 共享数据库功能
function saveToSharedDatabase(mediaInfo) {
    try {
        // 获取现有的共享数据
        let sharedData = JSON.parse(localStorage.getItem('sharedWeddingData') || '{}');
        
        // 确保数据结构存在
        if (!sharedData.media) {
            sharedData.media = [];
        }
        if (!sharedData.guests) {
            sharedData.guests = [];
        }
        if (!sharedData.config) {
            sharedData.config = {};
        }
        
        // 添加媒体信息
        sharedData.media.push({
            ...mediaInfo,
            uploadTime: new Date().toISOString(),
            uploader: 'admin'
        });
        
        // 同时保存当前配置
        sharedData.config = currentConfig;
        
        // 保存宾客数据
        const guestData = JSON.parse(localStorage.getItem('guestData') || '[]');
        sharedData.guests = guestData;
        
        // 保存到共享存储
        localStorage.setItem('sharedWeddingData', JSON.stringify(sharedData));
        
        console.log('数据已保存到共享数据库');
        
        // 触发存储事件，通知其他页面
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'sharedWeddingData',
            newValue: JSON.stringify(sharedData)
        }));
        
    } catch (error) {
        console.error('保存到共享数据库失败:', error);
        showNotification('数据保存失败', 'error');
    }
}

// 从共享数据库加载数据
function loadFromSharedDatabase() {
    try {
        const sharedData = JSON.parse(localStorage.getItem('sharedWeddingData') || '{}');
        
        if (sharedData.config) {
            // 合并配置数据
            currentConfig = { ...currentConfig, ...sharedData.config };
        }
        
        if (sharedData.media && sharedData.media.length > 0) {
            // 加载媒体数据
            currentConfig.media = sharedData.media;
            renderMediaGallery();
            updateMediaCount();
        }
        
        console.log('从共享数据库加载数据完成');
        
    } catch (error) {
        console.error('从共享数据库加载数据失败:', error);
    }
}

// 清空共享数据库
function clearSharedDatabase() {
    if (confirm('确定要清空所有共享数据吗？这将影响所有用户的查看！')) {
        localStorage.removeItem('sharedWeddingData');
        showNotification('共享数据已清空');
        console.log('共享数据库已清空');
    }
}

// 保存配置到共享数据库
function saveConfigToSharedDatabase() {
    try {
        // 获取现有的共享数据
        let sharedData = JSON.parse(localStorage.getItem('sharedWeddingData') || '{}');
        
        // 更新配置
        sharedData.config = currentConfig;
        
        // 保存回共享存储
        localStorage.setItem('sharedWeddingData', JSON.stringify(sharedData));
        
        console.log('配置已保存到共享数据库');
        
        // 触发存储事件，通知其他页面
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'sharedWeddingData',
            newValue: JSON.stringify(sharedData)
        }));
        
    } catch (error) {
        console.error('保存配置到共享数据库失败:', error);
    }
}

// 导出共享数据
function exportSharedData() {
    try {
        const sharedData = JSON.parse(localStorage.getItem('sharedWeddingData') || '{}');
        const dataStr = JSON.stringify(sharedData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `wedding-shared-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showNotification('共享数据导出成功');
    } catch (error) {
        console.error('导出共享数据失败:', error);
        showNotification('导出失败', 'error');
    }
}

// 设置保存按钮事件
function setupSaveButtonEvents() {
    // 为保存按钮添加事件监听器
    const saveBtn = document.querySelector('.save-btn');
    if (saveBtn) {
        // 移除旧的事件监听器（如果存在）
        saveBtn.onclick = null;
        
        // 添加新的事件监听器
        saveBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // 防止重复点击
            if (saveBtn.disabled) {
                console.log('按钮已禁用，防止重复点击');
                return;
            }
            
            handleSaveClick();
        });
        
        console.log('保存按钮事件已绑定');
    } else {
        console.log('未找到保存按钮');
    }
}
