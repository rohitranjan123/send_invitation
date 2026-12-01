/** Start the API: `npm run api`. */
import { buildServer } from "./index";

const PORT = Number(process.env.API_PORT ?? 4000);
const HOST = process.env.API_HOST ?? "127.0.0.1";

buildServer()
  .then((app) => app.listen({ port: PORT, host: HOST }))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
