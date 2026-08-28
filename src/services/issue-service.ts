const ISSUE_URL = "https://github.com/dalibo/pev2/issues/new"

/**
 * Upper bound for the generated URL.
 *
 * GitHub answers with a 414 above ~8k characters, and browsers have their own
 * limits, so keep a comfortable margin.
 */
export const ISSUE_URL_MAX_LENGTH = 6000

const TRUNCATION_NOTICE =
  "\n[... plan truncated because of URL length limits, please paste the full plan here ...]"

/**
 * Build the "report a parsing error" URL, with the failing plan prefilled in
 * the issue body.
 *
 * The body follows `.github/ISSUE_TEMPLATE/parsing_error.md`. The template
 * itself cannot be used here: when both `template` and `body` are given,
 * GitHub keeps the template and drops the body.
 *
 * Plans can be arbitrarily large, so the plan is truncated when needed to keep
 * the URL usable.
 */
export function parsingErrorIssueUrl(
  planSource: string,
  version: string,
): string {
  const buildUrl = (plan: string): string => {
    const body = [
      `**Version of PEV2: ${version}**`,
      "",
      "**Copy the failing plan**",
      "",
      "```",
      plan,
      "```",
      "",
    ].join("\n")
    const params = new URLSearchParams({
      labels: "parsing",
      title: "Failed to parse plan",
      body,
    })
    return `${ISSUE_URL}?${params.toString()}`
  }

  const plan = planSource.trim()
  let url = buildUrl(plan)
  if (url.length <= ISSUE_URL_MAX_LENGTH) {
    return url
  }

  // Percent-encoding makes the URL grow faster than the plan itself, so shrink
  // the plan until the whole URL fits.
  let kept = plan.length
  while (kept > 0 && url.length > ISSUE_URL_MAX_LENGTH) {
    const excess = url.length - ISSUE_URL_MAX_LENGTH
    kept = Math.max(0, kept - Math.max(1, Math.ceil(excess / 3)))
    url = buildUrl(plan.slice(0, kept) + TRUNCATION_NOTICE)
  }
  return url
}
