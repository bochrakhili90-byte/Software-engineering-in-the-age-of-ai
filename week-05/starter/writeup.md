# Week 5 technical write-up

The server exposes two typed MCP tools through STDIO. The client initializes the server subprocess, lists the available tools, and invokes each method. Run `python client_demo.py` to reproduce the SDK client trace. An SDK client call is not a transcript of an LLM independently selecting a tool.

Invalid names and limits are rejected before accessing the upstream dataset. The tool distinguishes network and HTTP failures, timeouts, malformed data, and successful requests with no match. It never caches a failed fetch. The unit tests separately simulate errors so those checks do not depend on GitHub being down.

Reflection prompts for the student: What context is available through these two tools compared with access to the complete dataset? What is one benefit and one limitation of exposing country information through a typed interface? Which failure mode changed your design?
