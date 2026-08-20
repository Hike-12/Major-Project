-- ResourceBridge foundation: platform-role / NGO-role / NGO-verification enums.
--
-- Locked user model:
--   * Platform Admin  -> PLATFORM_ADMIN (not tied to any NGO, never created through public signup)
--   * NGO user        -> NGO_ADMIN | NGO_MEMBER (membership-scoped role on ngo_members)
-- There is NO authenticated Volunteer / Donor / Beneficiary platform role.

create type public.user_platform_role as enum ('NGO', 'PLATFORM_ADMIN');

create type public.ngo_role as enum ('NGO_ADMIN', 'NGO_MEMBER');

create type public.ngo_verification_status as enum ('PENDING', 'VERIFIED', 'REJECTED');