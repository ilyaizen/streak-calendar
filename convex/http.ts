import { httpRouter } from "convex/server";

import { polar } from "./billing";

const http = httpRouter();

// Polar webhook endpoint: <convex-site-url>/polar/events
polar.registerRoutes(http);

export default http;
