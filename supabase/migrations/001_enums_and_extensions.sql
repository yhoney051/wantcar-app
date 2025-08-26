-- Step 1: Enable extensions and create enums
-- Execute this first in Supabase Dashboard > SQL Editor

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