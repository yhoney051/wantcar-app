-- Step 3: Create indexes and triggers
-- Execute this after step 2 in Supabase Dashboard > SQL Editor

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