<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Donation;
use App\Models\Enquiry;
use App\Models\SiteStat;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * Executive Overview: High-speed snapshot of key metrics for the Admin Panel.
     */
    public function overview(): JsonResponse
    {
        $financials = Donation::select([
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'verified' OR status = 'verified' THEN amount ELSE 0 END), 0) as verified_amount"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'pledged' OR status = 'pledged' THEN amount ELSE 0 END), 0) as pledged_amount"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'pending' OR status = 'pending' THEN amount ELSE 0 END), 0) as pending_amount"),
            DB::raw("COUNT(*) as total_donations"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'pending' OR status = 'pending' THEN 1 ELSE 0 END), 0) as pending_donations"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'failed' OR status = 'failed' THEN 1 ELSE 0 END), 0) as failed_donations"),
        ])->first();

        $enquiryStats = Enquiry::select([
            DB::raw("COUNT(*) as total_enquiries"),
            DB::raw("COALESCE(SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END), 0) as new_enquiries"),
            DB::raw("COALESCE(SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END), 0) as in_progress_enquiries"),
            DB::raw("COALESCE(SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END), 0) as resolved_enquiries"),
        ])->first();

        // Recent 5 enquiries
        $recentEnquiries = Enquiry::orderBy('created_at', 'desc')->take(5)->get();

        // Recent 5 donations
        $recentDonations = Donation::orderBy('created_at', 'desc')->take(5)->get();

        // Recent audit events
        $recentAudit = AuditLog::with('user:id,name')->orderBy('created_at', 'desc')->take(5)->get();

        return response()->json([
            'success' => true,
            'stats' => [
                'verified_amount' => (float) $financials->verified_amount,
                'pledged_amount' => (float) $financials->pledged_amount,
                'pending_amount' => (float) $financials->pending_amount,
                'total_donations' => (int) $financials->total_donations,
                'pending_donations' => (int) $financials->pending_donations,
                'failed_donations' => (int) $financials->failed_donations,
                'total_enquiries' => (int) $enquiryStats->total_enquiries,
                'new_enquiries' => (int) $enquiryStats->new_enquiries,
                'resolved_enquiries' => (int) $enquiryStats->resolved_enquiries,
                'active_programmes' => 4, // Education, Health, Women's Livelihoods, Environment
                'districts_covered' => 1, // Darbhanga, Bihar (120 villages)
            ],
            'recent' => [
                'enquiries' => $recentEnquiries,
                'donations' => $recentDonations,
                'audit' => $recentAudit,
            ],
        ]);
    }
}
