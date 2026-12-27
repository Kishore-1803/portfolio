export interface Project {
  id: string;
  title: string;
  fullName: string;
  category: string;
  desc: string;
  features: string[];
  tech: string[];
  link: string;
}

export interface SkillCategory {
  category: string;
  items: string[];
}

export interface ExperienceItem {
  year: string;
  role: string;
  company: string;
  desc: string[];
}

export interface Achievement {
  year: string;
  name: string;
  desc: string;
  accent: string;
}

export interface FeaturedProject {
  id: string;
  title: string;
  category: string;
  summary: string;
  highlight: string;
  image?: string;
  imageAlt: string;
  tech: string[];
  link: string;
}

export const featuredProjects: FeaturedProject[] = [
  {
    id: "01",
    title: "Thala — Intelligent Incident Management",
    category: "GenAI System",
    summary:
      "Intelligent incident management system for automated detection, classification, and resolution tracking using LLM agents.",
    highlight: "AWS Bedrock • Kafka • Elasticsearch",
    imageAlt: "Thala intelligent incident management system",
    tech: ["AWS Bedrock", "Kafka", "Elasticsearch", "AWS Textract"],
    link: "https://github.com/Kishore-1803/Thala",
  },
  {
    id: "11",
    title: "Nexus Sentinel — AI Governance",
    category: "AI Governance",
    summary:
      "Enterprise AI governance platform monitoring operational intent across collaboration tools to detect compliance risks in real time.",
    highlight: "Groq AI • Pinecone • AMD ROCm",
    imageAlt: "Nexus Sentinel AI governance platform",
    tech: ["FastAPI", "Pinecone", "Groq AI", "AMD ROCm"],
    link: "https://github.com/Kishore-1803/Nexus-sentinel",
  },
  {
    id: "10",
    title: "VigilanceStream — Security Monitoring",
    category: "Security AI",
    summary:
      "Autonomous real-time security monitoring engine leveraging Groq Compound AI and Kafka to detect threats and block malicious actors instantly.",
    highlight: "Groq AI • Apache Kafka • Next.js",
    imageAlt: "VigilanceStream real-time security monitoring engine",
    tech: ["Groq AI", "Kafka", "Next.js", "Supabase"],
    link: "https://github.com/Kishore-1803/VigilanceStream",
  },
];

