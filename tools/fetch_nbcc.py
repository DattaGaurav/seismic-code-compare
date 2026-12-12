"""Build data/nbcc_locations.js: NBCC 2020 and 2025 hazard (2% in 50 years) for site designations XA to XE
at a list of Canadian cities, read from the Natural Resources Canada CanadaSHM6 GraphQL service.

Why a table: the NRCan service sends two Access-Control-Allow-Origin headers, so browsers refuse its responses
and the web page cannot call it directly. Coordinates are approximate city centres, not NBCC Table C-3 points.

Run:  python tools/fetch_nbcc.py
"""
import json
import time
import urllib.request
from pathlib import Path

API = "https://www.earthquakescanada.nrcan.gc.ca/api/canshm/graphql"
FIELDS = "sa0p2 sa0p5 sa1p0 sa2p0 sa5p0 sa10p0 pga pgv"

CITIES = [
    # British Columbia
    ("BC", "Vancouver", 49.28, -123.12), ("BC", "Victoria", 48.43, -123.37), ("BC", "Nanaimo", 49.17, -123.94),
    ("BC", "Kelowna", 49.88, -119.48), ("BC", "Kamloops", 50.67, -120.33), ("BC", "Prince George", 53.92, -122.75),
    ("BC", "Prince Rupert", 54.32, -130.32), ("BC", "Abbotsford", 49.05, -122.31), ("BC", "Surrey", 49.19, -122.85),
    ("BC", "Burnaby", 49.25, -122.98), ("BC", "Richmond", 49.17, -123.14), ("BC", "North Vancouver", 49.32, -123.07),
    ("BC", "Squamish", 49.70, -123.16), ("BC", "Whistler", 50.12, -122.95), ("BC", "Chilliwack", 49.16, -121.95),
    ("BC", "Penticton", 49.49, -119.59), ("BC", "Vernon", 50.27, -119.27), ("BC", "Cranbrook", 49.51, -115.77),
    ("BC", "Nelson", 49.49, -117.29), ("BC", "Campbell River", 50.02, -125.24), ("BC", "Courtenay", 49.69, -124.99),
    ("BC", "Port Alberni", 49.23, -124.81), ("BC", "Tofino", 49.15, -125.91), ("BC", "Port Hardy", 50.72, -127.50),
    ("BC", "Masset", 54.01, -132.15), ("BC", "Queen Charlotte", 53.25, -132.07), ("BC", "Terrace", 54.52, -128.60),
    ("BC", "Smithers", 54.78, -127.17), ("BC", "Fort St. John", 56.25, -120.85), ("BC", "Dawson Creek", 55.76, -120.24),
    ("BC", "Revelstoke", 51.00, -118.20), ("BC", "Hope", 49.38, -121.44), ("BC", "Duncan", 48.78, -123.71),
    ("BC", "Sooke", 48.37, -123.73), ("BC", "Langford", 48.45, -123.50),
    # Yukon, Northwest Territories, Nunavut
    ("YT", "Whitehorse", 60.72, -135.05), ("YT", "Dawson", 64.06, -139.43), ("YT", "Haines Junction", 60.75, -137.51),
    ("YT", "Watson Lake", 60.06, -128.71), ("NT", "Yellowknife", 62.45, -114.37), ("NT", "Inuvik", 68.36, -133.72),
    ("NT", "Norman Wells", 65.28, -126.83), ("NT", "Fort Simpson", 61.86, -121.35), ("NU", "Iqaluit", 63.75, -68.52),
    ("NU", "Rankin Inlet", 62.81, -92.09), ("NU", "Resolute", 74.70, -94.83), ("NU", "Cambridge Bay", 69.12, -105.06),
    # Prairies
    ("AB", "Calgary", 51.05, -114.07), ("AB", "Edmonton", 53.55, -113.49), ("AB", "Banff", 51.18, -115.57),
    ("AB", "Canmore", 51.09, -115.36), ("AB", "Jasper", 52.87, -118.08), ("AB", "Red Deer", 52.27, -113.81),
    ("AB", "Lethbridge", 49.69, -112.84), ("AB", "Medicine Hat", 50.04, -110.68), ("AB", "Fort McMurray", 56.73, -111.38),
    ("AB", "Grande Prairie", 55.17, -118.80), ("SK", "Regina", 50.45, -104.61), ("SK", "Saskatoon", 52.13, -106.67),
    ("SK", "Prince Albert", 53.20, -105.75), ("SK", "Moose Jaw", 50.39, -105.53), ("MB", "Winnipeg", 49.90, -97.14),
    ("MB", "Brandon", 49.85, -99.95), ("MB", "Thompson", 55.74, -97.86), ("MB", "Churchill", 58.77, -94.17),
    # Ontario
    ("ON", "Toronto", 43.65, -79.38), ("ON", "Ottawa", 45.42, -75.70), ("ON", "Hamilton", 43.26, -79.87),
    ("ON", "London", 42.98, -81.25), ("ON", "Windsor", 42.31, -83.04), ("ON", "Kingston", 44.23, -76.49),
    ("ON", "Sudbury", 46.49, -80.99), ("ON", "Thunder Bay", 48.38, -89.25), ("ON", "Niagara Falls", 43.09, -79.08),
    ("ON", "Cornwall", 45.02, -74.73), ("ON", "Hawkesbury", 45.61, -74.61), ("ON", "Timmins", 48.48, -81.33),
    ("ON", "Sault Ste. Marie", 46.52, -84.33), ("ON", "North Bay", 46.31, -79.46), ("ON", "Kitchener", 43.45, -80.49),
    ("ON", "Pembroke", 45.83, -77.11), ("ON", "Barrie", 44.39, -79.69),
    # Quebec
    ("QC", "Montréal", 45.50, -73.57), ("QC", "Québec", 46.81, -71.21), ("QC", "Gatineau", 45.48, -75.70),
    ("QC", "Sherbrooke", 45.40, -71.89), ("QC", "Trois-Rivières", 46.35, -72.55), ("QC", "Saguenay", 48.43, -71.07),
    ("QC", "La Malbaie", 47.65, -70.15), ("QC", "Baie-Saint-Paul", 47.44, -70.50), ("QC", "Rivière-du-Loup", 47.83, -69.54),
    ("QC", "Rimouski", 48.45, -68.52), ("QC", "Sept-Îles", 50.21, -66.38), ("QC", "Val-d'Or", 48.10, -77.78),
    ("QC", "Rouyn-Noranda", 48.24, -79.02), ("QC", "Gaspé", 48.83, -64.48), ("QC", "Saint-Jérôme", 45.78, -74.00),
    # Atlantic
    ("NB", "Fredericton", 45.96, -66.64), ("NB", "Saint John", 45.27, -66.06), ("NB", "Moncton", 46.09, -64.78),
    ("NB", "Edmundston", 47.37, -68.33), ("NS", "Halifax", 44.65, -63.57), ("NS", "Sydney", 46.14, -60.19),
    ("NS", "Yarmouth", 43.84, -66.12), ("NS", "Truro", 45.37, -63.28), ("PE", "Charlottetown", 46.24, -63.13),
    ("PE", "Summerside", 46.39, -63.79), ("NL", "St. John's", 47.56, -52.71), ("NL", "Corner Brook", 48.95, -57.95),
    ("NL", "Gander", 48.95, -54.61), ("NL", "Happy Valley-Goose Bay", 53.30, -60.33), ("NL", "Labrador City", 52.94, -66.91),
]


