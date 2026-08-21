---
'@modelcontextprotocol/core-internal': patch
'@modelcontextprotocol/client': patch
'@modelcontextprotocol/server': patch
---

Cache compiled Ajv validators for `$id`-less schemas so an identical schema compiles exactly once instead of on every call. `AjvJsonSchemaValidator.getValidator()` previously called `ajv.compile()` unconditionally for schemas without an `$id` (the common MCP tool-schema case), and Ajv retains every compiled validator in its engine scope for the engine's lifetime. A long-running client that periodically refreshes its tool catalogue via `tools/list` therefore leaked one validator per tool with an `outputSchema` on every refresh, growing the heap without bound. Fixes #2605.