// Shelf 1: AI / ML Projects
export const aiProjects: Project[] = [
  {
    id: "01",
    title: "THALA",
    fullName: "Thala - Intelligent Incident Management",
    category: "GenAI System",
    desc: "Intelligent incident management system for automated detection, classification, and resolution tracking using LLM agents.",
    features: [
      "Intelligent semantic classification via LLM",
      "Smart incident prediction & resolution linking",
      "AWS Textract & S3 attachment processing",
      "Semantic search with vector embeddings",
    ],
    tech: ["AWS Bedrock", "Kafka", "Elasticsearch", "AWS Textract"],
    link: "https://github.com/Kishore-1803/Thala",
  },
  {
    id: "02",
    title: "CAUSAL ML",
    fullName: "Bridging Correlation and Causation",
    category: "Explainable ML",
    desc: "Combining causal inference with machine learning to move beyond prediction and uncover true causal drivers using DoWhy and SHAP.",
    features: [
      "Causal effect identification & estimation",
      "Causal-informed Gradient Boosting models",
      "SHAP-based explainability & attribution",
      "What-if analysis & scenario simulation",
    ],
    tech: ["Python", "DoWhy", "SHAP", "Scikit-learn"],
    link: "https://github.com/Kishore-1803/Bridging-Correlation-and-Causation-An-Explainable-ML-Approach",
  },
  {
    id: "03",
    title: "LOAN RISK",
    fullName: "Loan Default Risk Prediction",
    category: "FinTech AI",
    desc: "Production-ready loan default prediction system providing probabilistic predictions with uncertainty quantification for risk-aware lending decisions.",
    features: [
      "Bayesian Neural Networks via NumPyro",
      "Predictive uncertainty quantification",
      "Risk-based decision framework (Approve/Review)",
      "High-performance HMC inference",
    ],
    tech: ["JAX", "NumPyro", "Scikit-learn", "Pandas"],
    link: "https://github.com/Kishore-1803/Loan-Default-Risk-Prediction-Using-Bayesian-Neural-Network",
  },
  {
    id: "04",
    title: "YOLO XAI",
    fullName: "XAI-Driven Robustness Analysis of YOLO",
    category: "Vision Intelligence",
    desc: "Comprehensive explainable-AI (XAI) and robustness analysis pipeline built on Ultralytics YOLOv11 for object detection reliability.",
    features: [
      "XAI via Grad-CAM, Eigen-CAM & Saliency Maps",
      "Uncertainty bounding via Monte Carlo Dropout",
      "Real-world perturbation robustness testing",
      "Multi-resolution performance benchmarking",
    ],
    tech: ["YOLOv11", "PyTorch", "Grad-CAM", "OpenCV"],
    link: "https://github.com/Kishore-1803/XAI-Driven-Robustness-Analysis-of-YOLO",
  },
  {
    id: "05",
    title: "XENDRIX",
    fullName: "Xendrix AI Assistant",
    category: "Multimodal AI",
    desc: "Intelligent, multimodal AI assistant combining conversational chat, RAG, multilingual understanding, data visualization, and image generation.",
    features: [
      "Multimodal chat with persistent history",
      "Document RAG (PDF, DOCX, CSV) via FAISS",
      "Stable Diffusion v1.5 image generation",
      "Interactive data visualization & tools",
    ],
    tech: ["FastAPI", "React", "FAISS", "SentenceTransformers"],
    link: "https://github.com/Kishore-1803/XendrixAI",
  },
  {
    id: "06",
    title: "FINCAUSAL",
    fullName: "Financial Document Causality Detection",
    category: "NLP Research",
    desc: "Benchmarking Transformer architectures with neuro-symbolic guardrails to extract causal relationships from financial reports.",
    features: [
      "RoBERTa + DeBERTa model ensembling",
      "Neuro-Symbolic logic & guardrail layers",
      "Domain Adaptive Pre-Training (DAPT)",
      "Factoid vs. Causal semantic filtering",
    ],
    tech: ["HuggingFace", "PyTorch", "RoBERTa", "DeBERTa"],
    link: "https://github.com/Kishore-1803/Financial-Document-Causality-Detection",
  },
  {
    id: "07",
    title: "PERSPECTAI",
    fullName: "Perspect AI — AI-Powered Resume Analyzer",
    category: "AI / NLP",
    desc: "AI-driven platform leveraging NLP and RAG to analyze resumes, identify skill gaps, and generate job-specific recommendations.",
    features: [
      "Resume parsing & job description analysis",
      "RAG-based compatibility scoring via ChromaDB",
      "AI-powered improvement suggestions",
      "Keyword matching for ATS optimization",
    ],
    tech: ["React", "Flask", "Gemini API", "ChromaDB"],
    link: "https://github.com/Kishore-1803/PerspectAI",
  },
  {
    id: "14",
    title: "FRAUD GNN",
    fullName: "Temporal GNN for Financial Fraud Detection",
    category: "FinTech AI",
    desc: "Detecting fraudulent interactions in temporal trust networks using a GRU-based Temporal Graph Neural Network that models dynamic evolution of user behavior over time.",
    features: [
      "GRU-based node memory with continual state updates",
      "Temporal negative sampling & cost-sensitive BCE loss",
      "Zero-leakage historical feature engineering",
      "ROC-AUC 0.89 & PR-AUC 0.71 on Bitcoin OTC dataset",
    ],
    tech: ["PyTorch", "Pandas", "Scikit-learn", "Jupyter"],
    link: "https://github.com/Kishore-1803/Temporal-GNN-for-Financial-Fraud-Detection",
  },
  {
    id: "17",
    title: "CLOUD DEPLOY",
    fullName: "CloudDeploy-RL - OpenEnv Planner Environment",
    category: "RL Platform",
    desc: "OpenEnv-compliant reinforcement learning simulation environment for testing and evaluating autonomous cloud-agnostic deployment planner agents.",
    features: [
      "OpenEnv loop interface (reset, step, state MDP)",
      "Deterministic task grader scoring between 0.0 and 1.0",
      "Progressive trajectory reward shaping logic",
      "Multi-provider LLM benchmarking (Groq / HF / OpenAI)",
    ],
    tech: ["Python", "OpenEnv", "Docker", "Groq AI"],
    link: "https://github.com/Kishore-1803/CloudDeploy-RL",
  },
  {
    id: "18",
    title: "POLYP XAI",
    fullName: "Explainable Polyp Segmentation with Attention U-Net",
    category: "Medical Vision / XAI",
    desc: "A replication study of Attention-Guided U-Net with Grad-CAM, reproducing in-domain results, diagnosing cross-dataset failure, and improving robustness with targeted architectural changes.",
    features: [
      "Attention-guided U-Net segmentation",
      "Grad-CAM explainability for model decisions",
      "Cross-dataset diagnosis and gap analysis",
      "Targeted improvements for segmentation reliability",
    ],
    tech: ["Python", "PyTorch", "OpenCV", "Grad-CAM", "Medical Imaging"],
    link: "https://github.com/Kishore-1803/Explainable-Polyp-Segmentation-Using-Attention-U-Net",
  },
  {
    id: "20",
    title: "GREENROUTE",
    fullName: "GreenRoute Negotiator - Multi-Agent Trip Planner",
    category: "Multi-Agent AI",
    desc: "A multi-agent trip planner for Indian cities that compares car, two-wheeler, cycle, bus, metro, and shared car on door-to-door time, cost, and CO₂ — where deterministic rules pick the winner and four specialist agents negotiate transparently.",
    features: [
      "Four specialist agents (Speed, Cost, Eco, Comfort) debating in two rounds",
      "Deterministic scoring engine with LLM narration — never hallucinated winners",
      "Learns user priorities dynamically with traffic surge re-checks",
      "Privacy-first ride sharing across web (React 19) and mobile (Expo)",
    ],
    tech: ["Python", "FastAPI", "React 19", "Expo", "PostgreSQL"],
    link: "https://github.com/Kishore-1803/Green-Route-Negotiator",
  },
];

