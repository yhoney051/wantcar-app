// 데이터베이스 초기 설정 스크립트
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')

const supabaseUrl = 'https://gkhragajudaweahuxupx.supabase.co'
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdraHJhZ2FqdWRhd2VhaHV4dXB4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1NTkzMjEzMiwiZXhwIjoyMDcxNTA4MTMyfQ.p2LpdhrHCjlDZ84haJ_uuX_Gf6ahuFHnGxE_fjp4B6Q'

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function setupDatabase() {
  console.log('🚀 데이터베이스 설정 시작...')
  
  try {
    // 1. 먼저 현재 테이블 상태 확인
    console.log('1. 현재 데이터베이스 상태 확인...')
    const { data: existingTables, error: checkError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')

    if (checkError) {
      console.log('❌ Table check error:', checkError.message)
    } else {
      console.log('📋 기존 테이블:', existingTables?.map(t => t.table_name) || 'none')
    }

    // 2. 직접 SQL 실행 시도 (Supabase 대시보드 SQL Editor를 시뮬레이션)
    console.log('2. SQL 직접 실행 시도...')
    
    // 간단한 테이블부터 생성 시도
    const simpleTableSQL = `
      CREATE TABLE IF NOT EXISTS test_table (
        id SERIAL PRIMARY KEY,
        name TEXT
      );
    `

    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceRoleKey}`,
          'apikey': serviceRoleKey
        },
        body: JSON.stringify({
          sql_query: simpleTableSQL
        })
      })
      
      const result = await response.text()
      console.log('SQL Response:', result)
      
    } catch (fetchError) {
      console.log('❌ Direct SQL execution failed:', fetchError.message)
    }

    // 2. 테이블 생성
    console.log('2. 테이블 생성...')
    const tablesSQL = `
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      email VARCHAR(255) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(50),
      role user_role DEFAULT 'BUYER',
      profile_image VARCHAR(500),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Dealer profiles table
    CREATE TABLE IF NOT EXISTS dealer_profiles (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      business_name VARCHAR(255) NOT NULL,
      business_number VARCHAR(100) UNIQUE NOT NULL,
      address TEXT NOT NULL,
      region VARCHAR(100) NOT NULL,
      description TEXT,
      rating DECIMAL(2,1) DEFAULT 0,
      total_reviews INTEGER DEFAULT 0,
      is_verified BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Car requests table
    CREATE TABLE IF NOT EXISTS car_requests (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      brand VARCHAR(100) NOT NULL,
      model VARCHAR(100) NOT NULL,
      year_from INTEGER NOT NULL,
      year_to INTEGER NOT NULL,
      mileage_max INTEGER,
      fuel_type VARCHAR(50),
      transmission VARCHAR(50),
      budget_min INTEGER NOT NULL,
      budget_max INTEGER NOT NULL,
      region VARCHAR(100) NOT NULL,
      color VARCHAR(50),
      options TEXT[],
      description TEXT,
      status request_status DEFAULT 'ACTIVE',
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Vehicles table
    CREATE TABLE IF NOT EXISTS vehicles (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      brand VARCHAR(100) NOT NULL,
      model VARCHAR(100) NOT NULL,
      year INTEGER NOT NULL,
      mileage INTEGER NOT NULL,
      fuel_type VARCHAR(50) NOT NULL,
      transmission VARCHAR(50) NOT NULL,
      color VARCHAR(50) NOT NULL,
      engine VARCHAR(100),
      displacement VARCHAR(50),
      options TEXT[],
      accident_history TEXT,
      images TEXT[],
      price INTEGER NOT NULL,
      negotiable BOOLEAN DEFAULT TRUE,
      condition VARCHAR(100) NOT NULL,
      inspection_date TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Bids table
    CREATE TABLE IF NOT EXISTS bids (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      request_id UUID NOT NULL REFERENCES car_requests(id) ON DELETE CASCADE,
      dealer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      vehicle_id UUID UNIQUE NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
      offer_price INTEGER NOT NULL,
      description TEXT,
      status bid_status DEFAULT 'PENDING',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Transactions table
    CREATE TABLE IF NOT EXISTS transactions (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      request_id UUID UNIQUE NOT NULL,
      bid_id UUID UNIQUE NOT NULL,
      buyer_id UUID NOT NULL,
      seller_id UUID NOT NULL,
      vehicle_id UUID NOT NULL,
      final_price INTEGER NOT NULL,
      payment_method VARCHAR(100) NOT NULL,
      contract_date TIMESTAMP WITH TIME ZONE NOT NULL,
      delivery_date TIMESTAMP WITH TIME ZONE,
      status transaction_status DEFAULT 'PENDING',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    `

    const { error: tablesError } = await supabase.rpc('exec_sql', { sql_query: tablesSQL })
    if (tablesError) {
      console.error('❌ Tables creation error:', tablesError)
      // Try direct query instead
      const { error: directError } = await supabase
        .from('information_schema.tables')
        .select('*')
      console.log('Direct query test error:', directError)
    } else {
      console.log('✅ Tables created successfully')
    }

    // 3. 테이블 목록 확인
    console.log('3. 생성된 테이블 확인...')
    const { data: tables, error: listError } = await supabase
      .rpc('exec_sql', { 
        sql_query: "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;" 
      })
    
    if (listError) {
      console.error('❌ Table listing error:', listError)
    } else {
      console.log('📋 생성된 테이블:', tables)
    }

    console.log('✅ 데이터베이스 설정 완료!')

  } catch (error) {
    console.error('❌ 데이터베이스 설정 실패:', error.message)
  }
}

setupDatabase()