-- WantCar 데이터베이스 초기 설정
-- Supabase Dashboard > SQL Editor에서 실행

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create UserRole enum
CREATE TYPE user_role AS ENUM ('BUYER', 'DEALER', 'ADMIN');

-- Create RequestStatus enum  
CREATE TYPE request_status AS ENUM ('ACTIVE', 'EXPIRED', 'MATCHED', 'CANCELLED');

-- Create BidStatus enum
CREATE TYPE bid_status AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED');

-- Create TransactionStatus enum
CREATE TYPE transaction_status AS ENUM ('PENDING', 'CONFIRMED', 'PAID', 'COMPLETED', 'CANCELLED');

-- Users table
CREATE TABLE users (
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
CREATE TABLE dealer_profiles (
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
CREATE TABLE car_requests (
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
CREATE TABLE vehicles (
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
CREATE TABLE bids (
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
CREATE TABLE transactions (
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

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_dealer_profiles_user_id ON dealer_profiles(user_id);
CREATE INDEX idx_car_requests_user_id ON car_requests(user_id);
CREATE INDEX idx_car_requests_status ON car_requests(status);
CREATE INDEX idx_car_requests_brand_model ON car_requests(brand, model);
CREATE INDEX idx_bids_request_id ON bids(request_id);
CREATE INDEX idx_bids_dealer_id ON bids(dealer_id);
CREATE INDEX idx_bids_status ON bids(status);
CREATE INDEX idx_vehicles_brand_model ON vehicles(brand, model);
CREATE INDEX idx_vehicles_year ON vehicles(year);
CREATE INDEX idx_vehicles_price ON vehicles(price);

-- Enable Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dealer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE car_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Users can read their own profile
CREATE POLICY users_own_profile ON users FOR ALL USING (auth.uid()::text = id::text);

-- Everyone can read public user info (for dealer profiles, etc)
CREATE POLICY users_public_read ON users FOR SELECT USING (true);

-- Dealer profiles - dealers can manage their own, others can read
CREATE POLICY dealer_profiles_own ON dealer_profiles FOR ALL USING (auth.uid()::text = user_id::text);
CREATE POLICY dealer_profiles_public_read ON dealer_profiles FOR SELECT USING (true);

-- Car requests - users can manage their own, dealers can read all active ones
CREATE POLICY car_requests_own ON car_requests FOR ALL USING (auth.uid()::text = user_id::text);
CREATE POLICY car_requests_dealer_read ON car_requests FOR SELECT USING (
  EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'DEALER')
);

-- Vehicles - only the owner (dealer) can manage
CREATE POLICY vehicles_dealer_own ON vehicles FOR ALL USING (
  EXISTS (
    SELECT 1 FROM bids b 
    JOIN users u ON b.dealer_id = u.id 
    WHERE b.vehicle_id = vehicles.id 
    AND u.id::text = auth.uid()::text
  )
);

-- Bids - dealers can manage their own, request owners can read
CREATE POLICY bids_dealer_own ON bids FOR ALL USING (auth.uid()::text = dealer_id::text);
CREATE POLICY bids_request_owner_read ON bids FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM car_requests cr 
    WHERE cr.id = bids.request_id 
    AND cr.user_id::text = auth.uid()::text
  )
);

-- Transactions - involved parties can read/update
CREATE POLICY transactions_parties ON transactions FOR ALL USING (
  auth.uid()::text = buyer_id::text OR auth.uid()::text = seller_id::text
);

-- Update trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create update triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_dealer_profiles_updated_at BEFORE UPDATE ON dealer_profiles FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_car_requests_updated_at BEFORE UPDATE ON car_requests FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_bids_updated_at BEFORE UPDATE ON bids FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- 완료 확인
SELECT 'WantCar 데이터베이스 설정 완료!' as status;