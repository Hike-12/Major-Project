-- ==============================================================================
-- ResourceBridge Migration: Analytics Foundation & Metrics Engine
-- Migration ID: 20260826000001_analytics_foundation.sql
-- Module: features/analytics
-- ==============================================================================

-- 1. Performance Indexes for Analytical Queries
CREATE INDEX IF NOT EXISTS idx_distributions_org_date 
  ON public.resource_distributions (ngo_id, distributed_at DESC);

CREATE INDEX IF NOT EXISTS idx_distributions_date 
  ON public.resource_distributions (distributed_at DESC);

CREATE INDEX IF NOT EXISTS idx_donations_status_created 
  ON public.donations (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_donation_claims_org_claimed 
  ON public.donation_claims (ngo_id, claimed_at DESC);

CREATE INDEX IF NOT EXISTS idx_ngo_resources_org_cat_status 
  ON public.ngo_resources (ngo_id, category, status);

CREATE INDEX IF NOT EXISTS idx_drive_registrations_attendance 
  ON public.drive_registrations (attendance_status, registered_at DESC);

-- ==============================================================================
-- 2. Platform-Wide Analytics RPC
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_platform_analytics_kpis(p_days INT DEFAULT 30)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin BOOLEAN;
  v_window_start TIMESTAMPTZ;
  v_result JSONB;
  
  -- Donation metrics
  v_total_donations INT := 0;
  v_window_donations INT := 0;
  v_active_donations INT := 0;
  v_claimed_donations INT := 0;
  v_received_donations INT := 0;
  v_expired_donations INT := 0;
  v_cancelled_donations INT := 0;
  v_claim_rate NUMERIC := 0;
  v_receipt_conversion NUMERIC := 0;
  v_expiration_rate NUMERIC := 0;
  v_avg_claim_latency_hours NUMERIC := 0;
  v_avg_receipt_turnaround_hours NUMERIC := 0;

  -- Resources & Distributions
  v_total_resources_count INT := 0;
  v_total_distributions_count INT := 0;
  v_allocation_ratio NUMERIC := 0;
  v_total_allocated_qty NUMERIC := 0;
  v_total_resource_qty NUMERIC := 0;
  v_category_volume JSONB := '[]'::jsonb;
  v_distribution_category_volume JSONB := '[]'::jsonb;

  -- NGO Network Metrics
  v_total_ngos INT := 0;
  v_verified_ngos INT := 0;
  v_pending_ngos INT := 0;
  v_active_ngos INT := 0;

  -- Beneficiary Reach
  v_total_active_beneficiaries INT := 0;
  v_assisted_beneficiaries_window INT := 0;
  v_beneficiary_coverage_rate NUMERIC := 0;

  -- Volunteer & Drives
  v_total_drives INT := 0;
  v_completed_drives INT := 0;
  v_total_volunteer_registrations INT := 0;
  v_present_registrations INT := 0;
  v_attendance_rate NUMERIC := 0;
  v_total_volunteer_hours NUMERIC := 0;
BEGIN
  -- Authorization Guard: Platform Admin Only
  v_is_admin := public.is_platform_admin();
  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'Access denied: Platform Admin authorization required.'
      USING ERRCODE = '42501';
  END IF;

  v_window_start := CASE 
    WHEN p_days IS NULL OR p_days <= 0 THEN '1970-01-01 00:00:00+00'::TIMESTAMPTZ
    ELSE now() - (p_days || ' days')::INTERVAL
  END;

  -- 1. Donation Aggregations
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE created_at >= v_window_start),
    COUNT(*) FILTER (WHERE status = 'ACTIVE'),
    COUNT(*) FILTER (WHERE status = 'CLAIMED'),
    COUNT(*) FILTER (WHERE status = 'RECEIVED'),
    COUNT(*) FILTER (WHERE status = 'EXPIRED'),
    COUNT(*) FILTER (WHERE status = 'CANCELLED')
  INTO
    v_total_donations,
    v_window_donations,
    v_active_donations,
    v_claimed_donations,
    v_received_donations,
    v_expired_donations,
    v_cancelled_donations
  FROM public.donations;

  -- Calculate Rates (Handling Division by Zero)
  IF (v_total_donations - v_cancelled_donations) > 0 THEN
    v_claim_rate := ROUND(
      ((v_claimed_donations + v_received_donations)::NUMERIC / (v_total_donations - v_cancelled_donations)::NUMERIC) * 100,
      2
    );
    v_expiration_rate := ROUND(
      (v_expired_donations::NUMERIC / (v_total_donations - v_cancelled_donations)::NUMERIC) * 100,
      2
    );
  END IF;

  IF (v_claimed_donations + v_received_donations) > 0 THEN
    v_receipt_conversion := ROUND(
      (v_received_donations::NUMERIC / (v_claimed_donations + v_received_donations)::NUMERIC) * 100,
      2
    );
  END IF;

  -- Average Claim Latency & Receipt Turnaround
  SELECT
    COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (dc.claimed_at - d.created_at)) / 3600)::NUMERIC, 2), 0)
  INTO v_avg_claim_latency_hours
  FROM public.donation_claims dc
  JOIN public.donations d ON dc.donation_id = d.id
  WHERE dc.claimed_at >= v_window_start;

  SELECT
    COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (dc.received_at - dc.claimed_at)) / 3600)::NUMERIC, 2), 0)
  INTO v_avg_receipt_turnaround_hours
  FROM public.donation_claims dc
  WHERE dc.received_at IS NOT NULL AND dc.received_at >= v_window_start;

  -- 2. Resources & Allocation Aggregations
  SELECT
    COUNT(*),
    COALESCE(SUM(quantity), 0),
    COALESCE(SUM(allocated_quantity), 0)
  INTO
    v_total_resources_count,
    v_total_resource_qty,
    v_total_allocated_qty
  FROM public.ngo_resources;

  IF v_total_resource_qty > 0 THEN
    v_allocation_ratio := ROUND((v_total_allocated_qty / v_total_resource_qty) * 100, 2);
  END IF;

  -- Category Volume Breakdown (Grouped by Category + Unit)
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'category', category,
        'unit', unit,
        'totalQuantity', total_qty,
        'allocatedQuantity', alloc_qty,
        'remainingQuantity', (total_qty - alloc_qty),
        'resourceCount', res_count
      )
    ),
    '[]'::jsonb
  )
  INTO v_category_volume
  FROM (
    SELECT
      category,
      unit,
      SUM(quantity) AS total_qty,
      SUM(allocated_quantity) AS alloc_qty,
      COUNT(*) AS res_count
    FROM public.ngo_resources
    GROUP BY category, unit
    ORDER BY total_qty DESC
  ) cat_sub;

  -- Distribution Category Breakdown (In Selected Window)
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'category', category,
        'unit', unit,
        'distributedQuantity', dist_qty,
        'distributionCount', dist_count
      )
    ),
    '[]'::jsonb
  )
  INTO v_distribution_category_volume
  FROM (
    SELECT
      category,
      unit,
      SUM(quantity) AS dist_qty,
      COUNT(*) AS dist_count
    FROM public.resource_distributions
    WHERE distributed_at >= v_window_start
    GROUP BY category, unit
    ORDER BY dist_qty DESC
  ) dist_sub;

  SELECT COUNT(*) INTO v_total_distributions_count
  FROM public.resource_distributions
  WHERE distributed_at >= v_window_start;

  -- 3. NGO Network Metrics
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE verification_status = 'VERIFIED'),
    COUNT(*) FILTER (WHERE verification_status = 'PENDING')
  INTO
    v_total_ngos,
    v_verified_ngos,
    v_pending_ngos
  FROM public.ngos;

  -- Active NGOs in window: NGOs with claims or distributions
  SELECT COUNT(DISTINCT org_id) INTO v_active_ngos
  FROM (
    SELECT ngo_id AS org_id FROM public.donation_claims WHERE claimed_at >= v_window_start
    UNION
    SELECT ngo_id AS org_id FROM public.resource_distributions WHERE distributed_at >= v_window_start
  ) active_orgs;

  -- 4. Beneficiary Reach
  SELECT COUNT(*) INTO v_total_active_beneficiaries
  FROM public.beneficiaries
  WHERE status = 'ACTIVE';

  SELECT COUNT(DISTINCT beneficiary_id) INTO v_assisted_beneficiaries_window
  FROM public.resource_distributions
  WHERE distributed_at >= v_window_start;

  IF v_total_active_beneficiaries > 0 THEN
    v_beneficiary_coverage_rate := ROUND(
      (v_assisted_beneficiaries_window::NUMERIC / v_total_active_beneficiaries::NUMERIC) * 100,
      2
    );
  END IF;

  -- 5. Drives & Volunteer Engagement
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE status = 'COMPLETED')
  INTO
    v_total_drives,
    v_completed_drives
  FROM public.drives
  WHERE event_date >= (v_window_start::DATE);

  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE attendance_status = 'PRESENT'),
    COALESCE(SUM(volunteer_hours) FILTER (WHERE attendance_status = 'PRESENT'), 0)
  INTO
    v_total_volunteer_registrations,
    v_present_registrations,
    v_total_volunteer_hours
  FROM public.drive_registrations dr
  JOIN public.drives d ON dr.drive_id = d.id
  WHERE dr.registration_status = 'REGISTERED' AND d.event_date >= (v_window_start::DATE);

  IF v_total_volunteer_registrations > 0 THEN
    v_attendance_rate := ROUND(
      (v_present_registrations::NUMERIC / v_total_volunteer_registrations::NUMERIC) * 100,
      2
    );
  END IF;

  -- Build Result JSON
  v_result := jsonb_build_object(
    'timeWindowDays', p_days,
    'donations', jsonb_build_object(
      'total', v_total_donations,
      'inWindow', v_window_donations,
      'active', v_active_donations,
      'claimed', v_claimed_donations,
      'received', v_received_donations,
      'expired', v_expired_donations,
      'cancelled', v_cancelled_donations,
      'claimRate', v_claim_rate,
      'receiptConversion', v_receipt_conversion,
      'expirationRate', v_expiration_rate,
      'avgClaimLatencyHours', v_avg_claim_latency_hours,
      'avgReceiptTurnaroundHours', v_avg_receipt_turnaround_hours
    ),
    'inventoryAndDistributions', jsonb_build_object(
      'totalResourcesCount', v_total_resources_count,
      'totalDistributionsCount', v_total_distributions_count,
      'allocationRatio', v_allocation_ratio,
      'totalResourceQuantity', v_total_resource_qty,
      'totalAllocatedQuantity', v_total_allocated_qty,
      'categoryBreakdown', v_category_volume,
      'distributionBreakdown', v_distribution_category_volume
    ),
    'ngoNetwork', jsonb_build_object(
      'totalNgos', v_total_ngos,
      'verifiedNgos', v_verified_ngos,
      'pendingNgos', v_pending_ngos,
      'activeNgosInWindow', v_active_ngos
    ),
    'beneficiaries', jsonb_build_object(
      'totalActive', v_total_active_beneficiaries,
      'assistedInWindow', v_assisted_beneficiaries_window,
      'coverageRate', v_beneficiary_coverage_rate
    ),
    'volunteers', jsonb_build_object(
      'totalDrives', v_total_drives,
      'completedDrives', v_completed_drives,
      'totalRegistrations', v_total_volunteer_registrations,
      'presentRegistrations', v_present_registrations,
      'attendanceRate', v_attendance_rate,
      'totalVolunteerHours', v_total_volunteer_hours
    )
  );

  RETURN v_result;
