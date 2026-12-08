// Demo page state for the QuietTable agent site.
//
// Everything here is fictional demo data, clearly labeled. It never touches the
// live QuietTable app, never reads real guest data, and never calls Google Places.
// site-actions.js wraps these same methods, so the assistant and the page's own
// form share one set of rules.

const DEMO_RESTAURANTS = [
  { id: "maple-street-diner", name: "Maple Street Diner (demo)", cuisine: "American", pricePerPerson: 18, dietary: ["vegetarian", "gluten-free"], distanceMiles: 1.2 },
  { id: "saffron-corner", name: "Saffron Corner (demo)", cuisine: "Indian", pricePerPerson: 22, dietary: ["vegetarian", "vegan", "halal"], distanceMiles: 2.4 },
  { id: "the-green-bowl", name: "The Green Bowl (demo)", cuisine: "Salad / bowls", pricePerPerson: 15, dietary: ["vegetarian", "vegan", "gluten-free"], distanceMiles: 0.8 },
  { id: "harbor-rye", name: "Harbor & Rye (demo)", cuisine: "Seafood", pricePerPerson: 32, dietary: ["gluten-free"], distanceMiles: 3.1 },
  { id: "nonnas-table", name: "Nonna's Table (demo)", cuisine: "Italian", pricePerPerson: 24, dietary: ["vegetarian"], distanceMiles: 2.0 },
  { id: "tofu-house-lane", name: "Tofu House Lane (demo)", cuisine: "Asian", pricePerPerson: 19, dietary: ["vegetarian", "vegan"], distanceMiles: 4.5 },
];

const DIETARY_OPTIONS = ["vegetarian", "vegan", "gluten-free", "halal", "none"];

const PRIVACY_POINTS = [
  "Every guest enters their own budget cap, dietary needs, and vetoes privately. Other guests never see who set which limit.",
  "No guest ever creates an account. The host shares one link; that is the whole sign-in.",
  "Budgets are menu price per person before tax and tip.",
  "Location for distance estimates is computed on the visitor's own device and is never sent to or stored on a server.",
  "The assistant in this demo only sees fictional demo data. It cannot see any real group's limits, and the Google Places key stays server-side and never appears in any answer.",
  "Demo mode runs entirely on local mock data — nothing you type here is stored or sent anywhere except to the model you chose.",
];

/**
 * Travel estimates for a demo distance. Rough, demo-only figures.
 *
 * :param distanceMiles: The distance in miles.
 * :return: Drive and walk estimates in minutes.
 */
function travelEstimates(distanceMiles) {
  return {
    driveMinutes: Math.max(2, Math.round(distanceMiles * 2.5)),
    walkMinutes: Math.round(distanceMiles * 20),
  };
}

export class DemoPage {
  /**
   * The fictional demo restaurant list, as plain data.
   *
   * :return: A fresh copy of the demo restaurants.
   */
  static restaurants() {
    return DEMO_RESTAURANTS.map((entry) => ({ ...entry, dietary: [...entry.dietary] }));
  }

  /**
   * The public facts about QuietTable plus the demo outing state.
   *
   * :return: The page state as plain JSON data.
   */
  static getState() {
    return {
      ok: true,
      site: {
        name: "QuietTable",
        tagline: "Every friend at the table.",
        live_url: "https://quiettable-stl.lovable.app/",
        description: "QuietTable picks one restaurant a whole friend group can enjoy, without anyone silently compromising on budget or dietary needs.",
      },
      how_it_works: [
        "Host creates an outing and shares one link — no guest ever creates an account.",
        "Each guest privately enters a budget cap, dietary needs, and vetoes.",
        "QuietTable matches those limits against nearby restaurants and returns 3 every guest can enjoy, within about 6 miles.",
        "The group sees the matches; the host locks in the winner.",
        "The plan goes out as a calendar invite (.ics) and a copyable final plan.",
      ],
      demo_outing: {
        label: "DEMO — fictional data only",
        group: "Friday dinner with friends (demo)",
        guests: 4,
        date: "Friday (demo)",
        note: "Guest names, budgets and dietary needs are fictional demo values. Real guests' limits are never visible to the assistant or to other guests.",
      },
      links: {
        live_site: "https://quiettable-stl.lovable.app/",
        demo: "https://quiettable-stl.lovable.app/ (demo mode, local mock data)",
      },
    };
  }

