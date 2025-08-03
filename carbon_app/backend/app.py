from flask import Flask, request, jsonify
from flask_cors import CORS # 引入 CORS，用於處理跨域請求
import time # 用於獲取時間戳

app = Flask(__name__)
CORS(app) # 啟用 CORS，允許前端網頁從不同網域呼叫此後端

# --- 模擬資料庫 (黑客松專案中簡化處理，實際應用會使用資料庫) ---
# 儲存使用者數據，key 為 user_id
user_data = {
    'user_001': {
        'total_distance_km': 0.0,
        'rides_completed': 0,
        'current_ride_active': False, # 追蹤是否有正在進行的騎行
        'ride_history': [] # 新增騎行歷史紀錄列表
    }
}

# 假設的減碳係數與點數轉換比例
CARBON_REDUCTION_PER_KM = 0.15 # 每公里減少 0.15 公斤碳排放
POINTS_PER_KM = 10 # 每公里獲得 10 點

# --- API 路由 ---

@app.route('/api/user/<user_id>/stats', methods=['GET'])
def get_user_stats(user_id):
    """
    獲取指定使用者的減碳與點數統計數據。
    """
    user = user_data.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    # 計算總累積減碳量和點數
    total_carbon_reduction = user['total_distance_km'] * CARBON_REDUCTION_PER_KM
    total_points = user['total_distance_km'] * POINTS_PER_KM

    response_data = {
        'totalCarbonReduction': f'{total_carbon_reduction:.2f}', # 格式化為小數點兩位
        'totalPoints': int(total_points), # 點數取整數
        'ridesCompleted': user['rides_completed'],
        'totalDistanceKm': user['total_distance_km'] # 新增總里程回傳
    }
    return jsonify(response_data)

@app.route('/api/user/<user_id>/history', methods=['GET'])
def get_user_history(user_id):
    """
    獲取指定使用者的騎行歷史紀錄。
    """
    user = user_data.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    # 返回最新的騎行紀錄，例如最近 10 筆
    return jsonify(user['ride_history'][-10:])

@app.route('/api/start_ride', methods=['POST'])
def start_ride():
    """
    模擬開始騎行。
    """
    data = request.get_json()
    user_id = data.get('userId')

    user = user_data.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    if user['current_ride_active']:
        return jsonify({'message': '您已有正在進行的騎行。'}), 400

    user['current_ride_active'] = True
    return jsonify({'message': '電動車租借成功，開始騎行！'})

@app.route('/api/end_ride', methods=['POST'])
def end_ride():
    """
    模擬結束騎行，並計算本次減碳與點數。
    """
    data = request.get_json()
    user_id = data.get('userId')
    distance = data.get('distance', 0.0) # 從前端獲取模擬騎行距離

    user = user_data.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    if not user['current_ride_active']:
        return jsonify({'message': '您沒有正在進行的騎行。'}), 400

    # 更新使用者數據
    user['total_distance_km'] += distance
    user['rides_completed'] += 1
    user['current_ride_active'] = False

    # 計算本次騎行的減碳量和點數
    carbon_reduction_this_ride = distance * CARBON_REDUCTION_PER_KM
    points_this_ride = distance * POINTS_PER_KM

    # 將本次騎行紀錄新增到歷史列表中
    user['ride_history'].append({
        'timestamp': time.time() * 1000, # 毫秒級時間戳
        'distance': distance,
        'carbonReduction': carbon_reduction_this_ride,
        'pointsEarned': int(points_this_ride)
    })

    return jsonify({
        'message': f'電動車歸還成功！本次騎行減少 {carbon_reduction_this_ride:.2f} 公斤碳排放，獲得 {int(points_this_ride)} 點。',
        'carbonReductionThisRide': f'{carbon_reduction_this_ride:.2f}',
        'pointsThisRide': int(points_this_ride)
    })

if __name__ == '__main__':
    # 在 5000 Port 運行，debug=True 會在程式碼修改時自動重啟
    # 確保您的前端網頁也能正確連接到這個地址
    app.run(debug=True, port=5000)
