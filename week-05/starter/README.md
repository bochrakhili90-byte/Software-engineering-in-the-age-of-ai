# Data Explorer (Week 5)

A local FastMCP server for the public mledoze/countries dataset. No credentials or remote MCP hosting are required. Python 3.10+; install with `python -m pip install -r requirements.txt`.

Run `python server.py` from a client using STDIO (the process waits for messages, not HTTP requests). Add this entry in an MCP client's configuration and use absolute paths to the environment's Python and script:

```json
{"mcpServers":{"data-explorer":{"command":"/absolute/path/to/python","args":["/absolute/path/to/server.py"]}}}
```

The SDK-based client `python client_demo.py` registers the subprocess and invokes both methods end to end, using the live upstream dataset. Unit tests can be run with `python -m unittest -v`. A network that uses a proxy should provide the appropriate proxy and TLS settings to the server process.

| Tool | Arguments | Example output |
|---|---|---|
| search_countries | query (required substring), limit (1–50, default 5) | With query "Tunisia": a list containing an entry with Tunisia, Tunis, Africa and Northern Africa |
| get_country_details | name (required, exact common or official name) | With name "Tunisia": Tunisia, currency TND, language mappings, border codes DZA and LBY, and a flag URL |

Names match after trimming and case-folding. A search miss returns an empty list; a detail miss returns an object with code `not_found`. Bad input, network failures, timeouts and invalid upstream JSON have stable error codes. Successful fetches are cached for the lifetime of the server process.