END;
$$;

-- ==============================================================================
-- 3. Platform-Wide Trends Time-Series RPC
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_platform_analytics_trends(p_days INT DEFAULT 30)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin BOOLEAN;
  v_days INT;
  v_start_date DATE;
  v_result JSONB;
BEGIN
  -- Authorization Guard
  v_is_admin := public.is_platform_admin();
  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'Access denied: Platform Admin authorization required.'
      USING ERRCODE = '42501';
  END IF;

  v_days := COALESCE(p_days, 30);
  IF v_days <= 0 THEN v_days := 30; END IF;
  IF v_days > 365 THEN v_days := 365; END IF;
  v_start_date := (CURRENT_DATE - (v_days - 1));

  WITH date_series AS (
    SELECT generate_series(v_start_date, CURRENT_DATE, '1 day'::INTERVAL)::DATE AS day_date
  ),
  daily_donations AS (
    SELECT created_at::DATE AS day_date, COUNT(*) AS count
    FROM public.donations
    WHERE created_at::DATE >= v_start_date
    GROUP BY created_at::DATE
  ),
  daily_claims AS (
    SELECT claimed_at::DATE AS day_date, COUNT(*) AS count
    FROM public.donation_claims
    WHERE claimed_at::DATE >= v_start_date
    GROUP BY claimed_at::DATE
  ),
  daily_receipts AS (
    SELECT received_at::DATE AS day_date, COUNT(*) AS count
    FROM public.donation_claims
    WHERE received_at IS NOT NULL AND received_at::DATE >= v_start_date
    GROUP BY received_at::DATE
  ),
  daily_distributions AS (
    SELECT
      distributed_at::DATE AS day_date,
      COUNT(*) AS count,
      COUNT(DISTINCT beneficiary_id) AS distinct_beneficiaries
    FROM public.resource_distributions
    WHERE distributed_at::DATE >= v_start_date
    GROUP BY distributed_at::DATE
  )
  SELECT jsonb_agg(
    jsonb_build_object(
      'date', to_char(ds.day_date, 'YYYY-MM-DD'),
      'donationsCreated', COALESCE(dd.count, 0),
      'donationsClaimed', COALESCE(dc.count, 0),
      'donationsReceived', COALESCE(dr.count, 0),
      'distributionsCount', COALESCE(ddist.count, 0),
      'beneficiariesAssisted', COALESCE(ddist.distinct_beneficiaries, 0)
    )
    ORDER BY ds.day_date ASC
  )
  INTO v_result
  FROM date_series ds
  LEFT JOIN daily_donations dd ON ds.day_date = dd.day_date
  LEFT JOIN daily_claims dc ON ds.day_date = dc.day_date
  LEFT JOIN daily_receipts dr ON ds.day_date = dr.day_date
  LEFT JOIN daily_distributions ddist ON ds.day_date = ddist.day_date;

  RETURN COALESCE(v_result, '[]'::jsonb);
