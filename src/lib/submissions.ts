export type SubmissionType = "contactSubmission" | "volunteerSubmission";

// The dot in the _id keeps the document private even though the dataset is
// public: Sanity serves dotted ids only to authenticated requests. Never
// remove it, these documents hold personal data.
export function buildSubmission<T extends Record<string, unknown>>(
  type: SubmissionType,
  data: T,
) {
  return {
    ...data,
    _id: `submission.${crypto.randomUUID()}`,
    _type: type,
    createdAt: new Date().toISOString(),
  };
}
