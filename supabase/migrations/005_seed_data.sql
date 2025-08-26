-- Step 5: Insert initial test data
-- Execute this after step 4 in Supabase Dashboard > SQL Editor

-- Insert test users
INSERT INTO users (id, email, name, phone, role) VALUES 
  ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'buyer@test.com', '김구매', '010-1234-5678', 'BUYER'),
  ('b1c2d3e4-f5g6-7890-bcde-f21234567890', 'dealer@test.com', '이딜러', '010-9876-5432', 'DEALER'),
  ('c1d2e3f4-g5h6-7890-cdef-321234567890', 'admin@test.com', '관리자', '010-1111-2222', 'ADMIN');

-- Insert dealer profile
INSERT INTO dealer_profiles (user_id, business_name, business_number, address, region, description, is_verified) VALUES 
  ('b1c2d3e4-f5g6-7890-bcde-f21234567890', '이딜러 자동차', '123-45-67890', '서울시 강남구 테헤란로 123', '서울', '신뢰할 수 있는 중고차 전문 딜러입니다.', true);

-- Insert sample car requests
INSERT INTO car_requests (
  id, user_id, brand, model, year_from, year_to, budget_min, budget_max, 
  region, mileage_max, fuel_type, transmission, color, description, 
  status, expires_at
) VALUES 
  (
    'd1e2f3g4-h5i6-7890-defg-431234567890',
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    '현대', '소나타', 2020, 2023, 2500, 3500,
    '서울', 80000, '가솔린', '자동', '흰색',
    '깨끗한 차량을 찾고 있습니다. 무사고 차량 우대합니다.',
    'ACTIVE', NOW() + INTERVAL '30 days'
  ),
  (
    'e1f2g3h4-i5j6-7890-efgh-541234567890',
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'BMW', 'X3', 2019, 2022, 4000, 5500,
    '서울', 100000, '디젤', '자동', '검은색',
    'BMW X3를 찾고 있습니다. 옵션 많은 차량 선호합니다.',
    'ACTIVE', NOW() + INTERVAL '25 days'
  ),
  (
    'f1g2h3i4-j5k6-7890-fghi-651234567890',
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    '기아', 'K5', 2021, 2024, 3000, 4000,
    '경기', 60000, '하이브리드', '자동', '회색',
    'K5 하이브리드 모델을 찾습니다.',
    'ACTIVE', NOW() + INTERVAL '20 days'
  ),
  (
    'g1h2i3j4-k5l6-7890-ghij-761234567890',
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    '테슬라', 'Model 3', 2020, 2023, 4500, 6000,
    '서울', 50000, '전기', '자동', null,
    '테슬라 Model 3를 찾습니다. 배터리 상태 좋은 차량 희망합니다.',
    'ACTIVE', NOW() + INTERVAL '15 days'
  );

-- Insert sample vehicles
INSERT INTO vehicles (
  id, brand, model, year, mileage, fuel_type, transmission, color,
  engine, displacement, price, condition, options
) VALUES 
  (
    'h1i2j3k4-l5m6-7890-hijk-871234567890',
    '현대', '소나타', 2021, 45000, '가솔린', '자동', '흰색',
    '스마트스트림 G2.0', '2000cc', 3200, '우수',
    ARRAY['네비게이션', '후방카메라', '스마트키', '자동에어컨']
  ),
  (
    'i1j2k3l4-m5n6-7890-ijkl-981234567890',
    'BMW', 'X3', 2020, 65000, '디젤', '자동', '검은색',
    '2.0 디젤', '2000cc', 5100, '양호',
    ARRAY['파노라마선루프', '하만카돈', 'HUD', '어댑티브크루즈']
  );

-- Insert sample bids
INSERT INTO bids (
  id, request_id, dealer_id, vehicle_id, offer_price, description, status
) VALUES 
  (
    'j1k2l3m4-n5o6-7890-jklm-a91234567890',
    'd1e2f3g4-h5i6-7890-defg-431234567890',
    'b1c2d3e4-f5g6-7890-bcde-f21234567890',
    'h1i2j3k4-l5m6-7890-hijk-871234567890',
    3200,
    '2021년식 소나타 무사고 차량입니다. 정기점검 완료되었으며 차량 상태가 매우 좋습니다.',
    'PENDING'
  ),
  (
    'k1l2m3n4-o5p6-7890-klmn-ba1234567890',
    'e1f2g3h4-i5j6-7890-efgh-541234567890',
    'b1c2d3e4-f5g6-7890-bcde-f21234567890',
    'i1j2k3l4-m5n6-7890-ijkl-981234567890',
    5100,
    'BMW X3 2020년식입니다. 옵션이 풀옵션에 가깝고 관리 상태가 우수합니다.',
    'PENDING'
  );