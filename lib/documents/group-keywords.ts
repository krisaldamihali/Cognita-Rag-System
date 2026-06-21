import { categorizeInterest, type InterestGroup } from "@/lib/interests/categorize";

const GROUP_KEYWORDS: Record<InterestGroup, string[]> = {
  Finance: ["finance", "financial", "budget", "invoice", "bank", "cash", "revenue", "profit", "tax"],
  Healthcare: ["medical", "medicine", "health", "healthcare", "clinical", "patient", "diagnosis", "treatment", "hospital", "doctor", "therapy", "tumor", "pathology", "histology", "lab result", "blood test", "medical report", "mjekesi", "shendetesi", "pacient", "diagnoze", "trajtim"],
  "Human Resources": ["hr", "human resources", "recruiting", "hiring", "candidate", "cv", "resume", "curriculum vitae", "employee", "employment", "onboarding", "payroll", "benefits", "job description", "offer letter", "work contract", "employment contract", "interview", "rekrutime", "punesim", "kandidat", "kontrate pune"],
  Research: ["research", "paper", "study", "thesis", "abstract", "methodology", "literature", "experiment"],
  Education: ["education", "school", "university", "course", "curriculum", "lesson", "lecture", "assignment", "exam", "student", "teacher", "training"],
  Legal: ["legal", "contract", "agreement", "policy", "terms", "compliance", "law", "nda", "lease", "service agreement", "kontrate", "marreveshje", "ligjor"],
  Product: ["product", "roadmap", "feature", "requirements", "user story", "specification", "smart toolkit"],
  Technical: ["technical", "engineering", "software", "code", "api", "architecture", "system", "database", "infrastructure", "deployment", "security"],
  Marketing: ["marketing", "brand", "campaign", "content", "seo", "social media", "advertising", "audience", "positioning"],
  Operations: ["operations", "process", "workflow", "sop", "procedure", "logistics", "inventory", "procurement", "vendor", "supply"],
  Personal: ["journal", "diary", "memoir", "personal", "reflection"],
  General: [],
};

export function suggestDocumentGroup(title: string, summary?: string | null): InterestGroup {
  return categorizeInterest({ title, excerpt: summary ?? "", sourceType: "document" }).group;
}

export { GROUP_KEYWORDS };