// Shelf 2: Systems / Web / Tools
export const systemsProjects: Project[] = [
  {
    id: "08",
    title: "SYNGENX",
    fullName: "SyngenX - Developer Analytics",
    category: "Dev Analytics",
    desc: "AI-powered developer analytics platform that aggregates GitHub activity to generate comprehensive individual and team performance reports.",
    features: [
      "Secure GitHub OAuth Integration",
      "Comprehensive GitHub Data Aggregation",
      "AI-Generated Performance Insights via Gemini",
      "Developer productivity & behavioral analytics",
    ],
    tech: ["Next.js", "FastAPI", "Supabase", "Gemini API"],
    link: "https://github.com/Kishore-1803/SyngenX",
  },
  {
    id: "09",
    title: "AUDIOAURA",
    fullName: "AudioAura - AI Podcast Generator",
    category: "Voice AI",
    desc: "Dynamic web application that automatically generates high-quality, AI-powered podcast episodes using real-time news and weather data.",
    features: [
      "News & weather driven podcast generation",
      "Context-aware AI script creation",
      "OpenAI / gTTS Text-to-Speech conversion",
      "Audio playback & downloads via REST API",
    ],
    tech: ["React.js", "FastAPI", "OpenAI TTS", "Vercel"],
    link: "https://github.com/Kishore-1803/AudioAura-Frontend",
  },
  {
    id: "10",
    title: "VIGILANCE",
    fullName: "VigilanceStream - Security Monitoring",
    category: "Security AI",
    desc: "Autonomous real-time security monitoring engine leveraging Groq Compound AI and Kafka to detect threats and block malicious actors instantly.",
    features: [
      "Apache Kafka real-time event streaming",
      "Semantic intent analysis via Groq Cloud AI",
      "Automated response & IP blocking system",
      "Live Subscriptions dashboard & triple-channel alerts",
    ],
    tech: ["Groq AI", "Kafka", "Next.js", "Supabase"],
    link: "https://github.com/Kishore-1803/VigilanceStream",
  },
  {
    id: "11",
    title: "NEXUS",
    fullName: "Nexus Sentinel - AI Governance",
    category: "AI Governance",
    desc: "Enterprise AI governance platform that monitors operational intent across collaboration tools to detect compliance risks in real time.",
    features: [
      "Intent-Aware Risk Classification via Groq",
      "Multi-Tenant Policy Isolation with Pinecone",
      "RAG-based Contractual Clause Evaluation",
      "AMD ROCm GPU-accelerated embeddings",
    ],
    tech: ["FastAPI", "Pinecone", "Groq AI", "AMD ROCm"],
    link: "https://github.com/Kishore-1803/Nexus-sentinel",
  },
  {
    id: "12",
    title: "CODE STUDIO",
    fullName: "Agentic Code Studio",
    category: "Agentic AI",
    desc: "Advanced autonomous software engineering platform leveraging multi-agent collaboration to detect bugs, optimize performance, and audit security vulnerabilities.",
    features: [
      "Actor-Critic architecture using LangGraph",
      "Multi-agent Developer, Critic, and Tester loop",
      "Automated unit testing & verification",
      "Security auditing & performance optimization",
    ],
    tech: ["LangGraph", "Next.js", "FastAPI", "Gemini API"],
    link: "https://github.com/Kishore-1803/AI-bug-detector-and-optimizer",
  },
  {
    id: "13",
    title: "HIRELYTICS",
    fullName: "Hirelytics - SHL Assessment Recommender",
    category: "HR Tech AI",
    desc: "AI-driven recommendation system that intelligently suggests SHL assessments using semantic embeddings and Gemini reranking.",
    features: [
      "Context-Aware Recommendations (Text/URL)",
      "Hybrid Ranking (70% semantic + 30% keyword)",
      "LLM-Based Reranking via Gemini 2.5 Flash",
      "FastAPI Backend with Minimal HTML/JS UI",
    ],
    tech: ["FastAPI", "Sentence-BERT", "Supabase", "Gemini 2.5"],
    link: "https://github.com/Kishore-1803/hirelytics",
  },
  {
    id: "15",
    title: "ANOMYST",
    fullName: "Anomyst - Monitoring Data Pipeline Health",
    category: "Data Ops",
    desc: "Modern data pipeline health monitoring platform designed to catch silent failures using statistical profiling (Z-score & KS-tests) and Groq LLM narration.",
    features: [
      "Statistical Drift Detection via Z-score & KS-tests",
      "Dynamic baseline profiling over trailing runs",
      "AI-augmented root-cause alerts via Groq Llama 3.3",
      "Simulation framework for CSV anomaly injection",
    ],
    tech: ["FastAPI", "Next.js", "PostgreSQL", "Groq AI"],
    link: "https://github.com/Kishore-1803/Anomyst",
  },
  {
    id: "16",
    title: "SAKHI LEDGER",
    fullName: "Sakhi's Ledger - Gamified Financial Literacy",
    category: "FinTech App",
    desc: "Gamified, offline-first financial literacy mobile app built for women in Self-Help Groups across India with multilingual TTS support.",
    features: [
      "Gamified XP, levels, community leaderboards",
      "AI-generated fraud simulations (SMS/Call Scam Arena)",
      "Visual envelope-jar budgeting system",
      "Offline-first sync via Redux Persist & AsyncStorage",
    ],
    tech: ["React Native", "Expo", "Redux Toolkit", "TypeScript"],
    link: "https://github.com/Kishore-1803/Sakhis-Ledger",
  },
  {
    id: "19",
    title: "FX DATA",
    fullName: "FX-Data-Platform",
    category: "Data Engineering",
    desc: "An automated Forex historical data platform with an incremental batch pipeline, automated data quality gate, PostgreSQL storage, point-in-time technical feature store, and a 24-hour multi-horizon hourly forecasting layer.",
    features: [
      "Incremental Forex historical data ingestion pipeline",
      "Automated data quality validation and gate checks",
      "PostgreSQL-backed feature store and storage layer",
      "24-hour multi-horizon hourly forecasting workflow",
    ],
    tech: ["Python", "PostgreSQL", "Batch ETL", "Forecasting"],
    link: "https://github.com/Kishore-1803/FX-Data-Platform",
  },
];

