// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// All three actions are reads over fictional demo data. They wrap DemoPage, the same
// object the page's own form uses, so the assistant and the manual UI share one set
// of rules. Operations return {ok: false, reason, field} when they refuse input,
// before changing anything (nothing here changes anything: every action is read-only).
// Import the page script by the same URL the page uses (no ?v= query), or the actions
// get a second, separate copy of the page state.
import { DemoPage } from "./demo.js";

/**
 * Describes the site's operations as actions the agents can call.
 *
 * Each action wraps a function the page already uses. The runtime validates
 * arguments against inputSchema before execute runs. All three are reads, so
 * no visitor-confirmation dialog is needed for any of them.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.getQuietTableStateAction());
    actions.register(SiteActions.findMatchesAction());
    actions.register(SiteActions.explainPrivacyAction());
  }

  /**
   * Describe the read action that returns the public facts and the demo outing state.
   *
   * :return: The action definition.
   */
  static getQuietTableStateAction() {
    return {
      name: "get_quiettable_state",
      description: "Read the public facts about QuietTable, how it works, and the fictional demo outing. Call it before answering about QuietTable, the demo group, or the demo restaurants, and again in each turn that needs it. Returns demo data only — never real guest data and never any individual guest's budget cap or dietary need.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getQuietTableState,
    };
  }

  /**
   * Return the public facts plus the demo outing state.
   *
   * :return: The page state as plain JSON data.
   */
  static getQuietTableState() {
    return DemoPage.getState();
  }

  /**
   * Describe the read action that matches constraints against demo restaurants.
   *
   * :return: The action definition.
   */
  static findMatchesAction() {
    return {
      name: "find_matches",
      description: "Find up to 3 fictional demo restaurants that satisfy every constraint the visitor gave: party size, budget cap per person, dietary needs, and distance up to 6 miles. Call it only when the visitor asks for a match, with the budget cap, dietary needs, party size and distance they gave. If anything is missing, ask for it first. Never widens the budget or drops a dietary need: when nothing fits, it returns an empty list with a reason. Demo data only — never present a demo restaurant as a real recommendation.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          party_size: {
            type: "integer",
            minimum: 1,
            maximum: 12,
            description: "How many people are coming.",
          },
          max_price_per_person: {
            type: "number",
            minimum: 1,
            description: "Budget cap per person in USD, before tax and tip.",
          },
          dietary: {
            type: "array",
            items: {
              type: "string",
              enum: ["vegetarian", "vegan", "gluten-free", "halal", "none"],
            },
            description: "Dietary needs that every match must satisfy.",
          },
          max_distance_miles: {
            type: "number",
            minimum: 1,
            maximum: 6,
            default: 6,
            description: "How far the group will travel. QuietTable matches up to 6 miles.",
          },
        },
        required: ["party_size", "max_price_per_person"],
        additionalProperties: false,
      },
      execute: SiteActions.findMatches,
    };
  }

  /**
   * Match through the page's own function.
   *
   * :param args: The validated arguments.
   * :return: Up to 3 demo matches, or ok false with a reason when the input is refused.
   */
  static findMatches(args) {
    return DemoPage.findMatches(args);
  }

  /**
   * Describe the read action that returns the privacy model as fixed text.
   *
   * :return: The action definition.
   */
  static explainPrivacyAction() {
    return {
      name: "explain_privacy",
      description: "Read how QuietTable keeps each guest's budget cap, dietary needs, and vetoes private. Call it for privacy questions and use exactly what it returns. No inputs, no live data.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.explainPrivacy,
    };
  }

  /**
   * Return the privacy model as fixed text.
   *
   * :return: The privacy points.
   */
  static explainPrivacy() {
    return DemoPage.getPrivacy();
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
