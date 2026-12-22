import type { WorkloadCategory, WorkloadInput, WorkloadType } from "@/types/cloudwise";

export interface WorkloadTemplate {
  id: string;
  name: string;
  category: WorkloadCategory;
  workloadType: WorkloadType;
  description: string;
  defaultInput: WorkloadInput;
}

export const WORKLOAD_CATEGORIES: { value: WorkloadCategory; label: string; hint: string }[] = [
  { value: "education", label: "Education & ERP", hint: "Portals, LMS, attendance & exam systems" },
  { value: "food-delivery", label: "Food Delivery", hint: "Lunch & dinner spike-driven ordering" },
  { value: "ecommerce", label: "E-Commerce", hint: "Catalogs, carts, checkout & flash sales" },
  { value: "social", label: "Social Platform", hint: "Feeds, messaging & sustained peaks" },
  { value: "saas-tool", label: "Internal / B2B Tool", hint: "Standard office hours productivity software" },
  { value: "other", label: "Custom Workload", hint: "Tailored startup infrastructure profile" },
];

export const WORKLOAD_TYPES: { value: WorkloadType; label: string; hint: string }[] = [
  { value: "web-app", label: "Custom Web / API App", hint: "Your own code, APIs & database" },
  { value: "off-the-shelf", label: "Ready-to-Use Business App", hint: "CRM, email, HR or standard productivity" },
  { value: "compute-intensive", label: "Low-Level / Custom Runtime", hint: "Custom kernel, drivers or legacy binaries" },
  { value: "shared-consortium", label: "Multi-Org Shared Platform", hint: "Consortium of colleges/hospitals sharing infra" },
  { value: "burst-api", label: "Spiky Event / Batch API", hint: "Sharp predictable or unpredictable bursts" },
];

export interface TrafficPreset {
  id: string;
  label: string;
  description: string;
  hourlyRps: number[];
}