END;
$$;

-- ==============================================================================
-- 4. NGO-Scoped Analytics RPC
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_ngo_analytics_kpis(p_ngo_id UUID, p_days INT DEFAULT 30)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_can_access BOOLEAN;
  v_window_start TIMESTAMPTZ;
  v_result JSONB;

  -- Donations / Intake
  v_claims_count INT := 0;
  v_received_count INT := 0;
  v_intake_conversion NUMERIC := 0;
  v_avg_receipt_turnaround_hours NUMERIC := 0;

  -- Inventory & Allocation
  v_total_resources_count INT := 0;
  v_total_resource_qty NUMERIC := 0;
  v_total_allocated_qty NUMERIC := 0;
  v_total_remaining_qty NUMERIC := 0;
  v_allocation_ratio NUMERIC := 0;
  v_category_volume JSONB := '[]'::jsonb;

  -- Distribution in Window
  v_total_distributions_count INT := 0;
  v_distribution_category_volume JSONB := '[]'::jsonb;

  -- Beneficiaries
  v_active_beneficiaries_count INT := 0;
  v_assisted_beneficiaries_window INT := 0;
  v_coverage_rate NUMERIC := 0;

  -- Drives & Volunteers
  v_total_drives INT := 0;
  v_total_registrations INT := 0;
  v_present_registrations INT := 0;
  v_attendance_rate NUMERIC := 0;
  v_total_volunteer_hours NUMERIC := 0;
