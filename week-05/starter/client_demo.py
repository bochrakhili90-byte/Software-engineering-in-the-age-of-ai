"""Register the server and capture actual tool calls through the MCP Python client."""
import asyncio
import json
import os
from pathlib import Path
import sys
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


async def main():
    server = Path(__file__).with_name("server.py")
    async with stdio_client(StdioServerParameters(command=sys.executable, args=[str(server)], env={k: v for k, v in os.environ.items() if k.upper() in {"HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "NO_PROXY", "SSL_CERT_FILE", "SSL_CERT_DIR"}})) as (read, write):
        async with ClientSession(read, write) as client:
            await client.initialize()
            print("Registered tools:", ", ".join(x.name for x in (await client.list_tools()).tools))
            for name, params in [
                ("search_countries", {"query": "Tunisia"}),
                ("get_country_details", {"name": "Tunisia"}),
                ("get_country_details", {"name": "  "}),
                ("search_countries", {"query": "Atlantis"}),
            ]:
                result = await client.call_tool(name, params)
                print(name, json.dumps(params), "=>", json.dumps(result.structuredContent if result.structuredContent is not None else [json.loads(item.text) for item in result.content], ensure_ascii=False))
                assert not result.isError, result
                if params.get("query") == "Tunisia":
                    assert "Tunis" in str(result), result
                if params.get("name") == "Tunisia":
                    assert "TND" in str(result), result


if __name__ == "__main__":
    asyncio.run(main())
