import { describe, expect, it } from "vitest"

import {
  ISSUE_URL_MAX_LENGTH,
  parsingErrorIssueUrl,
} from "@/services/issue-service"

function bodyOf(url: string): string {
  return new URL(url).searchParams.get("body") as string
}

describe("parsingErrorIssueUrl", () => {
  it("targets the pev2 issue tracker", () => {
    const url = new URL(parsingErrorIssueUrl("Seq Scan on foo", "1.23.0"))
    expect(url.origin + url.pathname).toBe(
      "https://github.com/dalibo/pev2/issues/new",
    )
  })

  it("keeps the label and title of the parsing error template", () => {
    const params = new URL(parsingErrorIssueUrl("plan", "1.23.0")).searchParams
    expect(params.get("labels")).toBe("parsing")
    expect(params.get("title")).toBe("Failed to parse plan")
  })

  it("prefills the body with the version and the failing plan", () => {
    const body = bodyOf(parsingErrorIssueUrl("Seq Scan on foo", "1.23.0"))
    expect(body).toContain("**Version of PEV2: 1.23.0**")
    expect(body).toContain("```\nSeq Scan on foo\n```")
  })

  it("does not set a template, which would discard the body", () => {
    const params = new URL(parsingErrorIssueUrl("plan", "1.23.0")).searchParams
    expect(params.has("template")).toBe(false)
  })

  it("preserves the plan verbatim, including special characters", () => {
    const plan = "Filter: ((a = 1) AND (b = '#&?\"x\"'))\n  Rows Removed: 3"
    expect(bodyOf(parsingErrorIssueUrl(plan, "1.23.0"))).toContain(plan)
  })

  it("truncates long plans to keep the URL usable", () => {
    const plan = "Seq Scan on some_quite_long_table_name\n".repeat(1000)
    const url = parsingErrorIssueUrl(plan, "1.23.0")
    expect(url.length).toBeLessThanOrEqual(ISSUE_URL_MAX_LENGTH)
    const body = bodyOf(url)
    expect(body).toContain("Seq Scan on some_quite_long_table_name")
    expect(body).toContain("plan truncated")
  })

  it("keeps short plans untouched", () => {
    const plan = "Seq Scan on foo  (cost=0.00..1.00 rows=1 width=4)"
    const body = bodyOf(parsingErrorIssueUrl(plan, "1.23.0"))
    expect(body).toContain(plan)
    expect(body).not.toContain("plan truncated")
  })

  it("handles an empty plan", () => {
    const url = parsingErrorIssueUrl("", "1.23.0")
    expect(bodyOf(url)).toContain("**Version of PEV2: 1.23.0**")
  })
})