BEGIN
  -- Authorization Guard: Platform Admin OR verified member of p_ngo_id
  v_can_access := public.is_platform_admin() OR public.is_ngo_member(p_ngo_id);
  IF NOT v_can_access THEN
    RAISE EXCEPTION 'Access denied: You are not authorized to view analytics for this organization.'
      USING ERRCODE = '42501';
  END IF;

  v_window_start := CASE 
    WHEN p_days IS NULL OR p_days <= 0 THEN '1970-01-01 00:00:00+00'::TIMESTAMPTZ
    ELSE now() - (p_days || ' days')::INTERVAL
  END;

  -- 1. Claims & Intake
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE status = 'RECEIVED' OR received_at IS NOT NULL),
    COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (received_at - claimed_at)) / 3600) FILTER (WHERE received_at IS NOT NULL)::NUMERIC, 2), 0)
  INTO
    v_claims_count,
    v_received_count,
    v_avg_receipt_turnaround_hours
  FROM public.donation_claims
  WHERE ngo_id = p_ngo_id AND claimed_at >= v_window_start;

  IF v_claims_count > 0 THEN
    v_intake_conversion := ROUND((v_received_count::NUMERIC / v_claims_count::NUMERIC) * 100, 2);
  END IF;

  -- 2. Inventory & Stock Status
  SELECT
    COUNT(*),
    COALESCE(SUM(quantity), 0),
    COALESCE(SUM(allocated_quantity), 0),
    COALESCE(SUM(quantity - allocated_quantity), 0)
  INTO
    v_total_resources_count,
    v_total_resource_qty,
    v_total_allocated_qty,
    v_total_remaining_qty
  FROM public.ngo_resources
  WHERE ngo_id = p_ngo_id;

  IF v_total_resource_qty > 0 THEN
    v_allocation_ratio := ROUND((v_total_allocated_qty / v_total_resource_qty) * 100, 2);
  END IF;

  -- Category Volume Breakdown (Grouped by Category + Unit)
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'category', category,
        'unit', unit,
        'totalQuantity', total_qty,
        'allocatedQuantity', alloc_qty,
        'remainingQuantity', (total_qty - alloc_qty),
        'resourceCount', res_count,
        'status', status
      )
    ),
    '[]'::jsonb
  )
  INTO v_category_volume
  FROM (
    SELECT
      category,
      unit,
      status,
      SUM(quantity) AS total_qty,
      SUM(allocated_quantity) AS alloc_qty,
      COUNT(*) AS res_count
    FROM public.ngo_resources
    WHERE ngo_id = p_ngo_id
    GROUP BY category, unit, status
    ORDER BY total_qty DESC
  ) cat_sub;

  -- 3. Distributions in Window
  SELECT
    COUNT(*),
    COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'category', category,
          'unit', unit,
          'distributedQuantity', dist_qty,
          'distributionCount', dist_count
        )
      ),
      '[]'::jsonb
    )
  INTO
    v_total_distributions_count,
    v_distribution_category_volume
  FROM (
    SELECT
      category,
      unit,
      SUM(quantity) AS dist_qty,
      COUNT(*) AS dist_count
    FROM public.resource_distributions
    WHERE ngo_id = p_ngo_id AND distributed_at >= v_window_start
    GROUP BY category, unit
    ORDER BY dist_qty DESC
  ) dist_sub;

  -- 4. Beneficiaries
  SELECT COUNT(*) INTO v_active_beneficiaries_count
  FROM public.beneficiaries
  WHERE ngo_id = p_ngo_id AND status = 'ACTIVE';

  SELECT COUNT(DISTINCT beneficiary_id) INTO v_assisted_beneficiaries_window
  FROM public.resource_distributions
  WHERE ngo_id = p_ngo_id AND distributed_at >= v_window_start;

  IF v_active_beneficiaries_count > 0 THEN
    v_coverage_rate := ROUND(
      (v_assisted_beneficiaries_window::NUMERIC / v_active_beneficiaries_count::NUMERIC) * 100,
      2
    );
  END IF;

  -- 5. Drives & Volunteers
  SELECT COUNT(*) INTO v_total_drives
  FROM public.drives
  WHERE ngo_id = p_ngo_id AND event_date >= (v_window_start::DATE);

  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE dr.attendance_status = 'PRESENT'),
    COALESCE(SUM(dr.volunteer_hours) FILTER (WHERE dr.attendance_status = 'PRESENT'), 0)
  INTO
    v_total_registrations,
    v_present_registrations,
    v_total_volunteer_hours
  FROM public.drive_registrations dr
  JOIN public.drives d ON dr.drive_id = d.id
  WHERE d.ngo_id = p_ngo_id AND dr.registration_status = 'REGISTERED' AND d.event_date >= (v_window_start::DATE);

  IF v_total_registrations > 0 THEN
    v_attendance_rate := ROUND(
      (v_present_registrations::NUMERIC / v_total_registrations::NUMERIC) * 100,
      2
    );
  END IF;

  -- Build Result JSON
  v_result := jsonb_build_object(
    'ngoId', p_ngo_id,
    'timeWindowDays', p_days,
    'intake', jsonb_build_object(
      'claimedCount', v_claims_count,
      'receivedCount', v_received_count,
      'conversionRate', v_intake_conversion,
      'avgTurnaroundHours', v_avg_receipt_turnaround_hours
    ),
    'inventory', jsonb_build_object(
      'totalResourcesCount', v_total_resources_count,
      'totalQuantity', v_total_resource_qty,
      'allocatedQuantity', v_total_allocated_qty,
      'remainingQuantity', v_total_remaining_qty,
      'allocationRatio', v_allocation_ratio,
      'categoryBreakdown', v_category_volume
    ),
    'distributions', jsonb_build_object(
      'totalDistributionsCount', v_total_distributions_count,
      'categoryBreakdown', v_distribution_category_volume
    ),
    'beneficiaries', jsonb_build_object(
      'totalActive', v_active_beneficiaries_count,
      'assistedInWindow', v_assisted_beneficiaries_window,
      'coverageRate', v_coverage_rate
    ),
    'volunteers', jsonb_build_object(
      'totalDrives', v_total_drives,
      'totalRegistrations', v_total_registrations,
      'presentRegistrations', v_present_registrations,
      'attendanceRate', v_attendance_rate,
      'totalVolunteerHours', v_total_volunteer_hours
    )
  );

  RETURN v_result;