def query(lat, lon):
    at = f"(latitude: {lat}, longitude: {lon})"
    parts = []
    for ed in ("2020", "2025"):
        cls = " ".join(f"X{c}: siteDesignationsXs(siteClass: {c}, poe50: [2.0]){{ {FIELDS} }}" for c in "ABCDE")
        parts.append(f"y{ed}: NBC{ed}{at}{{ {cls} }}")
    return "query{ " + " ".join(parts) + " }"


def fetch(lat, lon):
    body = json.dumps({"query": query(lat, lon)}).encode()
    req = urllib.request.Request(API, data=body, headers={"Content-Type": "application/json", "User-Agent": "seismic-code-compare"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())["data"]


def main():
    out = []
    for prov, name, lat, lon in CITIES:
        d = fetch(lat, lon)
        rec = {"prov": prov, "name": name, "lat": lat, "lon": lon}
        for ed in ("2020", "2025"):
            rec[ed] = {c: d[f"y{ed}"][f"X{c}"][0] for c in "ABCDE"}
        out.append(rec)
        print(f"{prov} {name}: 2020 XC Sa(0.2) = {rec['2020']['C']['sa0p2']}, 2025 = {rec['2025']['C']['sa0p2']}")
        time.sleep(0.3)
    root = Path(__file__).resolve().parent.parent
    (root / "data").mkdir(exist_ok=True)
    stamp = time.strftime("%Y-%m-%d")
    js = ("/* Generated by tools/fetch_nbcc.py on " + stamp + " from the NRCan CanadaSHM6 service. 2% in 50 years, g (PGV m/s). */\n"
          "SCC.nbccTable = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
          "SCC.nbccTableDate = '" + stamp + "';\n")
    (root / "data" / "nbcc_locations.js").write_text(js, encoding="utf-8")
    print(f"Wrote {len(out)} locations")


if __name__ == "__main__":
    main()