// Custom ranking logic to surface the most complex/impressive projects first on mobile
export const mobileRank = [
  "01", "12", "17", "18", "19", "14", "05", "16", "15",
  "11", "10", "06", "02", "04", "03", "13", "08", "09", "07",
];

export const allProjects: Project[] = [...aiProjects, ...systemsProjects].sort(
  (a, b) => mobileRank.indexOf(a.id) - mobileRank.indexOf(b.id)
);

// Vibrant gradient pairs for mobile carousel cards
export const mobileCardGradients: [string, string][] = [
  ["#0f2027", "#2c5364"],
  ["#1a1a2e", "#16213e"],
  ["#0d1117", "#1b3a4b"],
  ["#1c1c3d", "#3a1c71"],
  ["#1a0a2e", "#2d1b69"],
  ["#0b0f19", "#1e3a5f"],
  ["#111827", "#1f4037"],
  ["#0f0c29", "#302b63"],
  ["#141e30", "#243b55"],
  ["#1b1b2f", "#162447"],
  ["#0a0e27", "#1a237e"],
  ["#100e17", "#2d132c"],
  ["#0b0c10", "#1b2838"],
  ["#161625", "#1d2b3a"],
  ["#140d24", "#2c1654"],
  ["#1e0a16", "#3d162a"],
  ["#071510", "#103020"],
];

