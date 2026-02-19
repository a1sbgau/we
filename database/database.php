<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// 处理预检请求
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

$dataFile = __DIR__ . '/wedding_data.json';

// 确保数据文件存在
if (!file_exists($dataFile)) {
    $defaultData = [
        'config' => [
            'groomName' => '张三',
            'brideName' => '李四',
            'weddingDate' => '2026-12-25T14:00',
            'weddingVenue' => '北京·香格里拉大酒店',
            'latitude' => 39.904200,
            'longitude' => 116.407400,
            'invitationText' => '诚挚邀请您见证我们的幸福时刻',
            'loveStory' => '我们的爱情故事从这里开始...',
            'lastUpdated' => ''
        ],
        'media' => [],
        'guests' => [],
        'statistics' => [
            'totalViews' => 0,
            'totalGuests' => 0,
            'totalMessages' => 0,
            'lastUpdated' => ''
        ]
    ];
    file_put_contents($dataFile, json_encode($defaultData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

function loadData() {
    global $dataFile;
    $data = file_get_contents($dataFile);
    return json_decode($data, true);
}

function saveData($data) {
    global $dataFile;
    $data['config']['lastUpdated'] = date('Y-m-d H:i:s');
    $data['statistics']['lastUpdated'] = date('Y-m-d H:i:s');
    return file_put_contents($dataFile, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);

try {
    switch ($method) {
        case 'GET':
            $action = $_GET['action'] ?? 'getAll';
            $data = loadData();
            
            switch ($action) {
                case 'getAll':
                    echo json_encode(['success' => true, 'data' => $data]);
                    break;
                case 'getConfig':
                    echo json_encode(['success' => true, 'data' => $data['config']]);
                    break;
                case 'getMedia':
                    echo json_encode(['success' => true, 'data' => $data['media']]);
                    break;
                case 'getGuests':
                    echo json_encode(['success' => true, 'data' => $data['guests']]);
                    break;
                case 'getStats':
                    // 更新统计数据
                    $data['statistics']['totalGuests'] = count($data['guests']);
                    $data['statistics']['totalMessages'] = count(array_filter($data['guests'], function($guest) {
                        return !empty($guest['message']);
                    }));
                    $data['statistics']['totalViews']++;
                    saveData($data);
                    echo json_encode(['success' => true, 'data' => $data['statistics']]);
                    break;
                default:
                    echo json_encode(['success' => false, 'message' => '未知操作']);
            }
            break;
            
        case 'POST':
            $action = $input['action'] ?? '';
            $data = loadData();
            
            switch ($action) {
                case 'saveConfig':
                    $data['config'] = array_merge($data['config'], $input['config']);
                    if (saveData($data)) {
                        echo json_encode(['success' => true, 'message' => '配置保存成功']);
                    } else {
                        echo json_encode(['success' => false, 'message' => '配置保存失败']);
                    }
                    break;
                    
                case 'addMedia':
                    $mediaInfo = $input['media'];
                    $mediaInfo['id'] = time() . '_' . rand(1000, 9999);
                    $mediaInfo['uploadTime'] = date('Y-m-d H:i:s');
                    $mediaInfo['uploader'] = 'admin';
                    
                    $data['media'][] = $mediaInfo;
                    if (saveData($data)) {
                        echo json_encode(['success' => true, 'message' => '媒体文件保存成功', 'id' => $mediaInfo['id']]);
                    } else {
                        echo json_encode(['success' => false, 'message' => '媒体文件保存失败']);
                    }
                    break;
                    
                case 'deleteMedia':
                    $mediaId = $input['mediaId'];
                    $data['media'] = array_filter($data['media'], function($item) use ($mediaId) {
                        return $item['id'] != $mediaId;
                    });
                    $data['media'] = array_values($data['media']); // 重新索引
                    
                    if (saveData($data)) {
                        echo json_encode(['success' => true, 'message' => '媒体文件删除成功']);
                    } else {
                        echo json_encode(['success' => false, 'message' => '媒体文件删除失败']);
                    }
                    break;
                    
                case 'addGuest':
                    $guestInfo = $input['guest'];
                    $guestInfo['id'] = time() . '_' . rand(1000, 9999);
                    $guestInfo['submitTime'] = date('Y-m-d H:i:s');
                    
                    $data['guests'][] = $guestInfo;
                    if (saveData($data)) {
                        echo json_encode(['success' => true, 'message' => '宾客信息保存成功', 'id' => $guestInfo['id']]);
                    } else {
                        echo json_encode(['success' => false, 'message' => '宾客信息保存失败']);
                    }
                    break;
                    
                case 'deleteGuest':
                    $guestId = $input['guestId'];
                    $data['guests'] = array_filter($data['guests'], function($item) use ($guestId) {
                        return $item['id'] != $guestId;
                    });
                    $data['guests'] = array_values($data['guests']); // 重新索引
                    
                    if (saveData($data)) {
                        echo json_encode(['success' => true, 'message' => '宾客信息删除成功']);
                    } else {
                        echo json_encode(['success' => false, 'message' => '宾客信息删除失败']);
                    }
                    break;
                    
                default:
                    echo json_encode(['success' => false, 'message' => '未知操作']);
            }
            break;
            
        default:
            echo json_encode(['success' => false, 'message' => '不支持的请求方法']);
    }
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => '服务器错误: ' . $e->getMessage()]);
}
?>