export const TRAFFIC_PRESETS: TrafficPreset[] = [
  {
    id: "college-erp",
    label: "College ERP",
    description: "Sharp attendance & exam-portal peaks at 9–11 AM and 2–4 PM.",
    hourlyRps: [
      12, 8, 6, 5, 8, 18, 45, 95, 220, 340, 290, 180,
      140, 210, 310, 260, 190, 120, 75, 55, 48, 35, 24, 15,
    ],
  },
  {
    id: "food-delivery",
    label: "Food Delivery",
    description: "Twin spikes around lunch (12–2 PM) and dinner (7–10 PM).",
    hourlyRps: [
      25, 15, 10, 8, 10, 18, 35, 65, 90, 110, 145, 280,
      460, 420, 230, 120, 135, 195, 360, 520, 580, 440, 210, 75,
    ],
  },
  {
    id: "ecommerce-flash",
    label: "E-Commerce Flash",
    description: "Steady daytime browsing with an evening flash sale surge.",
    hourlyRps: [
      40, 28, 20, 18, 22, 35, 65, 110, 165, 210, 240, 275,
      260, 230, 220, 245, 290, 380, 510, 680, 760, 540, 260, 95,
    ],
  },
  {
    id: "steady-office",
    label: "Steady Business",
    description: "Predictable 9-to-6 office traffic with calm nights.",
    hourlyRps: [
      15, 12, 10, 10, 12, 18, 30, 60, 120, 165, 175, 180,
      155, 175, 180, 170, 155, 120, 75, 45, 32, 26, 20, 16,
    ],
  },
  {
    id: "sudden-spike",
    label: "Sudden Viral Spike",
    description: "Low baseline hit by a dramatic 10× burst to expose scale-up lag.",
    hourlyRps: [
      30, 28, 25, 25, 30, 35, 45, 55, 65, 70, 80, 620,
      680, 340, 95, 80, 75, 70, 65, 590, 420, 120, 55, 35,
    ],
  },
  {
    id: "flat-24x7",
    label: "Flat 24×7 Load",
    description: "Uniform load all day — ideal for testing Reserved IaaS economics.",
    hourlyRps: Array(24).fill(240),
  },
];

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    category: "education",
    workloadType: "web-app",
    description: "Campus attendance, exams, fee portal & student records with strict data residency.",
    defaultInput: {
      appName: "ABES Campus ERP",
      description:
        "Integrated college ERP for attendance, examination schedules, grades, and fee payments with peak usage during morning roll call and afternoon exams.",
      users: 800,
      category: "education",
      workloadType: "web-app",
      hourlyRps: TRAFFIC_PRESETS[0].hourlyRps,
      storageGB: 250,
      dataTransferGB: 400,
      requiresOsControl: false,
      mustStayOnCampus: true,
    },
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    category: "food-delivery",
    workloadType: "burst-api",
    description: "Hyperlocal ordering platform with massive lunch and dinner traffic spikes.",
    defaultInput: {
      appName: "BiteRush Delivery",
      description:
        "Real-time restaurant ordering and rider dispatch platform experiencing 15× surges during lunch and dinner hours across multiple neighborhoods.",
      users: 3500,
      category: "food-delivery",
      workloadType: "burst-api",
      hourlyRps: TRAFFIC_PRESETS[1].hourlyRps,
      storageGB: 500,
      dataTransferGB: 1200,
      requiresOsControl: false,
      mustStayOnCampus: false,
    },
  },
  {
    id: "ecommerce",
    name: "E-Commerce",
    category: "ecommerce",
    workloadType: "web-app",
    description: "Online storefront with flash sales, image delivery, and checkout bursts.",
    defaultInput: {
      appName: "KartNova Storefront",
      description:
        "Direct-to-consumer apparel marketplace hosting daily catalogs and high-concurrency evening flash sales.",
      users: 5000,
      category: "ecommerce",
      workloadType: "web-app",
      hourlyRps: TRAFFIC_PRESETS[2].hourlyRps,
      storageGB: 800,
      dataTransferGB: 2400,
      requiresOsControl: false,
      mustStayOnCampus: false,
    },
  },
  {
    id: "lms",
    name: "Learning Management System",
    category: "education",
    workloadType: "shared-consortium",
    description: "Multi-college courseware, video handouts, quizzes & shared academic infra.",
    defaultInput: {
      appName: "EduGrid LMS",
      description:
        "Shared learning management platform connecting engineering colleges with common compliance and academic reporting needs.",
      users: 1600,
      category: "education",
      workloadType: "shared-consortium",
      hourlyRps: TRAFFIC_PRESETS[3].hourlyRps,
      storageGB: 1200,
      dataTransferGB: 1800,
      requiresOsControl: false,
      mustStayOnCampus: false,
    },
  },
  {
    id: "social",
    name: "Social Platform",
    category: "social",
    workloadType: "compute-intensive",
    description: "Low-latency feed engine needing custom OS networking & viral burst headroom.",
    defaultInput: {
      appName: "PulseLoop Social",
      description:
        "Student community network with custom WebSocket brokers, media transcoding workers, and viral evening activity spikes.",
      users: 12000,
      category: "social",
      workloadType: "compute-intensive",
      hourlyRps: TRAFFIC_PRESETS[4].hourlyRps,
      storageGB: 1500,
      dataTransferGB: 4000,
      requiresOsControl: true,
      mustStayOnCampus: false,
    },
  },
  {
    id: "custom",
    name: "Custom Workload",
    category: "other",
    workloadType: "off-the-shelf",
    description: "Start from a lightweight baseline and tune every parameter manually.",
    defaultInput: {
      appName: "Startup Ops Workspace",
      description:
        "Lightweight team collaboration and customer management tool for a fast-growing 45-person startup.",
      users: 45,
      category: "saas-tool",
      workloadType: "off-the-shelf",
      hourlyRps: [
        6, 5, 4, 4, 5, 8, 15, 28, 52, 74, 82, 85,
        70, 78, 84, 76, 68, 48, 30, 18, 14, 12, 9, 7,
      ],
      storageGB: 80,
      dataTransferGB: 150,
      requiresOsControl: false,
      mustStayOnCampus: false,
    },
  },
];

export const APP_NAV_ITEMS = [
  { href: "/overview", label: "Overview", icon: "LayoutDashboard" as const },
  { href: "/advisor", label: "Cloud Advisor", icon: "Sparkles" as const },
  { href: "/costs", label: "Cost Intelligence", icon: "BarChart3" as const },
  { href: "/simulator", label: "Elasticity Lab", icon: "Activity" as const },
  { href: "/scenarios", label: "Saved Scenarios", icon: "Database" as const },
  { href: "/compare", label: "Compare Scenarios", icon: "GitCompareArrows" as const },
  { href: "/how-we-decide", label: "How We Decide", icon: "Scale" as const },
  { href: "/about", label: "Documentation", icon: "BookOpen" as const },
];
