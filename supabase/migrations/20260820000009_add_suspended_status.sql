-- Add SUSPENDED status to ngo_verification_status enum.
-- Allows platform administrators to temporarily suspend an NGO's active access.

alter type public.ngo_verification_status add value if not exists 'SUSPENDED';
