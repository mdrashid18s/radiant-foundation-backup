<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class SiteSettingController extends Controller
{
    private const KEY = 'receipt_and_trust';

    public static function defaults(): array
    {
        return [
            'org_name' => 'Radiant India Foundation',
            'org_subtitle' => 'Charitable Trust & Welfare Society',
            'legal_form' => 'Registered Public Charitable Trust',
            'address' => 'At Gairpur, Post Loam, Via Muria, District Darbhanga, Bihar 847115',
            'phone' => '+91 98100 00000',
            'email' => 'hello@radiantfoundation.org',
            'pan' => 'AAATR0000K',
            'registration_no' => 'IV-1402/2014 (Sub-Registrar, Darbhanga)',
            'section_12a' => 'AAATR0000KE20214',
            'section_80g' => 'AAATR0000KF20214',
            'darpan' => 'BR/2014/0000000',
            'csr1' => 'CSR00000000',
            'bank_branch' => 'SBI Darbhanga Main Branch',
            'authorized_signatory' => 'M. Faishal',
            'signatory_title' => 'Authorized Signatory',
            'trustees' => [
                ['name' => 'Md Ragbar Bedar', 'name_hi' => 'मो. रगबर बेदार', 'role' => 'Chairman', 'role_hi' => 'चेयरमैन'],
                ['name' => 'Faisal Hasan', 'name_hi' => 'फैसल हसन', 'role' => 'President', 'role_hi' => 'अध्यक्ष'],
                ['name' => 'Rambabu Sharma', 'name_hi' => 'रामबाबू शर्मा', 'role' => 'Member', 'role_hi' => 'सदस्य'],
            ],
        ];
    }

    /**
     * Public & Admin read endpoint for Receipt, Statutory Registration & Trustee details.
     */
    public function show(): JsonResponse
    {
        $row = DB::table('site_settings')->where('key', self::KEY)->first();
        $stored = $row ? json_decode((string) $row->value, true) : [];
        if (!is_array($stored)) {
            $stored = [];
        }

        $settings = array_merge(self::defaults(), $stored);
        if (!is_array($settings['trustees'] ?? null)) {
            $settings['trustees'] = self::defaults()['trustees'];
        }

        return response()->json([
            'success' => true,
            'data' => $settings,
        ]);
    }

    /**
     * Admin update endpoint for Organisation/Receipt settings and/or Trustees independently.
     */
    public function update(Request $request): JsonResponse
    {
        $row = DB::table('site_settings')->where('key', self::KEY)->first();
        $stored = $row ? json_decode((string) $row->value, true) : [];
        if (!is_array($stored)) {
            $stored = [];
        }
        $existing = array_merge(self::defaults(), $stored);

        $updatingTrusteesOnly = $request->has('trustees') && !$request->hasAny(['org_name', 'pan', 'registration_no', 'section_12a', 'section_80g', 'authorized_signatory', 'address']);
        $updatingOrgOnly = !$request->has('trustees');

        $rules = [];
        if (!$updatingTrusteesOnly) {
            $rules = array_merge($rules, [
                'org_name' => 'required|string|max:200',
                'org_subtitle' => 'nullable|string|max:200',
                'legal_form' => 'nullable|string|max:200',
                'address' => 'required|string|max:500',
                'phone' => 'nullable|string|max:40',
                'email' => 'nullable|email|max:150',
                'pan' => 'required|string|max:20',
                'registration_no' => 'required|string|max:150',
                'section_12a' => 'required|string|max:100',
                'section_80g' => 'required|string|max:100',
                'darpan' => 'nullable|string|max:100',
                'csr1' => 'nullable|string|max:100',
                'bank_branch' => 'nullable|string|max:150',
                'authorized_signatory' => 'required|string|max:150',
                'signatory_title' => 'nullable|string|max:150',
            ]);
        }
        if (!$updatingOrgOnly) {
            $rules = array_merge($rules, [
                'trustees' => 'required|array|min:1|max:20',
                'trustees.*.name' => 'required|string|max:150',
                'trustees.*.name_hi' => 'nullable|string|max:150',
                'trustees.*.role' => 'required|string|max:100',
                'trustees.*.role_hi' => 'nullable|string|max:100',
            ]);
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();
        $cleanStr = fn (?string $v): string => trim(strip_tags((string) $v));

        $trustees = !$updatingOrgOnly
            ? array_values(array_map(function ($t) use ($cleanStr) {
                return [
                    'name' => $cleanStr($t['name'] ?? ''),
                    'name_hi' => $cleanStr($t['name_hi'] ?? ''),
                    'role' => $cleanStr($t['role'] ?? ''),
                    'role_hi' => $cleanStr($t['role_hi'] ?? ''),
                ];
            }, $validated['trustees']))
            : (is_array($existing['trustees'] ?? null) ? $existing['trustees'] : self::defaults()['trustees']);

        $payload = [
            'org_name' => !$updatingTrusteesOnly ? $cleanStr($validated['org_name']) : $existing['org_name'],
            'org_subtitle' => !$updatingTrusteesOnly ? $cleanStr($validated['org_subtitle'] ?? '') : $existing['org_subtitle'],
            'legal_form' => !$updatingTrusteesOnly ? $cleanStr($validated['legal_form'] ?? '') : $existing['legal_form'],
            'address' => !$updatingTrusteesOnly ? $cleanStr($validated['address']) : $existing['address'],
            'phone' => !$updatingTrusteesOnly ? $cleanStr($validated['phone'] ?? '') : ($existing['phone'] ?? ''),
            'email' => !$updatingTrusteesOnly ? strtolower($cleanStr($validated['email'] ?? '')) : ($existing['email'] ?? ''),
            'pan' => !$updatingTrusteesOnly ? strtoupper($cleanStr($validated['pan'])) : $existing['pan'],
            'registration_no' => !$updatingTrusteesOnly ? $cleanStr($validated['registration_no']) : $existing['registration_no'],
            'section_12a' => !$updatingTrusteesOnly ? strtoupper($cleanStr($validated['section_12a'])) : $existing['section_12a'],
            'section_80g' => !$updatingTrusteesOnly ? strtoupper($cleanStr($validated['section_80g'])) : $existing['section_80g'],
            'darpan' => !$updatingTrusteesOnly ? strtoupper($cleanStr($validated['darpan'] ?? '')) : $existing['darpan'],
            'csr1' => !$updatingTrusteesOnly ? strtoupper($cleanStr($validated['csr1'] ?? '')) : $existing['csr1'],
            'bank_branch' => !$updatingTrusteesOnly ? $cleanStr($validated['bank_branch'] ?? '') : $existing['bank_branch'],
            'authorized_signatory' => !$updatingTrusteesOnly ? $cleanStr($validated['authorized_signatory']) : $existing['authorized_signatory'],
            'signatory_title' => !$updatingTrusteesOnly ? $cleanStr($validated['signatory_title'] ?? 'Authorized Signatory') : $existing['signatory_title'],
            'trustees' => $trustees,
        ];

        $now = now();
        if ($row) {
            DB::table('site_settings')->where('key', self::KEY)->update([
                'value' => json_encode($payload, JSON_UNESCAPED_UNICODE),
                'updated_at' => $now,
            ]);
        } else {
            DB::table('site_settings')->insert([
                'key' => self::KEY,
                'value' => json_encode($payload, JSON_UNESCAPED_UNICODE),
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        AuditLog::record($request->user()?->id, 'SITE_SETTINGS_UPDATED', 'site_settings', 1, [
            'scope' => $updatingTrusteesOnly ? 'trustees' : ($updatingOrgOnly ? 'organisation' : 'all'),
            'pan' => $payload['pan'],
            'trustees_count' => count($trustees),
        ]);

        return response()->json([
            'success' => true,
            'message' => $updatingTrusteesOnly
                ? 'Trustees saved successfully.'
                : 'Organisation & receipt details saved successfully.',
            'data' => $payload,
        ]);
    }
}