END;
$$;

-- ==============================================================================
-- 5. NGO-Scoped Trends Time-Series RPC
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_ngo_analytics_trends(p_ngo_id UUID, p_days INT DEFAULT 30)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_can_access BOOLEAN;
  v_days INT;
  v_start_date DATE;
  v_result JSONB;
BEGIN
  -- Authorization Guard
  v_can_access := public.is_platform_admin() OR public.is_ngo_member(p_ngo_id);
  IF NOT v_can_access THEN
    RAISE EXCEPTION 'Access denied: You are not authorized to view analytics for this organization.'
      USING ERRCODE = '42501';
  END IF;

  v_days := COALESCE(p_days, 30);
  IF v_days <= 0 THEN v_days := 30; END IF;
  IF v_days > 365 THEN v_days := 365; END IF;
  v_start_date := (CURRENT_DATE - (v_days - 1));

  WITH date_series AS (
    SELECT generate_series(v_start_date, CURRENT_DATE, '1 day'::INTERVAL)::DATE AS day_date
  ),
  daily_claims AS (
    SELECT claimed_at::DATE AS day_date, COUNT(*) AS count
    FROM public.donation_claims
    WHERE ngo_id = p_ngo_id AND claimed_at::DATE >= v_start_date
    GROUP BY claimed_at::DATE
  ),
  daily_receipts AS (
    SELECT received_at::DATE AS day_date, COUNT(*) AS count
    FROM public.donation_claims
    WHERE ngo_id = p_ngo_id AND received_at IS NOT NULL AND received_at::DATE >= v_start_date
    GROUP BY received_at::DATE
  ),
  daily_distributions AS (
    SELECT
      distributed_at::DATE AS day_date,
      COUNT(*) AS count,
      COUNT(DISTINCT beneficiary_id) AS distinct_beneficiaries
    FROM public.resource_distributions
    WHERE ngo_id = p_ngo_id AND distributed_at::DATE >= v_start_date
    GROUP BY distributed_at::DATE
  )
  SELECT jsonb_agg(
    jsonb_build_object(
      'date', to_char(ds.day_date, 'YYYY-MM-DD'),
      'donationsClaimed', COALESCE(dc.count, 0),
      'donationsReceived', COALESCE(dr.count, 0),
      'distributionsCount', COALESCE(ddist.count, 0),
      'beneficiariesAssisted', COALESCE(ddist.distinct_beneficiaries, 0)
    )
    ORDER BY ds.day_date ASC
  )
  INTO v_result
  FROM date_series ds
  LEFT JOIN daily_claims dc ON ds.day_date = dc.day_date
  LEFT JOIN daily_receipts dr ON ds.day_date = dr.day_date
  LEFT JOIN daily_distributions ddist ON ds.day_date = ddist.day_date;

  RETURN COALESCE(v_result, '[]'::jsonb);
END;
$$;
