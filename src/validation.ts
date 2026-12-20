export type ValidationSeverity = 'critical' | 'high' | 'medium' | 'low';
export type ValidationClassification = 'confirmed_error' | 'potential_issue' | 'human_verification';
export type ValidationCategory = 'mandatory' | 'structural' | 'legal' | 'administrative' | 'attachment';

export type ValidationFinding = {
  id: string;
  title: string;
  explanation: string;
  section: string;
  recommendation: string;
  severity: ValidationSeverity;
  classification: ValidationClassification;
  category: ValidationCategory;
  source: 'rule' | 'ai';
  evidence?: string;
};

export type ValidationCounts = {
  confirmed: number;
  potential: number;
  humanVerification: number;
};

export type DocumentValidationReport = {
  id: string;
  documentId: string;
  documentHash: string;
  status: 'complete' | 'incomplete';
  aiStatus: 'completed' | 'unavailable' | 'failed';
  provider?: string;
  model?: string;
  summary: string;
  findings: ValidationFinding[];
  counts: ValidationCounts;
  createdAt: string;
  error?: string;
  disclaimer: string;
};
