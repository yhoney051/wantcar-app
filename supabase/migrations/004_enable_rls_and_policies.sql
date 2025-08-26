-- Step 4: Enable Row Level Security and create policies
-- Execute this after step 3 in Supabase Dashboard > SQL Editor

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