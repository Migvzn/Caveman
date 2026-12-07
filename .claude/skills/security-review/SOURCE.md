# Source

- **Skill:** security-review (from Everything Claude Code, ECC)
- **Origin:** https://github.com/affaan-m/everything-claude-code (folder skills/security-review)
- **Commit:** 4adeee6732a12d1540f49a4d50a38ce8c97f9a53
- **Copied on:** 2026-12-07
- **Licence:** MIT (see the LICENSE file beside this one)

Left out: the rest of that repository (about 330 skills, 70 agents, 100 commands and a set of hooks that run on every tool call). Only the skill that reviews a site's security before it ships was copied. Its companion `security-scan` was not copied: it downloads and runs an outside package (`ecc-agentshield`) that inspects Claude's own configuration, not a website.

The files are an unmodified copy of the origin at that commit, apart from what is listed above as left out.
None of its scripts was run when it was installed: they were read, not executed.
