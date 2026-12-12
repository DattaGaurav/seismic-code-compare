# © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission.
"""Build data/nbcc_locations.js: NBCC 2025 hazard (2% in 50 years) for site designations XA to XE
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
    # Added: more of BC and Yukon
    ("BC", "Coquitlam", 49.28, -122.79), ("BC", "Delta", 49.08, -123.06), ("BC", "Langley", 49.10, -122.66),
    ("BC", "Maple Ridge", 49.22, -122.60), ("BC", "New Westminster", 49.21, -122.91), ("BC", "West Vancouver", 49.33, -123.16),
    ("BC", "White Rock", 49.03, -122.80), ("BC", "Mission", 49.13, -122.31), ("BC", "Saanich", 48.48, -123.38),
    ("BC", "Sidney", 48.65, -123.40), ("BC", "Ladysmith", 48.99, -123.82), ("BC", "Parksville", 49.32, -124.31),
    ("BC", "Qualicum Beach", 49.35, -124.44), ("BC", "Ucluelet", 48.94, -125.55), ("BC", "Port McNeill", 50.59, -127.09),
    ("BC", "Gold River", 49.78, -126.05), ("BC", "Powell River", 49.84, -124.52), ("BC", "Sechelt", 49.47, -123.76),
    ("BC", "Pemberton", 50.32, -122.80), ("BC", "Lillooet", 50.69, -121.94), ("BC", "Merritt", 50.11, -120.79),
    ("BC", "Princeton", 49.46, -120.51), ("BC", "Osoyoos", 49.03, -119.47), ("BC", "Salmon Arm", 50.70, -119.27),
    ("BC", "Golden", 51.30, -116.97), ("BC", "Fernie", 49.50, -115.06), ("BC", "Trail", 49.10, -117.71),
    ("BC", "Castlegar", 49.32, -117.66), ("BC", "Williams Lake", 52.14, -122.14), ("BC", "Quesnel", 52.98, -122.49),
    ("BC", "100 Mile House", 51.64, -121.29), ("BC", "Kitimat", 54.05, -128.65), ("BC", "Stewart", 55.94, -129.99),
    ("BC", "Bella Coola", 52.37, -126.75), ("BC", "Sandspit", 53.24, -131.82), ("BC", "Fort Nelson", 58.81, -122.70),
    ("BC", "Burns Lake", 54.23, -125.76), ("BC", "Mackenzie", 55.34, -123.09), ("YT", "Carmacks", 62.09, -136.29),
    ("YT", "Beaver Creek", 62.38, -140.88), ("YT", "Burwash Landing", 61.36, -139.00), ("YT", "Faro", 62.23, -133.35),
    # Added: Quebec and eastern Ontario seismic zones
    ("QC", "Laval", 45.57, -73.69), ("QC", "Longueuil", 45.53, -73.52), ("QC", "Lévis", 46.80, -71.18),
    ("QC", "Drummondville", 45.88, -72.48), ("QC", "Saint-Jean-sur-Richelieu", 45.31, -73.26), ("QC", "Granby", 45.40, -72.73),
    ("QC", "Joliette", 46.02, -73.44), ("QC", "Shawinigan", 46.57, -72.75), ("QC", "Mont-Laurier", 46.55, -75.50),
    ("QC", "Maniwaki", 46.38, -75.97), ("QC", "Alma", 48.55, -71.65), ("QC", "Baie-Comeau", 49.22, -68.15),
    ("QC", "Tadoussac", 48.15, -69.72), ("QC", "Matane", 48.85, -67.53), ("QC", "Chibougamau", 49.91, -74.37),
    ("QC", "Thetford Mines", 46.09, -71.30), ("QC", "Victoriaville", 46.05, -71.96), ("QC", "Montmagny", 46.98, -70.55),
    ("ON", "Brockville", 44.59, -75.68), ("ON", "Smiths Falls", 44.90, -76.02), ("ON", "Renfrew", 45.47, -76.69),
    ("ON", "Arnprior", 45.43, -76.35), ("ON", "Peterborough", 44.30, -78.32), ("ON", "Belleville", 44.16, -77.38),
    ("ON", "St. Catharines", 43.16, -79.24), ("ON", "Guelph", 43.55, -80.25), ("ON", "Oshawa", 43.90, -78.86),
    ("ON", "Kenora", 49.77, -94.49), ("ON", "Kapuskasing", 49.42, -82.43), ("ON", "Moosonee", 51.27, -80.64),
    # Added: Atlantic and north
    ("NB", "Bathurst", 47.62, -65.65), ("NB", "Miramichi", 47.03, -65.50), ("NS", "Kentville", 45.08, -64.50),
    ("NS", "Antigonish", 45.62, -61.99), ("NL", "Grand Falls-Windsor", 48.94, -55.66), ("NL", "Stephenville", 48.55, -58.58),
    ("NT", "Hay River", 60.82, -115.80), ("NT", "Tuktoyaktuk", 69.44, -133.03), ("NU", "Pond Inlet", 72.70, -77.96),
    ("NU", "Grise Fiord", 76.42, -82.90), ("MB", "Flin Flon", 54.77, -101.88), ("SK", "Swift Current", 50.29, -107.79),
    ("AB", "Pincher Creek", 49.49, -113.95), ("AB", "Hinton", 53.40, -117.57),
]


def query(lat, lon):
    at = f"(latitude: {lat}, longitude: {lon})"
    parts = []
    for ed in ("2025",):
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
        for ed in ("2025",):
            rec[ed] = {c: d[f"y{ed}"][f"X{c}"][0] for c in "ABCDE"}
        out.append(rec)
        print(f"{prov} {name}: 2025 XC Sa(0.2) = {rec['2025']['C']['sa0p2']}")
        time.sleep(0.3)
    root = Path(__file__).resolve().parent.parent
    (root / "data").mkdir(exist_ok=True)
    stamp = time.strftime("%Y-%m-%d")
    js = ("/* Hazard values: Natural Resources Canada, CanadaSHM6. Contains information licensed under the Open Government Licence – Canada (https://open.canada.ca/en/open-government-licence-canada). */\n"
          "/* Generated by tools/fetch_nbcc.py on " + stamp + " from the NRCan CanadaSHM6 service. 2% in 50 years, g (PGV m/s). */\n"
          "SCC.nbccTable = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
          "SCC.nbccTableDate = '" + stamp + "';\n")
    (root / "data" / "nbcc_locations.js").write_text(js, encoding="utf-8")
    print(f"Wrote {len(out)} locations")


if __name__ == "__main__":
    main()