export const mobileCardAccents: string[] = [
  "#00f3ff", "#60a5fa", "#34d399", "#a78bfa",
  "#f472b6", "#38bdf8", "#4ade80", "#818cf8",
  "#fb923c", "#22d3ee", "#6366f1", "#ec4899",
  "#2dd4bf", "#facc15", "#ff5757", "#ff7ebb", "#00ff88",
];

export const lightBookColors: string[] = [
  "#627D98", "#7B8F9E", "#9FB3C8", "#8C9DAD", "#546E7A",
  "#6C8EBF", "#7A9A95", "#A08B7E", "#84A1C4", "#8D7B6C",
  "#6D8B74", "#957B8D", "#7E97A6", "#A5957D", "#8B7E9A",
  "#93A8B5", "#8C7D68", "#7A8F8B", "#6B7F94", "#A09080",
];

export const darkBookColors: string[] = [
  "#2C3E50", "#1B3A4B", "#3D5A80", "#4A5568", "#2D3748",
  "#1E3A5F", "#4A6670", "#44546A", "#2F4858", "#5C6B73",
  "#2E4057", "#37474F", "#3C4F65", "#2D4059", "#354F52",
  "#4A7C8F", "#3A506B", "#3E3B5C", "#2D3A4A", "#4B5D6E",
];

export const skillsData: SkillCategory[] = [
  { category: "Languages", items: ["Python", "C++", "JavaScript"] },
  {
    category: "AI & ML",
    items: [
      "PyTorch", "TensorFlow", "HuggingFace Transformers", "RAG",
      "LLM Fine-tuning", "NLP", "Computer Vision", "Pandas", "NumPy", "LangChain",
    ],
  },
  { category: "Backend & Web", items: ["FastAPI", "Flask", "Express.js", "Next.js", "React"] },
  { category: "Databases", items: ["PostgreSQL", "MySQL", "MongoDB", "Pinecone", "Supabase"] },
  { category: "Infrastructure", items: ["Apache Kafka", "Docker", "AWS", "Azure", "CI/CD", "Git"] },
];

export const experience: ExperienceItem[] = [
  {
    year: "2026",
    role: "AI Intern",
    company: "DigiSignals",
    desc: [
      "Developed core components of a PDLC AI platform with hybrid LLM routing, activity logging, and automated enterprise write-back workflows.",
      "Built an AI gateway with complexity-based model routing, confidence scoring, SLM-to-LLM escalation, and cost-aware inference optimization.",
      "Implemented event-driven activity pipelines using Kafka, correlation tracking, and append-only storage for agent observability and auditability.",
      "Developed automated write-back workflows integrating Azure DevOps APIs with HTML formatting, state transitions, attachments, and idempotent processing.",
      "Improved AI agent reliability through structured telemetry, failure handling, provider abstraction, and feedback propagation across autonomous workflows.",
    ],
  },
  {
    year: "2026",
    role: "Software Engineer Intern",
    company: "MuxGrow",
    desc: [
      "Rebuilt transactional email system with Amazon SES, Handlebars templates, event-driven delivery, payload validation, retry handling, and idempotency guards.",
      "Built a chat-first AI playground with agent layer, DB-persisted session history, slash-command skill creation, per-response attribution, and telemetry.",
      "Extended DM automation pipeline with plan-aware watermark injection, idempotency, overflow handling, and structured telemetry for Free plan enforcement.",
      "Shipped workspace email campaign module with SES v2, sender identity management, template versioning, send_email automation action, and analytics pipeline.",
      "Fixed billing, account lifecycle, and inbox bugs — including async webhook unsubscription on deletion, WebSocket inbox sync, chat pagination, and AI autocomplete.",
    ],
  },
  {
    year: "2025",
    role: "Software Developer Intern",
    company: "TechZeeb",
    desc: [
      "Built 'Kovai Natural Farmers' platform bridging organic farmers to customers.",
      "Optimized backend APIs reducing data response time by 40%.",
      "Designed responsive UI enhancing cross-device usability.",
    ],
  },
];

export const achievements: Achievement[] = [
  { year: "2026", name: "PEC HACKS 4.0", desc: "Top 10", accent: "#00f3ff" },
  { year: "2026", name: "INNOVATEFINLIT", desc: "Finalist", accent: "#facc15" },
  { year: "2025", name: "SUPERHACK", desc: "Runner Up", accent: "#60a5fa" },
  { year: "2025", name: "BUILD WITH INDIA", desc: "Top 20%", accent: "#34d399" },
  { year: "2024", name: "PROVIDENCE LEAP", desc: "Semifinalist", accent: "#a78bfa" },
];