  /**
   * Match the visitor's constraints against the fictional demo restaurants.
   *
   * Never widens the budget or drops a dietary need: a constraint that no demo
   * restaurant satisfies returns an empty match list with a reason.
   *
   * :param args: party_size, max_price_per_person, dietary, max_distance_miles.
   * :return: Up to 3 matching demo restaurants, or ok false with a reason and field.
   */
  static findMatches(args) {
    const input = args || {};
    if (!Number.isInteger(input.party_size) || input.party_size < 1 || input.party_size > 12) {
      return { ok: false, reason: "party_size must be a whole number from 1 to 12.", field: "party_size" };
    }
    if (typeof input.max_price_per_person !== "number" || !(input.max_price_per_person >= 1)) {
      return { ok: false, reason: "max_price_per_person must be a number of at least 1 (USD per person).", field: "max_price_per_person" };
    }
    const dietary = input.dietary === undefined ? [] : input.dietary;
    if (!Array.isArray(dietary) || dietary.some((item) => !DIETARY_OPTIONS.includes(item))) {
      return { ok: false, reason: "dietary must be a list using only: vegetarian, vegan, gluten-free, halal, none.", field: "dietary" };
    }
    const maxDistance = input.max_distance_miles === undefined ? 6 : input.max_distance_miles;
    if (typeof maxDistance !== "number" || maxDistance < 1 || maxDistance > 6) {
      return { ok: false, reason: "max_distance_miles must be a number from 1 to 6. QuietTable caps matching at about 6 miles.", field: "max_distance_miles" };
    }
    const needs = dietary.filter((item) => item !== "none");
    const matches = DEMO_RESTAURANTS.filter((entry) => {
      if (entry.pricePerPerson > input.max_price_per_person) {
        return false;
      }
      if (entry.distanceMiles > maxDistance) {
        return false;
      }
      return needs.every((need) => entry.dietary.includes(need));
    }).slice(0, 3).map((entry) => {
      const travel = travelEstimates(entry.distanceMiles);
      return {
        name: entry.name,
        cuisine: entry.cuisine,
        price_per_person: entry.pricePerPerson,
        dietary: [...entry.dietary],
        distance_miles: entry.distanceMiles,
        drive_minutes: travel.driveMinutes,
        walk_minutes: travel.walkMinutes,
        demo: true,
      };
    });
    if (matches.length === 0) {
      return {
        ok: true,
        matches: [],
        reason: "No demo restaurant fits those limits. Try a higher budget cap or fewer restrictions.",
        note: "DEMO data — fictional restaurants for demonstration only, not real recommendations.",
      };
    }
    return {
      ok: true,
      matches: matches,
      note: "DEMO data — fictional restaurants for demonstration only, not real recommendations.",
    };
  }

  /**
   * The privacy model as fixed text. No inputs, no live data.
   *
   * :return: The privacy points.
   */
  static getPrivacy() {
    return { ok: true, privacy: [...PRIVACY_POINTS] };
  }
}

/**
 * Wire the page's own demo-match form to the same DemoPage.findMatches the
 * assistant's action wraps. Called from index.html; not at import time, so
 * Node tests can import this module without a DOM.
 */
export function mountDemoPage() {
  const form = document.getElementById("demo-match-form");
  const output = document.getElementById("demo-match-results");
  if (!form || !output) {
    return;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const dietary = data.getAll("dietary");
    const result = DemoPage.findMatches({
      party_size: Number(data.get("party_size")),
      max_price_per_person: Number(data.get("max_price_per_person")),
      dietary: dietary,
      max_distance_miles: Number(data.get("max_distance_miles")),
    });
    if (!result.ok) {
      output.textContent = result.reason;
      return;
    }
    if (result.matches.length === 0) {
      output.textContent = result.reason;
      return;
    }
    output.innerHTML = "";
    const list = document.createElement("ul");
    for (const match of result.matches) {
      const item = document.createElement("li");
      item.textContent = `${match.name} — ${match.cuisine}, $${match.price_per_person} per person, ${match.distance_miles} mi (about ${match.drive_minutes} min drive / ${match.walk_minutes} min walk). Dietary: ${match.dietary.join(", ")}.`;
      list.append(item);
    }
    output.append(list);
  });
}
