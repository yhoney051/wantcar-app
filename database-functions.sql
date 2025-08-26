-- WantCar 데이터베이스 함수들
-- Supabase Dashboard > SQL Editor에서 실행

-- 입찰과 차량을 동시에 생성하는 RPC 함수
CREATE OR REPLACE FUNCTION create_bid_with_vehicle(
  p_request_id UUID,
  p_dealer_id UUID,
  p_vehicle_data JSONB,
  p_offer_price INTEGER,
  p_description TEXT DEFAULT NULL
)
RETURNS TABLE (
  bid_id UUID,
  vehicle_id UUID,
  success BOOLEAN,
  message TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_vehicle_id UUID;
  v_bid_id UUID;
BEGIN
  -- 중복 입찰 확인
  IF EXISTS (
    SELECT 1 FROM bids 
    WHERE dealer_id = p_dealer_id AND request_id = p_request_id
  ) THEN
    RETURN QUERY SELECT NULL::UUID, NULL::UUID, FALSE, '이미 이 요청에 대한 입찰이 존재합니다.';
    RETURN;
  END IF;

  -- 1. 차량 정보 생성
  INSERT INTO vehicles (
    brand, model, year, mileage, fuel_type, transmission, color,
    engine, displacement, options, accident_history, images,
    price, condition, inspection_date, negotiable
  )
  VALUES (
    (p_vehicle_data->>'brand')::VARCHAR,
    (p_vehicle_data->>'model')::VARCHAR,
    (p_vehicle_data->>'year')::INTEGER,
    (p_vehicle_data->>'mileage')::INTEGER,
    COALESCE((p_vehicle_data->>'fuel_type')::VARCHAR, '가솔린'),
    COALESCE((p_vehicle_data->>'transmission')::VARCHAR, '자동'),
    COALESCE((p_vehicle_data->>'color')::VARCHAR, ''),
    (p_vehicle_data->>'engine')::VARCHAR,
    (p_vehicle_data->>'displacement')::VARCHAR,
    COALESCE((p_vehicle_data->>'options')::TEXT[], ARRAY[]::TEXT[]),
    (p_vehicle_data->>'accident_history')::TEXT,
    COALESCE((p_vehicle_data->>'images')::TEXT[], ARRAY[]::TEXT[]),
    p_offer_price,
    COALESCE((p_vehicle_data->>'condition')::VARCHAR, '양호'),
    CASE 
      WHEN p_vehicle_data->>'inspection_date' IS NOT NULL 
      THEN (p_vehicle_data->>'inspection_date')::TIMESTAMP WITH TIME ZONE
      ELSE NULL
    END,
    COALESCE((p_vehicle_data->>'negotiable')::BOOLEAN, TRUE)
  )
  RETURNING id INTO v_vehicle_id;

  -- 2. 입찰 정보 생성
  INSERT INTO bids (
    request_id, dealer_id, vehicle_id, offer_price, description, status
  )
  VALUES (
    p_request_id, p_dealer_id, v_vehicle_id, p_offer_price, 
    COALESCE(p_description, ''), 'PENDING'
  )
  RETURNING id INTO v_bid_id;

  -- 성공 반환
  RETURN QUERY SELECT v_bid_id, v_vehicle_id, TRUE, '입찰이 성공적으로 생성되었습니다.';

EXCEPTION
  WHEN OTHERS THEN
    -- 에러 발생시 롤백 (함수 특성상 자동 롤백됨)
    RETURN QUERY SELECT NULL::UUID, NULL::UUID, FALSE, SQLERRM;
END;
$$;

-- 입찰 상태 업데이트 함수 (안전한 상태 전환)
CREATE OR REPLACE FUNCTION update_bid_status(
  p_bid_id UUID,
  p_new_status VARCHAR,
  p_user_id UUID,
  p_user_role VARCHAR
)
RETURNS TABLE (
  success BOOLEAN,
  message TEXT,
  updated_status VARCHAR
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_bid RECORD;
  v_request RECORD;
BEGIN
  -- 입찰 정보 조회
  SELECT * INTO v_bid FROM bids WHERE id = p_bid_id;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, '입찰을 찾을 수 없습니다.', NULL::VARCHAR;
    RETURN;
  END IF;

  -- 권한 확인
  IF p_user_role = 'DEALER' AND v_bid.dealer_id != p_user_id THEN
    RETURN QUERY SELECT FALSE, '권한이 없습니다.', NULL::VARCHAR;
    RETURN;
  END IF;

  IF p_user_role = 'BUYER' THEN
    SELECT * INTO v_request FROM car_requests WHERE id = v_bid.request_id;
    IF v_request.user_id != p_user_id THEN
      RETURN QUERY SELECT FALSE, '권한이 없습니다.', NULL::VARCHAR;
      RETURN;
    END IF;
  END IF;

  -- 상태 전환 규칙 확인
  IF v_bid.status = 'ACCEPTED' OR v_bid.status = 'REJECTED' THEN
    RETURN QUERY SELECT FALSE, '이미 처리된 입찰입니다.', v_bid.status::VARCHAR;
    RETURN;
  END IF;

  IF p_new_status NOT IN ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED') THEN
    RETURN QUERY SELECT FALSE, '유효하지 않은 상태입니다.', NULL::VARCHAR;
    RETURN;
  END IF;

  -- 상태 업데이트
  UPDATE bids 
  SET status = p_new_status::bid_status, updated_at = NOW()
  WHERE id = p_bid_id;

  RETURN QUERY SELECT TRUE, '상태가 성공적으로 업데이트되었습니다.', p_new_status;

EXCEPTION
  WHEN OTHERS THEN
    RETURN QUERY SELECT FALSE, SQLERRM, NULL::VARCHAR;
END;
$$;

-- 만료된 입찰 자동 처리 함수
CREATE OR REPLACE FUNCTION expire_old_bids()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  expired_count INTEGER;
BEGIN
  -- 30일 이상 된 PENDING 입찰을 EXPIRED로 변경
  UPDATE bids 
  SET status = 'EXPIRED', updated_at = NOW()
  WHERE status = 'PENDING' 
    AND created_at < NOW() - INTERVAL '30 days';
  
  GET DIAGNOSTICS expired_count = ROW_COUNT;
  
  RETURN expired_count;
END;
$$;

-- 함수 권한 설정
GRANT EXECUTE ON FUNCTION create_bid_with_vehicle TO authenticated;
GRANT EXECUTE ON FUNCTION update_bid_status TO authenticated;
GRANT EXECUTE ON FUNCTION expire_old_bids TO service_role;

-- 완료 확인
SELECT '데이터베이스 함수 생성 완료!' as status;