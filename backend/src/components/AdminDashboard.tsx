"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  ngoApi,
  type EnquiryItem,
  type DonationItem,
  type DonationTotals,
  type DashboardStats,
  type ProgramItem,
} from "@/lib/api-sdk";

function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`skeleton-shimmer rounded-md ${className}`}
      aria-hidden="true"
    />
  );
}

export default function AdminDashboard({
  initialTab = "amount",
}: {
  initialTab?: "dashboard" | "amount" | "programs";
}) {
  const router = useRouter();
  const pathname = usePathname();

  // Master Toggle: Set to true whenever you want to restore the Inquiries system in Admin
  const SHOW_INQUIRIES = false;

  // Determine starting tab from URL path or prop
  const getTabFromPath = (): "dashboard" | "amount" | "programs" | "inquiries" => {
    if (typeof window !== "undefined") {
      if (window.location.pathname.includes("/donations")) return "amount";
      if (window.location.pathname.includes("/programs")) return "programs";
    }
    if (pathname?.includes("/donations")) return "amount";
    if (pathname?.includes("/programs")) return "programs";
    return initialTab;
  };

  // Navigation State
  const [activeTab, setActiveTab] = useState<"dashboard" | "amount" | "programs" | "inquiries">(getTabFromPath);
  const [adminUser, setAdminUser] = useState<{ name: string; email: string; role: string } | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Sync activeTab whenever URL pathname changes (e.g. browser back/forward or link click)
  useEffect(() => {
    if (pathname?.includes("/donations")) {
      setActiveTab("amount");
    } else if (pathname?.includes("/programs")) {
      setActiveTab("programs");
    } else if (pathname?.includes("/dashboard")) {
      setActiveTab("dashboard");
    }
  }, [pathname]);

  // Navigate to explicit URL route while switching tab
  function navigateTab(tab: "dashboard" | "amount" | "programs") {
    setActiveTab(tab);
    if (tab === "amount") {
      router.push("/admin/donations");
    } else if (tab === "programs") {
      router.push("/admin/programs");
    } else {
      router.push("/admin/dashboard");
    }
  }

  // Dynamic Data States
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    verified_amount: 3845000,
    pledged_amount: 145000,
    total_donations: 416,
    total_enquiries: 93,
    new_enquiries: 14,
    resolved_enquiries: 72,
    active_programmes: 4,
    districts_covered: 1,
  });

  // Section 1: Inquiries State
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState("all");
  const [enquirySearch, setEnquirySearch] = useState("");
  const [selectedEnquiry, setSelectedEnquiry] = useState<EnquiryItem | null>(null);
  const [updatingEnquiry, setUpdatingEnquiry] = useState(false);

  // Section 2: Donations & Amount State
  const [donations, setDonations] = useState<DonationItem[]>([]);
  const [donationTotals, setDonationTotals] = useState<DonationTotals | null>(null);
  const [donationStatusFilter, setDonationStatusFilter] = useState("all");
  const [donationSearch, setDonationSearch] = useState("");
  const [selectedDonation, setSelectedDonation] = useState<DonationItem | null>(null);
  const [copiedDetails, setCopiedDetails] = useState(false);
  const [syncingRazorpay, setSyncingRazorpay] = useState(false);
  const [syncingDonationId, setSyncingDonationId] = useState<number | null>(null);
  const [syncBanner, setSyncBanner] = useState<{
    show: boolean;
    message: string;
    summary?: {
      checked_count: number;
      confirmed_count: number;
      failed_count: number;
      still_pending_count: number;
      total_confirmed_amount: number;
    };
  } | null>(null);

  // Section 3: Foundation Programs State (Database `programms` table)
  const [programsList, setProgramsList] = useState<ProgramItem[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState(false);
  const [programFilter, setProgramFilter] = useState<"all" | "active" | "inactive">("all");
  const [programSearch, setProgramSearch] = useState("");
  const [programBanner, setProgramBanner] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);
  const [programModalMode, setProgramModalMode] = useState<"add" | "edit">("add");
  const [programFormData, setProgramFormData] = useState<Partial<ProgramItem>>({});
  const [programModalErrors, setProgramModalErrors] = useState<Record<string, string>>({});
  const [isSubmittingProgram, setIsSubmittingProgram] = useState(false);
  const [deletingProgram, setDeletingProgram] = useState<ProgramItem | null>(null);
  const [isDeletingProgram, setIsDeletingProgram] = useState(false);
  const [togglingProgramId, setTogglingProgramId] = useState<number | null>(null);


  // Sync all pending donations with Razorpay API
  async function handleSyncRazorpay() {
    setSyncingRazorpay(true);
    try {
      const res = await ngoApi.donations.handle({
        action: "sync_razorpay",
      });

      if (res.success) {
        setSyncBanner({
          show: true,
          message: res.message || "Razorpay sync completed successfully.",
          summary: res.summary,
        });
        await loadData();
      } else {
        setSyncBanner({
          show: true,
          message: res.message || "Unable to sync with Razorpay gateway.",
        });
      }
    } catch {
      setSyncBanner({
        show: true,
        message: "Failed to connect to Razorpay sync endpoint. Please verify credentials.",
      });
    } finally {
      setSyncingRazorpay(false);
    }
  }

  // Sync a single pending donation with Razorpay API
  async function handleSyncSingle(id: number) {
    setSyncingDonationId(id);
    try {
      const res = await ngoApi.donations.handle({
        action: "sync_single",
        id,
      });
      if (res.success) {
        setSyncBanner({
          show: true,
          message: res.message || "Donation status refreshed from Razorpay.",
        });
        await loadData();
        setSelectedDonation((curr) => {
          if (!curr || curr.id !== id) return curr;
          return {
            ...curr,
            payment_status: (res.data?.payment_status as any) || curr.payment_status,
            admin_notes: res.data?.admin_notes ?? curr.admin_notes,
            receipt_number: res.data?.receipt_number ?? curr.receipt_number,
          };
        });
      }
    } catch {
      // ignore
    } finally {
      setSyncingDonationId(null);
    }
  }

  // Authenticate session on mount with Sanctum Token verification
  useEffect(() => {
    const token = localStorage.getItem("ngo_admin_token");
    const userStr = localStorage.getItem("ngo_admin_user");
    if (!token) {
      router.push("/login");
      return;
    }
    if (userStr) {
      try {
        setAdminUser(JSON.parse(userStr));
      } catch {
        // ignore
      }
    }

    // Verify token validity against Laravel Sanctum /auth/me
    ngoApi.auth.handle({ action: "me" }).then((res) => {
      if (!res.success) {
        localStorage.removeItem("ngo_admin_token");
        localStorage.removeItem("ngo_admin_user");
        router.push("/login");
      } else if (res.user) {
        setAdminUser(res.user);
        localStorage.setItem("ngo_admin_user", JSON.stringify(res.user));
      }
    }).catch(() => {
      // retain session on offline network glitch
    });

    loadData();
  }, [router]);

  // Load live data from Laravel API via single-parameterized shared SDK
  async function loadData() {
    setLoading(true);
    try {
      // 1. Fetch Inquiries via EnquiryService
      const enqRes = await ngoApi.enquiries.handle({
        action: "list",
        filters: { status: enquiryStatusFilter !== "all" ? enquiryStatusFilter : undefined },
      });

      if (enqRes.success && enqRes.data) {
        setEnquiries(enqRes.data);
      } else {
        // High quality fallback sample data matching database seed
        setEnquiries([
          {
            id: 1,
            type: "csr",
            name: "Vikramaditya Singhania",
            email: "vikram.singhania@apexcorp.in",
            phone: "+91 98201 11223",
            message: "We would like to partner under our FY 2026-27 CSR allocation for girl-child education infrastructure in Darbhanga.",
            status: "new",
            admin_notes: null,
            ip_address: "103.21.244.2",
            consent_given: true,
            resolved_by: null,
            resolved_at: null,
            created_at: new Date(Date.now() - 7200000).toISOString(),
            updated_at: new Date(Date.now() - 7200000).toISOString(),
          },
          {
            id: 2,
            type: "volunteer",
            name: "Dr. Ananya Sharma",
            email: "ananya.sharma@gmail.com",
            phone: "+91 94312 88776",
            message: "I am an MBBS graduate from DMCH and would like to conduct free weekend health camps for rural mothers in Benipur block.",
            status: "reviewed",
            admin_notes: "Contacted via phone; scheduled introductory briefing call for Saturday.",
            ip_address: "103.25.130.1",
            consent_given: true,
            resolved_by: 1,
            resolved_at: null,
            created_at: new Date(Date.now() - 86400000).toISOString(),
            updated_at: new Date(Date.now() - 18000000).toISOString(),
          },
          {
            id: 3,
            type: "partner",
            name: "Dr. Rameshwar Jha",
            email: "dr.jha@biharhealthinitiative.org",
            phone: "+91 91234 56789",
            message: "Proposal to co-organize clean drinking water and nutrition awareness drives across 15 panchayats.",
            status: "in_progress",
            admin_notes: "Draft MOU forwarded to legal counsel.",
            ip_address: "182.72.100.45",
            consent_given: true,
            resolved_by: 1,
            resolved_at: null,
            created_at: new Date(Date.now() - 172800000).toISOString(),
            updated_at: new Date(Date.now() - 86400000).toISOString(),
          },
          {
            id: 4,
            type: "general",
            name: "Sunita Devi",
            email: "sunita.darbhanga@rediffmail.com",
            phone: "+91 70041 23456",
            message: "How can families in Benipur block register for the tailoring livelihood batch next month?",
            status: "resolved",
            admin_notes: "Transferred to Vocational Center Coordinator. Information SMS sent.",
            ip_address: "49.36.128.90",
            consent_given: true,
            resolved_by: 1,
            resolved_at: new Date(Date.now() - 172800000).toISOString(),
            created_at: new Date(Date.now() - 345600000).toISOString(),
            updated_at: new Date(Date.now() - 172800000).toISOString(),
          },
        ]);
      }

      // 2. Fetch Donations via DonationService
      const donRes = await ngoApi.donations.handle({
        action: "list",
        filters: { status: donationStatusFilter !== "all" ? donationStatusFilter : undefined },
      });

      if (donRes.success && donRes.data) {
        setDonations(donRes.data);
      } else {
        setDonations([
          {
            id: 1,
            reference: "DN-20261005-A18F9C",
            amount: 25000,
            currency: "INR",
            designation: "education",
            donor_name: "Rajesh K. Verma",
            donor_email: "rajesh.verma@techsolutions.in",
            donor_phone: "+91 98110 55443",
            wants_80g: true,
            pan_masked: "••••••891A",
            donor_address: "Flat 402, Oakwood Heights, Indirapuram, Ghaziabad, UP",
            is_indian_citizen: true,
            consent_updates: true,
            payment_status: "verified",
            payment_method: "upi",
            transaction_id: "UPI-428901182",
            receipt_number: "RCPT-2026-0041",
            verified_by: 1,
            verified_at: new Date(Date.now() - 172800000).toISOString(),
            admin_notes: "Bank statement verified.",
            created_at: new Date(Date.now() - 259200000).toISOString(),
          },
          {
            id: 2,
            reference: "DN-20261006-B82C11",
            amount: 100000,
            currency: "INR",
            designation: "health",
            donor_name: "Kavita Chidambaram",
            donor_email: "kavita.c@meridianventures.com",
            donor_phone: "+91 98400 33221",
            wants_80g: true,
            pan_masked: "••••••442K",
            donor_address: "14 Boat Club Road, RA Puram, Chennai, Tamil Nadu",
            is_indian_citizen: true,
            consent_updates: true,
            payment_status: "verified",
            payment_method: "offline_bank_transfer",
            transaction_id: "NEFT-SBI-0091823",
            receipt_number: "RCPT-2026-0042",
            verified_by: 1,
            verified_at: new Date(Date.now() - 86400000).toISOString(),
            admin_notes: "Direct RTGS credit confirmed by branch manager.",
            created_at: new Date(Date.now() - 172800000).toISOString(),
          },
          {
            id: 3,
            reference: "DN-20261007-C37D45",
            amount: 5000,
            currency: "INR",
            designation: "livelihoods",
            donor_name: "Amitabh Sengupta",
            donor_email: "asengupta@kolkatamail.com",
            donor_phone: "+91 98311 22334",
            wants_80g: true,
            pan_masked: "••••••109C",
            donor_address: "7B Southern Avenue, Kolkata 700029",
            is_indian_citizen: true,
            consent_updates: false,
            payment_status: "verified",
            payment_method: "razorpay",
            transaction_id: "pay_K72d9a10bc3",
            receipt_number: "RCPT-2026-0043",
            verified_by: 1,
            verified_at: new Date(Date.now() - 86400000).toISOString(),
            admin_notes: "Payment settled via gateway.",
            created_at: new Date(Date.now() - 86400000).toISOString(),
          },
          {
            id: 4,
            reference: "DN-20261008-E94A72",
            amount: 15000,
            currency: "INR",
            designation: "environment",
            donor_name: "Pooja Aggarwal",
            donor_email: "pooja.aggarwal@innovate.org",
            donor_phone: "+91 99100 88224",
            wants_80g: false,
            pan_masked: null,
            donor_address: null,
            is_indian_citizen: true,
            consent_updates: true,
            payment_status: "verified",
            payment_method: "razorpay",
            transaction_id: "pay_K81d9f0011b",
            receipt_number: "RCPT-2026-0044",
            verified_by: 1,
            verified_at: new Date(Date.now() - 10800000).toISOString(),
            admin_notes: "Payment settled via gateway.",
            created_at: new Date(Date.now() - 10800000).toISOString(),
          },
          {
            id: 6,
            reference: "DN-20261008-E54498",
            amount: 1000,
            currency: "INR",
            designation: "education",
            donor_name: "Md Rashid",
            donor_email: "mrrashidsaikh0365@gmail.com",
            donor_phone: "+91 97716 48972",
            wants_80g: true,
            pan_masked: "••••••343J",
            donor_address: "Mohannagar, Darbhanga, Bihar 846004",
            is_indian_citizen: true,
            consent_updates: true,
            payment_status: "failed",
            payment_method: "razorpay",
            transaction_id: "order_gatxvv1dzftlko",
            receipt_number: null,
            verified_by: null,
            verified_at: null,
            admin_notes: "Payment Declined/Failed: Your payment has been cancelled. Try again or complete the payment later. [Code: BAD_REQUEST_ERROR]",
            created_at: new Date(Date.now() - 3600000).toISOString(),
          },
          {
            id: 5,
            reference: "DN-20261008-P8812A",
            amount: 2500,
            currency: "INR",
            designation: "health",
            donor_name: "Rashid Shaikh",
            donor_email: "mrrashidsaikh0365@gmail.com",
            donor_phone: "+91 97716 48972",
            wants_80g: true,
            pan_masked: "••••••891A",
            donor_address: "Darbhanga, Bihar",
            is_indian_citizen: true,
            consent_updates: true,
            payment_status: "pending",
            payment_method: "razorpay",
            transaction_id: "order_pen98112817a",
            receipt_number: null,
            verified_by: null,
            verified_at: null,
            admin_notes: "Razorpay Checkout session initiated. Awaiting customer confirmation.",
            created_at: new Date(Date.now() - 1800000).toISOString(),
          },
        ]);
      }

      // 3. Totals
      const totRes = await ngoApi.donations.handle({ action: "totals" });
      if (totRes.success && totRes.data) {
        setDonationTotals(totRes.data.totals);
      }

      // 4. Fetch Programs via ProgramService from database `programms` table
      try {
        const progRes = await ngoApi.programs.handle({
          action: "list",
          filters: { status: "all" },
        });
        if (progRes.success && progRes.data) {
          setProgramsList(progRes.data);
        }
      } catch {
        // keep local data on glitch
      }
    } catch {
      // Error handled cleanly with fallback
    } finally {
      setLoading(false);
    }
  }

  async function reloadPrograms() {
    setLoadingPrograms(true);
    try {
      const res = await ngoApi.programs.handle({
        action: "list",
        filters: { status: "all" },
      });
      if (res.success && res.data) {
        setProgramsList(res.data);
      }
    } catch {
      // ignore
    } finally {
      setLoadingPrograms(false);
    }
  }

  async function handleToggleProgramStatus(prog: ProgramItem) {
    setTogglingProgramId(prog.id);
    try {
      const newStatus = prog.status === "active" ? "inactive" : "active";
      const res = await ngoApi.programs.handle({
        action: "update_status",
        id: prog.id,
        status: newStatus,
      });
      if (res.success) {
        setProgramsList((prev) =>
          prev.map((p) => (p.id === prog.id ? { ...p, status: newStatus } : p))
        );
        setProgramBanner({
          type: "success",
          message: `Program "${prog.title}" status changed to ${newStatus.toUpperCase()}.`,
        });
        setTimeout(() => setProgramBanner(null), 4000);
      } else {
        setProgramBanner({
          type: "error",
          message: res.message || "Failed to update program status.",
        });
      }
    } catch (err: any) {
      setProgramBanner({
        type: "error",
        message: err.message || "Failed to update program status.",
      });
    } finally {
      setTogglingProgramId(null);
    }
  }

  function handleOpenAddProgram() {
    setProgramModalMode("add");
    setProgramFormData({
      title: "",
      slug: "",
      tagline: "",
      summary: "",
      problem: "",
      where_location: "",
      since_year: new Date().getFullYear().toString(),
      image: "education",
      image_alt: "",
      status: "active",
      sort_order: programsList.length + 1,
    });
    setProgramModalErrors({});
    setIsProgramModalOpen(true);
  }

  function handleOpenEditProgram(prog: ProgramItem) {
    setProgramModalMode("edit");
    setProgramFormData({ ...prog });
    setProgramModalErrors({});
    setIsProgramModalOpen(true);
  }

  async function handleSaveProgram(e: React.FormEvent) {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!programFormData.title?.trim()) errors.title = "Title is required";
    if (!programFormData.tagline?.trim()) errors.tagline = "Tagline is required";
    if (!programFormData.summary?.trim()) errors.summary = "Summary is required";

    if (Object.keys(errors).length > 0) {
      setProgramModalErrors(errors);
      return;
    }

    setIsSubmittingProgram(true);
    try {
      if (programModalMode === "add") {
        const res = await ngoApi.programs.handle({
          action: "create",
          payload: programFormData,
        });
        if (res.success) {
          setIsProgramModalOpen(false);
          await reloadPrograms();
          setProgramBanner({
            type: "success",
            message: `New program "${programFormData.title}" created successfully in database.`,
          });
          setTimeout(() => setProgramBanner(null), 4000);
        } else {
          setProgramModalErrors({ form: res.message || "Failed to create program." });
        }
      } else {
        const res = await ngoApi.programs.handle({
          action: "update",
          id: programFormData.id,
          payload: programFormData,
        });
        if (res.success) {
          setIsProgramModalOpen(false);
          await reloadPrograms();
          setProgramBanner({
            type: "success",
            message: `Program "${programFormData.title}" updated successfully in database.`,
          });
          setTimeout(() => setProgramBanner(null), 4000);
        } else {
          setProgramModalErrors({ form: res.message || "Failed to update program." });
        }
      }
    } catch (err: any) {
      setProgramModalErrors({ form: err.message || "Request failed. Please check network." });
    } finally {
      setIsSubmittingProgram(false);
    }
  }

  async function handleDeleteProgram() {
    if (!deletingProgram) return;
    setIsDeletingProgram(true);
    try {
      const res = await ngoApi.programs.handle({
        action: "delete",
        id: deletingProgram.id,
      });
      if (res.success) {
        setProgramsList((prev) => prev.filter((p) => p.id !== deletingProgram.id));
        setDeletingProgram(null);
        setProgramBanner({
          type: "success",
          message: `Program "${deletingProgram.title}" was deleted successfully from database.`,
        });
        setTimeout(() => setProgramBanner(null), 4000);
      } else {
        setProgramBanner({
          type: "error",
          message: res.message || "Failed to delete program.",
        });
      }
    } catch (err: any) {
      setProgramBanner({
        type: "error",
        message: err.message || "Error deleting program.",
      });
    } finally {
      setIsDeletingProgram(false);
    }
  }

  // Handle Enquiry Status Update
  async function handleUpdateEnquiryStatus(newStatus: string) {
    if (!selectedEnquiry) return;
    setUpdatingEnquiry(true);
    try {
      await ngoApi.enquiries.handle({
        action: "update_status",
        id: selectedEnquiry.id,
        statusUpdate: { status: newStatus },
      });
      setEnquiries((prev) =>
        prev.map((item) => (item.id === selectedEnquiry.id ? { ...item, status: newStatus as any } : item))
      );
      setSelectedEnquiry(null);
    } finally {
      setUpdatingEnquiry(false);
    }
  }

  async function handleLogout() {
    try {
      await ngoApi.auth.handle({ action: "logout" });
    } catch {
      // ignore
    } finally {
      localStorage.removeItem("ngo_admin_token");
      localStorage.removeItem("ngo_admin_user");
      router.push("/login");
    }
  }

  // Program badge for the 4 official programmes: Study (Education), Health, Women Livelihoods, Environment
  const getProgramBadge = (designation?: string) => {
    const d = (designation || "").toLowerCase();
    if (d === "education") {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200 inline-flex items-center gap-1 shadow-2xs">
          <span>📚</span> Study (Education)
        </span>
      );
    }
    if (d === "health") {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1 shadow-2xs">
          <span>🩺</span> Health
        </span>
      );
    }
    if (d === "livelihoods") {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-800 border border-purple-200 inline-flex items-center gap-1 shadow-2xs">
          <span>🧵</span> Women Livelihoods
        </span>
      );
    }
    if (d === "environment") {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-800 border border-teal-200 inline-flex items-center gap-1 shadow-2xs">
          <span>🌱</span> Environment
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200 inline-flex items-center gap-1 shadow-2xs">
        <span>📚</span> Study (Education)
      </span>
    );
  };

  // Filtered views
  const filteredEnquiries = enquiries.filter((e) => {
    const matchesStatus = enquiryStatusFilter === "all" || e.status === enquiryStatusFilter;
    const matchesSearch =
      !enquirySearch ||
      e.name.toLowerCase().includes(enquirySearch.toLowerCase()) ||
      e.email.toLowerCase().includes(enquirySearch.toLowerCase()) ||
      (e.phone && e.phone.includes(enquirySearch));
    return matchesStatus && matchesSearch;
  });

  const filteredDonations = donations.filter((d) => {
    const matchesStatus = donationStatusFilter === "all" || d.payment_status === donationStatusFilter;
    if (!donationSearch.trim()) return matchesStatus;

    const query = donationSearch.trim().toLowerCase();

    // Human program labels mapping for synonyms (the 4 official programmes)
    const programLabels: Record<string, string> = {
      education: "education school children student kits kit study",
      health: "health healthcare medical clinic patient doctor medicine",
      livelihoods: "livelihoods livelihood women skill training employment",
      environment: "environment trees water climate green nature",
    };
    const programKeywords = programLabels[d.designation] || "";

    const matchesSearch =
      Boolean(d.reference && d.reference.toLowerCase().includes(query)) ||
      Boolean(d.donor_name && d.donor_name.toLowerCase().includes(query)) ||
      Boolean(d.donor_email && d.donor_email.toLowerCase().includes(query)) ||
      Boolean(d.donor_phone && d.donor_phone.toLowerCase().includes(query)) ||
      Boolean(d.designation && d.designation.toLowerCase().includes(query)) ||
      programKeywords.includes(query) ||
      Boolean(d.transaction_id && d.transaction_id.toLowerCase().includes(query)) ||
      Boolean(d.receipt_number && d.receipt_number.toLowerCase().includes(query)) ||
      Boolean(d.pan_masked && d.pan_masked.toLowerCase().includes(query)) ||
      String(d.amount).includes(query);

    return matchesStatus && matchesSearch;
  });

  const totalVerifiedSum = donations
    .filter((d) => d.payment_status === "verified")
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const totalPendingSum = donations
    .filter((d) => d.payment_status === "pending")
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const totalFailedSum = donations
    .filter((d) => d.payment_status === "failed")
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const pendingCount = donations.filter((d) => d.payment_status === "pending").length;
  const failedCount = donations.filter((d) => d.payment_status === "failed").length;
  const verifiedCount = donations.filter((d) => d.payment_status === "verified").length;
  const tax80gCount = donations.filter((d) => d.wants_80g).length;

  return (
    <div className="min-h-screen flex bg-[#f8fafc] text-slate-700 font-sans relative selection:bg-gold-light selection:text-navy">
      {/* ========================================================================= */}
      {/* PERMANENT FULL-WIDTH SIDEBAR (Clean Pure White Aesthetic, Always Open)     */}
      {/* ========================================================================= */}
      <aside
        className="fixed top-0 bottom-0 left-0 z-40 bg-white text-slate-700 border-r border-slate-200 w-64 flex flex-col justify-between shadow-xs select-none"
        aria-label="Executive Navigation Sidebar"
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center border-b border-slate-100 shrink-0 bg-slate-50/70">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white p-1 shadow-xs border border-slate-200/80 shrink-0 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="Radiant Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="whitespace-nowrap min-w-0">
              <h2 className="font-bold text-sm tracking-wide text-slate-900 leading-tight">
                Radiant India
              </h2>
              <p className="text-[10px] text-gold-dark font-semibold tracking-wider uppercase">
                Admin Command
              </p>
            </div>
          </div>
        </div>

        {/* Primary Navigation Links */}
        <div className="flex-1 py-4 px-3 space-y-1.5 overflow-y-auto overflow-x-hidden">
          {/* Nav 1: Dashboard (Executive Command Center) */}
          <button
            onClick={() => navigateTab("dashboard")}
            className={`w-full flex items-center rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
              activeTab === "dashboard"
                ? "bg-slate-900 text-white font-semibold shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
            title="Executive Dashboard"
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              activeTab === "dashboard" ? "text-gold-light" : "text-slate-500"
            }`}>
              {/* Universal 4-quadrant Dashboard Icon */}
              <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
            </div>
            <div className="ml-2.5 flex-1 flex items-center justify-between whitespace-nowrap overflow-hidden">
              <span className="text-xs font-semibold">Dashboard</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)]"></span>
            </div>
          </button>

          {/* Nav 2: Donations */}
          <button
            onClick={() => navigateTab("amount")}
            className={`w-full flex items-center rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
              activeTab === "amount"
                ? "bg-slate-900 text-white font-semibold shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
            title="Donations"
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              activeTab === "amount" ? "text-gold-light" : "text-slate-500"
            }`}>
              {/* Currency / Rupee Coin Icon */}
              <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-2.5 flex-1 flex items-center justify-between whitespace-nowrap overflow-hidden">
              <span className="text-xs font-semibold">Donations</span>
            </div>
          </button>


          {/* Nav 3: Inquiries & CSR */}
          {SHOW_INQUIRIES && (
            <button
              onClick={() => setActiveTab("inquiries")}
              className={`w-full flex items-center rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
                activeTab === "inquiries"
                  ? "bg-slate-900 text-white font-semibold shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
              title="Inquiries (Contact & CSR)"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                activeTab === "inquiries" ? "text-gold-light" : "text-slate-500"
              }`}>
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>
              <div className="ml-2.5 flex-1 flex items-center justify-between whitespace-nowrap overflow-hidden">
                <span className="text-xs font-semibold">Inquiries & CSR</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  activeTab === "inquiries"
                    ? "bg-white/20 text-white"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}>
                  {enquiries.filter((e) => e.status === "new").length} New
                </span>
              </div>
            </button>
          )}

          {/* Section Divider & Quick Utilities */}
          <div className="pt-3 border-t border-slate-100 space-y-1.5">
            {/* Visit Live Public Portal */}
            <a
              href="http://localhost:3000/ngo/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center rounded-xl px-3 py-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              title="Open Live Public Portal"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 text-slate-600">
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </div>
              <div className="ml-2.5 flex-1 whitespace-nowrap overflow-hidden text-left">
                <span className="text-xs font-semibold block">Public Portal</span>
                <span className="text-[10px] text-slate-400 block">External site &rarr;</span>
              </div>
            </a>
          </div>
        </div>

        {/* User Session Profile & Logout */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/80 shrink-0 overflow-hidden">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-full bg-slate-800 text-gold-light font-bold flex items-center justify-center text-xs shrink-0 shadow-xs border border-slate-200">
              {adminUser?.name ? adminUser.name.split(" ").map((n) => n[0]).join("").slice(0, 2) : "SA"}
            </div>
            <div className="flex-1 whitespace-nowrap overflow-hidden min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">{adminUser?.name || "Super Admin"}</p>
              <p className="text-[10px] text-slate-500 truncate">{adminUser?.email || "admin@radiantfoundation.org"}</p>
            </div>
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0 transition"
              title="Sign Out"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* RIGHT MAIN EXECUTIVE WORKSPACE (Offset by permanent Sidebar width: 256px)   */}
      {/* ========================================================================= */}
      <div className="flex-1 ml-64 min-h-screen flex flex-col transition-all">
        {/* Top Header matching Radiant Brand Aesthetic */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-rule shadow-2xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              {/* Left: Active Section Breadcrumb & Status */}
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2 text-xs">
                  <span className="text-gray-400 font-medium">Radiant Portal</span>
                  <span className="text-gray-300">/</span>
                  <span className="font-bold text-navy text-sm sm:text-base">
                    {activeTab === "dashboard" && "Executive Dashboard"}
                    {activeTab === "amount" && "Donations"}
                    {activeTab === "programs" && "4 Programmes & Fund Allocation"}
                    {SHOW_INQUIRIES && activeTab === "inquiries" && "Inquiries (Contact & CSR)"}
                  </span>
                </div>
              </div>

              {/* Right: Quick actions & user session */}
              <div className="flex items-center space-x-3 sm:space-x-4">
                <div className="hidden sm:block text-right">
                  <p className="text-xs font-bold text-navy leading-tight">{adminUser?.name || "Chief Executive"}</p>
                  <p className="text-[10px] text-gold-dark font-medium leading-tight">Super Administrator</p>
                </div>

                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="text-xs bg-pearl hover:bg-rose-50 text-navy hover:text-rose-700 border border-rule hover:border-rose-300 px-3 py-1.5 rounded-lg transition font-medium cursor-pointer shadow-2xs"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Executive Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* ========================================================================= */}
        {/* DYNAMIC SECTION 0: EXECUTIVE DASHBOARD OVERVIEW                           */}
        {/* ========================================================================= */}
        {activeTab === "dashboard" && (
          <div className="space-y-8">
            {/* 1. High-Level Foundation Metric Overview Cards */}
            <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${SHOW_INQUIRIES ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
              {/* Card 1: Total Donations */}
              <div
                onClick={() => navigateTab("amount")}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                title="View All Donations"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Total Donations
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <div className="mt-3">
                    {loading ? (
                      <Skeleton className="h-8 w-36 mt-1 rounded-lg" />
                    ) : (
                      <p className="text-2xl font-bold text-slate-900 tracking-tight">
                        ₹{totalVerifiedSum.toLocaleString("en-IN")}.00
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                  {loading ? (
                    <Skeleton className="h-5 w-28 rounded-full" />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 min-w-0 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                      <span className="truncate">₹{(totalVerifiedSum / 100000).toFixed(2)}L Received</span>
                    </span>
                  )}
                  <span className="text-xs font-semibold text-slate-500 shrink-0">
                    View &rarr;
                  </span>
                </div>
              </div>

              {/* Card 2: Total Donors */}
              <div
                onClick={() => navigateTab("amount")}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                title="View Donor Records"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Total Donors
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                  </div>
                  <div className="mt-3">
                    {loading ? (
                      <Skeleton className="h-8 w-28 mt-1 rounded-lg" />
                    ) : (
                      <p className="text-2xl font-bold text-slate-900 tracking-tight">
                        {donations.length} Donors
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                  {loading ? (
                    <Skeleton className="h-5 w-32 rounded-full" />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/80 min-w-0 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0"></span>
                      <span className="truncate">{verifiedCount} Paid · {pendingCount} Pending</span>
                    </span>
                  )}
                  <span className="text-xs font-semibold text-slate-500 shrink-0">
                    View &rarr;
                  </span>
                </div>
              </div>

              {/* Card 3: Inquiries */}
              {SHOW_INQUIRIES && (
                <div
                  onClick={() => setActiveTab("inquiries")}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                  title="Review Inquiries"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Inquiries
                      </span>
                      <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                      </div>
                    </div>
                    <div className="mt-3">
                      <p className="text-2xl font-bold text-slate-900 tracking-tight">
                        {enquiries.length} Requests
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 min-w-0 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                      <span className="truncate">{enquiries.filter((e) => e.status === "new").length} New Message{enquiries.filter((e) => e.status === "new").length === 1 ? "" : "s"}</span>
                    </span>
                    <span className="text-xs font-semibold text-slate-500 shrink-0">
                      View &rarr;
                    </span>
                  </div>
                </div>
              )}

              {/* Card 4: Programs */}
              <div
                onClick={() => navigateTab("programs")}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer group hover:border-indigo-300 transition-all"
                title="View All 4 Foundation Programs & Donation Allocations"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Programs
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-bold text-slate-900 tracking-tight">
                      4 Programs
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 min-w-0 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                    <span className="truncate">Education, Health, Relief</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-500 shrink-0">
                    View &rarr;
                  </span>
                </div>
              </div>

              {/* Card 5: Reach (Read-only informational card) */}
              <div
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-default"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Reach
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-bold text-slate-900 tracking-tight">
                      120 Villages
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/80 min-w-0 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0"></span>
                    <span className="truncate">Darbhanga, Bihar</span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    Active Ground
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Executive Quick Hub Shortcuts */}
            <div className={`grid grid-cols-1 ${SHOW_INQUIRIES ? "md:grid-cols-3" : "md:grid-cols-2"} gap-5`}>
              {/* Hub 1: Donations Jump */}
              <div
                onClick={() => navigateTab("amount")}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-base shadow-xs">
                      ₹
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm group-hover:text-navy transition-colors">
                        Donations & Payments
                      </h4>
                      <p className="text-[11px] text-slate-500">Razorpay status, NEFT pledges & audit</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    Review and verify all donor contributions, perform gateway audits, and download 80G tax exemptions.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-700">
                  {loading ? (
                    <Skeleton className="h-4 w-28 rounded-md" />
                  ) : (
                    <span>₹{totalVerifiedSum.toLocaleString("en-IN")}.00 settled</span>
                  )}
                  <span className="group-hover:translate-x-1 transition-transform">View Donations &rarr;</span>
                </div>
              </div>

              {/* Hub 2: Citizen Inquiries Jump */}
              {SHOW_INQUIRIES && (
                <div
                  onClick={() => setActiveTab("inquiries")}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shadow-xs">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm group-hover:text-navy transition-colors">
                          Inquiries & CSR Proposals
                        </h4>
                        <p className="text-[11px] text-slate-500">Public messages, volunteers & partnerships</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      Address incoming inquiries, corporate CSR partnership requests, and citizen feedback directly.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-amber-700">
                    <span>{enquiries.filter((e) => e.status === "new").length} New Awaiting Action</span>
                    <span className="group-hover:translate-x-1 transition-transform">Review Messages &rarr;</span>
                  </div>
                </div>
              )}

              {/* Hub 2: 4 Programmes Jump */}
              <div
                onClick={() => navigateTab("programs")}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shadow-xs">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm group-hover:text-navy transition-colors">
                        4 Foundation Programmes
                      </h4>
                      <p className="text-[11px] text-slate-500">Education, Health, Livelihoods & Environment</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    Review ground initiatives, active learning centres, healthcare camps, and live donor fund allocation across 8 blocks.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-indigo-700">
                  <span>4 Active Initiatives &bull; 84k+ Citizens</span>
                  <span className="group-hover:translate-x-1 transition-transform">View Programmes &rarr;</span>
                </div>
              </div>
            </div>

            {/* 3. 2-Column Executive Intelligence Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Widget: Recent Donations Activity */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm">
                        ₹
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">Recent Donations</h3>
                        <p className="text-[11px] text-slate-500">Live payment activity across gateway</p>
                      </div>
                    </div>
                    <button
                      onClick={() => navigateTab("amount")}
                      className="text-xs font-semibold text-gold-dark hover:text-navy hover:underline flex items-center space-x-1 cursor-pointer"
                    >
                      <span>View All Donations</span>
                      <span>&rarr;</span>
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 mt-2">
                    {loading ? (
                      [1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="py-3 flex items-center justify-between px-2">
                          <div className="space-y-2 flex-1 max-w-[200px]">
                            <Skeleton className="h-3.5 w-3/4 rounded-full" />
                            <Skeleton className="h-2.5 w-1/2 rounded-full" />
                          </div>
                          <div className="space-y-1.5 flex flex-col items-end">
                            <Skeleton className="h-3.5 w-16 rounded-full" />
                            <Skeleton className="h-3 w-12 rounded-full" />
                          </div>
                        </div>
                      ))
                    ) : donations.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No recent donations recorded yet.
                      </div>
                    ) : (
                      donations.slice(0, 5).map((don) => (
                        <div
                          key={don.id}
                          onClick={() => setSelectedDonation(don)}
                          className="py-3 flex items-center justify-between hover:bg-slate-50/70 px-2 rounded-lg transition cursor-pointer"
                          title="Click to view details"
                        >
                          <div className="min-w-0 pr-3">
                            <p className="text-xs font-semibold text-slate-900 truncate">{don.donor_name}</p>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">{don.reference}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-bold text-slate-900">
                              ₹{Number(don.amount).toLocaleString("en-IN")}.00
                            </p>
                            <span
                              className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-0.5 ${
                                don.payment_status === "verified"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : don.payment_status === "pending"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : don.payment_status === "failed"
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : "bg-slate-100 text-slate-700 border border-slate-200"
                              }`}
                            >
                              {don.payment_status === "verified" ? "PAID" : (don.payment_status?.toUpperCase() || "PENDING")}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 mt-2 flex items-center justify-between text-xs text-slate-500">
                  {loading ? (
                    <Skeleton className="h-4 w-32 rounded-md" />
                  ) : (
                    <span className="font-medium">Total Paid: ₹{totalVerifiedSum.toLocaleString("en-IN")}.00</span>
                  )}
                  <button
                    onClick={() => navigateTab("amount")}
                    className="font-semibold text-navy hover:underline cursor-pointer"
                  >
                    View All {loading ? "..." : donations.length} Donations &rarr;
                  </button>
                </div>
              </div>

              {/* Right Widget: Program Donations Allocation */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-sm">
                        <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">Program Donations Allocation</h3>
                        <p className="text-[11px] text-slate-500">Live funds distributed across 4 ground missions</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      4 Programs
                    </span>
                  </div>

                  <div className="space-y-3.5 mt-3.5">
                    {loading ? (
                      [1, 2, 3, 4].map((i) => (
                        <div key={i} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Skeleton className="h-3.5 w-32 rounded-full" />
                            <div className="flex items-center space-x-2">
                              <Skeleton className="h-3 w-14 rounded-full" />
                              <Skeleton className="h-3 w-20 rounded-full" />
                            </div>
                          </div>
                          <Skeleton className="h-2 w-full rounded-full" />
                        </div>
                      ))
                    ) : (
                      [
                        {
                          slug: "education",
                          name: "Education Mission",
                          color: "bg-blue-500",
                          textColor: "text-blue-700",
                          bgColor: "bg-blue-50",
                          border: "border-blue-200",
                        },
                        {
                          slug: "health",
                          name: "Healthcare & Camps",
                          color: "bg-emerald-500",
                          textColor: "text-emerald-700",
                          bgColor: "bg-emerald-50",
                          border: "border-emerald-200",
                        },
                        {
                          slug: "livelihoods",
                          name: "Women's Livelihoods",
                          color: "bg-amber-500",
                          textColor: "text-amber-700",
                          bgColor: "bg-amber-50",
                          border: "border-amber-200",
                        },
                        {
                          slug: "environment",
                          name: "Environment & Relief",
                          color: "bg-purple-500",
                          textColor: "text-purple-700",
                          bgColor: "bg-purple-50",
                          border: "border-purple-200",
                        },
                      ].map((p) => {
                        const pDons = donations.filter((d) =>
                          d.designation === p.slug ||
                          (p.slug === "environment" && (d.designation === "environment" || d.designation === "general"))
                        );
                        const pSum = pDons
                          .filter((d) => d.payment_status === "verified")
                          .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
                        const percent = totalVerifiedSum > 0 ? Math.round((pSum / totalVerifiedSum) * 100) : 0;

                        return (
                          <div key={p.slug} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-800">{p.name}</span>
                              <div className="flex items-center space-x-2">
                                <span className="text-slate-400 font-mono text-[11px]">{pDons.length} Donors</span>
                                <span className="font-bold text-slate-900 font-mono">
                                  ₹{pSum.toLocaleString("en-IN")}.00
                                </span>
                              </div>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-2 rounded-full ${p.color} transition-all duration-500`}
                                style={{ width: `${Math.max(percent, 4)}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 mt-2 flex items-center justify-between text-xs text-slate-500">
                  {loading ? (
                    <Skeleton className="h-4 w-36 rounded-md" />
                  ) : (
                    <span className="font-medium">Total Settled: ₹{totalVerifiedSum.toLocaleString("en-IN")}.00</span>
                  )}
                  <span className="font-semibold text-emerald-700">100% Allocated</span>
                </div>
              </div>
            </div>

            {/* 4. Statutory Compliance & Accreditation Banner */}
            <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-3.5 px-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="font-bold text-slate-900">Radiant India Foundation Statutory Compliance:</span>
              </div>
              <div className="flex items-center gap-4 flex-wrap text-[11px]">
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                  Sec 12A: AAATR0000KE20214
                </span>
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                  Sec 80G: AAATR0000KF20214 (50% Exemption)
                </span>
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                  NITI Darpan: BR/2014/0000000
                </span>
                <span className="text-slate-500">
                  Bank: SBI Darbhanga Main Branch
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* DYNAMIC SECTION 1: INQUIRIES                                              */}
        {/* ========================================================================= */}
        {SHOW_INQUIRIES && activeTab === "inquiries" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-lg border border-rule">
              {/* Status Filter Buttons */}
              <div className="flex flex-wrap gap-2 shrink-0">
                {[
                  { key: "all", label: "All Inquiries" },
                  { key: "new", label: "New" },
                  { key: "reviewed", label: "Reviewed" },
                  { key: "in_progress", label: "In Progress" },
                  { key: "resolved", label: "Resolved" },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setEnquiryStatusFilter(item.key)}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition ${
                      enquiryStatusFilter === item.key
                        ? "bg-navy text-white"
                        : "bg-pearl text-body hover:bg-gray-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative flex-1 w-full lg:max-w-3xl lg:ml-4">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#b98a2e]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search by name, email, phone..."
                  value={enquirySearch}
                  onChange={(e) => setEnquirySearch(e.target.value)}
                  className="w-full text-xs sm:text-sm pl-10 pr-9 py-2.5 bg-white border border-[#c59b27] hover:border-[#a0741e] focus:border-[#8a6416] rounded-xl text-slate-800 placeholder-slate-400 transition-colors outline-none focus:outline-none focus:ring-0 shadow-none focus:shadow-none"
                />
                {enquirySearch && (
                  <button
                    onClick={() => setEnquirySearch("")}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition cursor-pointer"
                    title="Clear search"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* Inquiries Table */}
            <div className="bg-white shadow-sm border border-rule rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-rule text-left text-xs table-fixed">
                  <thead className="bg-cream text-navy uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3.5 w-[110px]">Received</th>
                      <th className="px-4 py-3.5 w-[100px]">Type</th>
                      <th className="px-4 py-3.5 w-[220px]">Sender Details</th>
                      <th className="px-4 py-3.5">Message Excerpt</th>
                      <th className="px-4 py-3.5 w-[130px]">Status</th>
                      <th className="px-4 py-3.5 w-[120px] text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule bg-white">
                    {filteredEnquiries.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                          No inquiries found matching current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredEnquiries.map((enq) => (
                        <tr key={enq.id}>
                          <td className="px-4 py-3.5 whitespace-nowrap text-gray-500">
                            {new Date(enq.created_at).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="uppercase text-[10px] font-bold tracking-wider px-2 py-0.5 rounded bg-navy/10 text-navy border border-navy/20">
                              {enq.type}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-navy">{enq.name}</p>
                            <p className="text-gray-500">{enq.email}</p>
                            <p className="text-[11px] text-gray-400">{enq.phone || "—"}</p>
                          </td>
                          <td className="px-4 py-3.5 max-w-xs truncate text-body">
                            {enq.message}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <span
                              className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                                enq.status === "new"
                                  ? "bg-red-100 text-red-800 border border-red-200"
                                  : enq.status === "reviewed"
                                  ? "bg-blue-100 text-blue-800 border border-blue-200"
                                  : enq.status === "in_progress"
                                  ? "bg-amber-100 text-amber-800 border border-amber-200"
                                  : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                              }`}
                            >
                              {enq.status.replace("_", " ").toUpperCase()}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap align-middle">
                            <button
                              onClick={() => setSelectedEnquiry(enq)}
                              className="w-[96px] h-[30px] inline-flex items-center justify-center text-xs font-semibold text-navy bg-pearl hover:bg-navy hover:text-white border border-rule/80 rounded-md transition shadow-2xs hover:shadow cursor-pointer active:scale-95"
                            >
                              Review & Act
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* DYNAMIC SECTION 2: AMOUNT & DONATIONS                                    */}
        {/* ========================================================================= */}
        {activeTab === "amount" && (
          <div className="space-y-6">
            {/* Top KPI Metric Summary Row for Donations (4 Cards: Paid, Pending, Failed, 80G) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* 1. Paid Funds */}
              <div
                onClick={() => setDonationStatusFilter("verified")}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                title="Filter by Paid"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                      Settled
                    </span>
                    <p className="text-sm font-bold text-slate-800 tracking-wide uppercase mt-0.5">
                      Paid Funds
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="mt-3.5">
                  {loading ? (
                    <Skeleton className="h-8 w-32 rounded-lg" />
                  ) : (
                    <p className="text-2xl font-bold text-slate-900 tracking-tight">
                      ₹{totalVerifiedSum.toLocaleString("en-IN")}.00
                    </p>
                  )}
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    {loading ? (
                      <Skeleton className="h-4 w-20 rounded-full" />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        ✓ {verifiedCount} Paid
                      </span>
                    )}
                    <span className="text-xs font-medium text-slate-500">Filter &rarr;</span>
                  </div>
                </div>
              </div>

              {/* 2. Pending */}
              <div
                onClick={() => setDonationStatusFilter("pending")}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                title="Filter by Pending"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                      Processing
                    </span>
                    <p className="text-sm font-bold text-slate-800 tracking-wide uppercase mt-0.5">
                      Pending
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="mt-3.5">
                  {loading ? (
                    <Skeleton className="h-8 w-28 rounded-lg" />
                  ) : (
                    <p className="text-2xl font-bold text-slate-900 tracking-tight">
                      ₹{totalPendingSum.toLocaleString("en-IN")}.00
                    </p>
                  )}
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    {loading ? (
                      <Skeleton className="h-4 w-24 rounded-full" />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        ⏳ {pendingCount} Pending
                      </span>
                    )}
                    <span className="text-xs font-medium text-slate-500">Filter &rarr;</span>
                  </div>
                </div>
              </div>

              {/* 3. Failed */}
              <div
                onClick={() => setDonationStatusFilter("failed")}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                title="Filter by Failed"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                      Review
                    </span>
                    <p className="text-sm font-bold text-slate-800 tracking-wide uppercase mt-0.5">
                      Failed
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                </div>
                <div className="mt-3.5">
                  {loading ? (
                    <Skeleton className="h-8 w-24 rounded-lg" />
                  ) : (
                    <p className="text-2xl font-bold text-slate-900 tracking-tight">
                      ₹{totalFailedSum.toLocaleString("en-IN")}.00
                    </p>
                  )}
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    {loading ? (
                      <Skeleton className="h-4 w-20 rounded-full" />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                        ✕ {failedCount} Failed
                      </span>
                    )}
                    <span className="text-xs font-medium text-slate-500">Filter &rarr;</span>
                  </div>
                </div>
              </div>

              {/* 4. Section 80G Compliant */}
              <div
                onClick={() => setDonationStatusFilter("all")}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                title="View 80G records"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                      Tax Relief
                    </span>
                    <p className="text-sm font-bold text-slate-800 tracking-wide uppercase mt-0.5">
                      Sec 80G Receipts
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                </div>
                <div className="mt-3.5">
                  {loading ? (
                    <Skeleton className="h-8 w-24 rounded-lg" />
                  ) : (
                    <p className="text-2xl font-bold text-slate-900 tracking-tight">
                      {tax80gCount} Donors
                    </p>
                  )}
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    {loading ? (
                      <Skeleton className="h-4 w-28 rounded-full" />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                        PAN Validated
                      </span>
                    )}
                    <span className="text-xs font-medium text-slate-500">All &rarr;</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Top Toolbar: Filters, Search & Refresh/Sync Button */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-4 rounded-lg border border-rule shadow-sm">
              {/* Status Filter Buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {[
                  { key: "all", label: "All Donations", count: donations.length },
                  { key: "verified", label: "Paid", count: verifiedCount },
                  { key: "pending", label: "Pending", count: pendingCount, pulse: pendingCount > 0 },
                  { key: "failed", label: "Failed", count: failedCount },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setDonationStatusFilter(item.key)}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition flex items-center space-x-1.5 cursor-pointer ${
                      donationStatusFilter === item.key
                        ? "bg-navy text-white shadow-sm"
                        : "bg-pearl text-body hover:bg-gray-200"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        donationStatusFilter === item.key
                          ? "bg-white/20 text-white"
                          : item.key === "pending" && (item as any).pulse
                          ? "bg-amber-200 text-amber-900"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search Toolbar & Refresh Button */}
              <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:ml-4">
                <div className="relative flex-1 w-full group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#b98a2e] transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="Search program, donor name, reference, phone, email..."
                    value={donationSearch}
                    onChange={(e) => setDonationSearch(e.target.value)}
                    className="w-full text-xs sm:text-sm pl-10 pr-9 py-2.5 bg-white border border-slate-200 hover:border-slate-300 focus:border-[#e0c179] focus:ring-2 focus:ring-[#e0c179]/30 rounded-xl text-slate-800 placeholder-slate-400 transition-all outline-none"
                  />
                  {donationSearch && (
                    <button
                      onClick={() => setDonationSearch("")}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition cursor-pointer"
                      title="Clear search"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Refresh Button */}
                <button
                  onClick={handleSyncRazorpay}
                  disabled={syncingRazorpay}
                  className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-gold hover:bg-gold-dark text-white text-xs font-semibold shadow-xs transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap active:scale-95 shrink-0"
                  title="Refresh and check pending payments status from Razorpay"
                >
                  <svg
                    className={`w-4 h-4 ${syncingRazorpay ? "animate-spin" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  <span>{syncingRazorpay ? "Refreshing..." : "Refresh"}</span>
                </button>
              </div>
            </div>

            {/* Slim Real-Time Notification Strip (After Refresh/Sync Click) */}
            {syncBanner && syncBanner.show && (
              <div className="relative overflow-hidden bg-white text-slate-800 border border-slate-200/90 rounded-xl p-3 sm:px-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-fade-in">
                <div className="flex items-center space-x-3 flex-wrap gap-y-1">
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <span className="font-bold text-slate-900">Razorpay Gateway Audit:</span>
                  <span className="text-slate-600">{syncBanner.message}</span>
                  {syncBanner.summary && (
                    <div className="flex items-center gap-2 ml-1 flex-wrap">
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md font-mono font-bold">
                        ₹{Number(syncBanner.summary.total_confirmed_amount).toLocaleString("en-IN")}.00 Confirmed
                      </span>
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md text-[11px] font-semibold">
                        ✓ {syncBanner.summary.confirmed_count} Paid
                      </span>
                      {syncBanner.summary.failed_count > 0 && (
                        <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md text-[11px] font-semibold">
                          ✕ {syncBanner.summary.failed_count} Failed
                        </span>
                      )}
                      {syncBanner.summary.still_pending_count > 0 && (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-md text-[11px] font-semibold">
                          ⏳ {syncBanner.summary.still_pending_count} Still Pending
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setSyncBanner(null)}
                  className="text-slate-400 hover:text-slate-700 text-xs px-2 py-1 rounded transition cursor-pointer self-end sm:self-auto"
                >
                  Dismiss ✕
                </button>
              </div>
            )}

            {/* Donations Table */}
            <div className="bg-white shadow-sm border border-rule rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-rule text-left text-xs table-fixed">
                  <thead className="bg-cream text-navy uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3.5 w-[160px]">Reference & Date</th>
                      <th className="px-4 py-3.5 w-[280px]">Donor Name & Contact</th>
                      <th className="px-4 py-3.5 w-[130px]">Program</th>
                      <th className="px-4 py-3.5 w-[130px]">Amount (INR)</th>
                      <th className="px-4 py-3.5 w-[130px]">80G Tax Exemption</th>
                      <th className="px-4 py-3.5 w-[170px]">Payment Status</th>
                      <th className="px-4 py-3.5 w-[110px] text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule bg-white">
                    {loading ? (
                      [1, 2, 3, 4, 5, 6].map((i) => (
                        <tr key={i}>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-3.5 w-28 rounded-full mb-1.5" />
                            <Skeleton className="h-2.5 w-20 rounded-full" />
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <Skeleton className="h-3.5 w-32 rounded-full mb-1.5" />
                            <Skeleton className="h-2.5 w-40 rounded-full" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-5 w-20 rounded-md" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-4 w-24 rounded-md" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-4 w-16 rounded-md" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-6 w-20 rounded-full" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle text-right">
                            <Skeleton className="h-6 w-14 rounded-md ml-auto" />
                          </td>
                        </tr>
                      ))
                    ) : filteredDonations.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                          {donationSearch ? (
                            <span>
                              No donation records found matching &ldquo;<span className="font-semibold text-slate-700">{donationSearch}</span>&rdquo;.
                            </span>
                          ) : (
                            "No donation records found matching current status filter."
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredDonations.map((don) => (
                        <tr key={don.id}>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <span className="font-mono font-bold text-navy">{don.reference}</span>
                            <p className="text-gray-400 text-[11px] mt-0.5">
                              {new Date(don.created_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                            {don.transaction_id && (
                              <p className="font-mono text-[10px] text-gray-400 truncate max-w-[140px] mt-0.5" title={don.transaction_id}>
                                ID: {don.transaction_id}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-navy truncate">{don.donor_name || don.donor?.name}</p>
                              {don.donor_id && (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono font-medium bg-slate-100 text-slate-600 border border-slate-200" title={`Registered Donor ID #${don.donor_id}`}>
                                  #{don.donor_id}
                                </span>
                              )}
                            </div>
                            <p className="text-gray-500 truncate text-[11px]">{don.donor_email || don.donor?.email}</p>
                            <p className="text-[11px] text-gray-400">{don.donor_phone || don.donor?.phone}</p>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            {getProgramBadge(don.designation)}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <span className="font-bold text-navy text-sm">
                              ₹{Number(don.amount).toLocaleString("en-IN")}.00
                            </span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            {don.wants_80g ? (
                              <div>
                                <span className="text-emerald-700 font-semibold">Yes (80G)</span>
                                {don.pan_masked && (
                                  <p className="font-mono text-gray-500 text-[11px] mt-0.5">
                                    PAN: {don.pan_masked}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400">Standard</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <div className="flex flex-col items-start justify-center">
                              {don.payment_status === "verified" && (
                                <span className="w-[88px] h-6 inline-flex items-center justify-center rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                                  ✓ PAID
                                </span>
                              )}
                              {don.payment_status === "pending" && (
                                <span className="w-[88px] h-6 inline-flex items-center justify-center rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse shadow-2xs">
                                  ⏳ PENDING
                                </span>
                              )}
                              {don.payment_status === "failed" && (
                                <span className="w-[88px] h-6 inline-flex items-center justify-center rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs">
                                  ✕ FAILED
                                </span>
                              )}

                              {/* Dedicated subtitle slot with clean spacing, never overlapping */}
                              <div className="h-4 flex items-center mt-1.5 overflow-hidden">
                                {don.receipt_number && (
                                  <span className="text-[10px] text-gray-500 font-mono tracking-tight leading-none">
                                    {don.receipt_number}
                                  </span>
                                )}
                                {don.admin_notes && don.payment_status === "failed" && (
                                  <span className="text-[10px] text-rose-700 font-medium truncate max-w-[130px] leading-none" title={don.admin_notes}>
                                    {don.admin_notes}
                                  </span>
                                )}
                                {don.payment_status === "pending" && (
                                  <span className="text-[10px] text-amber-700 font-medium leading-none">
                                    In Checkout / Sync
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap align-middle">
                            <button
                              onClick={() => setSelectedDonation(don)}
                              className="w-[96px] h-[30px] inline-flex items-center justify-center space-x-1.5 rounded-md bg-pearl hover:bg-navy hover:text-white text-navy font-semibold text-xs border border-rule/80 transition-all shadow-2xs hover:shadow cursor-pointer active:scale-95 group shrink-0"
                              title="View donation details"
                            >
                              <svg
                                className="w-3.5 h-3.5 text-navy group-hover:text-gold transition-colors shrink-0"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                />
                              </svg>
                              <span>Details</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* DYNAMIC SECTION 3: FOUNDATION PROGRAMMES & DATABASE CONTROL CENTER        */}
        {/* (Backed by MySQL table `programms` with full Add/Edit/Status/Delete)      */}
        {/* ========================================================================= */}
        {activeTab === "programs" && (
          <div className="space-y-6">
            {/* Real-time Action Banner / Toast */}
            {programBanner && (
              <div
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs font-semibold shadow-xs transition-all animate-fade-in ${
                  programBanner.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{programBanner.type === "success" ? "✓" : "⚠"}</span>
                  <span>{programBanner.message}</span>
                </div>
                <button
                  onClick={() => setProgramBanner(null)}
                  className="text-slate-400 hover:text-slate-700 text-sm font-bold"
                >
                  &times;
                </button>
              </div>
            )}

            {/* Header / Intro Banner */}
            <div className="bg-white rounded-2xl border border-rule p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    MySQL Table: programms
                  </span>
                  <span className="text-xs text-slate-400">&bull;</span>
                  <span className="text-xs text-slate-500 font-medium">District Darbhanga, Bihar</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-navy mt-1">
                  Foundation Programmes & Database Control Center
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                  Har donation in programmes me se kisi ek mission ke liye allocate hoti hai. Naye programme add karein, active/inactive karein, ya edit/delete karein — sab database table <code>programms</code> se live handle hota hai.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  onClick={handleOpenAddProgram}
                  className="px-4 py-2.5 rounded-xl bg-gold hover:bg-gold-dark text-navy text-xs font-bold shadow-xs hover:shadow transition cursor-pointer flex items-center space-x-2 active:scale-95"
                >
                  <span className="text-sm">+</span>
                  <span>Add New Programme</span>
                </button>

                <button
                  onClick={reloadPrograms}
                  disabled={loadingPrograms}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition cursor-pointer flex items-center space-x-1.5"
                  title="Reload from MySQL"
                >
                  <span className={loadingPrograms ? "animate-spin" : ""}>↻</span>
                  <span>Refresh</span>
                </button>

                <button
                  onClick={() => {
                    setDonationSearch("");
                    navigateTab("amount");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-navy hover:bg-navy-2 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center space-x-2"
                >
                  <span>All Donations &rarr;</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar across all programmes */}
            {(() => {
              const activeCount = programsList.filter((p) => p.status === "active").length;
              const inactiveCount = programsList.filter((p) => p.status === "inactive").length;
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
                    <span className="text-xs font-semibold text-slate-500 block uppercase">Total in Database</span>
                    <p className="text-xl font-bold text-navy mt-0.5">{programsList.length} Initiatives</p>
                    <p className="text-[11px] text-slate-500 mt-1">Stored in table <code>programms</code></p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
                    <span className="text-xs font-semibold text-slate-500 block uppercase">Active & Visible</span>
                    <p className="text-xl font-bold text-emerald-700 mt-0.5">{activeCount} Live on Website</p>
                    <p className="text-[11px] text-emerald-600 mt-1">Publicly accepting donations</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
                    <span className="text-xs font-semibold text-slate-500 block uppercase">Paused / Inactive</span>
                    <p className="text-xl font-bold text-slate-600 mt-0.5">{inactiveCount} Inactive</p>
                    <p className="text-[11px] text-slate-500 mt-1">Hidden from public donation form</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
                    <span className="text-xs font-semibold text-slate-500 block uppercase">Settled Program Funds</span>
                    <p className="text-xl font-bold text-emerald-700 mt-0.5">₹{totalVerifiedSum.toLocaleString("en-IN")}.00</p>
                    <p className="text-[11px] text-emerald-600 mt-1">100% routed to verified bank account</p>
                  </div>
                </div>
              );
            })()}

            {/* Filter & Search Bar */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5">
                {[
                  { id: "all", label: "All Programmes", count: programsList.length },
                  { id: "active", label: "Active", count: programsList.filter((p) => p.status === "active").length },
                  { id: "inactive", label: "Inactive", count: programsList.filter((p) => p.status === "inactive").length },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setProgramFilter(f.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                      programFilter === f.id
                        ? "bg-navy text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      programFilter === f.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}>
                      {f.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-72">
                <input
                  type="text"
                  value={programSearch}
                  onChange={(e) => setProgramSearch(e.target.value)}
                  placeholder="Search by title, slug, location..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-navy"
                />
                <span className="absolute left-2.5 top-2 text-slate-400 text-xs">🔍</span>
                {programSearch && (
                  <button
                    onClick={() => setProgramSearch("")}
                    className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    &times;
                  </button>
                )}
              </div>
            </div>

            {/* Programmes Cards Grid */}
            {(() => {
              const displayList = programsList.filter((prog) => {
                const matchStatus = programFilter === "all" ? true : prog.status === programFilter;
                const q = programSearch.toLowerCase().trim();
                const matchSearch =
                  !q ||
                  prog.title.toLowerCase().includes(q) ||
                  prog.slug.toLowerCase().includes(q) ||
                  prog.tagline.toLowerCase().includes(q) ||
                  (prog.where_location && prog.where_location.toLowerCase().includes(q));
                return matchStatus && matchSearch;
              });

              if (displayList.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto text-xl mb-3">
                      📂
                    </div>
                    <h3 className="text-base font-bold text-navy">No Programmes Found</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {programSearch
                        ? `No programmes matching "${programSearch}". Try clearing your search.`
                        : `No programmes with status "${programFilter}". Click below to add a new initiative.`}
                    </p>
                    <button
                      onClick={handleOpenAddProgram}
                      className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-semibold shadow-xs hover:bg-navy-2 transition"
                    >
                      + Add New Programme
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {displayList.map((prog) => {
                    // Compute real-time donation metrics for this programme
                    const progDonations = donations.filter(
                      (d) =>
                        d.designation === prog.slug ||
                        (prog.slug === "environment" && (d.designation === "environment" || d.designation === "general"))
                    );
                    const verifiedSum = progDonations
                      .filter((d) => d.payment_status === "verified")
                      .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
                    const pendingSum = progDonations
                      .filter((d) => d.payment_status === "pending")
                      .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
                    const donorsCount = progDonations.length;

                    const isActive = prog.status === "active";

                    return (
                      <div
                        key={prog.id || prog.slug}
                        className={`bg-white rounded-2xl border transition-all p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md ${
                          isActive ? "border-slate-200/90" : "border-slate-300 bg-slate-50/50 opacity-90"
                        }`}
                      >
                        <div>
                          {/* Top Bar: Badges, Status & Quick Controls */}
                          <div className="flex items-start justify-between gap-3 flex-wrap">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                {prog.since_year && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                    Since {prog.since_year}
                                  </span>
                                )}
                                {prog.where_location && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                                    📍 {prog.where_location}
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400 font-mono">
                                  slug: {prog.slug}
                                </span>
                              </div>

                              <h3 className="text-lg font-bold text-navy mt-1 flex items-center gap-2">
                                <span>{prog.title}</span>
                              </h3>
                              <p className="text-xs font-semibold text-gold-dark">
                                "{prog.tagline}"
                              </p>
                            </div>

                            {/* Status Pill & Action Buttons */}
                            <div className="flex items-center gap-2 shrink-0">
                              {isActive ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                  Active
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-300">
                                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                                  Inactive
                                </span>
                              )}

                              {/* Edit Button */}
                              <button
                                onClick={() => handleOpenEditProgram(prog)}
                                className="w-8 h-8 rounded-lg border border-slate-200 hover:border-navy text-slate-600 hover:text-navy flex items-center justify-center transition cursor-pointer bg-white"
                                title="Edit Programme Details"
                              >
                                ✎
                              </button>

                              {/* Delete Button */}
                              <button
                                onClick={() => setDeletingProgram(prog)}
                                className="w-8 h-8 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 flex items-center justify-center transition cursor-pointer bg-white"
                                title="Delete Programme"
                              >
                                🗑
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                            {prog.summary}
                          </p>

                          {prog.problem && (
                            <p className="text-[11px] text-slate-500 mt-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              <strong className="text-slate-700">Problem Addressed: </strong>
                              {prog.problem}
                            </p>
                          )}

                          {/* Live Donation Funding Box */}
                          <div className="mt-4 bg-pearl/60 rounded-xl p-3.5 border border-rule/70 space-y-2.5">
                            <div className="flex items-center justify-between border-b border-rule/60 pb-2">
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                                Live Donation Allocation
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                Verified
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 text-left">
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase block font-medium">Funds Raised:</span>
                                <span className="text-sm sm:text-base font-bold text-emerald-800">
                                  ₹{verifiedSum.toLocaleString("en-IN")}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase block font-medium">Donors:</span>
                                <span className="text-sm sm:text-base font-bold text-navy">
                                  {donorsCount} Donors
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase block font-medium">In Pipeline:</span>
                                <span className="text-sm sm:text-base font-bold text-amber-700">
                                  ₹{pendingSum.toLocaleString("en-IN")}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Facts preview if available */}
                          {prog.facts && Array.isArray(prog.facts) && prog.facts.length > 0 && (
                            <div className="mt-4 grid grid-cols-3 gap-2">
                              {prog.facts.slice(0, 3).map((s: any, idx: number) => (
                                <div key={idx} className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 text-center">
                                  <span className="text-xs font-bold text-navy block">
                                    {s.prefix || ""}{s.value}{s.suffix || ""}
                                  </span>
                                  <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">
                                    {s.label}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Bottom Action Footer with Toggle & Links */}
                        <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                          {/* Toggle Active / Inactive Button */}
                          <button
                            onClick={() => handleToggleProgramStatus(prog)}
                            disabled={togglingProgramId === prog.id}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 border ${
                              isActive
                                ? "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300"
                                : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                            }`}
                          >
                            <span>{togglingProgramId === prog.id ? "↻ Updating..." : isActive ? "Pause / Inactivate" : "✓ Activate"}</span>
                          </button>

                          <div className="flex items-center gap-2">
                            <a
                              href={`http://localhost:3000/ngo/programmes/${prog.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-slate-600 hover:text-navy transition flex items-center space-x-1"
                            >
                              <span>Public Page</span>
                              <span>↗</span>
                            </a>

                            <button
                              onClick={() => {
                                setDonationSearch(prog.slug);
                                navigateTab("amount");
                              }}
                              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-navy hover:bg-navy-2 text-white text-xs font-semibold transition cursor-pointer shadow-2xs hover:shadow active:scale-95"
                            >
                              <span>Donations &rarr;</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

      </main>
    </div>

      {/* Review Enquiry Modal */}
      {SHOW_INQUIRIES && selectedEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg max-w-lg w-full p-6 space-y-4 shadow-xl border border-rule">
            <div className="flex justify-between items-center border-b border-rule pb-3">
              <h3 className="font-bold text-navy text-lg">Inquiry Details</h3>
              <button
                onClick={() => setSelectedEnquiry(null)}
                className="text-gray-400 hover:text-navy text-xl"
              >
                &times;
              </button>
            </div>

            <div className="text-xs space-y-2">
              <p><strong>From:</strong> {selectedEnquiry.name} ({selectedEnquiry.email})</p>
              <p><strong>Phone:</strong> {selectedEnquiry.phone || "Not provided"}</p>
              <p><strong>Type:</strong> <span className="uppercase font-bold">{selectedEnquiry.type}</span></p>
              <div className="p-3 bg-pearl rounded border border-rule text-body mt-2 text-sm leading-relaxed">
                {selectedEnquiry.message}
              </div>
            </div>

            <div className="border-t border-rule pt-4 flex justify-between items-center">
              <span className="text-xs text-gray-500">Change Status:</span>
              <div className="flex space-x-2">
                <button
                  disabled={updatingEnquiry}
                  onClick={() => handleUpdateEnquiryStatus("reviewed")}
                  className="px-3 py-1.5 rounded text-xs bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  Mark Reviewed
                </button>
                <button
                  disabled={updatingEnquiry}
                  onClick={() => handleUpdateEnquiryStatus("resolved")}
                  className="px-3 py-1.5 rounded text-xs bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  Mark Resolved
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Donation Details Modal (Eye Icon Popup) */}
      {selectedDonation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 space-y-3.5 shadow-2xl border border-rule">
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-rule pb-3">
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2">
                  <span className="px-1.5 py-0.5 rounded bg-navy text-gold text-xs font-bold">RIF</span>
                  <h3 className="font-bold text-navy text-lg">
                    Donation Details
                  </h3>
                </div>
                <p className="text-xs text-gray-500 font-mono">
                  Reference: <span className="text-navy font-bold">{selectedDonation.reference}</span> &bull; ID #{selectedDonation.id}
                </p>
              </div>

              <div className="flex items-center space-x-2">
                {selectedDonation.payment_status === "verified" && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    ✓ PAID
                  </span>
                )}
                {selectedDonation.payment_status === "pending" && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                    ⏳ PENDING
                  </span>
                )}
                {selectedDonation.payment_status === "failed" && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                    ✕ FAILED
                  </span>
                )}

                <button
                  onClick={() => setSelectedDonation(null)}
                  className="w-7 h-7 rounded-full bg-pearl hover:bg-gray-200 text-gray-500 hover:text-navy flex items-center justify-center text-lg font-bold transition cursor-pointer"
                  title="Close"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Status Feedback Banner */}
            {selectedDonation.payment_status === "verified" && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200/90 py-2.5 px-3.5 flex items-center space-x-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 font-bold text-xs">
                  ✓
                </div>
                <div className="text-xs">
                  <span className="font-bold text-emerald-900">Payment Successful</span>
                  <span className="text-emerald-700 ml-2">
                    Receipt: <span className="font-mono font-bold text-navy">{selectedDonation.receipt_number || `RCPT-2026-${String(selectedDonation.id).padStart(4, "0")}`}</span> &bull; Verified in State Bank of India account
                  </span>
                </div>
              </div>
            )}

            {selectedDonation.payment_status === "failed" && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 py-2.5 px-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-rose-900 font-bold">
                    <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0 text-xs font-bold">✕</span>
                    <span>Payment Failed</span>
                  </div>
                  <span className="font-mono text-[11px] text-rose-700 font-bold">
                    {selectedDonation.admin_notes?.includes("[Code: ")
                      ? selectedDonation.admin_notes.split("[Code: ")[1]?.replace("]", "")
                      : "Declined"}
                  </span>
                </div>
                <p className="text-rose-800 text-[11px]">
                  {selectedDonation.admin_notes || "Payment cancelled by donor or declined by issuing bank."}
                </p>
                <div className="flex gap-2 pt-0.5">
                  <a
                    href={`tel:${selectedDonation.donor_phone}`}
                    className="px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-medium transition"
                  >
                    📞 Call
                  </a>
                  <a
                    href={`https://wa.me/${(selectedDonation.donor_phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(
                      `Namaste ${selectedDonation.donor_name}, thank you for supporting Radiant India Foundation. We noticed your contribution of ₹${Number(
                        selectedDonation.amount
                      ).toLocaleString("en-IN")} did not complete. Would you like assistance?`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-medium transition"
                  >
                    💬 WhatsApp
                  </a>
                  <a
                    href={`mailto:${selectedDonation.donor_email}?subject=${encodeURIComponent(
                      "Radiant India Foundation - Donation Assistance"
                    )}`}
                    className="px-2.5 py-1 rounded bg-navy hover:bg-navy-2 text-white text-[11px] font-medium transition"
                  >
                    ✉️ Email
                  </a>
                </div>
              </div>
            )}

            {selectedDonation.payment_status === "pending" && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 py-2.5 px-3.5 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 text-amber-900 font-bold">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                  <span>Payment In Progress / Awaiting Confirmation</span>
                </div>
                <button
                  onClick={() => handleSyncSingle(selectedDonation.id)}
                  disabled={syncingDonationId === selectedDonation.id}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {syncingDonationId === selectedDonation.id ? "Checking..." : "Check Status"}
                </button>
              </div>
            )}

            {/* 2-Column Clean Details Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              {/* Card A: Donor Details */}
              <div className="bg-pearl/50 rounded-xl p-3.5 border border-rule space-y-2.5">
                <div className="flex items-center space-x-1.5 border-b border-rule/60 pb-1.5">
                  <svg className="w-4 h-4 text-navy" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7 7z" />
                  </svg>
                  <h4 className="font-bold text-navy text-xs uppercase tracking-wider">Donor Details</h4>
                </div>

                <div className="space-y-1.5">
                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Name:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-navy text-sm">{selectedDonation.donor_name}</span>
                      {selectedDonation.donor_id && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-50 text-blue-700 border border-blue-200">
                          Donor ID: #{selectedDonation.donor_id}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Email:</span>
                    <a
                      href={`mailto:${selectedDonation.donor_email}`}
                      className="font-medium text-navy hover:underline break-all"
                    >
                      {selectedDonation.donor_email}
                    </a>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Phone:</span>
                    <a
                      href={`tel:${selectedDonation.donor_phone}`}
                      className="font-medium text-navy hover:underline"
                    >
                      {selectedDonation.donor_phone}
                    </a>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Address:</span>
                    <span className="text-gray-700 leading-snug block">
                      {selectedDonation.donor_address || "Not provided / Online checkout"}
                    </span>
                  </div>

                  <div className="pt-1 flex items-center justify-between border-t border-rule/40 text-[11px]">
                    <span className="text-gray-500">Citizenship:</span>
                    <span className="font-semibold text-navy">
                      {selectedDonation.is_indian_citizen ? "Indian Citizen (80G Eligible)" : "Foreign / NRI"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card B: Payment Details */}
              <div className="bg-pearl/50 rounded-xl p-3.5 border border-rule space-y-2.5">
                <div className="flex items-center space-x-1.5 border-b border-rule/60 pb-1.5">
                  <svg className="w-4 h-4 text-navy" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h4 className="font-bold text-navy text-xs uppercase tracking-wider">Payment Details</h4>
                </div>

                <div className="space-y-1.5">
                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Amount:</span>
                    <span className="font-bold text-emerald-800 text-lg">
                      ₹{Number(selectedDonation.amount).toLocaleString("en-IN")}.00 {selectedDonation.currency}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Program:</span>
                    <div className="mt-1">
                      {getProgramBadge(selectedDonation.designation)}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Payment Method:</span>
                    <span className="font-semibold text-navy uppercase text-xs">
                      {selectedDonation.payment_method === "razorpay"
                        ? "Razorpay Gateway (Online)"
                        : (selectedDonation.payment_method || "online").replace(/_/g, " ")}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Transaction ID:</span>
                    <span className="font-mono text-gray-700 text-xs break-all">
                      {selectedDonation.transaction_id || "Not assigned"}
                    </span>
                  </div>

                  <div className="pt-1 flex items-center justify-between border-t border-rule/40 text-[11px]">
                    <span className="text-gray-500">Date:</span>
                    <span className="text-gray-700">
                      {new Date(selectedDonation.created_at).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {selectedDonation.verified_at && (
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-gray-500">Verified Date:</span>
                      <span className="text-emerald-700 font-medium">
                        {new Date(selectedDonation.verified_at).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Section 3: 80G Tax Exemption */}
            <div className="p-3 bg-white rounded-xl border border-rule shadow-2xs space-y-1.5 text-xs">
              <div className="flex items-center justify-between border-b border-rule/50 pb-1.5">
                <span className="font-bold text-navy flex items-center space-x-1.5 text-xs">
                  <svg className="w-3.5 h-3.5 text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  <span>80G Tax Exemption</span>
                </span>
                <span className="font-mono text-[10px] text-gray-500">
                  Approval: AAATR0000KF20214
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                <div>
                  <span className="text-[10px] text-gray-500 block uppercase">80G Certificate:</span>
                  <span className={`font-semibold ${selectedDonation.wants_80g ? "text-emerald-700" : "text-gray-600"}`}>
                    {selectedDonation.wants_80g ? "Yes (Claimed)" : "Standard"}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-gray-500 block uppercase">PAN:</span>
                  <span className="font-mono font-bold text-navy">
                    {selectedDonation.pan_masked || "Not Registered"}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-gray-500 block uppercase">Tax Relief:</span>
                  <span className="text-gray-700">50% Relief (Sec 80G)</span>
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-2.5 border-t border-rule">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Radiant India Foundation - Donation Details\nRef: ${selectedDonation.reference}\nDonor: ${selectedDonation.donor_name} (${selectedDonation.donor_email}, ${selectedDonation.donor_phone})\nAmount: ₹${selectedDonation.amount}\nStatus: ${selectedDonation.payment_status}\nTransaction ID: ${selectedDonation.transaction_id || "N/A"}\nNotes: ${selectedDonation.admin_notes || "N/A"}`
                  );
                  setCopiedDetails(true);
                  setTimeout(() => setCopiedDetails(false), 2000);
                }}
                className="px-3 py-1.5 rounded text-xs bg-pearl hover:bg-gray-200 text-navy font-medium border border-rule transition cursor-pointer"
              >
                {copiedDetails ? "✓ Copied to Clipboard" : "📋 Copy Details"}
              </button>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setSelectedDonation(null)}
                  className="px-4 py-1.5 text-xs bg-navy hover:bg-navy-2 text-white rounded-md font-medium transition cursor-pointer shadow-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ADD / EDIT PROGRAMME MODAL                                                */}
      {/* ========================================================================= */}
      {isProgramModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 animate-fade-in overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmittingProgram) setIsProgramModalOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200/90 space-y-4 my-8 relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  MySQL Database: programms
                </span>
                <h3 className="text-lg font-bold text-navy mt-1">
                  {programModalMode === "add" ? "Create New Foundation Programme" : `Edit: ${programFormData.title}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsProgramModalOpen(false)}
                disabled={isSubmittingProgram}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm font-bold transition cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Error Banner */}
            {programModalErrors.form && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs">
                {programModalErrors.form}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSaveProgram} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Title */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Programme Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={programFormData.title || ""}
                    onChange={(e) => {
                      const title = e.target.value;
                      setProgramFormData((prev) => ({
                        ...prev,
                        title,
                        slug: programModalMode === "add" && (!prev.slug || prev.slug === "")
                          ? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
                          : prev.slug,
                      }));
                    }}
                    placeholder="e.g. Clean Water & Sanitation"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800"
                  />
                  {programModalErrors.title && (
                    <p className="text-[11px] text-rose-500 mt-0.5">{programModalErrors.title}</p>
                  )}
                </div>

                {/* Slug */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    URL Slug (Unique Identifier)
                  </label>
                  <input
                    type="text"
                    value={programFormData.slug || ""}
                    onChange={(e) => setProgramFormData({ ...programFormData, slug: e.target.value })}
                    placeholder="e.g. clean-water"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800 font-mono"
                  />
                </div>
              </div>

              {/* Tagline */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Tagline / Catchphrase <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={programFormData.tagline || ""}
                  onChange={(e) => setProgramFormData({ ...programFormData, tagline: e.target.value })}
                  placeholder="e.g. Safe drinking water for every rural school."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800"
                />
                {programModalErrors.tagline && (
                  <p className="text-[11px] text-rose-500 mt-0.5">{programModalErrors.tagline}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Location */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Target Blocks / Region
                  </label>
                  <input
                    type="text"
                    value={programFormData.where_location || ""}
                    onChange={(e) => setProgramFormData({ ...programFormData, where_location: e.target.value })}
                    placeholder="e.g. Keoti & Jale blocks"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800"
                  />
                </div>

                {/* Since Year */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Active Since (Year)
                  </label>
                  <input
                    type="text"
                    value={programFormData.since_year || ""}
                    onChange={(e) => setProgramFormData({ ...programFormData, since_year: e.target.value })}
                    placeholder="e.g. 2026"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800"
                  />
                </div>

                {/* Status */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Current Status
                  </label>
                  <select
                    value={programFormData.status || "active"}
                    onChange={(e) => setProgramFormData({ ...programFormData, status: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800 bg-white"
                  >
                    <option value="active">Active (Visible)</option>
                    <option value="inactive">Inactive (Hidden)</option>
                  </select>
                </div>
              </div>

              {/* Summary */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Summary / Overview <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={programFormData.summary || ""}
                  onChange={(e) => setProgramFormData({ ...programFormData, summary: e.target.value })}
                  placeholder="Provide a detailed summary of what this mission does on the ground..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800 leading-relaxed"
                />
                {programModalErrors.summary && (
                  <p className="text-[11px] text-rose-500 mt-0.5">{programModalErrors.summary}</p>
                )}
              </div>

              {/* Problem */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Problem Addressed (Optional)
                </label>
                <textarea
                  rows={2}
                  value={programFormData.problem || ""}
                  onChange={(e) => setProgramFormData({ ...programFormData, problem: e.target.value })}
                  placeholder="What local challenges does this programme tackle?"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800 leading-relaxed"
                />
              </div>

              {/* Modal Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsProgramModalOpen(false)}
                  disabled={isSubmittingProgram}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingProgram}
                  className="px-5 py-2 rounded-xl bg-navy hover:bg-navy-2 text-white font-semibold shadow-xs hover:shadow transition cursor-pointer flex items-center space-x-2"
                >
                  {isSubmittingProgram && <span className="animate-spin">↻</span>}
                  <span>{programModalMode === "add" ? "Save to Database" : "Update Programme"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE CONFIRMATION MODAL                                                 */}
      {/* ========================================================================= */}
      {deletingProgram && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingProgram) setDeletingProgram(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200/90 space-y-4 text-center relative">
            <button
              onClick={() => setDeletingProgram(null)}
              className="absolute top-4 right-4 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm font-bold transition cursor-pointer"
            >
              &times;
            </button>

            {/* Glowing Trash Icon */}
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center text-2xl shadow-xs">
              🗑
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                Delete Programme?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed px-2">
                Are you sure you want to delete <strong className="text-navy">"{deletingProgram.title}"</strong> from the MySQL <code>programms</code> table?
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingProgram(null)}
                disabled={isDeletingProgram}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteProgram}
                disabled={isDeletingProgram}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs hover:shadow transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isDeletingProgram && <span className="animate-spin">↻</span>}
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Modal */}
      {showLogoutConfirm && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowLogoutConfirm(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200/90 space-y-4 text-center transform transition-all relative">
            {/* Close Cross */}
            <button
              onClick={() => setShowLogoutConfirm(false)}
              className="absolute top-4 right-4 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm font-bold transition cursor-pointer"
              title="Cancel"
            >
              &times;
            </button>

            {/* Glowing Icon Medallion */}
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shadow-xs">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </div>

            {/* Title & Description */}
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                Sign Out from Portal?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed px-2">
                Are you sure you want to end your current session? You will need to log in again to access the administrator command center.
              </p>
            </div>

            {/* Active User Account Pill */}
            {adminUser && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 flex items-center justify-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                <span className="font-semibold text-slate-800 truncate">{adminUser.name || "Administrator"}</span>
                <span className="text-slate-400">&bull;</span>
                <span className="text-slate-500 truncate max-w-[130px]">{adminUser.email}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  handleLogout();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs hover:shadow transition cursor-pointer active:scale-95 flex items-center justify-center gap-1.5"
              >
                <span>Yes, Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
