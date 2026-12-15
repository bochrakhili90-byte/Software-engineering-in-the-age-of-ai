"""Week 5 Data Explorer: country lookup over MCP STDIO."""
import httpx
from mcp.server.fastmcp import FastMCP

DATA_URL = "https://raw.githubusercontent.com/mledoze/countries/master/countries.json"
FLAG_URL = "https://raw.githubusercontent.com/mledoze/countries/master/data/{cca3}.svg"
mcp = FastMCP("data-explorer")
_countries = None


def load_countries():
    global _countries
    if _countries is None:
        response = httpx.get(DATA_URL, timeout=15, follow_redirects=True)
        response.raise_for_status()
        data = response.json()
        if not isinstance(data, list) or any(
            not isinstance(row, dict)
            or not isinstance(row.get("name"), dict)
            or not all(isinstance(row["name"].get(k), str) for k in ("common", "official"))
            for row in data
        ):
            raise ValueError("invalid country records")
        _countries = data
    return _countries


def data_or_error():
    try:
        return load_countries(), None
    except httpx.TimeoutException:
        return [], {"error": "dataset request timed out", "code": "upstream_timeout"}
    except httpx.HTTPError:
        return [], {"error": "dataset request failed", "code": "upstream_http"}
    except ValueError:
        return [], {"error": "dataset is not valid JSON country data", "code": "upstream_data"}


@mcp.tool()
def search_countries(query: str, limit: int = 5) -> list[dict]:
    """Search by common or official country name. An empty result is []."""
    if not isinstance(query, str) or not query.strip():
        return [{"error": "query must not be empty", "code": "invalid_input"}]
    if type(limit) is not int or not 1 <= limit <= 50:
        return [{"error": "limit must be between 1 and 50", "code": "invalid_input"}]
    rows, error = data_or_error()
    if error:
        return [error]
    key = query.strip().casefold()
    return [
        {"name": row["name"]["common"], "capital": next(iter(row.get("capital") or []), None),
         "region": row.get("region"), "subregion": row.get("subregion")}
        for row in rows
        if any(key in row["name"][field].casefold() for field in ("common", "official"))
    ][:limit]


@mcp.tool()
def get_country_details(name: str) -> dict:
    """Get currencies, languages, borders and flag by exact common or official name."""
    if not isinstance(name, str) or not name.strip():
        return {"error": "name must not be empty", "code": "invalid_input"}
    rows, error = data_or_error()
    if error:
        return error
    key = name.strip().casefold()
    for row in rows:
        if key in {row["name"][field].casefold() for field in ("common", "official")}:
            code = row.get("cca3")
            return {"name": row["name"]["common"], "currencies": row.get("currencies") or {},
                    "languages": row.get("languages") or {}, "borders": row.get("borders") or [],
                    "flag_url": FLAG_URL.format(cca3=code.lower()) if code else None}
    return {"error": "country not found", "code": "not_found"}


if __name__ == "__main__":
    mcp.run(transport="stdio")
